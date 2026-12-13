"use client"

import React, { Component, createContext, useContext, useEffect, useState, useCallback, useRef, type ReactNode } from "react"
import {
  onAuthStateChanged,
  signInWithPopup,
  signInWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  linkWithCredential,
  updatePassword,
  EmailAuthProvider,
  reload,
  signOut,
  type User,
} from "firebase/auth"
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore"
import { auth, db, googleProvider } from "./client"
import { handleFirestoreError, OperationType } from "./errors"

export const BOOTSTRAPPED_ADMIN_EMAIL = "rajfulsundar18@gmail.com"

export interface UserProfileDoc {
  uid: string
  email: string
  username: string
  fullName: string
  photoURL?: string
  year: string
  department: string
  division: string
  createdAt?: string
}

interface FirebaseContextValue {
  user: User | null
  profile: UserProfileDoc | null
  authReady: boolean
  isAdmin: boolean
  adminChecked: boolean
  signInWithGoogle: () => Promise<User | null>
  signInWithEmail: (email: string, password: string) => Promise<User | null>
  sendVerificationEmail: () => Promise<void>
  sendAdminPasswordResetEmail: () => Promise<void>
  reloadUser: () => Promise<void>
  setAdminPassword: (newPassword: string) => Promise<void>
  logOut: () => Promise<void>
  signOutUser: () => Promise<void>
  refreshProfile: () => Promise<void>
}

const FirebaseContext = createContext<FirebaseContextValue | null>(null)

function clamp(val: string | null | undefined, max: number): string {
  return (val ?? "").trim().slice(0, max)
}

function buildUsername(user: User): string {
  const fromEmail = user.email ? user.email.split("@")[0] : ""
  const base = fromEmail || user.displayName || "member"
  return clamp(base.replace(/\s+/g, "_").toLowerCase(), 64) || "member"
}

