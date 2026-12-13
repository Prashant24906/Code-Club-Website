"use client"

import { useRef, useEffect } from "react"
import { gsap } from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"
import { Target, Lightbulb, Heart, Trophy, Check } from "lucide-react"

gsap.registerPlugin(ScrollTrigger)

export function About() {
  const sectionRef = useRef<HTMLElement>(null)
  const headingRef = useRef<HTMLDivElement>(null)
  const cardsRef = useRef<HTMLDivElement>(null)
  const whyRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(headingRef.current, { opacity: 0, y: 50 }, {
        opacity: 1, y: 0, duration: 0.8, ease: "power3.out",
        scrollTrigger: { trigger: headingRef.current, start: "top 80%" },
      })
      gsap.fromTo(Array.from(cardsRef.current?.children ?? []), { opacity: 0, y: 50 }, {
        opacity: 1, y: 0, duration: 0.8, stagger: 0.1, ease: "power3.out",
        scrollTrigger: { trigger: cardsRef.current, start: "top 80%" },
      })
      gsap.fromTo(whyRef.current, { opacity: 0, y: 50 }, {
        opacity: 1, y: 0, duration: 0.8, ease: "power3.out", delay: 0.5,
        scrollTrigger: { trigger: whyRef.current, start: "top 80%" },
      })
    }, sectionRef)
    return () => ctx.revert()
  }, [])

  const features = [
    { icon: Target, title: "Our Mission", description: "Empowering students to become skilled developers and innovators in the tech industry." },
    { icon: Lightbulb, title: "Innovation First", description: "Fostering creativity and out-of-the-box thinking in every project we undertake." },
    { icon: Heart, title: "Community Driven", description: "Building lasting friendships and professional networks through shared passion for coding." },
    { icon: Trophy, title: "Excellence", description: "Striving for the highest standards in code quality, design, and project execution." },
  ]

  return (
    <section id="about" ref={sectionRef} className="py-20 px-4">
      <div className="max-w-6xl mx-auto">
        <div ref={headingRef} className="text-center mb-16">
          <h2 className="text-4xl md:text-5xl font-bold mb-6 text-white">
            About <span className="gradient-text">Code Club</span>
          </h2>
          <p className="text-xl text-slate-100/90 max-w-3xl mx-auto text-pretty">
            We are a passionate community of students dedicated to learning, building, and sharing knowledge in the world of technology and programming.
          </p>
        </div>

        <div ref={cardsRef} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((feature) => (
            <div
              key={feature.title}
              className="glass-card relative overflow-hidden rounded-2xl p-6 text-center group cursor-pointer hover:scale-[1.03] hover:-translate-y-1.5 hover:border-sky-200/40 transition-all duration-300"
            >
              <div
                className="pointer-events-none absolute inset-x-0 top-0 h-px"
                style={{ background: "linear-gradient(90deg, transparent, rgba(125, 211, 252, 0.7), transparent)" }}
              />
              <div className="mb-4 relative">
                <div
                  className="w-16 h-16 mx-auto rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform duration-300"
                  style={{
                    background: "linear-gradient(135deg, #ffffff 0%, #7dd3fc 55%, #38bdf8 100%)",
                    boxShadow: "0 8px 28px rgba(56, 189, 248, 0.35)",
                  }}
                >
                  <feature.icon className="h-8 w-8 text-slate-950" />
                </div>
              </div>
              <h3 className="text-xl font-semibold mb-3 text-white">{feature.title}</h3>
              <p className="text-slate-200/85 text-sm leading-relaxed">{feature.description}</p>
            </div>
          ))}
        </div>

        <div ref={whyRef} className="mt-16 glass-card relative overflow-hidden rounded-3xl p-8 md:p-12">
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-px"
            style={{ background: "linear-gradient(90deg, transparent, rgba(125, 211, 252, 0.75), rgba(52, 211, 153, 0.55), transparent)" }}
          />
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
            <div>
              <h3 className="text-3xl font-bold mb-6 text-white">Why Join Code Club?</h3>
              <div className="space-y-4">
                {[
                  "Learn cutting-edge technologies and programming languages",
                  "Work on real-world projects that make an impact",
                  "Network with like-minded students and industry professionals",
                  "Participate in hackathons and coding competitions",
                  "Access to exclusive workshops and tech talks",
                  "Build an impressive portfolio for your career",
                ].map((benefit, index) => (
                  <div key={index} className="flex items-center space-x-3">
                    <Check className="h-4 w-4 shrink-0 text-sky-300" />
                    <span className="text-slate-100/90">{benefit}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="relative">
              <div
                className="rounded-2xl p-8 float border border-sky-200/25 bg-white/[0.06] backdrop-blur-xl"
                style={{ boxShadow: "0 20px 50px rgba(2, 6, 23, 0.45), 0 0 40px rgba(56, 189, 248, 0.18)" }}
              >
                <div className="flex flex-col justify-center items-center gap-4">
                  <div
                    className="w-[180px] h-[180px] rounded-3xl border border-sky-200/30 bg-sky-400/10 flex items-center justify-center"
                    style={{ boxShadow: "0 0 36px rgba(56, 189, 248, 0.25)" }}
                  >
                    <img src="/codeclub1.png" alt="Code Club" style={{ width: "140px", height: "140px", objectFit: "contain" }} className="mx-auto" />
                  </div>
                  <div className="text-2xl font-bold text-white">CoDE Club</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
