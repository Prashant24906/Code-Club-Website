"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Loader2, LogIn } from "lucide-react"
import Link from "next/link"
import { toast } from "sonner"
import { useFirebase } from "@/lib/firebase/provider"

interface AuthModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
  /** Message displayed above the action to explain why sign-in is needed */
  reason?: string
}

export function AuthModal({ open, onOpenChange, onSuccess, reason }: AuthModalProps) {
  const { signInWithGoogle } = useFirebase()
  const [loading, setLoading] = useState(false)

  const handleGoogleSignIn = async () => {
    setLoading(true)
    try {
      const signedInUser = await signInWithGoogle()
      if (signedInUser) {
        toast.success(`Welcome, ${signedInUser.displayName || signedInUser.email || "Member"}!`)
        onOpenChange(false)
        onSuccess()
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Google sign in failed"
      toast.error(message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100%-2rem)] sm:max-w-md p-0 overflow-hidden border border-sky-200/20 shadow-2xl">
        {/* Gradient header */}
        <div
          className="relative px-6 pt-8 pb-6"
          style={{
            background: "linear-gradient(135deg, #0f172a 0%, #1e1b4b 50%, #0f172a 100%)",
          }}
        >
          <div
            className="absolute top-0 right-0 w-40 h-40 rounded-full opacity-20 pointer-events-none"
            style={{ background: "radial-gradient(circle, #38bdf8, transparent 70%)", transform: "translate(30%, -30%)" }}
          />
          <div className="flex items-center gap-3 mb-1">
            <div
              className="flex items-center justify-center w-9 h-9 rounded-xl"
              style={{ background: "rgba(56,189,248,0.15)", border: "1px solid rgba(56,189,248,0.3)" }}
            >
              <LogIn size={18} style={{ color: "#38bdf8" }} />
            </div>
            <DialogHeader>
              <DialogTitle className="text-xl font-black text-white tracking-tight">Sign in required</DialogTitle>
            </DialogHeader>
          </div>
          <p className="text-sm mt-2" style={{ color: "rgba(148,163,184,0.9)" }}>
            {reason || "Sign in with your verified Google account to continue."}
          </p>
        </div>

        {/* Google Sign-In Body */}
        <div
          className="px-6 py-6 space-y-4"
          style={{ background: "rgba(15,23,42,0.98)" }}
        >
          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={loading}
            className="w-full py-3 rounded-xl text-sm font-bold text-slate-950 transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-3 cursor-pointer"
            style={{
              background: "linear-gradient(135deg, #ffffff 0%, #7dd3fc 55%, #38bdf8 100%)",
              boxShadow: "0 8px 24px rgba(56,189,248,0.3)",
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

          <p className="text-center text-xs" style={{ color: "rgba(148,163,184,0.8)" }}>
            New to CoDE Club?{" "}
            <Link
              href="/signup"
              className="font-semibold transition-colors hover:underline"
              style={{ color: "#38bdf8" }}
              onClick={() => onOpenChange(false)}
            >
              Visit sign up page
            </Link>
          </p>
        </div>
      </DialogContent>
    </Dialog>
  )
}
