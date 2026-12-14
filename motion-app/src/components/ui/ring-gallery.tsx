import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { MODEL_URL, RING_CARDS, placeholderColors } from "@/components/ui/ring-gallery-data";
import { WORK } from "@/App";
import { slugOf } from "@/lib/slug";
import { storyFor } from "@/data/case-studies";
import { getLenis } from "@/lib/lenis";
import SkyDescent from "@/components/ui/sky-descent";
import type { HoverInfo, SceneController } from "@/components/ui/ring-gallery-scene";

/* A tall scroll track with a sticky stage. A three.js scene sits in the stage:
   four rings of cards around a figure. Scrolling through the track brings the
   camera down from above to a low view inside the rings. The scene code is
   loaded on demand, so it does not weigh on the first page load. */


// The first few sentences of a longer text, kept to about a paragraph.
function firstSentences(text: string, max = 3, chars = 360) {
  const parts = text.match(/[^.!?]+[.!?]+(\s|$)/g) ?? [text];
  let out = "";
  for (const p of parts.slice(0, max)) {
    if (out && (out + p).length > chars) break;
    out += p;
  }
  return out.trim();
}

/* What the viewer shows about a project: a one-line summary, a short paragraph,
   key facts (year, client, role and so on) and the outcome, all from the Work data. */
function projectInfo(title: string, href?: string) {
  // by title, so a card that links to a live site still finds its project
  const slug = href?.startsWith("/work/") ? href.slice(6) : null;
  const p = href ? WORK.find((w) => slugOf(w.title) === (slug ?? slugOf(title))) : undefined;
  if (!p) return null;
  const facts: { label: string; value: string }[] = [];
  const add = (label: string, value?: string) => {
    if (value && !facts.some((f) => f.label === label)) facts.push({ label, value });
  };
  add("Year", p.year);
  add("Client", p.client);
  storyFor(slugOf(p.title), p).hero.meta?.forEach((m) => add(m.label === "My role" ? "Role" : m.label, m.value));
  add("Role", p.services?.replace(/\s*\|\s*/g, " · "));
  const about = p.context ? firstSentences(p.context) : "";
  return {
    summary: p.summary,
    about: about && about !== p.summary ? about : "",
    facts: facts.slice(0, 6),
    outcome: p.outcome ? firstSentences(p.outcome, 1, 220) : "",
  };
}

