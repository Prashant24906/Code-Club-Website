import { Navbar } from "@/components/layout/navbar"
import { ParticleBackground } from "@/components/layout/particle-background"
import { EventByIdClient } from "@/components/events/EventByIdClient"

interface Props {
  params: Promise<{ id: string }>
}

export async function generateMetadata() {
  return {
    title: "Event Details | CoDE Club",
    description: "Event details and registration from CoDE Club.",
  }
}

export default async function EventPage({ params }: Props) {
  const { id } = await params

  return (
    <main className="relative min-h-screen">
      <ParticleBackground />
      <Navbar />
      <div className="pt-20">
        <EventByIdClient id={id} />
      </div>
    </main>
  )
}
