"use client"

import { useState, useEffect, Suspense } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import Link from "next/link"
import Image from "next/image"
import { Loader2, ArrowLeft, Sparkles } from "lucide-react"
import { toast } from "sonner"
import { useFirebase } from "@/lib/firebase/provider"

function SignupForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const next = searchParams.get("next") || "/profile"
  const { user, authReady, signInWithGoogle } = useFirebase()

  const [loading, setLoading] = useState(false)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    if (authReady && user) {
      router.push(next)
    }
  }, [authReady, user, next, router])

  const handleGoogleAuth = async () => {
    setLoading(true)
    try {
      const signedIn = await signInWithGoogle()
      if (signedIn) {
        toast.success(`Welcome to CoDE Club, ${signedIn.displayName || signedIn.email}!`)
        router.push(next)
        router.refresh()
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Google sign in failed"
      toast.error(msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      className="min-h-dvh w-full flex items-center justify-center px-4 py-12 relative overflow-hidden"
      style={{ background: "linear-gradient(135deg, #020817 0%, #0f172a 40%, #1e1b4b 100%)" }}
    >
      {/* Background orbs */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div
          className="absolute -top-40 -right-40 w-96 h-96 rounded-full opacity-25 blur-3xl"
          style={{ background: "radial-gradient(circle, #38bdf8, transparent 70%)" }}
        />
        <div
          className="absolute -bottom-40 -left-40 w-80 h-80 rounded-full opacity-20 blur-3xl"
          style={{ background: "radial-gradient(circle, #34d399, transparent 70%)" }}
        />
      </div>

      {/* Back button */}
      <Link
        href="/"
        className="absolute top-6 left-6 flex items-center gap-2 text-sm font-medium transition-all duration-200 hover:gap-3 group"
        style={{ color: "rgba(186,230,253,0.85)" }}
      >
        <ArrowLeft size={16} className="group-hover:-translate-x-1 transition-transform duration-200" />
        Back to site
      </Link>

      {/* Card */}
      <div
        className={`relative w-full max-w-md transition-all duration-700 ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"}`}
        style={{
          background: "rgba(15,23,42,0.85)",
          backdropFilter: "blur(24px)",
          WebkitBackdropFilter: "blur(24px)",
          border: "1px solid rgba(125,211,252,0.22)",
          borderRadius: "24px",
          boxShadow: "0 32px 64px rgba(0,0,0,0.6), 0 0 0 1px rgba(56,189,248,0.08), inset 0 1px 0 rgba(255,255,255,0.08)",
        }}
      >
        <div className="px-8 pt-8 pb-6 text-center relative">
          <div className="flex justify-center mb-5">
            <div
              className="relative w-16 h-16 rounded-2xl overflow-hidden flex items-center justify-center"
              style={{
                background: "rgba(56,189,248,0.12)",
                border: "1px solid rgba(56,189,248,0.3)",
                boxShadow: "0 0 32px rgba(56,189,248,0.25)",
              }}
            >
              <Image src="/codeclub1.png" alt="CoDE Club" fill sizes="64px" className="object-contain p-2" />
            </div>
          </div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-sky-300 mb-2">
            <Sparkles size={12} />
            Campus Tech Community
          </div>
          <h1 className="text-2xl font-black text-white tracking-tight mb-1">Join CoDE Club</h1>
          <p className="text-sm text-slate-300">
            Create your free verified profile using Google Sign-In
          </p>
        </div>

        <div className="mx-8 h-px" style={{ background: "linear-gradient(to right, transparent, rgba(125,211,252,0.3), transparent)" }} />

        <div className="px-8 py-7 space-y-5">
          <button
            type="button"
            onClick={handleGoogleAuth}
            disabled={loading}
            className="w-full py-3.5 rounded-xl text-sm font-bold text-slate-950 transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-3 cursor-pointer"
            style={{
              background: "linear-gradient(135deg, #ffffff 0%, #7dd3fc 55%, #38bdf8 100%)",
              boxShadow: "0 10px 28px rgba(56,189,248,0.35)",
            }}
          >
            {loading ? (
              <Loader2 size={18} className="animate-spin" />
            ) : (
              <svg viewBox="0 0 24 24" width="18" height="18" xmlns="http://www.w3.org/2000/svg">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
              </svg>
            )}
            {loading ? "Signing in…" : "Continue with Google"}
          </button>

          <p className="text-center text-xs text-slate-400">
            Your Google profile sets up your CoDE Club account automatically so you can register for events and join quiz leaderboards.
          </p>
        </div>

        <div className="px-8 pb-8 text-center">
          <div className="h-px mb-5 mx-4" style={{ background: "linear-gradient(to right, transparent, rgba(255,255,255,0.08), transparent)" }} />
          <p className="text-sm text-slate-400">
            Already have an account?{" "}
            <Link
              href={`/login${next !== "/" ? `?next=${encodeURIComponent(next)}` : ""}`}
              className="font-bold text-sky-300 hover:underline"
            >
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}

export default function SignupPage() {
  return (
    <Suspense>
      <SignupForm />
    </Suspense>
  )
}
