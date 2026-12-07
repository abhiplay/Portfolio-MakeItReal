import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { IMG_BASE } from "@/components/ui/cloud-ledge-hero";
import { RING_CARDS } from "@/components/ui/ring-gallery-data";
import { getLenis } from "@/lib/lenis";

/* First visit per browser session: an orange tabby chases a ball of yarn while the
   site's heavy parts load behind it. The unwound thread is the progress line. */

const SEEN_KEY = "cat-loader-seen";
const MIN_MS = 1200; // never flash
const MAX_MS = 8000; // never hold the site hostage
const POUNCE_MS = 750;
const FADE_MS = 600;

const seenThisSession = () => {
  try {
    return sessionStorage.getItem(SEEN_KEY) === "1";
  } catch {
    return false;
  }
};

/* --- "is the loader out of the way?" store, so the hero can hold its build-in --- */
let loaderDone = typeof window === "undefined" || seenThisSession();
const listeners = new Set<() => void>();
const markDone = () => {
  if (loaderDone) return;
  loaderDone = true;
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
export const useCatLoaderDone = () => useSyncExternalStore(subscribe, () => loaderDone, () => true);

/* --- what gets loaded; a failure counts as done --- */
const loadImg = (src: string) =>
  new Promise<void>((resolve) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => (img.decode ? img.decode().catch(() => {}) : Promise.resolve()).then(() => resolve());
    img.onerror = () => resolve();
    img.src = src;
  });

const preloadTasks = (): Promise<unknown>[] => [
  document.fonts?.ready ?? Promise.resolve(),
  loadImg(IMG_BASE + "sky.webp"),
  loadImg(IMG_BASE + "cliff.webp"),
  import("@/components/ui/ring-gallery-scene"),
  ...RING_CARDS.flatMap((c) => (c.img ? [loadImg(c.img)] : [])),
  fetch("/rive/look.riv"),
  loadImg("/art/contact-moon.webp"),
];

type Phase = "chase" | "pounce" | "fade";

// what the cat is up to, in order, as the percentage climbs
const LINES = [
  "stretching…",
  "sniffing the fonts…",
  "stalking the clouds…",
  "batting at the 3D rings…",
  "chasing project pictures…",
  "wiggling for the pounce…",
];
// where along the trail the paw prints sit (0 to 1)
const PRINTS = [0.08, 0.2, 0.32, 0.44, 0.56, 0.68, 0.8, 0.92];
// background fluff: position (%), size (px), delay and duration (s)
const FLUFF = [
  { x: 14, y: 30, s: 6, d: 0, t: 9 },
  { x: 28, y: 68, s: 4, d: -3, t: 11 },
  { x: 46, y: 22, s: 5, d: -6, t: 10 },
  { x: 62, y: 74, s: 7, d: -1.5, t: 12 },
  { x: 78, y: 34, s: 4, d: -4.5, t: 9.5 },
  { x: 88, y: 62, s: 5, d: -7, t: 13 },
];

