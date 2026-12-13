"use client"

import { useMemo, useCallback } from "react"
import { useFirebase } from "@/lib/firebase/provider"

export interface AuthUser {
  id: string
  email: string
  username: string
  fullName: string
  year: string
  department: string
  division: string
}

export function useUser() {
  const { user, profile, authReady, logOut, refreshProfile } = useFirebase()

  const mappedUser: AuthUser | null = useMemo(() => {
    if (!user) return null
    return {
      id: user.uid,
      email: profile?.email || user.email || "",
      username: profile?.username || (user.email ? user.email.split("@")[0] : "member"),
      fullName: profile?.fullName || user.displayName || "",
      year: profile?.year || "",
      department: profile?.department || "",
      division: profile?.division || "",
    }
  }, [user, profile])

  const refetch = useCallback(async () => {
    await refreshProfile()
  }, [refreshProfile])

  const logout = useCallback(async () => {
    await logOut()
  }, [logOut])

  return { user: mappedUser, loading: !authReady, refetch, logout }
}
