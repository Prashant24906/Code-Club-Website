"use client"

import gsap from "gsap"
import { useGSAP } from "@gsap/react"
import { ScrollTrigger } from "gsap/ScrollTrigger"
import { useEffect, useRef, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { Code, Users, Zap, Sparkles, ArrowRight } from "lucide-react"
import { getSiteSettings } from "@/lib/firebase/firestore-service"

gsap.registerPlugin(ScrollTrigger)

// ─── 3D Tilt Showcase Card ───────────────────────────────────────────────────

interface PanelPreviewProps {
  children: React.ReactNode
}

function PanelPreview({ children }: PanelPreviewProps) {
  const [isHovering, setIsHovering] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)

  const handleMouseMove = ({ clientX, clientY, currentTarget }: React.MouseEvent<HTMLDivElement>) => {
    const rect = currentTarget.getBoundingClientRect()
    const xOffset = clientX - (rect.left + rect.width / 2)
    const yOffset = clientY - (rect.top + rect.height / 2)

    if (isHovering && containerRef.current && contentRef.current) {
      gsap.to(containerRef.current, {
        x: xOffset * 0.1,
        y: yOffset * 0.1,
        rotationY: xOffset / 16,
        rotationX: -yOffset / 16,
        transformPerspective: 800,
        duration: 0.6,
        ease: "power2.out",
      })
      gsap.to(contentRef.current, {
        x: -xOffset * 0.05,
        y: -yOffset * 0.05,
        duration: 0.6,
        ease: "power2.out",
      })
    }
  }

  useEffect(() => {
    if (!isHovering && containerRef.current && contentRef.current) {
      gsap.to(containerRef.current, { x: 0, y: 0, rotationY: 0, rotationX: 0, duration: 0.7, ease: "power2.out" })
      gsap.to(contentRef.current, { x: 0, y: 0, duration: 0.7, ease: "power2.out" })
    }
  }, [isHovering])

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setIsHovering(true)}
      onMouseLeave={() => setIsHovering(false)}
      className="relative w-full"
      style={{ perspective: "800px" }}
    >
      <div ref={contentRef} style={{ transformStyle: "preserve-3d" }}>
        {children}
      </div>
    </div>
  )
}

// ─── Bright Celestial Pillar Slides ──────────────────────────────────────────

const slides = [
  {
    index: "01",
    accent: "#38bdf8",
    secondary: "#7dd3fc",
    glow: "rgba(56, 189, 248, 0.32)",
    icon: Code,
    title: "Code",
    sub: "Build the Future",
    desc: "Ship full-stack web apps, explore modern architectures, and sharpen your craft with peer code reviews.",
  },
  {
    index: "02",
    accent: "#34d399",
    secondary: "#6ee7b7",
    glow: "rgba(52, 211, 153, 0.32)",
    icon: Users,
    title: "Collaborate",
    sub: "Build Together",
    desc: "Team up across AI/ML, Web, App Dev, and Cybersecurity squads to turn ambitious ideas into shipped products.",
  },
  {
    index: "03",
    accent: "#60a5fa",
    secondary: "#93c5fd",
    glow: "rgba(96, 165, 250, 0.32)",
    icon: Zap,
    title: "Innovate",
    sub: "Push the Limits",
    desc: "Compete in campus hackathons, build open-source tools, and experiment with cutting-edge developer tech.",
  },
  {
    index: "04",
    accent: "#a78bfa",
    secondary: "#c4b5fd",
    glow: "rgba(167, 139, 250, 0.32)",
    icon: Sparkles,
    title: "Grow",
    sub: "Level Up Daily",
    desc: "Master data structures, algorithms, and system design through hands-on workshops and senior mentorship.",
  },
]

// ─── Hero ─────────────────────────────────────────────────────────────────────