export function CatLoader() {
  const [show] = useState(() => !loaderDone);
  const [gone, setGone] = useState(false);
  const [phase, setPhase] = useState<Phase>("chase");
  const rootRef = useRef<HTMLDivElement>(null);
  const pctRef = useRef<HTMLSpanElement>(null);
  const lineRef = useRef<HTMLParagraphElement>(null);
  const skipRef = useRef<() => void>(() => {});

  // the static boot screen from index.html has done its job
  useEffect(() => {
    document.getElementById("boot")?.remove();
  }, []);

  useEffect(() => {
    if (!show) return;
    const root = rootRef.current!;
    const html = document.documentElement;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    html.setAttribute("aria-busy", "true");

    const tasks = preloadTasks();
    const total = tasks.length;
    let settled = 0;
    tasks.forEach((t) => Promise.resolve(t).catch(() => {}).finally(() => settled++));

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const start = performance.now();
    let shown = 0;
    let lastPct = -1;
    let raf = 0;
    let finished = false;
    const timers: number[] = [];
    let released = false;
    const release = () => {
      if (released) return;
      released = true;
      document.body.style.overflow = prevOverflow;
      html.removeAttribute("aria-busy");
      getLenis()?.start();
    };

    const finish = (instant: boolean) => {
      if (finished) return;
      finished = true;
      cancelAnimationFrame(raf);
      root.style.setProperty("--p", "1");
      if (pctRef.current) pctRef.current.textContent = "100%";
      if (lineRef.current) lineRef.current.textContent = "got it!";
      try {
        sessionStorage.setItem(SEEN_KEY, "1");
      } catch {
        /* private mode: shows again next time, fine */
      }
      const fade = () => {
        setPhase("fade");
        release();
        markDone(); // the hero builds in while the cream fades away
        timers.push(window.setTimeout(() => setGone(true), FADE_MS));
      };
      if (instant) fade();
      else {
        setPhase("pounce");
        timers.push(window.setTimeout(fade, POUNCE_MS));
      }
    };
    skipRef.current = () => finish(true);

    const tick = (now: number) => {
      const elapsed = now - start;
      // Lenis is created by App after this effect runs: stop it once it exists
      getLenis()?.stop();
      const target = elapsed >= MAX_MS ? 1 : Math.min(settled / total, elapsed / MIN_MS);
      shown = Math.max(shown, shown + (target - shown) * 0.08);
      if (target >= 1 && shown > 0.985) shown = 1;
      root.style.setProperty("--p", shown.toFixed(4));
      const pct = Math.floor(shown * 100);
      if (pct !== lastPct && pctRef.current) {
        // a little bounce on every tenth, and a new line of what the cat is up to
        if (Math.floor(pct / 10) !== Math.floor(lastPct / 10) && lastPct >= 0 && !reduced) {
          pctRef.current.animate([{ transform: "scale(1.35)", color: "#7B4DFF" }, { transform: "scale(1)" }], {
            duration: 380,
            easing: "cubic-bezier(.2,1.4,.4,1)",
          });
        }
        const line = LINES[Math.min(LINES.length - 1, Math.floor((pct / 100) * LINES.length))];
        if (lineRef.current && lineRef.current.textContent !== line) {
          lineRef.current.textContent = line;
          if (!reduced) lineRef.current.animate([{ opacity: 0, transform: "translateY(4px)" }, { opacity: 1, transform: "none" }], { duration: 300 });
        }
        lastPct = pct;
        pctRef.current.textContent = pct + "%";
      }
      if (shown >= 1) finish(false);
      else raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      timers.forEach(clearTimeout);
      release();
    };
  }, [show]);

  if (!show || gone) return null;

  return (
    <div
      ref={rootRef}
      className="cat-loader fixed inset-0 z-[200] flex flex-col items-center justify-center bg-[#F4F0E8] text-[#3A2A20]"
      data-phase={phase}
      style={{ ["--p" as string]: "0" }}
    >
      {/* drifting bits of yarn fluff in the background */}
      <div className="cl-fluff" aria-hidden="true">
        {FLUFF.map((f, i) => (
          <i key={i} style={{ left: f.x + "%", top: f.y + "%", animationDelay: f.d + "s", animationDuration: f.t + "s", width: f.s, height: f.s }} />
        ))}
      </div>

      <div className="cl-track" aria-hidden="true">
        {/* little paw prints appear along the trail as the cat passes */}
        <span className="cl-prints">
          {PRINTS.map((f, i) => (
            <i key={i} style={{ ["--f" as string]: f, ["--r" as string]: i % 2 ? "-1" : "1" }}>
              <PawPrint />
            </i>
          ))}
        </span>
        <span className="cl-thread" />
        <div className="cl-mover">
          <span className="cl-shadow cl-shadow-cat" />
          <span className="cl-dust">
            <i />
            <i />
            <i />
          </span>
          <div className="cl-cat">
            <CrouchedTabby />
          </div>
          <div className="cl-ball-hop">
            <span className="cl-shadow cl-shadow-ball" />
            <div className="cl-ball">
              <YarnBall />
            </div>
          </div>
          <span className="cl-burst">
            {Array.from({ length: 8 }, (_, i) => (
              <i key={i} style={{ ["--a" as string]: i * 45 + "deg" }} />
            ))}
          </span>
          <span className="cl-meow">[ meoow ]</span>
        </div>
      </div>

      <p role="status" aria-live="polite" className="mt-10 font-mono text-xs uppercase tracking-[0.2em] text-[#3A2A20]/70">
        <span className="sr-only">Loading the site, </span>
        <span ref={pctRef} className="cl-pct inline-block">
          0%
        </span>
      </p>
      <p ref={lineRef} aria-hidden="true" className="cl-line mt-2 font-mono text-[11px] tracking-[0.08em] text-[#3A2A20]/50">
        {LINES[0]}
      </p>

      <button
        type="button"
        onClick={() => skipRef.current()}
        className="absolute bottom-8 right-8 rounded-full border border-[#3A2A20]/25 px-4 py-1.5 font-mono text-[11px] uppercase tracking-[0.18em] text-[#3A2A20]/70 transition-colors hover:border-[#3A2A20]/60 hover:text-[#3A2A20] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7B4DFF]"
      >
        Skip
      </button>
    </div>
  );
}

