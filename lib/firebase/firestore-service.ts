"use client"

import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  getCountFromServer,
  serverTimestamp,
} from "firebase/firestore"
import { auth, db } from "./client"
import { handleFirestoreError, OperationType } from "./errors"
import type { ClubEvent, Community, Member, Quiz, QuizResult, EventsPage } from "@/lib/cache/data-cache"

// ── Helpers ───────────────────────────────────────────────────────────────────

function clamp(val: string | null | undefined, max: number): string {
  return (val ?? "").trim().slice(0, max)
}

function requireVerifiedUid(): string {
  const u = auth.currentUser
  if (!u || !u.emailVerified) {
    throw new Error("Please sign in with a verified Google account to continue.")
  }
  return u.uid
}

function toIsoString(val: unknown): string {
  if (!val) return new Date().toISOString()
  if (typeof val === "string") return val
  if (typeof val === "object" && val !== null && "toDate" in val && typeof (val as { toDate: () => Date }).toDate === "function") {
    return (val as { toDate: () => Date }).toDate().toISOString()
  }
  return new Date().toISOString()
}

// ── Site Settings ─────────────────────────────────────────────────────────────

export interface SiteSettings {
  quizEnabled: boolean
  eventsEnabled: boolean
  registeredUsersDisplayCount: number
}

const DEFAULT_SETTINGS: SiteSettings = {
  quizEnabled: false,
  eventsEnabled: true,
  registeredUsersDisplayCount: 0,
}

export async function getSiteSettings(): Promise<SiteSettings> {
  const path = "settings/global"
  try {
    const snap = await getDoc(doc(db, "settings", "global"))
    if (!snap.exists()) return DEFAULT_SETTINGS
    const data = snap.data()
    return {
      quizEnabled: Boolean(data.quizEnabled ?? false),
      eventsEnabled: data.eventsEnabled !== undefined ? Boolean(data.eventsEnabled) : true,
      registeredUsersDisplayCount:
        typeof data.registeredUsersDisplayCount === "number" ? data.registeredUsersDisplayCount : 0,
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path)
  }
}

export async function saveSiteSettings(settings: SiteSettings): Promise<void> {
  const uid = requireVerifiedUid()
  const path = "settings/global"
  const count = Math.max(0, Math.min(10_000_000, Math.round(Number(settings.registeredUsersDisplayCount) || 0)))
  const payload = {
    quizEnabled: Boolean(settings.quizEnabled),
    eventsEnabled: Boolean(settings.eventsEnabled),
    registeredUsersDisplayCount: count,
    updatedBy: uid,
    updatedAt: serverTimestamp(),
  }
  try {
    const ref = doc(db, "settings", "global")
    const existing = await getDoc(ref)
    if (existing.exists()) {
      await updateDoc(ref, payload)
    } else {
      await setDoc(ref, payload)
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path)
  }
}

// ── Events ────────────────────────────────────────────────────────────────────

function mapEventDoc(id: string, data: Record<string, unknown>): ClubEvent {
  return {
    _id: id,
    title: String(data.title || ""),
    date: String(data.date || ""),
    description: typeof data.description === "string" ? data.description : "",
    location: typeof data.location === "string" ? data.location : undefined,
    time: typeof data.time === "string" ? data.time : undefined,
    image: typeof data.image === "string" ? data.image : undefined,
    images: Array.isArray(data.images) ? data.images.map(String) : undefined,
    googleFormLink: typeof data.googleFormLink === "string" ? data.googleFormLink : undefined,
    whatsappLink: typeof data.whatsappLink === "string" ? data.whatsappLink : undefined,
    minTeamSize: typeof data.minTeamSize === "number" ? data.minTeamSize : undefined,
    maxTeamSize: typeof data.maxTeamSize === "number" ? data.maxTeamSize : undefined,
    teamNameLabel: typeof data.teamNameLabel === "string" ? data.teamNameLabel : undefined,
    prizePool: Array.isArray(data.prizePool)
      ? data.prizePool.map((p: Record<string, unknown>) => ({
          position: String(p?.position || ""),
          amount: String(p?.amount || ""),
        }))
      : undefined,
    registrationStartTime:
      typeof data.registrationStartTime === "string" ? data.registrationStartTime : null,
    registrationCloseTime:
      typeof data.registrationCloseTime === "string" ? data.registrationCloseTime : null,
  }
}

