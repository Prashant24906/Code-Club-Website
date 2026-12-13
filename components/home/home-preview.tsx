"use client"

import { useEffect, useRef, useState } from "react"
import { gsap } from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"
import Image from "next/image"
import Link from "next/link"
import {
  Calendar, MapPin, Clock, Users, ArrowRight, MessageCircle,
  Code2, Cpu, Globe, Zap, Shield, BookOpen, Rocket, Layers, Trophy,
  Loader2,
  type LucideIcon,
} from "lucide-react"
import { useCachedEvents, useCachedCommunities, useCachedMembersLeadership } from "@/lib/cache/data-cache"
import SpotlightCard from '../ui/spotlight-card';
import BorderGlow from '../ui/BorderGlow';
import ElectricBorder from "../shared/ElectricBorder"

gsap.registerPlugin(ScrollTrigger)

// ── Icon registry ──────────────────────────────────────────────────────────────
const ICON_MAP: Record<string, LucideIcon> = {
  MessageCircle, Code2, Cpu, Globe, Layers, Zap, Shield, BookOpen, Rocket, Users,
}
function getIcon(name: string): LucideIcon {
  return ICON_MAP[name] ?? MessageCircle
}

function formatDate(dateStr: string) {
  try {
    return new Date(dateStr).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
  } catch {
    return dateStr
  }
}

