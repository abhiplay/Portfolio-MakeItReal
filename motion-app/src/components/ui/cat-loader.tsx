import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useLocation } from "react-router";
import { FONT_HREF, IMG_BASE } from "@/components/ui/cloud-ledge-hero";
import { MODEL_URL, RING_CARDS } from "@/components/ui/ring-gallery-data";
import { TOPICS } from "@/components/ui/lab";
import { getLenis } from "@/lib/lenis";
import { stillLoading } from "@/lib/page-load";
import { fetchOnce } from "@/lib/preload";

/* An orange tabby chases a ball of yarn while a page loads behind it. The unwound thread
   is the progress line. The first page of a browser session opens with it; after that it
   comes back on any page that is still not ready after a moment, and never on a fast one. */

const SEEN_KEY = "cat-loader-seen";
const MIN_MS = 600; // never flash
const LATE_MIN_MS = 1100; // when the cat comes in over a page, it stays long enough to be seen
const GRACE_MS = 500; // a page that is ready sooner than this never shows the cat
const LOOK_MS = 80;
const MAX_MS = 15000; // never hold the site hostage, even on a slow line (the avatar alone is ~2 MB)
const PAGE_MAX_MS = 8000; // other pages open sooner: their pictures and words are there while a 3D scene is still being made ready
const POUNCE_MS = 450; // the fade starts mid-pounce; the pounce finishes as it fades
const FADE_MS = 350; // matches the .cat-loader opacity transition

const seenThisSession = () => {
  try {
    return sessionStorage.getItem(SEEN_KEY) === "1";
  } catch {
    return false;
  }
};

/* Someone who lands on the Metadrob page sees its opening picture first, and the cat only if the rest is slow.
   index.html makes the same check. */
const landedOnMetadrob = () => /^\/work\/metadrob\/?$/.test(window.location.pathname);

/* --- "is the loader out of the way?" store, so the hero can hold its build-in --- */
let loaderDone = typeof window === "undefined" || seenThisSession() || landedOnMetadrob();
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
const loadImg = (src: string, cors = false) =>
  new Promise<void>((resolve) => {
    const img = new Image();
    img.decoding = "async";
    // three.js loads textures with crossOrigin set: match it so the same request is reused
    if (cors) img.crossOrigin = "anonymous";
    img.onload = () => (img.decode ? img.decode().catch(() => {}) : Promise.resolve()).then(() => resolve());
    img.onerror = () => resolve();
    img.src = src;
  });

/* Download a file to warm the browser cache, reporting byte progress, and keep nothing. */
const warm = async (url: string, onProgress: (f: number) => void) => {
  const res = await fetch(url);
  const total = Number(res.headers.get("content-length")) || 0;
  if (!res.body || !total) return void (await res.arrayBuffer());
  const reader = res.body.getReader();
  let got = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    got += value.length;
    onProgress(Math.min(0.99, got / total));
  }
};

/* The two display faces the hero adds itself: add them now (the hero finds the same
   link by its data attribute and reuses it) and wait for the faces it draws with. */
const heroFonts = () =>
  new Promise<void>((resolve) => {
    let link = document.querySelector<HTMLLinkElement>('link[data-cle-font="' + FONT_HREF + '"]');
    const faces = () =>
      Promise.all([document.fonts.load("italic 340 80px Fraunces"), document.fonts.load("500 16px Manrope")]).then(
        () => resolve(),
        () => resolve(),
      );
    if (!link) {
      link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = FONT_HREF;
      link.setAttribute("data-cle-font", FONT_HREF);
      document.head.appendChild(link);
    } else if (link.sheet) return void faces();
    link.addEventListener("load", faces, { once: true });
    link.addEventListener("error", () => resolve(), { once: true });
  });

/* Everything heavy the home page shows, weighted by its rough size in KB, so the
   percentage tracks bytes rather than a count of files. `run` may report its own
   0..1 progress; otherwise a task jumps to done when it settles. */
type Task = { name: string; kb: number; run: (progress: (f: number) => void) => Promise<unknown> };

const preloadTasks = (): Task[] => {
  // the Lab's Rive animation only loads on wide screens
  const wide = window.matchMedia("(min-width: 768px)").matches;
  const tasks: Task[] = [
    { name: "fonts", kb: 60, run: () => document.fonts?.ready ?? Promise.resolve() },
    { name: "hero fonts", kb: 120, run: heroFonts },
    { name: "sky", kb: 180, run: () => loadImg(IMG_BASE + "sky.webp") },
    { name: "cliff", kb: 180, run: () => loadImg(IMG_BASE + "cliff.webp") },
    { name: "3D scene code", kb: 650, run: () => import("@/components/ui/ring-gallery-scene") },
    { name: "avatar", kb: 2050, run: (p) => fetchOnce(MODEL_URL, p) },
    ...RING_CARDS.flatMap((c) => (c.img ? [{ name: c.title, kb: 200, run: () => loadImg(c.img!, true) }] : [])),
    ...TOPICS.map((t) => ({ name: "lab " + t.label, kb: 50, run: () => loadImg(t.img) })),
    { name: "moon", kb: 100, run: () => loadImg("/art/contact-moon.webp") },
  ];
  if (wide)
    tasks.push(
      { name: "rive code", kb: 345, run: () => import("@/components/ui/rive-embed") },
      { name: "rive runtime", kb: 2130, run: (p) => warm("/rive/rive.wasm", p) },
      { name: "rive file", kb: 205, run: (p) => warm("/rive/look.riv", p) },
    );
  return tasks;
};