export async function listAllEvents(maxItems = 100): Promise<ClubEvent[]> {
  const path = "events"
  try {
    const q = query(collection(db, path), orderBy("date", "desc"), limit(maxItems))
    const snap = await getDocs(q)
    return snap.docs.map((d) => mapEventDoc(d.id, d.data()))
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path)
  }
}

export async function listEventsPage(
  page: number,
  pageSize: number,
  type: "upcoming" | "past"
): Promise<EventsPage> {
  const all = await listAllEvents(150)
  const now = Date.now()
  const filtered = all.filter((e) => {
    const ts = new Date(e.date).getTime()
    if (Number.isNaN(ts)) return type === "upcoming"
    return type === "upcoming" ? ts >= now : ts < now
  })
  if (type === "upcoming") {
    filtered.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
  } else {
    filtered.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
  }
  const total = filtered.length
  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const safePage = Math.max(1, Math.min(page, totalPages))
  const start = (safePage - 1) * pageSize
  return {
    events: filtered.slice(start, start + pageSize),
    totalPages,
    total,
  }
}

export async function getEventById(id: string): Promise<ClubEvent | null> {
  const path = `events/${id}`
  try {
    const snap = await getDoc(doc(db, "events", id))
    if (!snap.exists()) return null
    return mapEventDoc(snap.id, snap.data())
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path)
  }
}

export interface EventMutationInput {
  title: string
  date: string
  description: string
  location?: string
  time?: string
  image?: string
  images?: string[]
  googleFormLink?: string
  whatsappLink?: string
  minTeamSize?: number
  maxTeamSize?: number
  teamNameLabel?: string
  prizePool?: { position: string; amount: string }[]
  registrationStartTime?: string | null
  registrationCloseTime?: string | null
}

function buildEventFields(input: EventMutationInput): Record<string, unknown> {
  const imgs = Array.isArray(input.images)
    ? input.images.map((s) => clamp(s, 1000)).filter(Boolean).slice(0, 10)
    : []
  const primaryImg = clamp(input.image || imgs[0] || "", 1000)

  const fields: Record<string, unknown> = {
    title: clamp(input.title, 160),
    date: clamp(input.date, 64),
    description: clamp(input.description, 10000),
    images: imgs,
  }
  if (primaryImg) fields.image = primaryImg
  if (clamp(input.location, 200)) fields.location = clamp(input.location, 200)
  if (clamp(input.time, 80)) fields.time = clamp(input.time, 80)
  if (clamp(input.googleFormLink, 1000)) fields.googleFormLink = clamp(input.googleFormLink, 1000)
  if (clamp(input.whatsappLink, 1000)) fields.whatsappLink = clamp(input.whatsappLink, 1000)
  if (typeof input.minTeamSize === "number" && input.minTeamSize >= 1 && input.minTeamSize <= 20) {
    fields.minTeamSize = Math.round(input.minTeamSize)
  }
  if (typeof input.maxTeamSize === "number" && input.maxTeamSize >= 1 && input.maxTeamSize <= 20) {
    fields.maxTeamSize = Math.round(input.maxTeamSize)
  }
  if (clamp(input.teamNameLabel, 80)) fields.teamNameLabel = clamp(input.teamNameLabel, 80)
  if (Array.isArray(input.prizePool) && input.prizePool.length > 0) {
    fields.prizePool = input.prizePool
      .filter((p) => p.position.trim() && p.amount.trim())
      .slice(0, 10)
      .map((p) => ({
        position: clamp(p.position, 60),
        amount: clamp(p.amount, 60),
      }))
  }
  if (input.registrationStartTime && clamp(input.registrationStartTime, 64)) {
    fields.registrationStartTime = clamp(input.registrationStartTime, 64)
  }
  if (input.registrationCloseTime && clamp(input.registrationCloseTime, 64)) {
    fields.registrationCloseTime = clamp(input.registrationCloseTime, 64)
  }
  return fields
}

