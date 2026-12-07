import { Link } from "react-router";
import { Desk } from "@/components/ui/desk";
import { smoothScrollToHref } from "@/components/ui/prisma-hero";

/* ---------------- /interaction-ideas ----------------
   Lab item 02. A list of small interaction experiments, each one playable
   further down the page. Add an entry to IDEAS and render its section below. */

type Idea = { id: string; title: string; blurb: string; tags: string[] };

const IDEAS: Idea[] = [
  {
    id: "desk",
    title: "The desk",
    blurb: "An illustrated desk to explore. Point at the things on it to take a peek, five things to find.",
    tags: ["illustration", "hover", "discovery"],
  },
];

export function InteractionIdeas() {
  return (
    <main className="relative z-10 bg-background">
      <section className="px-6 pb-16 pt-36 sm:px-8 md:px-[120px] md:pb-24 md:pt-44">
        <Link to="/#lab" className="text-sm text-neutral-400 transition-colors hover:text-white">
          ← Back to the lab
        </Link>
        <p className="mt-10 font-mono text-[12px] text-neutral-500">LAB / No. 02</p>
        <h1 className="font-display mt-3 max-w-3xl text-[clamp(40px,5vw,72px)] font-bold leading-[1.02] tracking-[-0.02em] text-white">
          Interaction ideas
        </h1>
        <p className="mt-5 max-w-xl text-[17px] leading-[1.6] text-neutral-400">
          Small experiments in how things feel when you touch them. Pick one and play.
        </p>

        <ol className="mt-14 border-t border-white/10">
          {IDEAS.map((idea, i) => (
            <li key={idea.id} className="border-b border-white/10">
              <a
                href={"#" + idea.id}
                onClick={(e) => {
                  e.preventDefault();
                  smoothScrollToHref("#" + idea.id);
                }}
                className="group grid grid-cols-[48px_1fr_auto] items-baseline gap-4 py-6 md:grid-cols-[72px_1fr_1.4fr_auto] md:gap-8"
              >
                <span className="font-mono text-[13px] text-neutral-500">{String(i + 1).padStart(2, "0")}</span>
                <span className="font-display text-[22px] font-bold text-white md:text-[28px]">{idea.title}</span>
                <span className="col-span-3 col-start-2 text-[15px] leading-[1.55] text-neutral-400 md:col-span-1 md:col-start-auto">
                  {idea.blurb}
                  <span className="mt-2 flex flex-wrap gap-2">
                    {idea.tags.map((t) => (
                      <span key={t} className="rounded-full border border-white/15 px-2.5 py-0.5 text-[12px] text-neutral-400">
                        {t}
                      </span>
                    ))}
                  </span>
                </span>
                <span className="row-start-1 col-start-3 text-neutral-500 transition-transform duration-300 group-hover:translate-y-1 group-hover:text-[#FF4B16] md:col-start-4">
                  ↓
                </span>
              </a>
            </li>
          ))}
          <li className="grid grid-cols-[48px_1fr] items-baseline gap-4 py-6 text-neutral-600 md:grid-cols-[72px_1fr] md:gap-8">
            <span className="font-mono text-[13px]">{String(IDEAS.length + 1).padStart(2, "0")}</span>
            <span className="text-[15px]">More on the way.</span>
          </li>
        </ol>
      </section>

      {/* 01 — the desk */}
      <Desk />
    </main>
  );
}