/* The home page's own files, fetched once and shared by every visit to it. */
const homeLoad = { started: false, share: 0 };
const loadHome = () => {
  if (homeLoad.started) return;
  homeLoad.started = true;
  // each task's share of the total, by size; progress is the weighted sum
  const tasks = preloadTasks();
  const total = tasks.reduce((s, t) => s + t.kb, 0);
  const frac = tasks.map(() => 0);
  const recount = () => (homeLoad.share = frac.every((f) => f === 1) ? 1 : Math.min(0.99, tasks.reduce((s, t, i) => s + t.kb * frac[i], 0) / total));
  const t0 = performance.now();
  tasks.forEach((t, i) => {
    Promise.resolve()
      .then(() => t.run((f) => ((frac[i] = Math.max(frac[i], Math.min(0.99, f))), recount())))
      .catch(() => {})
      .finally(() => {
        frac[i] = 1;
        recount();
        if (import.meta.env.DEV) console.debug(`[loader] ${t.name}: ${Math.round(performance.now() - t0)}ms`);
      });
  });
};

/** How far a page has loaded, 0 to 1. Asked again and again while it loads. */
const watchPage = (path: string): (() => number) => {
  if (path === "/") {
    loadHome();
    return () => homeLoad.share;
  }
  const start = performance.now();
  let most = 0;
  let clear = 0;
  return () => {
    const left = stillLoading();
    most = Math.max(most, left);
    // twice in a row, so the gap between a page appearing and its files being asked for is not taken for the end
    clear = left ? 0 : clear + 1;
    if (clear > 1 && performance.now() - start > LOOK_MS * 2) return 1;
    // what has arrived counts, and the thread keeps creeping while the last piece is on its way
    const creep = 0.92 * (1 - Math.exp(-(performance.now() - start) / 3500));
    return Math.min(0.95, Math.max(creep, most ? 0.9 * (1 - left / most) : 0));
  };
};

type Phase = "chase" | "pounce" | "fade";

// what the cat is up to, in order, as the percentage climbs
const LINES = [
  "stretching…",
  "sniffing the fonts…",
  "stalking the clouds…",
  "batting at the 3D rings…",
  "dragging in the avatar…",
  "untangling the animations…",
  "chasing project pictures…",
  "wiggling for the pounce…",
];
const PAGE_LINES = ["stretching…", "sniffing the fonts…", "chasing the pictures…", "batting at the corners…", "putting things in place…", "wiggling for the pounce…"];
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
  const { pathname } = useLocation();
  // a new page starts afresh
  return <PageCat key={pathname} path={pathname} />;
}

function PageCat({ path }: { path: string }) {
  // the first page of the session opens with the cat, others only when they are slow
  const [first] = useState(() => !loaderDone);
  const [show, setShow] = useState(first);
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
    if (show) return;
    const progress = watchPage(path);
    const start = performance.now();
    const timer = window.setInterval(() => {
      const ready = progress() >= 1;
      if (ready) window.clearInterval(timer);
      else if (performance.now() - start >= GRACE_MS) {
        window.clearInterval(timer);
        setShow(true);
      }
    }, LOOK_MS);
    return () => window.clearInterval(timer);
  }, [show, path]);

  useEffect(() => {
    if (!show) return;
    const lines = path === "/" ? LINES : PAGE_LINES;
    const most = path === "/" ? MAX_MS : PAGE_MAX_MS;
    const least = first ? MIN_MS : LATE_MIN_MS;
    const root = rootRef.current!;
    const html = document.documentElement;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    html.setAttribute("aria-busy", "true");

    const progress = watchPage(path);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const start = performance.now();
    let shown = 0;
    let lastPct = -1;
    let raf = 0;
    let loaded = 0;
    let looked = -LOOK_MS;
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
      if (elapsed - looked >= LOOK_MS) {
        looked = elapsed;
        loaded = progress();
      }
      const target = elapsed >= most ? 1 : Math.min(loaded, elapsed / least);
      shown = Math.max(shown, shown + (target - shown) * 0.16);
      // out of time: open now, however few frames a busy computer manages to draw
      if (elapsed >= most || (target >= 1 && shown > 0.97)) shown = 1;
      root.style.setProperty("--p", shown.toFixed(4));
      const pct = Math.floor(shown * 100);
      if (pct !== lastPct && pctRef.current) {
        // a little bounce on every tenth, and a new line of what the cat is up to
        if (Math.floor(pct / 10) !== Math.floor(lastPct / 10) && lastPct >= 0 && !reduced) {
          pctRef.current.animate([{ transform: "scale(1.35)", color: "#E0484E" }, { transform: "scale(1)" }], {
            duration: 380,
            easing: "cubic-bezier(.2,1.4,.4,1)",
          });
        }
        const line = lines[Math.min(lines.length - 1, Math.floor((pct / 100) * lines.length))];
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
  }, [show, first, path]);

  if (!show || gone) return null;

  return (
    <div
      ref={rootRef}
      className={`cat-loader ${first ? "" : "cl-late"} fixed inset-0 z-[200] flex flex-col items-center justify-center bg-[#FEF7EE] text-[#3A2A20]`}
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
          {/* the tabby and its ball of yarn: frames from a 3x3 sprite sheet */}
          <div className="cl-cat">
            <span className="cl-sprite" />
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
        <span className="sr-only">Loading the page, </span>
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
        className="absolute bottom-8 right-8 rounded-full border border-[#3A2A20]/25 px-4 py-1.5 font-mono text-[11px] uppercase tracking-[0.18em] text-[#3A2A20]/70 transition-colors hover:border-[#3A2A20]/60 hover:text-[#3A2A20] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E0484E]"
      >
        Skip
      </button>
    </div>
  );
}

/* --- the art --- */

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