// ─── Events Preview ────────────────────────────────────────────────────────────
function EventsPreview() {
  const sectionRef = useRef<HTMLElement>(null)
  const cachedEvents = useCachedEvents()
  const [events, setEvents] = useState<{ _id: string; title: string; date: string; image?: string; images?: string[]; location?: string; time?: string }[]>(
    cachedEvents.upcoming?.events ?? []
  )
  const [loading, setLoading] = useState(!cachedEvents.upcoming)
  const [loadingId, setLoadingId] = useState<string | null>(null)

  // Read directly from the cache — DataCacheProvider fetches this on mount
  useEffect(() => {
    if (cachedEvents.upcoming) {
      setEvents(cachedEvents.upcoming.events.slice(0, 3))
      setLoading(false)
    }
  }, [cachedEvents.upcoming])

  useEffect(() => {
    if (loading) return
    const ctx = gsap.context(() => {
      gsap.fromTo(".ep-heading", { opacity: 0, y: 50 }, {
        opacity: 1, y: 0, duration: 0.8, ease: "power3.out",
        scrollTrigger: { trigger: ".ep-heading", start: "top 80%" },
      })
      gsap.fromTo(".ep-card", { opacity: 0, y: 40 }, {
        opacity: 1, y: 0, duration: 0.65, stagger: 0.12, ease: "power3.out",
        scrollTrigger: { trigger: sectionRef.current, start: "top 70%" },
      })
    }, sectionRef)
    return () => ctx.revert()
  }, [loading])

  return (
    <section ref={sectionRef} id="home-events" className="py-20 px-4">
      <div className="max-w-6xl mx-auto">
        {/* Heading */}
        <div className="ep-heading text-center mb-12">
          <h2 className="text-4xl md:text-5xl font-bold text-white">
            Our <span className="gradient-text">Events</span>
          </h2>
          <p className="mt-3 text-slate-100/85 max-w-xl mx-auto">
            Workshops, hackathons, and tech talks — stay ahead of the curve.
          </p>
        </div>

        {/* Cards */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="glass-card rounded-2xl h-56 animate-pulse" />
            ))}
          </div>
        ) : events.length === 0 ? (
          <div className="glass-card rounded-3xl p-8 md:p-10 relative overflow-hidden">
            {/* Top accent line */}
            <div
              className="absolute inset-x-0 top-0 h-px"
              style={{ background: "linear-gradient(90deg, transparent, rgba(125, 211, 252, 0.75), transparent)" }}
            />
            <div
              className="absolute inset-0 pointer-events-none"
              style={{ background: "radial-gradient(ellipse at 20% 50%, rgba(56, 189, 248, 0.12) 0%, transparent 60%)" }}
            />

            <div className="relative flex flex-col sm:flex-row items-center gap-6 sm:gap-10">
              {/* Icon */}
              <div
                className="shrink-0 flex items-center justify-center w-16 h-16 rounded-2xl"
                style={{
                  background: "linear-gradient(135deg, #ffffff 0%, #7dd3fc 55%, #38bdf8 100%)",
                  boxShadow: "0 8px 32px rgba(56, 189, 248, 0.3)",
                }}
              >
                <Trophy size={28} className="text-slate-950" />
              </div>

              {/* Text */}
              <div className="flex-1 text-center sm:text-left">
                <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest mb-2 text-sky-300">
                  <Calendar size={12} />
                  {cachedEvents.past?.total
                    ? `${cachedEvents.past.total}+ Events Hosted Last Tenure`
                    : "Events Hosted Last Tenure"}
                </div>
                <p className="text-slate-100/90 text-sm leading-relaxed max-w-lg">
                  Our previous tenure was packed with workshops, hackathons &amp; tech talks.
                  Explore everything we&apos;ve hosted.
                </p>
              </div>

              {/* CTA */}
              <Link
                href="/events"
                className="group shrink-0 inline-flex items-center gap-2.5 px-7 py-3 rounded-full text-sm font-bold text-slate-950 transition-all duration-300 hover:scale-105"
                style={{
                  background: "linear-gradient(135deg, #ffffff 0%, #7dd3fc 55%, #38bdf8 100%)",
                  boxShadow: "0 8px 28px rgba(56, 189, 248, 0.35)",
                }}
              >
                Explore All Events
                <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {events.map((ev) => {
              const imgs = ev.images?.length ? ev.images : ev.image ? [ev.image] : []
              const isRegClosed = ev.registrationCloseTime
                ? new Date(ev.registrationCloseTime) < new Date()
                : false
              return (
                <Link
                  href={`/events/${ev._id}`}
                  key={ev._id}
                  onClick={() => setLoadingId(ev._id)}
                  className="ep-card group hover:-translate-y-2 transition-transform duration-300 block h-full relative"
                >
                  <ElectricBorder
                    color="#7df9ff"
                    speed={1}
                    chaos={0.12}
                    className="h-full"
                    style={{ borderRadius: 16 }}
                  >
                    <div className="glass-card rounded-2xl overflow-hidden flex flex-col h-full relative">
                      {loadingId === ev._id && (
                        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
                          <Loader2 className="w-10 h-10 text-sky-300 animate-spin" />
                        </div>
                      )}
                      {imgs[0] ? (
                        <div className="relative h-120 w-full overflow-hidden shrink-0">
                          <Image
                            src={imgs[0]}
                            alt={ev.title}
                            fill
                            sizes="(max-width:768px) 100vw, 33vw "
                            className="object-cover group-hover:scale-105 transition-transform duration-500"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                        </div>
                      ) : (
                        <div className="h-40 flex items-center justify-center shrink-0" style={{ background: "linear-gradient(135deg, rgba(56, 189, 248, 0.18), rgba(52, 211, 153, 0.14))" }}>
                          <Calendar size={36} className="text-sky-300 opacity-85" />
                        </div>
                      )}
                      <div className="p-5 flex flex-col flex-1">
                        <h3 className="font-bold text-white text-base leading-snug mb-2 line-clamp-2">{ev.title}</h3>
                        <div className="space-y-1 text-xs text-slate-200/85 mt-auto">
                          {ev.date && (
                            <div className="flex items-center gap-1.5">
                              <Calendar size={11} className="text-sky-300" /> {formatDate(ev.date)}
                            </div>
                          )}
                          {ev.time && (
                            <div className="flex items-center gap-1.5">
                              <Clock size={11} className="text-sky-300" /> {ev.time}
                            </div>
                          )}
                          {ev.location && (
                            <div className="flex items-center gap-1.5">
                              <MapPin size={11} className="text-sky-300" /> {ev.location}
                            </div>
                          )}
                        </div>

                        <div className="mt-4 pt-4 border-t border-white/15 flex items-center justify-between">
                          <span
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-widest transition-colors ${isRegClosed
                              ? "bg-rose-500/20 text-rose-200 border border-rose-300/30 cursor-not-allowed"
                              : "bg-sky-300/15 text-sky-200 border border-sky-300/35 hover:bg-sky-300/25"
                              }`}
                          >
                            {isRegClosed ? "Registration Closed" : "Register Now"}
                          </span>
                          {!isRegClosed && (
                            <ArrowRight size={14} className="text-sky-300 opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-300" />
                          )}
                        </div>
                      </div>
                    </div>
                  </ElectricBorder>
                </Link>

              )
            })}
          </div>
        )}
      </div>
    </section>
  )
}

// ─── Members Preview ──────────────────────────────────────────────────────────
function MembersPreview() {
  const sectionRef = useRef<HTMLElement>(null)
  // Use the fast pre-fetched leadership slice (Core Leadership + isHead leads)
  const cachedMembers = useCachedMembersLeadership()

  const [members, setMembers] = useState(cachedMembers ?? [])
  const [loading, setLoading] = useState(!cachedMembers)

  // Read directly from the cache — DataCacheProvider fetches this on mount
  useEffect(() => {
    if (cachedMembers) {
      setMembers(cachedMembers)
      setLoading(false)
    }
  }, [cachedMembers])

  useEffect(() => {
    if (loading || !members.length) return
    const ctx = gsap.context(() => {
      gsap.fromTo(".mp-heading", { opacity: 0, y: 50 }, {
        opacity: 1, y: 0, duration: 0.8, ease: "power3.out",
        scrollTrigger: { trigger: ".mp-heading", start: "top 80%" },
      })
      gsap.fromTo(".mp-card", { opacity: 0, y: 40, scale: 0.95 }, {
        opacity: 1, y: 0, scale: 1, duration: 0.55, stagger: 0.07, ease: "back.out(1.5)",
        scrollTrigger: { trigger: sectionRef.current, start: "top 70%" },
      })
    }, sectionRef)
    return () => ctx.revert()
  }, [loading, members])

  return (
    <section ref={sectionRef} id="home-members" className="py-20 px-4">
      <div className="max-w-6xl mx-auto">
        {/* Heading */}
        <div className="mp-heading text-center mb-12">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest mb-3 text-sky-300">
            <Users size={13} />
            The Team
          </div>
          <h2 className="text-4xl md:text-5xl font-bold text-white">
            Meet the <span className="gradient-text">Members</span>
          </h2>
          <p className="mt-3 text-slate-100/85 max-w-xl mx-auto">
            Talented developers, designers, and innovators driving CoDE Club forward.
          </p>
          <div className="mt-6">
            <Link
              href="/members"
              className="group inline-flex items-center gap-2 px-6 py-2.5 rounded-full text-sm font-bold border border-sky-200/35 bg-white/10 text-white backdrop-blur-md transition-all duration-300 hover:bg-white/20 hover:border-sky-200/60 hover:scale-105"
            >
              See All Members <ArrowRight size={15} className="group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>
        </div>

        {/* Cards */}
        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="glass-card rounded-2xl h-52 animate-pulse" />
            ))}
          </div>
        ) : members.length === 0 ? (
          <div className="glass-card rounded-2xl p-10 text-center text-slate-200/85">No members found.</div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {members.map((m) => (
              <SpotlightCard key={m._id} className="custom-spotlight-card mp-card glass-card rounded-2xl p-5 flex flex-col items-center text-center group hover:-translate-y-2 transition-transform duration-300" spotlightColor="rgba(125, 211, 252, 0.25)">
                <div
                  className="relative w-16 h-16 rounded-full overflow-hidden mb-3 border-2 group-hover:scale-110 transition-transform duration-300"
                  style={{ borderColor: m.isHead ? "#38bdf8" : "rgba(186, 230, 253, 0.45)" }}
                >
                  {m.image ? (
                    <Image src={m.image} alt={m.name} fill sizes="64px" className="object-cover" />
                  ) : (
                    <div
                      className="w-full h-full flex items-center justify-center text-xl font-bold text-white"
                      style={{ background: "linear-gradient(135deg, rgba(56, 189, 248, 0.35), rgba(52, 211, 153, 0.25))" }}
                    >
                      {m.name[0]}
                    </div>
                  )}
                </div>
                {m.isHead && (
                  <span className="text-[10px] font-bold uppercase tracking-widest text-sky-300 mb-1">Head</span>
                )}
                {m.isCoreLeader && (
                  <span className="text-[10px] font-bold uppercase tracking-widest text-sky-300 mb-1">{m.role}</span>
                )}
                <p className="text-sm font-bold text-white leading-snug">{m.name}</p>
                <p className="text-xs text-slate-200/85 mt-0.5">{m.role}</p>
                <p className="text-[11px] text-sky-100/70 mt-0.5">{m.department}</p>
              </SpotlightCard>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}

// ─── Communities Preview ───────────────────────────────────────────────────────
function WhatsAppIcon({ size = 14 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
    </svg>
  )
}

function CommunitiesPreview() {
  const sectionRef = useRef<HTMLElement>(null)
  const cachedCommunities = useCachedCommunities()
  const [communities, setCommunities] = useState<{ _id: string; id: string; name: string; description: string; color: string; members: string; iconName: string; whatsappLink: string; isMain: boolean }[]>(
    cachedCommunities ?? []
  )
  const [loading, setLoading] = useState(!cachedCommunities)

  // Read directly from the cache — DataCacheProvider fetches this on mount
  useEffect(() => {
    if (cachedCommunities) {
      setCommunities(cachedCommunities.slice(0, 6))
      setLoading(false)
    }
  }, [cachedCommunities])

  useEffect(() => {
    if (loading) return
    const ctx = gsap.context(() => {
      gsap.fromTo(".cp-heading", { opacity: 0, y: 50 }, {
        opacity: 1, y: 0, duration: 0.8, ease: "power3.out",
        scrollTrigger: { trigger: ".cp-heading", start: "top 80%" },
      })
      gsap.fromTo(".cp-card", { opacity: 0, y: 40 }, {
        opacity: 1, y: 0, duration: 0.6, stagger: 0.09, ease: "power3.out",
        scrollTrigger: { trigger: sectionRef.current, start: "top 70%" },
      })
    }, sectionRef)
    return () => ctx.revert()
  }, [loading])

  return (
    <section ref={sectionRef} id="home-communities" className="py-20 px-4">
      <div className="max-w-6xl mx-auto">
        {/* Heading */}
        <div className="cp-heading text-center mb-12">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest mb-3 text-emerald-300">
            <WhatsAppIcon size={13} />
            WhatsApp Groups
          </div>
          <h2 className="text-4xl md:text-5xl font-bold text-white">
            Our <span className="gradient-text">Communities</span>
          </h2>
          <p className="mt-3 text-slate-100/85 max-w-xl mx-auto">
            Pick your niche and join the conversation with like-minded developers.
          </p>
          <div className="mt-6">
            <Link
              href="/communities"
              className="group inline-flex items-center gap-2 px-6 py-2.5 rounded-full text-sm font-bold border border-emerald-300/40 bg-emerald-400/12 text-emerald-200 backdrop-blur-md transition-all duration-300 hover:bg-emerald-400/20 hover:border-emerald-300/65 hover:scale-105"
            >
              Explore All <ArrowRight size={15} className="group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>
        </div>

        {/* Cards */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
            {[...Array(6)].map((_, i) => <div key={i} className="glass-card rounded-2xl h-36 animate-pulse" />)}
          </div>
        ) : communities.length === 0 ? (
          <div className="glass-card rounded-2xl p-10 text-center text-slate-200/85">No communities yet.</div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-2 gap-5">
            {communities.slice(0, 6).map((c) => {
              const Icon = getIcon(c.iconName)
              return (
                <BorderGlow
                  key={c._id || c.id}
                  edgeSensitivity={30}
                  glowColor="198 90 72"
                  backgroundColor="rgba(10, 18, 36, 0.72)"
                  borderRadius={28}
                  glowRadius={50}
                  glowIntensity={1}
                  coneSpread={25}
                  animated={false}
                  colors={['#7dd3fc', '#38bdf8', '#34d399']}
                >
                  <a
                    href={c.whatsappLink || "#"}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="cp-card glass-card rounded-2xl p-5 flex items-start gap-4 group hover:-translate-y-1.5 transition-transform duration-300 cursor-pointer"
                    style={{ border: `1px solid ${c.color}38` }}
                  >
                    <div
                      className="size-11 rounded-xl flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform duration-300"
                      style={{ background: `linear-gradient(135deg,${c.color}35,${c.color}15)`, border: `1px solid ${c.color}40` }}
                    >
                      <Icon size={20} style={{ color: c.color }} />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-bold text-white text-sm mb-0.5 truncate">{c.name}</h3>
                      <p className="text-xs text-slate-200/85 line-clamp-2 leading-relaxed">{c.description}</p>
                      <div className="flex items-center gap-1 mt-2 text-[11px] font-semibold text-emerald-300">
                        <WhatsAppIcon size={11} />
                        {c.members} members
                      </div>
                    </div>
                  </a>
                </BorderGlow>
              )
            })}
          </div>
        )}
      </div>
    </section>
  )
}

// ─── Main Export ──────────────────────────────────────────────────────────────
export function HomePreview() {
  return (
    <>
      <EventsPreview />
      <MembersPreview />
      <CommunitiesPreview />
    </>
  )
}
