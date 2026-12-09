import { Link } from "react-router";
import { About } from "@/components/ui/about";
import { HowIBuild } from "@/components/ui/how-i-build";
import { ClientTestimonials } from "@/components/ui/client-testimonials";

/* ---------------- /about ----------------
   The About section on its own page: the badge, the story, the CV and the
   tools, then how I work, step by step. A short dark footer sends people on to the work. */

export function AboutPage() {
  return (
    <main className="relative z-10 bg-background">
      <About />
      {/* 60px sides on desktop, lined up with the profile above */}
      <div className="px-6 sm:px-8 md:px-[60px]">
        <HowIBuild />
      </div>
      {/* Kind words from collaborators, after how I work */}
      <div data-sticker="kind words" className="px-6 py-20 sm:px-8 md:px-[120px] md:py-24">
        <ClientTestimonials />
      </div>
      <section className="px-6 py-20 text-center sm:px-8 md:px-[120px] md:py-28">
        <p className="font-display text-[clamp(36px,4vw,56px)] font-bold leading-[1.05] tracking-[-0.02em] text-white">
          Want to see
          <br />
          what I made?
        </p>
        <Link
          to="/allprojects"
          className="glass-hover mt-10 inline-flex items-center gap-3 rounded-full bg-white py-2 pl-7 pr-2 text-sm font-bold uppercase tracking-wide text-black"
        >
          See my work
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#FF4B16] text-white">↗</span>
        </Link>
      </section>
    </main>
  );
}
