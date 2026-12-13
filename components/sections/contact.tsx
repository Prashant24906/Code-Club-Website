"use client"

import { useRef, useState, useEffect } from "react"
import { gsap } from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"
import { Button } from "@/components/ui/button"
import { Linkedin, Instagram, Send, CheckCircle2 } from "lucide-react"
import { toast } from "sonner"
import { useFirebase } from "@/lib/firebase/provider"
import { submitContactMessage } from "@/lib/firebase/firestore-service"

gsap.registerPlugin(ScrollTrigger)

const initialFormData = { firstName: "", lastName: "", email: "", subject: "", message: "" }

export function Contact() {
  const sectionRef = useRef<HTMLElement>(null)
  const { user, profile, signInWithGoogle } = useFirebase()
  const [isLoading, setIsLoading] = useState(false)
  const [isSubmitted, setIsSubmitted] = useState(false)
  const [formData, setFormData] = useState(initialFormData)

  useEffect(() => {
    if (user || profile) {
      const full = (profile?.fullName || user?.displayName || "").trim()
      const parts = full.split(/\s+/)
      const first = parts[0] || ""
      const last = parts.slice(1).join(" ") || ""
      setFormData((prev) => ({
        ...prev,
        firstName: prev.firstName || first,
        lastName: prev.lastName || last,
        email: prev.email || profile?.email || user?.email || "",
      }))
    }
  }, [user, profile])

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(".contact-heading", { opacity: 0, y: 50 }, {
        opacity: 1, y: 0, duration: 0.8, ease: "power3.out",
        scrollTrigger: { trigger: ".contact-heading", start: "top 80%" },
      })
      gsap.fromTo(".contact-form", { opacity: 0, x: -50 }, {
        opacity: 1, x: 0, duration: 0.8, ease: "power3.out", delay: 0.2,
        scrollTrigger: { trigger: ".contact-form", start: "top 80%" },
      })
      gsap.fromTo(".contact-footer", { opacity: 0, y: 50 }, {
        opacity: 1, y: 0, duration: 0.8, ease: "power3.out", delay: 0.8,
        scrollTrigger: { trigger: ".contact-footer", start: "top 90%" },
      })
    }, sectionRef)
    return () => ctx.revert()
  }, [])

  const socialLinks = [
    { icon: Linkedin, href: "https://www.linkedin.com/company/codeclubaiml/", label: "LinkedIn", color: "hover:text-blue-500" },
    { icon: Instagram, href: "https://www.instagram.com/codeclub_pesmcoe?utm_source=ig_web_button_share_sheet&igsh=ZDNlZDc0MzIxNw==", label: "Instagram", color: "hover:text-pink-400" },
  ]

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setIsLoading(true)
    try {
      let activeUser = user
      if (!activeUser) {
        activeUser = await signInWithGoogle()
      }
      if (!activeUser) {
        toast.error("Please sign in with Google to send a message.")
        return
      }
      await submitContactMessage({
        firstName: formData.firstName,
        lastName: formData.lastName,
        email: formData.email || activeUser.email || "",
        subject: formData.subject,
        message: formData.message,
      })
      toast.success("Message sent successfully!")
      setFormData(initialFormData)
      setIsSubmitted(true)
    } catch (error) {
      console.error("Form submission error:", error)
      const msg = error instanceof Error ? error.message : "Failed to send message. Please try again."
      toast.error(msg)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <section id="contact" ref={sectionRef} className="py-20 px-4">
      <div className="max-w-6xl mx-auto">
        <div className="grid grid-cols-1 gap-12">
          <div className="contact-form">
            <div className="glass-card rounded-2xl p-8">
              {isSubmitted ? (
                <div className="py-8 text-center">
                  <div className="inline-flex items-center justify-center h-14 w-14 rounded-full bg-emerald-500/15 text-emerald-400 mb-5">
                    <CheckCircle2 className="h-7 w-7" />
                  </div>
                  <h3 className="text-2xl font-bold mb-2">We received your message</h3>
                  <p className="text-muted-foreground mb-6">Thank you for contacting us. We will get back to you soon.</p>
                  <Button type="button" onClick={() => setIsSubmitted(false)} className="w-full md:w-auto px-6 py-3 text-slate-950 font-bold" style={{ background: "linear-gradient(135deg, #ffffff 0%, #7dd3fc 55%, #38bdf8 100%)" }}>
                    Submit Another Response
                  </Button>
                </div>
              ) : (
                <>
                  <h3 className="text-2xl font-bold mb-2">Send us a Message</h3>
                  {!user && (
                    <p className="text-xs text-sky-200/80 mb-5">
                      You will be asked to confirm with Google Sign-In when submitting so admins can reply reliably.
                    </p>
                  )}
                  <form className="space-y-6" onSubmit={handleSubmit}>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <input type="text" name="firstName" placeholder="First Name" value={formData.firstName} onChange={handleChange} required className="glass rounded-lg px-4 py-3 text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-accent-blue transition-all" />
                      <input type="text" name="lastName" placeholder="Last Name" value={formData.lastName} onChange={handleChange} required className="glass rounded-lg px-4 py-3 text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-accent-blue transition-all" />
                    </div>
                    <input type="email" name="email" placeholder="Email Address" value={formData.email} onChange={handleChange} required className="w-full glass rounded-lg px-4 py-3 text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-accent-blue transition-all" />
                    <input type="text" name="subject" placeholder="Subject" value={formData.subject} onChange={handleChange} required className="w-full glass rounded-lg px-4 py-3 text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-accent-blue transition-all" />
                    <textarea name="message" placeholder="Your Message" rows={5} value={formData.message} onChange={handleChange} required className="w-full glass rounded-lg px-4 py-3 text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-accent-blue transition-all resize-none" />
                    <Button type="submit" disabled={isLoading} className="w-full py-3 text-slate-950 font-bold hover:scale-[1.02] transition-transform" style={{ background: "linear-gradient(135deg, #ffffff 0%, #7dd3fc 55%, #38bdf8 100%)" }}>
                      <Send className="h-4 w-4 mr-2" />
                      {isLoading ? "Sending..." : "Send Message"}
                    </Button>
                  </form>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="contact-footer mt-12 glass-card rounded-2xl p-8">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div>
              <h3 className="text-2xl font-bold mb-2">Stay Connected</h3>
              <p className="text-muted-foreground">Follow us for updates, events, and highlights.</p>
            </div>
            <div className="flex items-center gap-3">
              {socialLinks.map((social) => (
                <a key={social.label} href={social.href} target="_blank" rel="noopener noreferrer" aria-label={social.label} className={`inline-flex items-center justify-center h-11 w-11 rounded-full glass hover:bg-white/10 transition-all hover:-translate-y-0.5 hover:scale-[1.08] ${social.color}`}>
                  <social.icon className="h-5 w-5" />
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
