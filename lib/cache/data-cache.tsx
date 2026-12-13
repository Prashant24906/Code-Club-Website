"use client"

import { createContext, useContext, useEffect, useRef, useState, useCallback, ReactNode } from "react"
import {
  listMembers,
  listCommunities,
  listEventsPage,
  listQuizzes,
  listQuizResults,
} from "@/lib/firebase/firestore-service"

// ── Types ──────────────────────────────────────────────────────────────────────

export type Member = {
  _id: string
  name: string
  role: string
  department: string
  image: string
  isHead: boolean
  isCoreLeader?: boolean
}

export type Community = {
  _id: string
  id: string
  name: string
  description: string
  color: string
  members: string
  tags: string[]
  whatsappLink: string
  isMain: boolean
  iconName: string
}

export type ClubEvent = {
  _id: string
  image?: string
  images?: string[]
  title: string
  date: string
  description?: string
  location?: string
  googleFormLink?: string
  time?: string
  minTeamSize?: number | null
  maxTeamSize?: number | null
  teamNameLabel?: string
  prizePool?: { position: string; amount: string }[]
  registrationStartTime?: string | null
  registrationCloseTime?: string | null
  whatsappLink?: string
}

export type EventsPage = {
  events: ClubEvent[]
  totalPages: number
  total: number
}

export type Quiz = {
  _id: string
  id?: string
  title: string
  description?: string
  questions: { id: string; text: string; options: { id: string; text: string; isCorrect: boolean }[] }[]
}

export type QuizResult = {
  _id: string
  name: string
  score: number
  total: number
  timeTaken: number
  completedAt: string
}

// ── Cache state shape ──────────────────────────────────────────────────────────

type CacheEntry<T> = { data: T; fetchedAt: number } | null

interface DataCache {
  membersLeadership: CacheEntry<Member[]>
  membersByDept: CacheEntry<Record<string, Member[]>>
  communities: CacheEntry<Community[]>
  upcomingEvents: CacheEntry<EventsPage>
  pastEvents: CacheEntry<EventsPage>
  quizzes: CacheEntry<Quiz[]>
  quizResults: Record<string, CacheEntry<QuizResult[]>>
}

interface DataCacheContextValue {
  cache: DataCache
  setCache: React.Dispatch<React.SetStateAction<DataCache>>
  invalidate: () => void
}

// ── Context ────────────────────────────────────────────────────────────────────

const TTL_MS = 5 * 60 * 1_000

const DataCacheContext = createContext<DataCacheContextValue | null>(null)

export function isFresh<T>(entry: CacheEntry<T>): entry is { data: T; fetchedAt: number } {
  return entry !== null && Date.now() - entry.fetchedAt < TTL_MS
}

const EMPTY_CACHE: DataCache = {
  membersLeadership: null,
  membersByDept: null,
  communities: null,
  upcomingEvents: null,
  pastEvents: null,
  quizzes: null,
  quizResults: {},
}

// ── Provider ───────────────────────────────────────────────────────────────────

