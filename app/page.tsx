import { Navbar } from "@/components/layout/navbar";
import { Hero } from "@/components/home/hero";
import { About } from "@/components/home/about";
import { HomePreview } from "@/components/home/home-preview";
import { Footer } from "@/components/layout/footer";
import { ParticleBackground } from "@/components/layout/particle-background";

export default function Home() {
  return (
    <main className="relative min-h-screen">
      <ParticleBackground />
      <Navbar />
      <Hero />
      <About />
      <HomePreview />
      <Footer />
    </main>
  );
}
