"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { ArrowLeft, Calendar, Loader2 } from "lucide-react"
import { getEventById } from "@/lib/firebase/firestore-service"
import { EventDetailsClient } from "@/components/events/EventDetailsClient"
import type { ClubEvent } from "@/lib/cache/data-cache"

export function EventByIdClient({ id }: { id: string }) {
  const [event, setEvent] = useState<ClubEvent | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    setLoading(true)
    getEventById(id)
      .then((data) => {
        if (active) setEvent(data)
      })
      .catch(() => {
        if (active) setEvent(null)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [id])

  if (loading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center gap-3 px-4">
        <Loader2 className="h-8 w-8 animate-spin text-sky-400" />
        <p className="text-sm text-muted-foreground">Loading event details…</p>
      </div>
    )
  }

  if (!event) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center px-4 text-center">
        <div className="glass-card rounded-3xl p-10 max-w-md w-full border border-white/10">
          <Calendar className="h-12 w-12 text-sky-400/70 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-foreground mb-2">Event not found</h1>
          <p className="text-sm text-muted-foreground mb-6">
            This event may have been removed or the link is no longer valid.
          </p>
          <Link
            href="/events"
            className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90 transition-opacity"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Events
          </Link>
        </div>
      </div>
    )
  }

  return <EventDetailsClient event={event} backHref="/events" />
}