export async function createEvent(input: EventMutationInput): Promise<ClubEvent> {
  const uid = requireVerifiedUid()
  const path = "events"
  try {
    const payload = {
      ...buildEventFields(input),
      createdBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    }
    const ref = await addDoc(collection(db, path), payload)
    const created = await getEventById(ref.id)
    return created ?? { _id: ref.id, ...input }
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path)
  }
}

export async function updateEvent(id: string, input: EventMutationInput): Promise<ClubEvent> {
  requireVerifiedUid()
  const path = `events/${id}`
  try {
    const payload = {
      ...buildEventFields(input),
      updatedAt: serverTimestamp(),
    }
    await updateDoc(doc(db, "events", id), payload)
    const updated = await getEventById(id)
    return updated ?? { _id: id, ...input }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path)
  }
}

export async function deleteEventDoc(id: string): Promise<void> {
  requireVerifiedUid()
  const path = `events/${id}`
  try {
    await deleteDoc(doc(db, "events", id))
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path)
  }
}

// ── Event Registrations ───────────────────────────────────────────────────────

export interface EventRegistrationRecord {
  _id: string
  eventId: string
  ownerId: string
  name: string
  email: string
  phone?: string
  year?: string
  department?: string
  division?: string
  teamName?: string
  teammates?: { name: string; email: string; phone?: string; year?: string; department?: string; division?: string }[]
  createdAt: string
}

export interface RegistrationInput {
  name: string
  email: string
  phone?: string
  year?: string
  department?: string
  division?: string
  teamName?: string
  teammates?: { name: string; email: string; phone?: string; year?: string; department?: string; division?: string }[]
}

export async function registerForEvent(
  eventId: string,
  input: RegistrationInput
): Promise<{ registrationId: string; whatsappLink?: string }> {
  const uid = requireVerifiedUid()
  const path = `events/${eventId}/registrations`
  try {
    const eventSnap = await getDoc(doc(db, "events", eventId))
    if (!eventSnap.exists()) {
      throw new Error("Event does not exist.")
    }
    const eventData = eventSnap.data()

    const payload: Record<string, unknown> = {
      eventId,
      ownerId: uid,
      name: clamp(input.name, 120),
      email: clamp(input.email, 254),
      createdAt: serverTimestamp(),
    }
    if (clamp(input.phone, 32)) payload.phone = clamp(input.phone, 32)
    if (clamp(input.year, 32)) payload.year = clamp(input.year, 32)
    if (clamp(input.department, 64)) payload.department = clamp(input.department, 64)
    if (clamp(input.division, 16)) payload.division = clamp(input.division, 16)
    if (clamp(input.teamName, 100)) payload.teamName = clamp(input.teamName, 100)
    if (Array.isArray(input.teammates) && input.teammates.length > 0) {
      payload.teammates = input.teammates.slice(0, 19).map((tm) => ({
        name: clamp(tm.name, 120),
        email: clamp(tm.email, 254),
        phone: clamp(tm.phone, 32),
        year: clamp(tm.year, 32),
        department: clamp(tm.department, 64),
        division: clamp(tm.division, 16),
      }))
    }

    const regRef = await addDoc(collection(db, "events", eventId, "registrations"), payload)
    const whatsappLink = typeof eventData.whatsappLink === "string" ? eventData.whatsappLink : undefined
    return { registrationId: regRef.id, whatsappLink }
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path)
  }
}

export async function checkMyEventRegistration(
  eventId: string,
  uid: string
): Promise<{ registered: boolean; whatsappLink?: string }> {
  const path = `events/${eventId}/registrations`
  try {
    const q = query(
      collection(db, "events", eventId, "registrations"),
      where("ownerId", "==", uid),
      limit(1)
    )
    const snap = await getDocs(q)
    if (snap.empty) return { registered: false }
    const evSnap = await getDoc(doc(db, "events", eventId))
    const whatsappLink = evSnap.exists() && typeof evSnap.data().whatsappLink === "string"
      ? evSnap.data().whatsappLink
      : undefined
    return { registered: true, whatsappLink }
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path)
  }
}