export function DataCacheProvider({ children }: { children: ReactNode }) {
  const [cache, setCache] = useState<DataCache>(EMPTY_CACHE)
  const fetching = useRef(false)

  const prefetch = useCallback(async () => {
    if (fetching.current) return
    fetching.current = true

    try {
      const [membersRes, communitiesRes, upcomingRes, pastRes, quizzesRes] = await Promise.allSettled([
        listMembers(200),
        listCommunities(50),
        listEventsPage(1, 8, "upcoming"),
        listEventsPage(1, 8, "past"),
        listQuizzes(50),
      ])

      const now = Date.now()

      const allMembers = membersRes.status === "fulfilled" ? membersRes.value : []
      const leadership = allMembers.filter(
        (m) => m.department === "Core Leadership" || m.isHead || m.isCoreLeader
      )

      const byDept: Record<string, Member[]> = {}
      for (const member of allMembers) {
        const dept = member.department || "Uncategorized"
        if (!byDept[dept]) byDept[dept] = []
        byDept[dept].push(member)
      }

      setCache((prev) => ({
        ...prev,
        membersLeadership: { data: leadership, fetchedAt: now },
        membersByDept: { data: byDept, fetchedAt: now },
        communities:
          communitiesRes.status === "fulfilled"
            ? { data: communitiesRes.value, fetchedAt: now }
            : { data: [], fetchedAt: now },
        upcomingEvents:
          upcomingRes.status === "fulfilled"
            ? { data: upcomingRes.value, fetchedAt: now }
            : { data: { events: [], totalPages: 1, total: 0 }, fetchedAt: now },
        pastEvents:
          pastRes.status === "fulfilled"
            ? { data: pastRes.value, fetchedAt: now }
            : { data: { events: [], totalPages: 1, total: 0 }, fetchedAt: now },
        quizzes:
          quizzesRes.status === "fulfilled"
            ? { data: quizzesRes.value, fetchedAt: now }
            : { data: [], fetchedAt: now },
      }))
    } finally {
      fetching.current = false
    }
  }, [])

  useEffect(() => {
    void prefetch()
  }, [prefetch])

  const invalidate = useCallback(() => {
    setCache(EMPTY_CACHE)
    fetching.current = false
    void prefetch()
  }, [prefetch])

  return (
    <DataCacheContext.Provider value={{ cache, setCache, invalidate }}>
      {children}
    </DataCacheContext.Provider>
  )
}

// ── Consumer hooks ─────────────────────────────────────────────────────────────

export function useDataCache() {
  const ctx = useContext(DataCacheContext)
  if (!ctx) throw new Error("useDataCache must be used inside <DataCacheProvider>")
  return ctx
}

export function useCachedMembersLeadership() {
  const { cache } = useDataCache()
  return isFresh(cache.membersLeadership) ? cache.membersLeadership.data : null
}

export function useCachedMembersByDept() {
  const { cache } = useDataCache()
  return isFresh(cache.membersByDept) ? cache.membersByDept.data : null
}

export function useCachedMembers() {
  const { cache } = useDataCache()
  if (!isFresh(cache.membersByDept)) return null
  return Object.values(cache.membersByDept.data).flat()
}

export function useCachedCommunities() {
  const { cache } = useDataCache()
  return isFresh(cache.communities) ? cache.communities.data : null
}

export function useCachedEvents() {
  const { cache } = useDataCache()
  return {
    upcoming: isFresh(cache.upcomingEvents) ? cache.upcomingEvents.data : null,
    past: isFresh(cache.pastEvents) ? cache.pastEvents.data : null,
  }
}

export function useCachedQuizzes(): Quiz[] | null {
  const { cache } = useDataCache()
  return isFresh(cache.quizzes) ? cache.quizzes.data : null
}

export function useQuizResultsCache(quizId: string) {
  const { cache, setCache } = useDataCache()

  const entry = quizId ? cache.quizResults[quizId] : null
  const results: QuizResult[] | null = isFresh(entry ?? null)
    ? (entry as { data: QuizResult[]; fetchedAt: number }).data
    : null

  const fetchResults = useCallback(
    async (force = false) => {
      if (!quizId) return
      const current = cache.quizResults[quizId]
      if (!force && isFresh(current ?? null)) return

      try {
        const data = await listQuizResults(quizId, 100)
        setCache((prev) => ({
          ...prev,
          quizResults: {
            ...prev.quizResults,
            [quizId]: { data, fetchedAt: Date.now() },
          },
        }))
      } catch {
        // fallback handled by quiz page
      }
    },
    [quizId, cache.quizResults, setCache]
  )

  const prefetch = useCallback(() => fetchResults(false), [fetchResults])
  const refresh = useCallback(() => fetchResults(true), [fetchResults])

  return { results, prefetch, refresh }
}
