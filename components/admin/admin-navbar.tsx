"use client"

import { useState, useEffect, useRef } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { gsap } from "gsap"
import { Button } from "@/components/ui/button"
import { Code2, Menu, X } from "lucide-react"

export function AdminNavbar() {
  const [isOpen, setIsOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const pathname = usePathname()
  const navRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 50)
    window.addEventListener("scroll", handleScroll)
    return () => window.removeEventListener("scroll", handleScroll)
  }, [])

  useEffect(() => {
    if (navRef.current) {
      gsap.fromTo(navRef.current, { y: -100, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, ease: "power3.out" })
    }
  }, [])

  const navItems = [
    { name: "Dashboard", href: "/admin" },
    { name: "Members", href: "/admin/members" },
    { name: "Events", href: "/admin/events" },
    { name: "Quizzes", href: "/admin/quizzes" },
    { name: "Communities", href: "/admin/communities" },
    { name: "Users", href: "/admin/users" },
  ]

  const isActive = (href: string) => {
    if (href === "/admin") return pathname === "/admin"
    return pathname?.startsWith(href)
  }

  return (
    <nav
      ref={navRef}
      className={`fixed top-4 z-50 transition-all duration-500 ${
        scrolled
          ? "left-10 right-10 md:left-32 md:right-32 bg-slate-900/90 backdrop-blur-xl rounded-xl px-6 py-3 border border-sky-200/20 shadow-lg shadow-black/40"
          : "left-8 right-8 md:left-24 md:right-24 bg-slate-900/80 backdrop-blur-xl rounded-xl px-6 py-3 border border-sky-200/20 shadow-lg shadow-black/40"
      }`}
    >
      <div className="flex items-center justify-between">
        <Link href="/admin" className="flex items-center space-x-2" aria-label="Admin home">
          <Code2 className="h-6 w-6 text-cyan-400" />
          <span className="text-lg font-bold gradient-text">Admin</span>
        </Link>

        <div className="hidden md:flex items-center space-x-5">
          {navItems.map((item) => (
            <Link
              key={item.name}
              href={item.href}
              className={`text-sm font-medium transition-colors duration-200 hover:scale-105 transform ${
                isActive(item.href) ? "text-foreground" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {item.name}
            </Link>
          ))}
        </div>

        <div className="hidden md:flex items-center space-x-3">
          <Link href="/" aria-label="Back to site">
            <Button variant="outline" size="sm" className="border-cyan-500/50 text-cyan-400 hover:bg-cyan-500/10 bg-transparent">
              Back to Site
            </Button>
          </Link>
        </div>

        <Button variant="ghost" size="sm" className="md:hidden" onClick={() => setIsOpen(!isOpen)} aria-label="Menu">
          {isOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </Button>
      </div>

      {isOpen && (
        <div className="md:hidden mt-4 pt-4 border-t border-border">
          {navItems.map((item) => (
            <Link
              key={item.name}
              href={item.href}
              className={`block py-2 text-sm font-medium transition-colors ${
                isActive(item.href) ? "text-foreground" : "text-muted-foreground hover:text-foreground"
              }`}
              onClick={() => setIsOpen(false)}
            >
              {item.name}
            </Link>
          ))}
          <div className="flex items-center justify-end pt-4 border-t border-border mt-4">
            <Link href="/" onClick={() => setIsOpen(false)}>
              <Button variant="outline" size="sm">Back to Site</Button>
            </Link>
          </div>
        </div>
      )}
    </nav>
  )
}

export default AdminNavbar
