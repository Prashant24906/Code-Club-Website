"use client"

export function ParticleBackground() {
  return (
    <div
      className="fixed inset-0 -z-10 overflow-hidden pointer-events-none bg-[#02040a]"
      aria-hidden="true"
    >
      {/* Uploaded cosmic background video rendered cleanly and unaltered */}
      <video
        autoPlay
        loop
        muted
        playsInline
        preload="auto"
        className="h-full w-full object-cover opacity-100 motion-reduce:hidden"
      >
        <source
          src="/assets/aistudio/motionsites-background-9c9750ac_751b87b1.mp4"
          type="video/mp4"
        />
      </video>
    </div>
  )
}