/* --- the art --- */

const COAT = "#E8873A";
const LINE = "#A24E17";
const STRIPE = "#B85A1E";
const CREAM = "#F7DDBC";
const EAR = "#F2A7A0";
const EYE = "#E9B23A";
const NOSE = "#E7837F";

/** Side-on kitten crouched to pounce: rump up, chest low, eyes on the yarn (to the right). */
function CrouchedTabby() {
  return (
    <svg viewBox="0 0 170 112" width="170" height="112" overflow="visible">
      {/* tail: curled high, striped */}
      <g className="cl-tail">
        <path d="M34 60 C 14 52 6 30 18 18 C 28 9 42 16 36 28" fill="none" stroke={LINE} strokeWidth="12" strokeLinecap="round" />
        <path d="M34 60 C 14 52 6 30 18 18 C 28 9 42 16 36 28" fill="none" stroke={COAT} strokeWidth="8" strokeLinecap="round" />
        <path d="M34 60 C 14 52 6 30 18 18 C 28 9 42 16 36 28" fill="none" stroke={STRIPE} strokeWidth="8" strokeDasharray="4 8" />
      </g>

      <g className="cl-rump">
        {/* far hind leg */}
        <ellipse cx="50" cy="101" rx="11" ry="5" fill={STRIPE} />
        {/* haunch, raised */}
        <ellipse cx="44" cy="72" rx="23" ry="21" fill={COAT} stroke={LINE} strokeWidth="2" />
        <path d="M30 60 q8 -6 16 -2 M27 70 q9 -5 18 0 M30 81 q8 -4 15 1" fill="none" stroke={STRIPE} strokeWidth="3" strokeLinecap="round" />
        {/* near hind paw */}
        <ellipse cx="38" cy="102" rx="13" ry="5.5" fill={CREAM} stroke={LINE} strokeWidth="2" />
      </g>

      {/* body, sloping down to the chest */}
      <path d="M40 56 C 62 54 92 66 112 80 C 118 88 112 98 100 98 L 54 94 C 38 92 30 76 40 56 Z" fill={COAT} stroke={LINE} strokeWidth="2" />
      <path d="M58 60 q3 8 0 14 M72 64 q3 8 0 15 M86 70 q3 7 0 14" fill="none" stroke={STRIPE} strokeWidth="3.2" strokeLinecap="round" />
      <path d="M60 94 C 78 98 96 99 106 96 C 100 90 90 88 76 89 Z" fill={CREAM} />

      {/* far front leg */}
      <path d="M100 92 L 124 101" stroke={STRIPE} strokeWidth="10" strokeLinecap="round" />
      {/* near front leg: the batting paw */}
      <g className="cl-paw">
        <path d="M96 92 L 128 102" stroke={LINE} strokeWidth="12" strokeLinecap="round" />
        <path d="M96 92 L 128 102" stroke={COAT} strokeWidth="8" strokeLinecap="round" />
        <ellipse cx="132" cy="103" rx="9" ry="5" fill={CREAM} stroke={LINE} strokeWidth="2" />
      </g>

      {/* head, low and forward */}
      <g className="cl-head">
        <g className="cl-ear-back">
          <path d="M108 60 L 110 36 L 124 52 Z" fill={COAT} stroke={LINE} strokeWidth="2" strokeLinejoin="round" />
          <path d="M111 55 L 112 42 L 120 52 Z" fill={EAR} />
        </g>
        <g className="cl-ear-front">
          <path d="M126 52 L 140 34 L 144 58 Z" fill={COAT} stroke={LINE} strokeWidth="2" strokeLinejoin="round" />
          <path d="M130 52 L 139 41 L 141 55 Z" fill={EAR} />
        </g>
        <ellipse cx="128" cy="72" rx="24" ry="20" fill={COAT} stroke={LINE} strokeWidth="2" />
        <path d="M122 54 l1 7 M128 53 l0 7 M134 54 l-1 7" stroke={STRIPE} strokeWidth="2.6" strokeLinecap="round" />
        <path d="M106 72 l7 1 M106 78 l7 -1" stroke={STRIPE} strokeWidth="2.4" strokeLinecap="round" />
        {/* muzzle */}
        <ellipse cx="143" cy="82" rx="10" ry="7" fill={CREAM} />
        <path d="M146 77 l4 0 l-2 3 Z" fill={NOSE} />
        <path d="M148 80 q-1 4 -4 4 M148 80 q1 4 4 3" fill="none" stroke={LINE} strokeWidth="1.4" strokeLinecap="round" />
        {/* eyes, wide, fixed on the ball */}
        <g className="cl-eyes">
          <ellipse cx="127" cy="70" rx="6.5" ry="7.5" fill={EYE} stroke={LINE} strokeWidth="1.5" />
          <ellipse cx="141" cy="70" rx="5.2" ry="6.8" fill={EYE} stroke={LINE} strokeWidth="1.5" />
          {/* pupils follow the rolling ball, then go huge for the pounce */}
          <g className="cl-pupils">
            <ellipse className="cl-pupil" cx="129.5" cy="70.5" rx="3.6" ry="5.4" fill="#2A1A12" />
            <ellipse className="cl-pupil" cx="143" cy="70.5" rx="3" ry="5" fill="#2A1A12" />
            <circle cx="128" cy="67.5" r="1.6" fill="#fff" />
            <circle cx="141.6" cy="67.5" r="1.3" fill="#fff" />
          </g>
        </g>
        {/* whiskers */}
        <g className="cl-whiskers">
          <path d="M150 82 l14 -3 M150 85 l14 1 M149 87 l12 4" stroke={LINE} strokeWidth="1" strokeLinecap="round" opacity=".6" />
        </g>
      </g>

      {/* collar and bell */}
      <path d="M108 84 q6 6 6 14" fill="none" stroke="#2E4DE8" strokeWidth="3.5" strokeLinecap="round" />
      <g className="cl-bell">
        <circle cx="114" cy="99" r="4.6" fill="#F2C14E" stroke="#B8862A" strokeWidth="1.3" />
        <path d="M114 99 l0 3" stroke="#7A5418" strokeWidth="1.3" strokeLinecap="round" />
        <circle cx="112.6" cy="97.6" r="1" fill="#fff" opacity=".8" />
      </g>
    </svg>
  );
}

function PawPrint() {
  return (
    <svg viewBox="0 0 20 20" width="12" height="12" fill="#C9A98A">
      <ellipse cx="10" cy="13" rx="5" ry="4.2" />
      <circle cx="4" cy="7.5" r="2" />
      <circle cx="8" cy="4.5" r="2" />
      <circle cx="12" cy="4.5" r="2" />
      <circle cx="16" cy="7.5" r="2" />
    </svg>
  );
}

function YarnBall() {
  return (
    <svg viewBox="0 0 40 40" width="40" height="40">
      <circle cx="20" cy="20" r="18" fill="#7B4DFF" stroke="#5A2FD6" strokeWidth="1.5" />
      <g fill="none" stroke="#A98BFF" strokeWidth="1.8" strokeLinecap="round">
        <path d="M6 14 C 14 8 28 10 34 18" />
        <path d="M5 22 C 14 15 28 17 35 26" />
        <path d="M9 31 C 16 25 26 26 31 33" />
        <path d="M14 4 C 10 14 12 28 20 37" />
      </g>
    </svg>
  );
}