export function Hero() {
  const [currentIndex, setCurrentIndex] = useState(0)
  const [loading, setLoading] = useState(true)
  const [registeredUsersCount, setRegisteredUsersCount] = useState(0)

  const heroFrameRef = useRef<HTMLDivElement>(null)
  const cardBodyRef = useRef<HTMLDivElement>(null)

  const handleJoinNow = () => {
    const el = document.getElementById("home-events")
    el?.scrollIntoView({ behavior: "smooth" })
  }

  // Brief intro transition gate
  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 1500)
    return () => clearTimeout(t)
  }, [])

  // Fetch the manually-set display count from settings
  useEffect(() => {
    getSiteSettings()
      .then((data) => {
        if (typeof data.registeredUsersDisplayCount === "number" && data.registeredUsersDisplayCount > 0) {
          setRegisteredUsersCount(data.registeredUsersDisplayCount)
        }
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    document.body.style.overflow = loading ? "hidden" : ""
    return () => {
      document.body.style.overflow = ""
    }
  }, [loading])

  const handleCycleSlide = () => {
    setCurrentIndex((prev) => (prev + 1) % slides.length)
  }

  const current = slides[currentIndex]
  const next = slides[(currentIndex + 1) % slides.length]
  const CurrentIcon = current.icon

  // Smooth card content transition on slide switch
  useGSAP(
    () => {
      if (cardBodyRef.current) {
        gsap.fromTo(
          cardBodyRef.current,
          { opacity: 0.35, y: 8 },
          { opacity: 1, y: 0, duration: 0.4, ease: "power2.out" }
        )
      }
    },
    { dependencies: [currentIndex] }
  )

  // Subtle parallax depth on scroll without obscuring the video background
  useGSAP(() => {
    if (!heroFrameRef.current) return
    gsap.fromTo(
      heroFrameRef.current,
      { y: 0, opacity: 1 },
      {
        y: -24,
        opacity: 0.94,
        ease: "none",
        scrollTrigger: {
          trigger: heroFrameRef.current,
          start: "top top",
          end: "bottom top",
          scrub: true,
        },
      }
    )
  })

  return (
    <section className="relative min-h-dvh w-full overflow-hidden flex items-center">
      {/* ── Bright Loading Overlay ─────────────────────────────────────── */}
      {loading && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#02040a]">
          <div className="flex flex-col items-center gap-5">
            <div
              className="relative flex size-16 items-center justify-center rounded-2xl border border-sky-300/35 bg-sky-400/10 backdrop-blur-md"
              style={{ boxShadow: "0 0 36px rgba(56, 189, 248, 0.35)" }}
            >
              <Image src="/codeclub1.png" alt="CoDE Club" width={42} height={42} className="object-contain" />
            </div>
            <div className="w-44 h-[2px] overflow-hidden rounded-full bg-white/15">
              <div
                className="h-full w-1/2 rounded-full bg-gradient-to-r from-sky-400 via-cyan-200 to-emerald-300"
                style={{ animation: "heroSweepLine 1.1s ease-in-out infinite" }}
              />
            </div>
            <p className="text-xs tracking-[0.26em] uppercase font-bold text-sky-200">
              Initializing CoDE Club
            </p>
          </div>
        </div>
      )}

      {/* ── Hero Content (sits cleanly over the untouched video background) ── */}
      <div
        ref={heroFrameRef}
        id="hero-frame"
        className="relative z-20 w-full max-w-7xl mx-auto px-6 sm:px-10 pt-28 pb-16 sm:pt-32 sm:pb-20"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* ── Left Column: Bright Editorial Headline & Primary CTA ─────── */}
          <div className="lg:col-span-7 flex flex-col items-start">
            <p className="text-xs sm:text-sm font-semibold tracking-wide text-sky-200 mb-4">
              PES Modern College of Engineering <span className="mx-2 text-sky-300/50" aria-hidden="true">·</span> Student Tech Community
            </p>

            <h1
              className="font-extrabold tracking-tight text-white leading-[1.06] text-balance max-w-2xl drop-shadow-[0_2px_24px_rgba(2,6,23,0.75)]"
              style={{ fontSize: "clamp(2.65rem, 5.2vw, 4.65rem)" }}
            >
              Build the Future with{" "}
              <span
                className="transition-colors duration-500"
                style={{
                  backgroundImage: `linear-gradient(135deg, #ffffff 0%, ${current.secondary} 45%, ${current.accent} 100%)`,
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                  filter: `drop-shadow(0 0 28px ${current.glow})`,
                }}
              >
                CoDE Club
              </span>
            </h1>

            <p className="mt-5 text-base sm:text-lg text-slate-100/95 max-w-xl leading-relaxed drop-shadow-[0_1px_12px_rgba(2,6,23,0.8)]">
              A club for the students, by the students, to the students.{" "}
              <span className="font-semibold" style={{ color: current.secondary }}>
                {current.sub}
              </span>{" "}
              through hands-on workshops, hackathons, and collaborative engineering.
            </p>

            {/* Bright high-contrast CTAs */}
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                onClick={handleJoinNow}
                className="inline-flex items-center gap-2.5 rounded-full px-7 py-3.5 text-sm font-bold text-slate-950 transition-all duration-200 hover:scale-[1.03] active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer"
                style={{
                  background: `linear-gradient(135deg, #ffffff 0%, ${current.secondary} 55%, ${current.accent} 100%)`,
                  boxShadow: `0 8px 32px ${current.glow}`,
                }}
              >
                Explore Events
                <ArrowRight size={16} />
              </button>

              <Link
                href="/communities"
                className="inline-flex items-center gap-2 rounded-full border border-sky-200/35 bg-white/12 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur-md transition-all duration-200 hover:bg-white/20 hover:border-sky-200/60 whitespace-nowrap shrink-0"
              >
                Join Communities
              </Link>
            </div>

            {registeredUsersCount > 0 && (
              <p className="mt-5 text-xs font-medium text-sky-100/90 tabular-nums">
                <span className="font-bold text-white">{registeredUsersCount}+</span>{" "}
                students already registered across campus
              </p>
            )}
          </div>

          {/* ── Right Column: Luminous 3D-Tilt CoDE Showcase Card ─────────── */}
          <div className="lg:col-span-5 flex flex-col items-center lg:items-end">
            <div className="w-full max-w-md">
              <PanelPreview>
                <button
                  type="button"
                  onClick={handleCycleSlide}
                  className="group relative w-full text-left rounded-2xl border border-sky-200/25 bg-slate-900/45 p-6 sm:p-8 backdrop-blur-xl transition-all duration-300 hover:border-sky-200/50 cursor-pointer overflow-hidden"
                  style={{
                    boxShadow: `0 20px 60px rgba(2, 6, 23, 0.55), 0 0 45px ${current.glow}, inset 0 1px 0 rgba(255, 255, 255, 0.22)`,
                  }}
                >
                  {/* Top-edge bright sheen echoing the video's luminous beam */}
                  <div
                    className="pointer-events-none absolute inset-x-0 top-0 h-px"
                    style={{ background: `linear-gradient(90deg, transparent, ${current.secondary}, transparent)` }}
                  />
                  <div
                    className="pointer-events-none absolute -top-24 -right-24 size-56 rounded-full blur-3xl opacity-55 transition-colors duration-500"
                    style={{ background: current.glow }}
                  />

                  {/* Top metadata line */}
                  <div className="relative flex items-center justify-between pb-5 border-b border-white/15">
                    <span className="font-mono text-xs font-semibold text-sky-200 tabular-nums">
                      {current.index} / 04
                    </span>
                    <span className="text-xs font-semibold text-slate-200 group-hover:text-white transition-colors">
                      Next: {next.title} →
                    </span>
                  </div>

                  {/* Emblem + active pillar */}
                  <div ref={cardBodyRef} className="relative pt-7 pb-2 flex flex-col gap-5">
                    <div className="flex items-center gap-4">
                      <div
                        className="relative size-16 sm:size-20 shrink-0 rounded-xl border border-sky-200/35 bg-white/10 flex items-center justify-center overflow-hidden"
                        style={{ boxShadow: `0 0 32px ${current.glow}` }}
                      >
                        <Image
                          src="/codeclub1.png"
                          alt="CoDE Club Emblem"
                          fill
                          sizes="80px"
                          className="object-contain p-2.5"
                        />
                      </div>

                      <div>
                        <div className="flex items-center gap-2">
                          <CurrentIcon size={15} style={{ color: current.secondary }} />
                          <span className="text-xs font-semibold text-sky-100/90">
                            {current.sub}
                          </span>
                        </div>
                        <h2
                          className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight"
                          style={{ color: current.secondary }}
                        >
                          {current.index}. {current.title}
                        </h2>
                      </div>
                    </div>

                    <p className="text-sm text-slate-100/90 leading-relaxed min-h-[3rem]">
                      {current.desc}
                    </p>
                  </div>
                </button>
              </PanelPreview>
            </div>
          </div>
        </div>
      </div>

      {/* ── Keyframes ────────────────────────────────────────────────────── */}
      <style>{`
        @keyframes heroSweepLine {
          0% { transform: translateX(-120%); }
          100% { transform: translateX(240%); }
        }
      `}</style>
    </section>
  )
}

export default Hero
