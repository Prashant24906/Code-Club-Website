"use client"

import { Toaster } from "sonner"
import React from "react"
import { FirebaseErrorBoundary, FirebaseProvider } from "@/lib/firebase/provider"
import { DataCacheProvider } from "@/lib/cache/data-cache"

export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <FirebaseErrorBoundary>
      <FirebaseProvider>
        <DataCacheProvider>
          {children}
          <Toaster position="top-right" richColors />
        </DataCacheProvider>
      </FirebaseProvider>
    </FirebaseErrorBoundary>
  )
}