export async function listEventRegistrations(
  eventId: string
): Promise<{ eventTitle: string; registrations: EventRegistrationRecord[] }> {
  const path = `events/${eventId}/registrations`
  try {
    const evSnap = await getDoc(doc(db, "events", eventId))
    const eventTitle = evSnap.exists() ? String(evSnap.data().title || "Event") : "Event"
    const q = query(
      collection(db, "events", eventId, "registrations"),
      orderBy("createdAt", "desc"),
      limit(300)
    )
    const snap = await getDocs(q)
    const registrations: EventRegistrationRecord[] = snap.docs.map((d) => {
      const data = d.data()
      return {
        _id: d.id,
        eventId: String(data.eventId || eventId),
        ownerId: String(data.ownerId || ""),
        name: String(data.name || ""),
        email: String(data.email || ""),
        phone: data.phone ? String(data.phone) : "",
        year: data.year ? String(data.year) : "",
        department: data.department ? String(data.department) : "",
        division: data.division ? String(data.division) : "",
        teamName: data.teamName ? String(data.teamName) : undefined,
        teammates: Array.isArray(data.teammates) ? data.teammates : [],
        createdAt: toIsoString(data.createdAt),
      }
    })
    return { eventTitle, registrations }
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path)
  }
}

export async function deleteEventRegistration(eventId: string, registrationId: string): Promise<void> {
  requireVerifiedUid()
  const path = `events/${eventId}/registrations/${registrationId}`
  try {
    await deleteDoc(doc(db, "events", eventId, "registrations", registrationId))
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path)
  }
}

// ── Communities ───────────────────────────────────────────────────────────────

export const SEED_COMMUNITIES: Omit<Community, "_id">[] = [
  {
    id: "code-club-general",
    name: "CoDE Club General",
    description: "Official campus community for announcements, tech meetups, hackathons, and networking across all domains.",
    color: "#38bdf8",
    members: "250+",
    tags: ["General", "Announcements", "Networking"],
    whatsappLink: "https://chat.whatsapp.com/",
    isMain: true,
    iconName: "MessageCircle",
  },
  {
    id: "web-dev",
    name: "Web Development",
    description: "Frontend, backend, Next.js, TypeScript, APIs, cloud deployment, and full-stack project collaboration.",
    color: "#34d399",
    members: "120+",
    tags: ["React", "Next.js", "TypeScript"],
    whatsappLink: "https://chat.whatsapp.com/",
    isMain: false,
    iconName: "Globe",
  },
  {
    id: "ai-ml",
    name: "AI & Machine Learning",
    description: "Deep learning, LLMs, computer vision, Kaggle competitions, and hands-on AI research discussions.",
    color: "#a78bfa",
    members: "110+",
    tags: ["AI", "Python", "LLMs"],
    whatsappLink: "https://chat.whatsapp.com/",
    isMain: false,
    iconName: "Cpu",
  },
  {
    id: "dsa-cp",
    name: "DSA & Competitive Coding",
    description: "Daily LeetCode challenges, interview preparation, problem solving sessions, and contest editorials.",
    color: "#fbbf24",
    members: "140+",
    tags: ["DSA", "Algorithms", "Interviews"],
    whatsappLink: "https://chat.whatsapp.com/",
    isMain: false,
    iconName: "Code2",
  },
  {
    id: "app-dev",
    name: "App Development",
    description: "Flutter, React Native, Android, and iOS cross-platform mobile engineering.",
    color: "#60a5fa",
    members: "75+",
    tags: ["Flutter", "Android", "Mobile"],
    whatsappLink: "https://chat.whatsapp.com/",
    isMain: false,
    iconName: "Rocket",
  },
  {
    id: "cybersecurity",
    name: "Cybersecurity & Cloud",
    description: "CTFs, ethical hacking, network security, Linux, Docker, and DevOps practices.",
    color: "#fb7185",
    members: "65+",
    tags: ["CTF", "Security", "DevOps"],
    whatsappLink: "https://chat.whatsapp.com/",
    isMain: false,
    iconName: "Shield",
  },
]

function mapCommunityDoc(id: string, data: Record<string, unknown>): Community {
  return {
    _id: id,
    id: String(data.id || id),
    name: String(data.name || ""),
    description: String(data.description || ""),
    color: String(data.color || "#38bdf8"),
    members: String(data.members || "0+"),
    tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
    whatsappLink: String(data.whatsappLink || ""),
    isMain: Boolean(data.isMain),
    iconName: String(data.iconName || "MessageCircle"),
  }
}

