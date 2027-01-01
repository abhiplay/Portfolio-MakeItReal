"use client";

import { Suspense, lazy, useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { useNavigate } from "react-router";
import { WordsPullUp } from "@/components/ui/prisma-hero";

// The Rive runtime and the file load on demand, so they stay out of the main bundle.
// If it cannot be loaded, the lab goes without it: an error here would take the whole page down.
const RiveEmbed = lazy(() => import("@/components/ui/rive-embed").catch(() => ({ default: () => <></> })));

/* ---------------- Chapter 05 — The lab ----------------
   Reference layout: numbered label, headline + copy left, explore link
   right, six thumbnail cards. Answers: WHAT IS HE EXPLORING? */

export const TOPICS = [
  {
    label: "AI and products",
    img: "https://images.unsplash.com/photo-1620712943543-bcc4688e7485?w=600&auto=format&fit=crop&q=70",
  },
  {
    label: "Interaction ideas",
    href: "/interaction-ideas",
    img: "https://images.unsplash.com/photo-1541701494587-cb58502866ab?w=600&auto=format&fit=crop&q=70",
  },
  {
    label: "Prototypes",
    img: "https://images.unsplash.com/photo-1557672172-298e090bd0f1?w=600&auto=format&fit=crop&q=70",
  },
  {
    label: "Coding for fun",
    img: "https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=600&auto=format&fit=crop&q=70",
  },
  {
    label: "Reusable design parts",
    img: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=600&auto=format&fit=crop&q=70",
  },
  {
    label: "Early product ideas",
    img: "https://images.unsplash.com/photo-1635070041078-e363dbe005cb?w=600&auto=format&fit=crop&q=70",
  },
];

// Cards without a page of their own go to the playground on the Work page.
const CARD_HREF = "/allprojects#playground";
const hrefOf = (i: number) => (TOPICS[i] as { href?: string }).href ?? CARD_HREF;

/* ---------------- VHS tapes ----------------
   Each experiment is a tape sleeve on a shelf. On hover the tape is pulled
   out a little and plays: scanlines, one tracking sweep and a running
   timecode. The playback is only a look; it shows the cover, not a clip. */

function Timecode() {
  // Mounted only while a tape plays, so it always starts from zero.
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, []);
  const mm = String(Math.floor(seconds / 60)).padStart(2, "0");
  const ss = String(seconds % 60).padStart(2, "0");
  return <>{`00:${mm}:${ss}`}</>;
}

function VhsTape({ index, label, img, active }: { index: number; label: string; img: string; active: boolean }) {
  return (
    <div className="relative aspect-[4/5] w-full overflow-hidden rounded-lg bg-[#141414]">
      <img
        src={img}
        alt=""
        loading="lazy"
        className={`absolute inset-0 h-full w-full object-cover transition-[filter] duration-300 ${
          active ? "saturate-[1.15] contrast-110" : "saturate-50 brightness-75"
        }`}
      />

      {/* Top band: format marks, like the printed edge of a sleeve. */}
      <div className="absolute inset-x-0 top-0 flex items-center justify-between bg-black/70 px-3 py-2 font-mono text-[10px] leading-none text-neutral-300">
        <span className="font-bold tracking-wider">VHS</span>
        <span>T-120</span>
      </div>

      {/* Label sticker with the experiment name. */}
      <div className="absolute inset-x-3 bottom-3 rounded-[4px] bg-[#E1E0CC] px-3 py-2 text-black">
        <p className="font-mono text-[10px] leading-none text-black/60">No. {String(index + 1).padStart(2, "0")}</p>
        <p className="mt-1 text-[13px] font-medium leading-tight">{label}</p>
      </div>

      {active && (
        <>
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-[repeating-linear-gradient(to_bottom,rgba(0,0,0,0.28)_0_1px,transparent_1px_3px)]"
          />
          <div
            aria-hidden
            className="vhs-track pointer-events-none absolute inset-x-0 top-0 h-[14%] bg-white/25 mix-blend-overlay"
          />
          <div className="absolute left-3 top-10 flex items-center gap-1.5 font-mono text-[11px] leading-none text-white [text-shadow:0_1px_2px_rgba(0,0,0,0.9)]">
            <svg aria-hidden viewBox="0 0 10 10" className="h-2.5 w-2.5 fill-current">
              <path d="M2 1l7 4-7 4z" />
            </svg>
            PLAY
          </div>
          <div className="absolute right-3 top-10 font-mono text-[11px] leading-none text-white [text-shadow:0_1px_2px_rgba(0,0,0,0.9)]">
            <Timecode />
          </div>
        </>
      )}
    </div>
  );
}

