"use client"

import React, { useEffect } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Shield, Loader2 } from "lucide-react"
import { useFirebase } from "@/lib/firebase/provider"
import { ParticleBackground } from "@/components/layout/particle-background"
import { AdminNavbar } from "@/components/admin/admin-navbar"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"

export default function ProtectedAdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const { user, authReady, adminChecked, isAdmin } = useFirebase()
  const router = useRouter()

  useEffect(() => {
    if (authReady && adminChecked && (!user || !isAdmin)) {
      router.replace("/admin")
    }
  }, [authReady, adminChecked, user, isAdmin, router])

  if (!authReady || !adminChecked) {
    return (
      <main className="relative min-h-screen flex flex-col items-center justify-center gap-3">
        <ParticleBackground />
        <Loader2 className="h-8 w-8 animate-spin text-sky-400" />
        <p className="text-sm text-muted-foreground">Verifying admin access…</p>
      </main>
    )
  }

  if (!user || !isAdmin) {
    return (
      <main className="relative min-h-screen">
        <AdminNavbar />
        <ParticleBackground />
        <div className="container mx-auto px-4 pt-32 pb-20">
          <Card className="glass-card max-w-md mx-auto p-8 text-center">
            <Shield className="h-14 w-14 text-cyan-400 mx-auto mb-4" />
            <h1 className="text-2xl font-bold text-foreground mb-2">Admin Access Required</h1>
            <p className="text-sm text-muted-foreground mb-6">
              Enter the admin password to access this section.
            </p>
            <Button asChild className="w-full bg-cyan-600 hover:bg-cyan-700">
              <Link href="/admin">Go to Admin Password Login</Link>
            </Button>
          </Card>
        </div>
      </main>
    )
  }

  return <>{children}</>
}