export async function listCommunities(maxItems = 50): Promise<Community[]> {
  const path = "communities"
  try {
    const q = query(collection(db, path), orderBy("createdAt", "desc"), limit(maxItems))
    const snap = await getDocs(q)
    return snap.docs.map((d) => mapCommunityDoc(d.id, d.data()))
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path)
  }
}

export async function createCommunity(input: Omit<Community, "_id">): Promise<Community> {
  const uid = requireVerifiedUid()
  const path = "communities"
  const slug = clamp(input.id || input.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"), 100) || `community-${Date.now()}`
  const payload = {
    id: slug,
    name: clamp(input.name, 120),
    description: clamp(input.description, 2000),
    color: clamp(input.color || "#38bdf8", 32),
    members: clamp(input.members || "0+", 32),
    tags: (input.tags || []).map((t) => clamp(t, 40)).filter(Boolean).slice(0, 20),
    whatsappLink: clamp(input.whatsappLink || "", 1000),
    isMain: Boolean(input.isMain),
    iconName: clamp(input.iconName || "MessageCircle", 40),
    createdBy: uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  }
  try {
    const ref = await addDoc(collection(db, path), payload)
    return {
      _id: ref.id,
      id: payload.id,
      name: payload.name,
      description: payload.description,
      color: payload.color,
      members: payload.members,
      tags: payload.tags,
      whatsappLink: payload.whatsappLink,
      isMain: payload.isMain,
      iconName: payload.iconName,
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path)
  }
}

export async function updateCommunity(docId: string, input: Omit<Community, "_id">): Promise<Community> {
  requireVerifiedUid()
  const path = `communities/${docId}`
  const payload = {
    id: clamp(input.id || input.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"), 100) || docId,
    name: clamp(input.name, 120),
    description: clamp(input.description, 2000),
    color: clamp(input.color || "#38bdf8", 32),
    members: clamp(input.members || "0+", 32),
    tags: (input.tags || []).map((t) => clamp(t, 40)).filter(Boolean).slice(0, 20),
    whatsappLink: clamp(input.whatsappLink || "", 1000),
    isMain: Boolean(input.isMain),
    iconName: clamp(input.iconName || "MessageCircle", 40),
    updatedAt: serverTimestamp(),
  }
  try {
    await updateDoc(doc(db, "communities", docId), payload)
    return {
      _id: docId,
      id: payload.id,
      name: payload.name,
      description: payload.description,
      color: payload.color,
      members: payload.members,
      tags: payload.tags,
      whatsappLink: payload.whatsappLink,
      isMain: payload.isMain,
      iconName: payload.iconName,
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path)
  }
}

export async function deleteCommunity(docId: string): Promise<void> {
  requireVerifiedUid()
  const path = `communities/${docId}`
  try {
    await deleteDoc(doc(db, "communities", docId))
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path)
  }
}

export async function seedDefaultCommunities(): Promise<Community[]> {
  const existing = await listCommunities(50)
  if (existing.length > 0) return existing
  const created: Community[] = []
  for (const item of SEED_COMMUNITIES) {
    created.push(await createCommunity(item))
  }
  return created
}

// ── Members ───────────────────────────────────────────────────────────────────

function mapMemberDoc(id: string, data: Record<string, unknown>): Member {
  return {
    _id: id,
    name: String(data.name || ""),
    role: String(data.role || ""),
    department: String(data.department || ""),
    image: String(data.image || "/placeholder.svg"),
    isHead: Boolean(data.isHead),
    isCoreLeader: Boolean(data.isCoreLeader),
  }
}

export async function listMembers(maxItems = 200): Promise<Member[]> {
  const path = "members"
  try {
    const q = query(collection(db, path), orderBy("createdAt", "asc"), limit(maxItems))
    const snap = await getDocs(q)
    return snap.docs.map((d) => mapMemberDoc(d.id, d.data()))
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path)
  }
}

