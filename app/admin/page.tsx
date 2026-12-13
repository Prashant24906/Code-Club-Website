"use client"

import { gsap } from "gsap"
import { useState, useEffect, useRef, type FormEvent } from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Switch } from "@/components/ui/switch"
import {
  Settings,
  Users,
  Calendar,
  BarChart3,
  Shield,
  Save,
  MessageCircle,
  UserCircle2,
  Loader2,
  LogOut,
  Lock,
  Eye,
  EyeOff,
  KeyRound,
  RefreshCw,
  Send,
} from "lucide-react"
import Link from "next/link"
import { ParticleBackground } from "@/components/layout/particle-background"
import { AdminNavbar } from "@/components/admin/admin-navbar"
import { toast } from "sonner"
import { useFirebase, BOOTSTRAPPED_ADMIN_EMAIL } from "@/lib/firebase/provider"
import { getSiteSettings, saveSiteSettings, getAdminStatsCounts } from "@/lib/firebase/firestore-service"
import { useDataCache } from "@/lib/cache/data-cache"

function formatFirebaseAuthError(err: unknown): string {
  const code =
    typeof err === "object" && err !== null && "code" in err
      ? String((err as { code?: unknown }).code || "")
      : ""
  if (code === "auth/operation-not-allowed") {
    return "Email/Password sign-in is disabled in Firebase Console. Enable it under Authentication → Sign-in method → Email/Password."
  }
  if (
    code === "auth/invalid-credential" ||
    code === "auth/wrong-password" ||
    code === "auth/user-not-found" ||
    code === "auth/invalid-email"
  ) {
    return "Incorrect admin password (or no Firebase password has been set for the admin account yet)."
  }
  if (code === "auth/too-many-requests") {
    return "Too many login attempts. Please wait a moment and try again."
  }
  if (code === "auth/requires-recent-login") {
    return "For security, please sign out and sign back in before updating your password."
  }
  if (code === "auth/weak-password") {
    return "Password must be at least 6 characters."
  }
  return err instanceof Error ? err.message : "Authentication failed"
}