export function Lab() {
  const navigate = useNavigate();
  // The Rive layer covers the cards and takes the pointer, so the cards track their own hover and click from its events.
  const [hovered, setHovered] = useState<number | null>(null);
  const cardRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  // The figure is for wider screens only. On phones it is not loaded at all.
  const [wide, setWide] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const update = () => setWide(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  // Index of the card under a viewport point, or -1.
  const cardAt = (x: number, y: number) =>
    cardRefs.current.findIndex((el) => {
      if (!el) return false;
      const r = el.getBoundingClientRect();
      return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
    });

  return (
    <section id="lab" data-sticker="tinker time" className="py-20 md:py-28 snap-start">
      <div className="relative">
        {/* Full viewport width, over the heading and cards. The figure gets the real pointer, and the cards get it from the same events. */}
        {wide && (
        <Suspense fallback={null}>
          <div
            className="absolute left-1/2 top-0 z-20 h-full w-screen max-w-[1500px] -translate-x-1/2"
            onPointerMove={(e) => {
              const i = cardAt(e.clientX, e.clientY);
              setHovered(i >= 0 ? i : null);
              // Set directly, so the cursor sees it on this same pointer event.
              if (i >= 0) e.currentTarget.setAttribute("data-cursor", "Play");
              else e.currentTarget.removeAttribute("data-cursor");
            }}
            onPointerLeave={(e) => {
              setHovered(null);
              e.currentTarget.removeAttribute("data-cursor");
            }}
            onClick={(e) => {
              const i = cardAt(e.clientX, e.clientY);
              if (i >= 0) navigate(hrefOf(i));
            }}
          >
            <RiveEmbed
              src="/rive/look.riv"
              artboard="Artboard"
              stateMachine="State Machine 1"
              className="h-full w-full"
            />
          </div>
        </Suspense>
        )}

        <div className="relative h-[140px] md:h-[330px]">
          <div className="absolute bottom-6 left-0">
            <h2 className="font-display mt-4 max-w-3xl text-[clamp(36px,4vw,56px)] font-bold leading-[1.05] tracking-[-0.02em] text-white">
              <WordsPullUp text={"Things I'm\nfiguring out."} />
            </h2>
            <p className="mt-4 max-w-xl text-[17px] leading-[1.6] text-neutral-400">
              A space for experiments, ideas, and creative detours.
            </p>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 lg:grid-cols-6">
          {TOPICS.map((topic, i) => (
            <div key={topic.label}>
              <motion.a
                ref={(el) => {
                  cardRefs.current[i] = el;
                }}
                href={hrefOf(i)}
                onClick={(e) => {
                  e.preventDefault();
                  navigate(hrefOf(i));
                }}
                onPointerEnter={() => {
                  if (!wide) setHovered(i);
                }}
                onPointerLeave={() => {
                  if (!wide) setHovered(null);
                }}
                initial={{ opacity: 0, y: 48 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1], delay: i * 0.12 }}
                className={`block rounded-lg border border-white/10 transition-[translate] duration-300 ease-out ${
                  hovered === i ? "-translate-y-2" : ""
                }`}
              >
                <VhsTape index={i} label={topic.label} img={topic.img} active={hovered === i} />
              </motion.a>
              {/* The shelf this tape sits on, reaching across the gap to its neighbours. */}
              <div aria-hidden className="-mx-2 mt-0 h-2 rounded-[2px] border-t border-white/10 bg-[#1b1a19]" />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