export async function createMember(input: Omit<Member, "_id">): Promise<Member> {
  const uid = requireVerifiedUid()
  const path = "members"
  const payload = {
    name: clamp(input.name, 120),
    role: clamp(input.role, 120),
    department: clamp(input.department, 80),
    image: clamp(input.image || "/placeholder.svg", 1000),
    isHead: Boolean(input.isHead),
    isCoreLeader: Boolean(input.isCoreLeader),
    createdBy: uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  }
  try {
    const ref = await addDoc(collection(db, path), payload)
    return {
      _id: ref.id,
      name: payload.name,
      role: payload.role,
      department: payload.department,
      image: payload.image,
      isHead: payload.isHead,
      isCoreLeader: payload.isCoreLeader,
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path)
  }
}

export async function updateMember(docId: string, input: Omit<Member, "_id">): Promise<Member> {
  requireVerifiedUid()
  const path = `members/${docId}`
  const payload = {
    name: clamp(input.name, 120),
    role: clamp(input.role, 120),
    department: clamp(input.department, 80),
    image: clamp(input.image || "/placeholder.svg", 1000),
    isHead: Boolean(input.isHead),
    isCoreLeader: Boolean(input.isCoreLeader),
    updatedAt: serverTimestamp(),
  }
  try {
    await updateDoc(doc(db, "members", docId), payload)
    return {
      _id: docId,
      name: payload.name,
      role: payload.role,
      department: payload.department,
      image: payload.image,
      isHead: payload.isHead,
      isCoreLeader: payload.isCoreLeader,
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path)
  }
}

export async function deleteMember(docId: string): Promise<void> {
  requireVerifiedUid()
  const path = `members/${docId}`
  try {
    await deleteDoc(doc(db, "members", docId))
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path)
  }
}

// ── Quizzes & Leaderboard ─────────────────────────────────────────────────────

export async function listQuizzes(maxItems = 50): Promise<Quiz[]> {
  const path = "quizzes"
  try {
    const q = query(collection(db, path), orderBy("createdAt", "desc"), limit(maxItems))
    const snap = await getDocs(q)
    return snap.docs.map((d) => {
      const data = d.data()
      return {
        _id: d.id,
        id: d.id,
        title: String(data.title || ""),
        description: typeof data.description === "string" ? data.description : undefined,
        questions: Array.isArray(data.questions) ? data.questions : [],
      }
    })
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path)
  }
}

export async function createQuiz(input: {
  title: string
  description?: string
  questions: Quiz["questions"]
}): Promise<Quiz> {
  const uid = requireVerifiedUid()
  const path = "quizzes"
  const cleanQuestions = (input.questions || []).slice(0, 100).map((q) => ({
    id: clamp(q.id, 64) || String(Date.now()),
    text: clamp(q.text, 500),
    options: (q.options || []).slice(0, 10).map((o) => ({
      id: clamp(o.id, 64) || String(Date.now()),
      text: clamp(o.text, 300),
      isCorrect: Boolean(o.isCorrect),
    })),
  }))

  const payload: Record<string, unknown> = {
    title: clamp(input.title, 160),
    questions: cleanQuestions,
    createdBy: uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  }
  if (clamp(input.description, 2000)) {
    payload.description = clamp(input.description, 2000)
  }

  try {
    const ref = await addDoc(collection(db, path), payload)
    return {
      _id: ref.id,
      id: ref.id,
      title: String(payload.title),
      description: typeof payload.description === "string" ? payload.description : undefined,
      questions: cleanQuestions,
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path)
  }
}

export async function deleteQuiz(docId: string): Promise<void> {
  requireVerifiedUid()
  const path = `quizzes/${docId}`
  try {
    await deleteDoc(doc(db, "quizzes", docId))
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path)
  }
}

export async function listQuizResults(quizId: string, maxItems = 100): Promise<QuizResult[]> {
  const path = "quizResults"
  try {
    const q = query(collection(db, path), where("quizId", "==", quizId), limit(maxItems))
    const snap = await getDocs(q)
    const rows: QuizResult[] = snap.docs.map((d) => {
      const data = d.data()
      return {
        _id: d.id,
        name: String(data.name || "Anonymous"),
        score: Number(data.score ?? 0),
        total: Number(data.total ?? 1),
        timeTaken: Number(data.timeTaken ?? 0),
        completedAt: String(data.completedAt || toIsoString(data.createdAt)),
      }
    })
    rows.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score
      return a.timeTaken - b.timeTaken
    })
    return rows
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path)
  }
}