export function FirebaseProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<UserProfileDoc | null>(null)
  const [authReady, setAuthReady] = useState(false)
  const [isAdmin, setIsAdmin] = useState(false)
  const [adminChecked, setAdminChecked] = useState(false)
  const inFlightSyncRef = useRef<Map<string, Promise<void>>>(new Map())

  const performSync = useCallback(async (firebaseUser: User) => {
    const uid = firebaseUser.uid

    // Ensure Auth ID token is ready before Firestore reads/writes
    try {
      await firebaseUser.getIdToken()
    } catch {
      // ignore token refresh error here; Firestore will surface any auth issue
    }

    // 1. Check Admin access (bootstrapped verified email OR /admins/{uid})
    let adminStatus =
      Boolean(firebaseUser.emailVerified) &&
      firebaseUser.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()

    if (!adminStatus) {
      try {
        const adminSnap = await getDoc(doc(db, "admins", uid))
        adminStatus = adminSnap.exists()
      } catch {
        adminStatus = false
      }
    }
    setIsAdmin(adminStatus)
    setAdminChecked(true)

    // 2. Load or auto-provision /users/{uid}
    const userPath = `users/${uid}`
    const userRef = doc(db, "users", uid)

    let userSnap
    try {
      userSnap = await getDoc(userRef)
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, userPath)
    }

    if (userSnap.exists()) {
      const data = userSnap.data()
      const createdIso =
        data.createdAt && typeof data.createdAt.toDate === "function"
          ? data.createdAt.toDate().toISOString()
          : typeof data.createdAt === "string"
            ? data.createdAt
            : new Date().toISOString()
      setProfile({
        uid,
        email: String(data.email || firebaseUser.email || ""),
        username: String(data.username || buildUsername(firebaseUser)),
        fullName: String(data.fullName || firebaseUser.displayName || ""),
        photoURL: data.photoURL ? String(data.photoURL) : firebaseUser.photoURL || undefined,
        year: String(data.year || ""),
        department: String(data.department || ""),
        division: String(data.division || ""),
        createdAt: createdIso,
      })
    } else if (firebaseUser.emailVerified && firebaseUser.email) {
      const newUsername = buildUsername(firebaseUser)
      const fullName = clamp(firebaseUser.displayName, 120)
      const payload: Record<string, unknown> = {
        uid,
        email: clamp(firebaseUser.email, 254),
        username: newUsername,
        fullName,
        year: "",
        department: "",
        division: "",
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }
      if (firebaseUser.photoURL && firebaseUser.photoURL.length <= 1000) {
        payload.photoURL = firebaseUser.photoURL
      }
      try {
        await setDoc(userRef, payload)
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, userPath)
      }
      setProfile({
        uid,
        email: clamp(firebaseUser.email, 254),
        username: newUsername,
        fullName,
        photoURL: firebaseUser.photoURL || undefined,
        year: "",
        department: "",
        division: "",
        createdAt: new Date().toISOString(),
      })
    }
  }, [])

  const syncUserAndAdmin = useCallback(async (firebaseUser: User | null) => {
    if (!firebaseUser) {
      setProfile(null)
      setIsAdmin(false)
      setAdminChecked(true)
      return
    }

    const uid = firebaseUser.uid
    const existingPromise = inFlightSyncRef.current.get(uid)
    if (existingPromise) {
      return existingPromise
    }

    const syncPromise = performSync(firebaseUser).finally(() => {
      inFlightSyncRef.current.delete(uid)
    })
    inFlightSyncRef.current.set(uid, syncPromise)
    return syncPromise
  }, [performSync])

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser)
      try {
        await syncUserAndAdmin(firebaseUser)
      } catch (err) {
        console.error("Failed syncing user profile:", err)
      } finally {
        setAuthReady(true)
      }
    })
    return () => unsubscribe()
  }, [syncUserAndAdmin])

  const signInWithGoogle = useCallback(async () => {
    const cred = await signInWithPopup(auth, googleProvider)
    if (cred.user) {
      setUser(cred.user)
      await syncUserAndAdmin(cred.user)
      window.dispatchEvent(new Event("auth-change"))
    }
    return cred.user
  }, [syncUserAndAdmin])

  const signInWithEmail = useCallback(
    async (email: string, password: string) => {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password)
      if (cred.user) {
        setUser(cred.user)
        await syncUserAndAdmin(cred.user)
        window.dispatchEvent(new Event("auth-change"))
      }
      return cred.user
    },
    [syncUserAndAdmin]
  )

  const sendVerificationEmail = useCallback(async () => {
    if (!auth.currentUser) {
      throw new Error("No authenticated user found.")
    }
    await sendEmailVerification(auth.currentUser)
  }, [])

  const sendAdminPasswordResetEmail = useCallback(async () => {
    await sendPasswordResetEmail(auth, BOOTSTRAPPED_ADMIN_EMAIL)
  }, [])

  const reloadUser = useCallback(async () => {
    if (!auth.currentUser) return
    await reload(auth.currentUser)
    await auth.currentUser.getIdToken(true)
    setUser(auth.currentUser)
    await syncUserAndAdmin(auth.currentUser)
    window.dispatchEvent(new Event("auth-change"))
  }, [syncUserAndAdmin])

  const setAdminPassword = useCallback(async (newPassword: string) => {
    const current = auth.currentUser
    if (!current || !current.email) {
      throw new Error("Sign in with your admin account first.")
    }
    const hasPasswordProvider = current.providerData.some((p) => p.providerId === "password")
    if (hasPasswordProvider) {
      await updatePassword(current, newPassword)
    } else {
      const credential = EmailAuthProvider.credential(current.email, newPassword)
      await linkWithCredential(current, credential)
      await reload(current)
      setUser(auth.currentUser)
    }
  }, [])

  const logOut = useCallback(async () => {
    await signOut(auth)
    setUser(null)
    setProfile(null)
    setIsAdmin(false)
    window.dispatchEvent(new Event("auth-change"))
  }, [])

  const refreshProfile = useCallback(async () => {
    if (auth.currentUser) {
      await syncUserAndAdmin(auth.currentUser)
    }
  }, [syncUserAndAdmin])

  return (
    <FirebaseContext.Provider
      value={{
        user,
        profile,
        authReady,
        isAdmin,
        adminChecked,
        signInWithGoogle,
        signInWithEmail,
        sendVerificationEmail,
        sendAdminPasswordResetEmail,
        reloadUser,
        setAdminPassword,
        logOut,
        signOutUser: logOut,
        refreshProfile,
      }}
    >
      {children}
    </FirebaseContext.Provider>
  )
}

export function useFirebase() {
  const ctx = useContext(FirebaseContext)
  if (!ctx) throw new Error("useFirebase must be used inside <FirebaseProvider>")
  return ctx
}

// ── React ErrorBoundary for structured Firestore errors ───────────────────────

interface BoundaryState {
  hasError: boolean
  message: string
}

export class FirebaseErrorBoundary extends Component<{ children: ReactNode }, BoundaryState> {
  constructor(props: { children: ReactNode }) {
    super(props)
    this.state = { hasError: false, message: "" }
  }

  static getDerivedStateFromError(error: Error): BoundaryState {
    let message = error.message || "Something went wrong."
    try {
      const parsed = JSON.parse(error.message)
      if (parsed && parsed.error) {
        message = parsed.error
      }
    } catch {
      // plain error string
    }
    return { hasError: true, message }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-dvh flex items-center justify-center bg-[#020617] px-4 text-white">
          <div className="max-w-md w-full rounded-2xl border border-sky-400/20 bg-slate-900/90 p-8 text-center shadow-2xl">
            <h2 className="text-xl font-bold text-white mb-2">Something went wrong</h2>
            <p className="text-sm text-slate-300 mb-6 break-words">{this.state.message}</p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: "" })
                window.location.reload()
              }}
              className="px-6 py-2.5 rounded-xl text-sm font-bold text-slate-950 bg-gradient-to-r from-white via-sky-300 to-sky-400 cursor-pointer"
            >
              Reload Page
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}