export default function AdminPage() {
  const {
    user,
    authReady,
    adminChecked,
    isAdmin,
    signInWithEmail,
    sendVerificationEmail,
    reloadUser,
    setAdminPassword,
    logOut,
  } = useFirebase()
  const { invalidate } = useDataCache()

  const [quizEnabled, setQuizEnabled] = useState(false)
  const [eventsEnabled, setEventsEnabled] = useState(true)
  const [registeredUsersDisplayCount, setRegisteredUsersDisplayCount] = useState(0)
  const [signingInEmail, setSigningInEmail] = useState(false)
  const [savingSettings, setSavingSettings] = useState(false)

  const [adminPasswordInput, setAdminPasswordInput] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [providerDisabled, setProviderDisabled] = useState(false)
  const [sendingVerification, setSendingVerification] = useState(false)
  const [refreshingUser, setRefreshingUser] = useState(false)

  const [changePasscode, setChangePasscode] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [savingPassword, setSavingPassword] = useState(false)

  const [passcodeStatus, setPasscodeStatus] = useState<"loading" | "unclaimed" | "configured">("loading")
  const [claimPasscode, setClaimPasscode] = useState("")
  const [claimPasscodeConfirm, setClaimPasscodeConfirm] = useState("")
  const [showClaimPasscode, setShowClaimPasscode] = useState(false)
  const [claimingPasscode, setClaimingPasscode] = useState(false)

  const loginRef = useRef<HTMLDivElement>(null)
  const dashboardRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!isAdmin || !user) return
    getSiteSettings()
      .then((data) => {
        setQuizEnabled(data.quizEnabled)
        setEventsEnabled(data.eventsEnabled)
        setRegisteredUsersDisplayCount(data.registeredUsersDisplayCount)
      })
      .catch(console.error)

    let active = true
    user
      .getIdToken()
      .then((token) =>
        fetch("/api/admin/password-change-passcode", {
          headers: { Authorization: `Bearer ${token}` },
        })
      )
      .then(async (res) => {
        if (!res.ok) throw new Error("Failed to check passcode status")
        return (await res.json()) as { configured?: boolean }
      })
      .then((data) => {
        if (active) {
          setPasscodeStatus(data.configured ? "configured" : "unclaimed")
        }
      })
      .catch((err) => {
        console.error(err)
        if (active) setPasscodeStatus("configured")
      })

    return () => {
      active = false
    }
  }, [isAdmin, user])

  useEffect(() => {
    if (authReady && adminChecked && !isAdmin && loginRef.current) {
      gsap.fromTo(loginRef.current, { opacity: 0, y: 50 }, { opacity: 1, y: 0, duration: 0.8, ease: "power3.out" })
    }
    if (isAdmin && dashboardRef.current) {
      gsap.fromTo(dashboardRef.current, { opacity: 0, y: 50 }, { opacity: 1, y: 0, duration: 0.8, ease: "power3.out" })
    }
  }, [authReady, adminChecked, isAdmin])

  const handlePasswordLogin = async (e: FormEvent) => {
    e.preventDefault()
    if (!adminPasswordInput) {
      toast.error("Please enter the admin password.")
      return
    }
    setSigningInEmail(true)
    setProviderDisabled(false)
    try {
      await signInWithEmail(BOOTSTRAPPED_ADMIN_EMAIL, adminPasswordInput)
      setAdminPasswordInput("")
      toast.success("Admin access unlocked!")
    } catch (err) {
      const code =
        typeof err === "object" && err !== null && "code" in err
          ? String((err as { code?: unknown }).code || "")
          : ""
      if (code === "auth/operation-not-allowed") {
        setProviderDisabled(true)
      }
      toast.error(formatFirebaseAuthError(err))
    } finally {
      setSigningInEmail(false)
    }
  }

  const handleSendVerification = async () => {
    setSendingVerification(true)
    try {
      await sendVerificationEmail()
      toast.success("Verification email sent! Check your inbox, then click Refresh Status.")
    } catch (err) {
      toast.error(formatFirebaseAuthError(err))
    } finally {
      setSendingVerification(false)
    }
  }

  const handleRefreshVerification = async () => {
    setRefreshingUser(true)
    try {
      await reloadUser()
      toast.success("Account status refreshed.")
    } catch (err) {
      toast.error(formatFirebaseAuthError(err))
    } finally {
      setRefreshingUser(false)
    }
  }

  const handleClaimPasscode = async (e: FormEvent) => {
    e.preventDefault()
    if (!user) return
    if (claimPasscode.length < 6) {
      toast.error("Security passcode must be at least 6 characters.")
      return
    }
    if (claimPasscode !== claimPasscodeConfirm) {
      toast.error("Security passcodes do not match.")
      return
    }
    setClaimingPasscode(true)
    try {
      const idToken = await user.getIdToken()
      const res = await fetch("/api/admin/password-change-passcode", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({ action: "claim", passcode: claimPasscode }),
      })
      const data = (await res.json()) as { error?: string }
      if (!res.ok) {
        toast.error(data.error || "Failed to save security passcode.")
        return
      }
      setClaimPasscode("")
      setClaimPasscodeConfirm("")
      setPasscodeStatus("configured")
      toast.success("Unique change-password passcode saved and locked!")
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save security passcode.")
    } finally {
      setClaimingPasscode(false)
    }
  }

  const handleUpdateAdminPassword = async (e: FormEvent) => {
    e.preventDefault()
    if (!user) return
    if (!changePasscode) {
      toast.error("Enter the unique change-password passcode first.")
      return
    }
    if (newPassword.length < 8) {
      toast.error("Admin password must be at least 8 characters.")
      return
    }
    if (newPassword !== confirmPassword) {
      toast.error("Passwords do not match.")
      return
    }
    setSavingPassword(true)
    try {
      const idToken = await user.getIdToken()
      const verifyRes = await fetch("/api/admin/password-change-passcode", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({ action: "verify", passcode: changePasscode }),
      })
      const verifyData = (await verifyRes.json()) as { valid?: boolean; error?: string }
      if (!verifyRes.ok || !verifyData.valid) {
        toast.error(verifyData.error || "Invalid change-password passcode.")
        return
      }

      await setAdminPassword(newPassword)
      setChangePasscode("")
      setNewPassword("")
      setConfirmPassword("")
      toast.success("Firebase admin password updated!")
    } catch (err) {
      toast.error(formatFirebaseAuthError(err))
    } finally {
      setSavingPassword(false)
    }
  }

  const handleLogout = async () => {
    await logOut()
    toast.success("Signed out")
  }

  const handleSaveSettings = async () => {
    setSavingSettings(true)
    try {
      await saveSiteSettings({ quizEnabled, eventsEnabled, registeredUsersDisplayCount })
      invalidate()
      toast.success("Settings saved to Firebase!")
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save settings.")
    } finally {
      setSavingSettings(false)
    }
  }

  const [membersCount, setMembersCount] = useState<number | null>(null)
  const [eventsCount, setEventsCount] = useState<number | null>(null)
  const [quizzesCount, setQuizzesCount] = useState<number | null>(null)
  const [usersCount, setUsersCount] = useState<number | null>(null)
  const [communitiesCount, setCommunitiesCount] = useState<number | null>(null)

  useEffect(() => {
    if (!isAdmin) return
    getAdminStatsCounts()
      .then((counts) => {
        setMembersCount(counts.members)
        setEventsCount(counts.events)
        setQuizzesCount(counts.quizzes)
        setUsersCount(counts.users)
        setCommunitiesCount(counts.communities)
      })
      .catch((err) => {
        console.error("Failed to fetch admin stats:", err)
      })
  }, [isAdmin])

  const stats = [
    { label: "Club Members", value: membersCount != null ? String(membersCount) : "—", icon: Users, color: "text-cyan-400" },
    { label: "Events", value: eventsCount != null ? String(eventsCount) : "—", icon: Calendar, color: "text-emerald-400" },
    { label: "Quizzes", value: quizzesCount != null ? String(quizzesCount) : "—", icon: BarChart3, color: "text-sky-400" },
    { label: "Registered Users", value: usersCount != null ? String(usersCount) : "—", icon: UserCircle2, color: "text-violet-400" },
    { label: "Communities", value: communitiesCount != null ? String(communitiesCount) : "—", icon: MessageCircle, color: "text-green-400" },
  ]

  const hasPasswordLinked = Boolean(user?.providerData?.some((p) => p.providerId === "password"))
  const needsEmailVerification =
    Boolean(user) &&
    user?.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase() &&
    !user?.emailVerified

  if (!authReady || !adminChecked) {
    return (
      <main className="relative min-h-screen flex flex-col items-center justify-center gap-3">
        <ParticleBackground />
        <Loader2 className="h-8 w-8 animate-spin text-sky-400" />
        <p className="text-muted-foreground text-sm">Checking Firebase admin access…</p>
      </main>
    )
  }

  if (!isAdmin) {
    return (
      <main className="relative min-h-screen">
        <AdminNavbar />
        <ParticleBackground />
        <div className="container mx-auto px-4 pt-28 pb-20">
          <div ref={loginRef} className="max-w-md mx-auto">
            <Card className="glass-card p-8">
              <div className="text-center mb-6">
                <Shield className="h-16 w-16 text-cyan-400 mx-auto mb-4" />
                <h1 className="text-3xl font-bold text-foreground">Admin Access</h1>
                <p className="text-muted-foreground mt-2 text-sm">
                  Enter the admin password to manage events, communities, quizzes, and members.
                </p>
              </div>

              {needsEmailVerification ? (
                <div className="space-y-4">
                  <div className="rounded-xl border border-amber-400/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-200 leading-relaxed">
                    Verify <span className="font-semibold text-white">{user?.email}</span> once to unlock Firebase admin permissions.
                  </div>
                  <Button
                    onClick={handleSendVerification}
                    disabled={sendingVerification}
                    className="w-full bg-cyan-600 hover:bg-cyan-700"
                  >
                    {sendingVerification ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Send className="h-4 w-4 mr-2" />}
                    {sendingVerification ? "Sending…" : "Send Verification Email"}
                  </Button>
                  <Button
                    onClick={handleRefreshVerification}
                    disabled={refreshingUser}
                    variant="outline"
                    className="w-full"
                  >
                    {refreshingUser ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <RefreshCw className="h-4 w-4 mr-2" />}
                    {refreshingUser ? "Refreshing…" : "I've Verified — Refresh Status"}
                  </Button>
                  <Button onClick={handleLogout} variant="outline" className="w-full">
                    <LogOut className="h-4 w-4 mr-2" />
                    Sign Out
                  </Button>
                </div>
              ) : (
                <div className="space-y-5">
                  {user && (
                    <div className="rounded-xl border border-sky-400/20 bg-sky-500/10 px-4 py-2.5 text-xs text-sky-200 text-center">
                      Signed in as <span className="font-semibold text-white">{user.email}</span>. Enter the admin password to switch to admin access.
                    </div>
                  )}

                  <form onSubmit={handlePasswordLogin} className="space-y-4">
                    <div>
                      <label htmlFor="admin-password" className="block text-xs font-medium text-slate-300 mb-1.5">
                        Admin Password
                      </label>
                      <div className="relative">
                        <Lock className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          id="admin-password"
                          type={showPassword ? "text" : "password"}
                          autoComplete="current-password"
                          autoFocus
                          value={adminPasswordInput}
                          onChange={(e) => setAdminPasswordInput(e.target.value)}
                          placeholder="Enter admin password"
                          required
                          className="w-full rounded-lg pl-10 pr-10 py-2.5 text-sm text-foreground bg-background/50 border border-cyan-500/30 focus:outline-none focus:border-cyan-400"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          aria-label={showPassword ? "Hide password" : "Show password"}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                        >
                          {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>

                    <Button
                      type="submit"
                      disabled={signingInEmail}
                      className="w-full bg-cyan-600 hover:bg-cyan-700 flex items-center justify-center gap-2"
                    >
                      {signingInEmail ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
                      {signingInEmail ? "Verifying…" : "Sign In"}
                    </Button>
                  </form>

                  {providerDisabled && (
                    <div className="rounded-xl border border-amber-400/30 bg-amber-500/10 p-4 text-xs text-amber-100 space-y-2 leading-relaxed">
                      <p className="font-semibold text-amber-200">
                        One-time Firebase Console setup required:
                      </p>
                      <ol className="list-decimal list-inside space-y-1 text-amber-100/90">
                        <li>
                          Open{" "}
                          <a
                            href="https://console.firebase.google.com/project/gen-lang-client-0503540729/authentication/providers"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="underline text-cyan-300 hover:text-cyan-200 font-medium"
                          >
                            Firebase Authentication → Sign-in method
                          </a>{" "}
                          and enable <strong>Email/Password</strong>.
                        </li>
                        <li>
                          Sign in once at{" "}
                          <Link href="/login?next=/admin" className="underline text-cyan-300 hover:text-cyan-200 font-medium">
                            /login
                          </Link>{" "}
                          with {BOOTSTRAPPED_ADMIN_EMAIL}, then set your password in the Admin Dashboard.
                        </li>
                      </ol>
                    </div>
                  )}
                </div>
              )}
            </Card>
          </div>
        </div>
      </main>
    )
  }

  return (
    <main className="relative min-h-screen">
      <AdminNavbar />
      <ParticleBackground />
      <div className="container mx-auto px-4 pt-28 pb-20">
        <div ref={dashboardRef} className="max-w-6xl mx-auto">
          {/* Stats Grid */}
          <div className="mb-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {stats.map((stat) => (
              <div key={stat.label} className="glass-card rounded-xl px-4 py-3">
                <div className="flex items-center gap-3">
                  <stat.icon className={`h-5 w-5 ${stat.color}`} />
                  <div className="flex items-baseline gap-2">
                    <span className={`text-lg font-semibold ${stat.color}`}>{stat.value}</span>
                    <span className="text-xs text-muted-foreground">{stat.label}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Settings Panel */}
          <div className="glass-card rounded-2xl p-8 mb-8">
            <div className="flex items-center justify-between flex-wrap gap-3 mb-8">
              <div className="flex items-center">
                <Settings className="h-6 w-6 text-cyan-400 mr-3" />
                <h2 className="text-2xl font-bold text-foreground">System Settings</h2>
              </div>
              {user?.email && (
                <span className="text-xs text-muted-foreground">Signed in as {user.email}</span>
              )}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-foreground">Quiz Management</h3>
                <div className="flex items-center justify-between p-4 bg-background/20 rounded-lg">
                  <div><p className="text-foreground font-medium">Enable Quiz Section</p><p className="text-sm text-muted-foreground">Allow students to take quizzes</p></div>
                  <Switch checked={quizEnabled} onCheckedChange={setQuizEnabled} />
                </div>
              </div>
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-foreground">Events Management</h3>
                <div className="flex items-center justify-between p-4 bg-background/20 rounded-lg">
                  <div><p className="text-foreground font-medium">Show Events</p><p className="text-sm text-muted-foreground">Display upcoming events</p></div>
                  <Switch checked={eventsEnabled} onCheckedChange={setEventsEnabled} />
                </div>
              </div>
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-foreground">User Stats</h3>
                <div className="p-4 bg-background/20 rounded-lg space-y-2">
                  <p className="text-foreground font-medium">Registered Users (Fallback)</p>
                  <p className="text-sm text-muted-foreground">Shown on Hero &amp; Communities until real count loads</p>
                  <input
                    type="number"
                    min={0}
                    value={registeredUsersDisplayCount}
                    onChange={(e) => setRegisteredUsersDisplayCount(Number(e.target.value))}
                    className="w-full glass rounded-lg px-4 py-2 text-foreground bg-background/50 border border-cyan-500/30 focus:outline-none focus:border-cyan-400"
                  />
                </div>
              </div>
            </div>
            <div className="flex justify-between mt-8">
              <Button onClick={handleLogout} variant="outline" className="border-red-500/50 text-red-400 hover:bg-red-500/10">
                Sign Out
              </Button>
              <Button onClick={handleSaveSettings} disabled={savingSettings} className="bg-green-600 hover:bg-green-700">
                <Save className="h-4 w-4 mr-2" />
                {savingSettings ? "Saving…" : "Save Settings"}
              </Button>
            </div>
          </div>

          {/* Admin Password Credential Setup */}
          <div className="glass-card rounded-2xl p-8 mb-8">
            <div className="flex items-center justify-between flex-wrap gap-3 mb-4">
              <div className="flex items-center">
                <KeyRound className="h-6 w-6 text-cyan-400 mr-3" />
                <div>
                  <h2 className="text-xl font-bold text-foreground">
                    {hasPasswordLinked ? "Update Firebase Admin Password" : "Set Firebase Admin Password"}
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    {passcodeStatus === "unclaimed"
                      ? "Set your one-time unique security passcode to protect future admin password changes."
                      : hasPasswordLinked
                        ? "Enter the unique security passcode to change your Firebase admin login password."
                        : "Enter the unique security passcode to set your Firebase admin login password."}
                  </p>
                </div>
              </div>
            </div>

            {passcodeStatus === "loading" ? (
              <div className="flex items-center gap-2 text-sm text-muted-foreground py-2">
                <Loader2 className="h-4 w-4 animate-spin text-cyan-400" />
                Checking passcode protection…
              </div>
            ) : passcodeStatus === "unclaimed" ? (
              <form onSubmit={handleClaimPasscode} className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                <div>
                  <label htmlFor="claim-passcode" className="block text-xs font-medium text-slate-300 mb-1.5">
                    Unique Change-Password Passcode
                  </label>
                  <div className="relative">
                    <input
                      id="claim-passcode"
                      type={showClaimPasscode ? "text" : "password"}
                      autoComplete="off"
                      value={claimPasscode}
                      onChange={(e) => setClaimPasscode(e.target.value)}
                      placeholder="Enter unique passcode"
                      minLength={6}
                      required
                      className="w-full glass rounded-lg pl-4 pr-10 py-2 text-sm text-foreground bg-background/50 border border-cyan-500/30 focus:outline-none focus:border-cyan-400"
                    />
                    <button
                      type="button"
                      onClick={() => setShowClaimPasscode((prev) => !prev)}
                      aria-label={showClaimPasscode ? "Hide passcode" : "Show passcode"}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                    >
                      {showClaimPasscode ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
                <div>
                  <label htmlFor="claim-passcode-confirm" className="block text-xs font-medium text-slate-300 mb-1.5">
                    Confirm Passcode
                  </label>
                  <input
                    id="claim-passcode-confirm"
                    type={showClaimPasscode ? "text" : "password"}
                    autoComplete="off"
                    value={claimPasscodeConfirm}
                    onChange={(e) => setClaimPasscodeConfirm(e.target.value)}
                    placeholder="Re-enter passcode"
                    minLength={6}
                    required
                    className="w-full glass rounded-lg px-4 py-2 text-sm text-foreground bg-background/50 border border-cyan-500/30 focus:outline-none focus:border-cyan-400"
                  />
                </div>
                <Button type="submit" disabled={claimingPasscode} className="bg-cyan-600 hover:bg-cyan-700">
                  {claimingPasscode ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Lock className="h-4 w-4 mr-2" />}
                  {claimingPasscode ? "Locking…" : "Save & Lock Passcode"}
                </Button>
              </form>
            ) : (
              <form onSubmit={handleUpdateAdminPassword} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
                <div>
                  <label htmlFor="change-passcode" className="block text-xs font-medium text-slate-300 mb-1.5">
                    Security Passcode
                  </label>
                  <input
                    id="change-passcode"
                    type="password"
                    autoComplete="off"
                    value={changePasscode}
                    onChange={(e) => setChangePasscode(e.target.value)}
                    placeholder="Enter change passcode"
                    required
                    className="w-full glass rounded-lg px-4 py-2 text-sm text-foreground bg-background/50 border border-cyan-500/30 focus:outline-none focus:border-cyan-400"
                  />
                </div>
                <div>
                  <label htmlFor="new-admin-password" className="block text-xs font-medium text-slate-300 mb-1.5">
                    New Password (min 8 chars)
                  </label>
                  <div className="relative">
                    <input
                      id="new-admin-password"
                      type={showNewPassword ? "text" : "password"}
                      autoComplete="new-password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="••••••••"
                      minLength={8}
                      required
                      className="w-full glass rounded-lg pl-4 pr-10 py-2 text-sm text-foreground bg-background/50 border border-cyan-500/30 focus:outline-none focus:border-cyan-400"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword((prev) => !prev)}
                      aria-label={showNewPassword ? "Hide password" : "Show password"}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                    >
                      {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
                <div>
                  <label htmlFor="confirm-admin-password" className="block text-xs font-medium text-slate-300 mb-1.5">
                    Confirm Password
                  </label>
                  <input
                    id="confirm-admin-password"
                    type={showNewPassword ? "text" : "password"}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    minLength={8}
                    required
                    className="w-full glass rounded-lg px-4 py-2 text-sm text-foreground bg-background/50 border border-cyan-500/30 focus:outline-none focus:border-cyan-400"
                  />
                </div>
                <Button type="submit" disabled={savingPassword} className="bg-cyan-600 hover:bg-cyan-700">
                  {savingPassword ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <KeyRound className="h-4 w-4 mr-2" />}
                  {savingPassword ? "Updating…" : hasPasswordLinked ? "Update Password" : "Set Password"}
                </Button>
              </form>
            )}
          </div>

          {/* Direct Links */}
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <Card className="glass-card p-6">
              <h3 className="mb-2 text-lg font-semibold text-foreground">Club Members</h3>
              <p className="mb-4 text-sm text-muted-foreground">Add or remove club members and roles.</p>
              <Button asChild className="w-full bg-cyan-600 hover:bg-cyan-700">
                <Link href="/admin/members"><Users className="mr-2 h-4 w-4" />Manage Members</Link>
              </Button>
            </Card>
            <Card className="glass-card p-6">
              <h3 className="mb-2 text-lg font-semibold text-foreground">Event Planning</h3>
              <p className="mb-4 text-sm text-muted-foreground">Create, update, and remove events.</p>
              <Button asChild className="w-full bg-emerald-600 hover:bg-emerald-700">
                <Link href="/admin/events"><Calendar className="mr-2 h-4 w-4" />Manage Events</Link>
              </Button>
            </Card>
            <Card className="glass-card p-6">
              <h3 className="mb-2 text-lg font-semibold text-foreground">Quiz Builder</h3>
              <p className="mb-4 text-sm text-muted-foreground">Add questions and options to create quizzes.</p>
              <Button asChild className="w-full bg-sky-600 hover:bg-sky-700">
                <Link href="/admin/quizzes"><BarChart3 className="mr-2 h-4 w-4" />Create Quiz</Link>
              </Button>
            </Card>
            <Card className="glass-card p-6">
              <h3 className="mb-2 text-lg font-semibold text-foreground">Communities</h3>
              <p className="mb-4 text-sm text-muted-foreground">Add, edit, or remove WhatsApp community groups.</p>
              <Button asChild className="w-full bg-green-600 hover:bg-green-700">
                <Link href="/admin/communities"><MessageCircle className="mr-2 h-4 w-4" />Manage Communities</Link>
              </Button>
            </Card>
            <Card className="glass-card p-6">
              <h3 className="mb-2 text-lg font-semibold text-foreground">Registered Users</h3>
              <p className="mb-4 text-sm text-muted-foreground">View all users who have signed up on the website.</p>
              <Button asChild className="w-full bg-violet-600 hover:bg-violet-700">
                <Link href="/admin/users"><UserCircle2 className="mr-2 h-4 w-4" />View Users</Link>
              </Button>
            </Card>
          </div>
        </div>
      </div>
    </main>
  )
}