export async function submitQuizResult(input: {
  quizId: string
  quizTitle: string
  name: string
  score: number
  total: number
  timeTaken: number
}): Promise<string> {
  const uid = requireVerifiedUid()
  const path = "quizResults"
  const safeTotal = Math.max(1, Math.min(500, Math.round(Number(input.total) || 1)))
  const safeScore = Math.max(0, Math.min(safeTotal, Math.round(Number(input.score) || 0)))
  const safeTime = Math.max(0, Math.min(86400, Math.round(Number(input.timeTaken) || 0)))

  const payload = {
    quizId: clamp(input.quizId, 128),
    quizTitle: clamp(input.quizTitle, 160) || "CoDE Quiz",
    ownerId: uid,
    name: clamp(input.name, 100) || "Member",
    score: safeScore,
    total: safeTotal,
    timeTaken: safeTime,
    completedAt: new Date().toISOString(),
    createdAt: serverTimestamp(),
  }
  try {
    const ref = await addDoc(collection(db, path), payload)
    return ref.id
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path)
  }
}

// ── Users & Admin Dashboard Counts ────────────────────────────────────────────

export interface SiteUserRecord {
  _id: string
  uid: string
  email: string
  username: string
  fullName: string
  year: string
  department: string
  division: string
  createdAt: string
}

export async function listAllUsers(maxItems = 200): Promise<SiteUserRecord[]> {
  const path = "users"
  try {
    const q = query(collection(db, path), orderBy("createdAt", "desc"), limit(maxItems))
    const snap = await getDocs(q)
    return snap.docs.map((d) => {
      const data = d.data()
      return {
        _id: d.id,
        uid: String(data.uid || d.id),
        email: String(data.email || ""),
        username: String(data.username || ""),
        fullName: String(data.fullName || ""),
        year: String(data.year || ""),
        department: String(data.department || ""),
        division: String(data.division || ""),
        createdAt: toIsoString(data.createdAt),
      }
    })
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path)
  }
}

export async function updateUserProfile(
  uid: string,
  patch: { fullName: string; year: string; department: string; division: string; username?: string }
): Promise<void> {
  requireVerifiedUid()
  const path = `users/${uid}`
  const payload: Record<string, unknown> = {
    fullName: clamp(patch.fullName, 120),
    year: clamp(patch.year, 32),
    department: clamp(patch.department, 64),
    division: clamp(patch.division, 16),
    updatedAt: serverTimestamp(),
  }
  if (patch.username && clamp(patch.username, 64)) {
    payload.username = clamp(patch.username, 64)
  }
  try {
    await updateDoc(doc(db, "users", uid), payload)
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path)
  }
}

export async function deleteUserProfile(uid: string): Promise<void> {
  requireVerifiedUid()
  const path = `users/${uid}`
  try {
    await deleteDoc(doc(db, "users", uid))
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path)
  }
}

export async function getAdminStatsCounts(): Promise<{
  members: number
  events: number
  quizzes: number
  users: number
  communities: number
}> {
  try {
    const [mSnap, eSnap, qSnap, uSnap, cSnap] = await Promise.all([
      getCountFromServer(collection(db, "members")),
      getCountFromServer(collection(db, "events")),
      getCountFromServer(collection(db, "quizzes")),
      getCountFromServer(collection(db, "users")),
      getCountFromServer(collection(db, "communities")),
    ])
    return {
      members: mSnap.data().count,
      events: eSnap.data().count,
      quizzes: qSnap.data().count,
      users: uSnap.data().count,
      communities: cSnap.data().count,
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, "admin-stats")
  }
}

// ── Contact Messages ──────────────────────────────────────────────────────────

export async function submitContactMessage(input: {
  firstName: string
  lastName: string
  email: string
  subject: string
  message: string
}): Promise<string> {
  const uid = requireVerifiedUid()
  const path = "contacts"
  const payload = {
    ownerId: uid,
    firstName: clamp(input.firstName, 80),
    lastName: clamp(input.lastName, 80),
    email: clamp(input.email, 254),
    subject: clamp(input.subject, 200),
    message: clamp(input.message, 4000),
    createdAt: serverTimestamp(),
  }
  try {
    const ref = await addDoc(collection(db, path), payload)
    return ref.id
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path)
  }
}