export default function RingGallery() {
  const trackRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const headRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<SceneController | null>(null);
  const [hover, setHover] = useState<HoverInfo | null>(null);
  const [open, setOpen] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);
  const reduced =
    typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const stageRef = useRef<HTMLDivElement>(null);
  // Entrance: plays once, the first time the stage is almost fully in view.
  const [shown, setShown] = useState(reduced);
  const wantIntro = useRef(false);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || reduced) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries[0].isIntersecting) return;
        io.disconnect();
        setShown(true);
        wantIntro.current = true;
        sceneRef.current?.playIntro();
      },
      // start when the gallery has almost filled the screen, so the whole rise is in view
      { threshold: 0.85 },
    );
    io.observe(stage);
    return () => io.disconnect();
  }, [reduced]);

  const onOpen = useCallback((i: number) => setOpen(i), []);

  // Build the scene once the section is near the viewport.
  useEffect(() => {
    const track = trackRef.current;
    const canvas = canvasRef.current;
    if (!track || !canvas) return;
    let disposed = false;
    let ctrl: SceneController | null = null;
    let st: ScrollTrigger | null = null;
    let ro: ResizeObserver | null = null;

    const start = () => {
      import("@/components/ui/ring-gallery-scene")
        .then(({ createRingScene }) => {
          if (disposed) return;
          try {
            ctrl = createRingScene({
              canvas,
              cards: RING_CARDS,
              reduced,
              onHover: setHover,
              onOpen,
              modelUrl: MODEL_URL,
            });
          } catch {
            setFailed(true);
            return;
          }
          sceneRef.current = ctrl;
          // the section may already be in view by the time the scene has loaded
          if (wantIntro.current) ctrl.playIntro();
          gsap.registerPlugin(ScrollTrigger);
          if (reduced) {
            ctrl.setProgress(0.5);
          } else {
            st = ScrollTrigger.create({
              trigger: track,
              start: "top top",
              end: "bottom bottom",
              scrub: true,
              onUpdate: (self) => {
                ctrl?.setProgress(self.progress);
                if (headRef.current) {
                  headRef.current.style.opacity = String(Math.max(0, 1 - self.progress * 3.2));
                }
              },
            });
          }
          ro = new ResizeObserver(() => ctrl?.resize());
          ro.observe(canvas);
        })
        .catch(() => setFailed(true));
    };

    const io = new IntersectionObserver(
      (entries) => {
        const on = entries[0].isIntersecting;
        if (on && !ctrl && !disposed) start();
        ctrl?.setPaused(!on);
      },
      { rootMargin: "300px 0px" },
    );
    io.observe(track);

    return () => {
      disposed = true;
      io.disconnect();
      ro?.disconnect();
      st?.kill();
      ctrl?.dispose();
      sceneRef.current = null;
    };
  }, [reduced, onOpen]);

  // Exit: as the next section slides up over the gallery, the gallery falls behind at half
  // speed and dims, so the next section reads as a sheet passing over it.
  const shadeRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const track = trackRef.current;
    const stage = stageRef.current;
    if (!track || !stage || reduced) return;
    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        scrollTrigger: { trigger: track, start: "bottom bottom", end: "bottom top", scrub: true },
      });
      tl.fromTo(stage, { y: 0 }, { y: () => window.innerHeight * 0.5, ease: "none" }, 0);
      tl.fromTo(shadeRef.current, { opacity: 0 }, { opacity: 0.55, ease: "none" }, 0);
    }, track);
    return () => ctx.revert();
  }, [reduced]);

  // The viewer: Esc and arrows, and Lenis stops while it is open.
  useEffect(() => {
    if (open === null) return;
    getLenis()?.stop();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
      else if (e.key === "ArrowRight") setOpen((i) => (i === null ? i : (i + 1) % RING_CARDS.length));
      else if (e.key === "ArrowLeft")
        setOpen((i) => (i === null ? i : (i - 1 + RING_CARDS.length) % RING_CARDS.length));
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      getLenis()?.start();
    };
  }, [open]);

  const hovered = hover ? RING_CARDS[hover.index] : null;
  const cur = open !== null ? RING_CARDS[open] : null;
  const info = cur ? projectInfo(cur.title, cur.href) : null;

  return (
    <>
    {/* lead-in: drop through the clouds from the hero into the gallery */}
    <SkyDescent />
    <section
      ref={trackRef}
      id="ring-gallery"
      data-sticker="Gallery"
      className="relative z-10 bg-[#FAFAFA]"
      style={{ height: reduced ? "100svh" : "400vh" }}
    >
      <div ref={stageRef} className="sticky top-0 h-svh w-full origin-top overflow-hidden will-change-transform">
        {/* darkens as the next section slides over */}
        <div ref={shadeRef} aria-hidden className="pointer-events-none absolute inset-0 z-30 bg-black opacity-0" />
        <canvas
          ref={canvasRef}
          className="absolute inset-0 h-full w-full"
          style={{ touchAction: "pan-y" }}
          aria-label="Gallery of projects arranged in rings"
        />

        {/* text fades up once the rings have risen in */}
        <div
          className={
            "pointer-events-none absolute inset-0 transition-[opacity,transform] duration-700 ease-out motion-reduce:transition-none " +
            (shown ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0")
          }
          style={{ transitionDelay: shown && !reduced ? "900ms" : "0ms" }}
        >
        <div ref={headRef} className="pointer-events-none absolute inset-0">
          <div className="absolute inset-0 grid place-items-center px-6">
            <h2 className="text-center font-medium leading-[1.02] tracking-tight text-[#17130f]" style={{ fontSize: "min(4.6svh, 6vw)" }}>
              I make <em className="font-serif font-normal">complex</em>
              <br />feel simple.
            </h2>
          </div>
          <p className="absolute left-6 top-1/2 hidden max-w-[22ch] -translate-y-1/2 text-sm leading-snug text-[#17130f] md:left-[60px] md:block">
            Seven years designing for edtech, SaaS and 3D commerce, from school dashboards to virtual stores.
          </p>
          <p className="absolute right-6 top-1/2 hidden max-w-[24ch] -translate-y-1/2 text-sm leading-snug text-[#17130f] md:right-[60px] md:block">
            Each ring holds a piece of me: my projects up front, how I work around them. Tap a card to read it.
          </p>
        </div>

        <p className="pointer-events-none absolute bottom-6 left-6 text-xs uppercase tracking-[0.25em] text-[#17130f]/50 md:left-[60px]">
          Scroll to step inside. Drag a ring to spin it.
        </p>
        </div>

        {failed && (
          <p className="absolute inset-0 grid place-items-center text-black/60">
            The 3D gallery needs WebGL, which this browser does not offer.
          </p>
        )}

        <AnimatePresence>
          {hovered && hover && open === null && (
            <motion.div
              key="hover"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="pointer-events-none absolute z-10 w-60 rounded-xl border border-black/10 bg-white/70 p-4 text-[#17130f] backdrop-blur-md"
              style={{ left: Math.min(hover.x + 18, (canvasRef.current?.clientWidth ?? 800) - 250), top: hover.y + 18 }}
            >
              <p className="text-[11px] uppercase tracking-[0.2em] text-black/50">
                {String(hover.index + 1).padStart(2, "0")}
              </p>
              <p className="mt-1 text-lg font-bold">{hovered.title}</p>
              <p className="mt-1 text-sm text-black/60">{hovered.line}</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <ul className="sr-only">
        {RING_CARDS.map((c, i) => (
          <li key={i}>{c.title}</li>
        ))}
      </ul>

      {/* the viewer goes on <body>, above the site header */}
      {createPortal(
      <AnimatePresence>
        {cur && open !== null && (
          <motion.div
            key="viewer"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] grid place-items-center bg-black/80 p-6 backdrop-blur-sm"
            onClick={() => setOpen(null)}
            role="dialog"
            aria-modal="true"
            aria-label={cur.title}
          >
            <div
              data-lenis-prevent
              className="grid max-h-[calc(100svh-48px)] w-full max-w-6xl gap-6 overflow-y-auto md:grid-cols-[1.35fr_1fr] md:items-center md:gap-10"
              onClick={(e) => e.stopPropagation()}
            >
              {cur.img ? (
                // the whole image, at its own shape, so nothing is cropped
                <img
                  src={cur.img}
                  alt=""
                  className="mx-auto block h-auto max-h-[70svh] w-auto max-w-full rounded-2xl object-contain"
                />
              ) : (
                <div
                  className="aspect-[16/10] w-full overflow-hidden rounded-2xl"
                  style={{
                    background: `linear-gradient(135deg, ${placeholderColors(open)[0]}, ${placeholderColors(open)[1]})`,
                  }}
                />
              )}
              <div className="flex flex-col text-white">
                <p className="text-xs uppercase tracking-[0.2em] text-white/50">
                  {String(open + 1).padStart(2, "0")} / {RING_CARDS.length}
                </p>
                <h3 className="mt-2 text-3xl font-bold leading-tight">{cur.title}</h3>
                <p className="mt-1 text-sm text-white/60">{cur.line}</p>
                {info?.summary && <p className="mt-5 text-[17px] font-medium leading-snug text-white">{info.summary}</p>}
                {info?.about && <p className="mt-3 text-[15px] leading-relaxed text-white/70">{info.about}</p>}
                {!info && <p className="mt-5 text-[17px] font-medium leading-snug text-white">{cur.about ?? "A new project goes here."}</p>}
                {info && info.facts.length > 0 && (
                  <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-3 border-t border-white/15 pt-5 text-sm">
                    {info.facts.map((f) => (
                      <div key={f.label}>
                        <dt className="text-[11px] uppercase tracking-[0.16em] text-white/45">{f.label}</dt>
                        <dd className="mt-0.5 text-white/90">{f.value}</dd>
                      </div>
                    ))}
                  </dl>
                )}
                {info?.outcome && (
                  <p className="mt-5 rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm leading-relaxed text-white/85">
                    <span className="mr-2 text-[11px] uppercase tracking-[0.16em] text-[#FF8A5C]">Outcome</span>
                    {info.outcome}
                  </p>
                )}
                <div className="mt-7 flex flex-wrap items-center gap-2">
                  {cur.href && /^https?:\/\//.test(cur.href) ? (
                    // an outside site: open it in a new tab
                    <a
                      href={cur.href}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-black"
                    >
                      Open live link ↗
                    </a>
                  ) : cur.href && (
                    <Link
                      to={cur.href}
                      onClick={() => setOpen(null)}
                      className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-black"
                    >
                      Open project
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={() => setOpen((i) => (i === null ? i : (i - 1 + RING_CARDS.length) % RING_CARDS.length))}
                    className="rounded-full border border-white/25 px-3 py-2 text-sm"
                    aria-label="Previous"
                  >
                    ←
                  </button>
                  <button
                    type="button"
                    onClick={() => setOpen((i) => (i === null ? i : (i + 1) % RING_CARDS.length))}
                    className="rounded-full border border-white/25 px-3 py-2 text-sm"
                    aria-label="Next"
                  >
                    →
                  </button>
                  <button
                    type="button"
                    onClick={() => setOpen(null)}
                    className="rounded-full border border-white/25 px-3 py-2 text-sm"
                    aria-label="Close"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>,
      document.body,
      )}
    </section>
    </>
  );
}
