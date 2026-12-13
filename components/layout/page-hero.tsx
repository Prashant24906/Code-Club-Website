"use client"

import { useEffect, useState } from "react"

const ACCENT_CYCLE = ["#7dd3fc", "#38bdf8", "#34d399", "#a5b4fc"]

interface PageHeroProps {
  title: string
  highlight: string
  subtitle?: string
  badge?: string
}

export function PageHero({ title, highlight, subtitle, badge }: PageHeroProps) {
  const [accentIndex, setAccentIndex] = useState(0)

  useEffect(() => {
    const id = setInterval(() => setAccentIndex((i) => (i + 1) % ACCENT_CYCLE.length), 4000)
    return () => clearInterval(id)
  }, [])

  const accent = ACCENT_CYCLE[accentIndex]

  return (
    <div className="relative w-full overflow-hidden pt-16" style={{ minHeight: "230px" }}>
      {/* Soft luminous radial accent over the transparent video background */}
      <div
        className="pointer-events-none absolute inset-0 transition-all duration-[1500ms]"
        style={{
          background: `
            radial-gradient(ellipse 60% 70% at 25% 45%, ${accent}16, transparent),
            radial-gradient(ellipse 45% 55% at 80% 35%, ${accent}12, transparent)
          `,
        }}
      />

      {/* Content */}
      <div
        className="relative z-10 flex flex-col items-center justify-center px-4 py-16 text-center"
        style={{ minHeight: "230px" }}
      >
        {badge && (
          <p
            className="text-xs font-bold uppercase tracking-[0.22em] mb-4"
            style={{ color: accent }}
          >
            {badge}
          </p>
        )}

        <h1 className="text-4xl md:text-6xl font-black uppercase leading-tight text-white mb-4">
          {title}{" "}
          <span
            className="transition-colors duration-[1500ms]"
            style={{ color: accent, textShadow: `0 0 36px ${accent}66` }}
          >
            {highlight}
          </span>
        </h1>

        {subtitle && (
          <p className="text-base md:text-lg text-slate-100/85 max-w-2xl font-medium leading-relaxed">
            {subtitle}
          </p>
        )}

        <div
          className="mt-6 h-px w-28 rounded-full transition-all duration-[1500ms]"
          style={{ background: `linear-gradient(to right, transparent, ${accent}, transparent)` }}
        />
      </div>
    </div>
  )
}

