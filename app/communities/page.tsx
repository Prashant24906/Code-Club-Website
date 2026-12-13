import { Navbar } from "@/components/layout/navbar";
import { Community } from "@/components/sections/communities";
import { ParticleBackground } from "@/components/layout/particle-background";
import { PageHero } from "@/components/layout/page-hero";

export const metadata = {
  title: "Community | CoDE Club",
  description:
    "Explore and join CoDE Club's WhatsApp communities — Web Dev, DSA, AI/ML, App Dev, Cybersecurity, and more.",
};

export default function CommunityPage() {
  return (
    <main className="relative min-h-screen">
      <ParticleBackground />
      <Navbar />
      <div className="pt-20">
        <PageHero
          title="Our"
          highlight="Communities"
          subtitle="Active WhatsApp groups covering every tech domain — pick your niche and join the conversation."
          badge="WhatsApp Groups"
        />
        <Community />
      </div>
    </main>
  );
}
