import { useCallback, useEffect, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { createPortal } from "react-dom";

/* The orange tabby beside the About heading.
   - Always: flicks its tail and blinks.
   - Tap: hops and meows (a caption over its head).
   - Hover: closes its eyes, leans its head toward the cursor and purrs.
   - Idle for 20s: curls up and sleeps with floating z's; any movement wakes it
     with a stretch and a yawn.
   - Once per visit, a little way into scrolling the page: it hops down to the
     bottom of the screen, strolls across and back, then jumps back to its spot. */

const MEOWS = ["meoow", "mrrp?", "meeeoow!", "mew", "meow meow"];
const SLEEP_AFTER = 20_000;
const WAKE_FOR = 1600;
const WALK_KEY = "about-cat-walked";
const WALK_SPEED = 190; // px per second

type Mode = "awake" | "sleep" | "wake";

/* ---- the drawing ---- */

function CatArt({
  mode = "awake",
  purr = false,
  lean = 0,
  hop = false,
}: {
  mode?: Mode;
  purr?: boolean;
  lean?: number;
  hop?: boolean;
}) {
  const eyesShut = mode !== "awake" || purr;
  const cls = ["about-cat h-full w-auto overflow-visible", "is-" + mode, purr ? "is-purring" : "", hop ? "about-cat-hop" : ""].join(" ");
  // head: leans toward the cursor while purring, rests on the body while asleep, tips up to yawn
  const headTf =
    mode === "sleep"
      ? "translate(4px, 15px) rotate(-12deg)"
      : mode === "wake"
        ? "translate(0px, -2px) rotate(-6deg)"
        : purr
          ? `translate(${lean * 0.25}px, 1px) rotate(${lean}deg)`
          : "none";
  return (
    <svg aria-hidden viewBox="0 0 100 112" className={cls}>
      {/* tail, ringed with darker stripes */}
      <g className="about-cat-tail" fill="none" strokeLinecap="round">
        <path d="M72 106 C90 107 99 95 95 82 C92 73 84 73 86 81" stroke="#A24E17" strokeWidth="9" />
        <path d="M72 106 C90 107 99 95 95 82 C92 73 84 73 86 81" stroke="#E8873A" strokeWidth="6.6" />
        <path d="M72 106 C90 107 99 95 95 82 C92 73 84 73 86 81" stroke="#B85A1E" strokeWidth="6.6" strokeDasharray="3 5" strokeLinecap="butt" />
      </g>
      {/* body: squashes into a loaf when asleep, stretches when waking */}
      <g className="about-cat-body">
        <path d="M30 108 C17 108 15 90 21 75 C26 61 34 55 50 55 C66 55 74 61 79 75 C85 90 83 108 70 108 Z" fill="#E8873A" stroke="#A24E17" strokeWidth="1.2" />
        <path d="M38 108 C36 92 40 64 50 62 C60 64 64 92 62 108 Z" fill="#F7DDBC" />
        <g fill="none" stroke="#B85A1E" strokeWidth="2.6" strokeLinecap="round">
          <path d="M22 80 C27 79 30 81 32 84 M20 91 C25 90 29 92 31 96 M73 79 C70 79 68 81 67 84 M79 90 C75 90 71 92 69 96" />
        </g>
        <ellipse cx="43" cy="106" rx="6" ry="3.4" fill="#F7DDBC" stroke="#A24E17" strokeWidth="0.9" />
        <ellipse cx="57" cy="106" rx="6" ry="3.4" fill="#F7DDBC" stroke="#A24E17" strokeWidth="0.9" />
      </g>
      {/* head */}
      <g className="about-cat-head" style={{ transform: headTf }}>
        <path d="M29 33 L27 8 L45 22 Z M71 33 L73 8 L55 22 Z" fill="#E8873A" stroke="#A24E17" strokeWidth="1.2" strokeLinejoin="round" />
        <path d="M31 27 L30.5 14 L40 22 Z M69 27 L69.5 14 L60 22 Z" fill="#F2A7A0" />
        <ellipse cx="50" cy="40" rx="25" ry="20.5" fill="#E8873A" stroke="#A24E17" strokeWidth="1.2" />
        <g fill="none" stroke="#B85A1E" strokeWidth="2.2" strokeLinecap="round">
          <path d="M50 21 L50 29 M43 22.5 L45 29 M57 22.5 L55 29" />
          <path d="M25.5 37 L31 38.5 M26 43 L31.5 43 M74.5 37 L69 38.5 M74 43 L68.5 43" />
        </g>
        <ellipse cx="45.5" cy="50" rx="6" ry="4.6" fill="#F7DDBC" />
        <ellipse cx="54.5" cy="50" rx="6" ry="4.6" fill="#F7DDBC" />
        {eyesShut ? (
          // closed: content curves while purring, flat sleepy lines otherwise
          <path
            d={purr && mode === "awake" ? "M36 40 Q40.5 35.5 45 40 M55 40 Q59.5 35.5 64 40" : "M36 39.5 Q40.5 42 45 39.5 M55 39.5 Q59.5 42 64 39.5"}
            fill="none"
            stroke="#5A2E10"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        ) : (
          <g className="about-cat-eyes">
            <ellipse cx="40.5" cy="39" rx="4.4" ry="5" fill="#E9B23A" stroke="#7A3B12" strokeWidth="0.8" />
            <ellipse cx="59.5" cy="39" rx="4.4" ry="5" fill="#E9B23A" stroke="#7A3B12" strokeWidth="0.8" />
            <ellipse cx="40.5" cy="39" rx="1.3" ry="4" fill="#2A1A10" />
            <ellipse cx="59.5" cy="39" rx="1.3" ry="4" fill="#2A1A10" />
            <circle cx="41.8" cy="37" r="0.9" fill="#fff" />
            <circle cx="60.8" cy="37" r="0.9" fill="#fff" />
          </g>
        )}
        <path d="M47.3 46.2 L52.7 46.2 L50 49.4 Z" fill="#E7837F" />
        {mode === "wake" ? (
          // the yawn
          <ellipse className="about-cat-yawn" cx="50" cy="54" rx="3.6" ry="4.2" fill="#9E3B3B" stroke="#7A3B12" strokeWidth="0.8" />
        ) : (
          <path
            d="M50 49.4 L50 51 M50 51 C49 53 46.5 53 45.5 51.6 M50 51 C51 53 53.5 53 54.5 51.6"
            fill="none"
            stroke="#7A3B12"
            strokeWidth="0.8"
            strokeLinecap="round"
          />
        )}
        <g stroke="#5A2E10" strokeWidth="0.6" strokeLinecap="round" opacity="0.6">
          <path d="M39 49 L20 46 M39 51.5 L21 54 M61 49 L80 46 M61 51.5 L79 54" />
        </g>
      </g>
    </svg>
  );
}

/* ---- the cat in its spot ---- */

export function TabbyCat() {
  const btnRef = useRef<HTMLButtonElement>(null);
  const [line, setLine] = useState<string | null>(null);
  const [n, setN] = useState(0);
  const [mode, setMode] = useState<Mode>("awake");
  const [purr, setPurr] = useState(false);
  const [lean, setLean] = useState(0);
  const [away, setAway] = useState(false); // out on its walk
  const [walker, setWalker] = useState(false);
  const walkerRef = useRef<HTMLDivElement>(null);
  const modeRef = useRef<Mode>("awake");
  modeRef.current = mode;
  const awayRef = useRef(false);
  awayRef.current = away;
  const lineTimer = useRef<number | undefined>(undefined);
  const reduced = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const say = useCallback((text: string, ms = 1800) => {
    setLine(text);
    setN((v) => v + 1);
    window.clearTimeout(lineTimer.current);
    lineTimer.current = window.setTimeout(() => setLine(null), ms);
  }, []);

  /* sleep when the page sits still for a while; any activity wakes it */
  useEffect(() => {
    let idle: number | undefined;
    let wakeT: number | undefined;
    const arm = () => {
      window.clearTimeout(idle);
      idle = window.setTimeout(() => {
        if (!awayRef.current && document.visibilityState === "visible") setMode("sleep");
      }, SLEEP_AFTER);
    };
    const onActivity = () => {
      if (modeRef.current === "sleep") {
        setMode("wake");
        say("*yaaawn*", WAKE_FOR);
        window.clearTimeout(wakeT);
        wakeT = window.setTimeout(() => setMode("awake"), WAKE_FOR);
      }
      arm();
    };
    const events = ["pointermove", "pointerdown", "keydown", "wheel", "scroll", "touchstart"] as const;
    events.forEach((e) => window.addEventListener(e, onActivity, { passive: true }));
    arm();
    return () => {
      events.forEach((e) => window.removeEventListener(e, onActivity));
      window.clearTimeout(idle);
      window.clearTimeout(wakeT);
    };
  }, [say]);

  useEffect(() => () => window.clearTimeout(lineTimer.current), []);

  /* once per visit: a stroll along the bottom of the screen */
  useEffect(() => {
    if (reduced) return;
    try {
      if (sessionStorage.getItem(WALK_KEY)) return;
    } catch {
      /* storage blocked: walk anyway */
    }
    const startY = window.scrollY;
    const onScroll = () => {
      if (Math.abs(window.scrollY - startY) < 160 || awayRef.current) return;
      window.removeEventListener("scroll", onScroll);
      try {
        sessionStorage.setItem(WALK_KEY, "1");
      } catch {
        /* ignore */
      }
      setWalker(true);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [reduced]);

  // the walk itself, run once the walker element is on the page
  useEffect(() => {
    if (!walker) return;
    const el = walkerRef.current;
    const spot = btnRef.current;
    if (!el || !spot) return;
    let cancelled = false;
    const run = async () => {
      setAway(true);
      setMode("awake");
      setPurr(false);
      const r = spot.getBoundingClientRect();
      const w = r.width;
      const h = r.height;
      el.style.width = w + "px";
      el.style.height = h + "px";
      const ground = window.innerHeight - h - 14;
      const startX = Math.max(16, Math.min(r.left, window.innerWidth - w - 16));
      const endX = window.innerWidth - w - 24;
      const at = (x: number, y: number, flip = 1) => `translate(${x}px, ${y}px) scaleX(${flip})`;
      const leg = (a: Keyframe[], ms: number, easing = "linear") =>
        el.animate(a, { duration: ms, easing, fill: "forwards" }).finished;
      const inner = el.firstElementChild as HTMLElement | null;
      const walking = (on: boolean) => inner?.classList.toggle("about-cat-walking", on);
      // hop down from the heading to the floor of the screen
      const midY = Math.min(r.top, ground) - 40;
      await leg(
        [
          { transform: at(r.left, r.top) },
          { transform: at((r.left + startX) / 2, midY), offset: 0.35 },
          { transform: at(startX, ground) },
        ],
        750,
        "ease-in",
      );
      if (cancelled) return;
      // stroll right, turn round, stroll back
      walking(true);
      await leg([{ transform: at(startX, ground) }, { transform: at(endX, ground) }], (Math.abs(endX - startX) / WALK_SPEED) * 1000);
      if (cancelled) return;
      walking(false);
      await leg([{ transform: at(endX, ground) }, { transform: at(endX, ground, -1) }], 260, "ease-in-out");
      if (cancelled) return;
      walking(true);
      await leg([{ transform: at(endX, ground, -1) }, { transform: at(startX, ground, -1) }], (Math.abs(endX - startX) / WALK_SPEED) * 1000);
      if (cancelled) return;
      walking(false);
      // and jump back up to its spot, wherever that is on screen now
      const back = spot.getBoundingClientRect();
      await leg(
        [
          { transform: at(startX, ground, -1) },
          { transform: at((startX + back.left) / 2, Math.min(back.top, ground) - 60, 1), offset: 0.55 },
          { transform: at(back.left, back.top, 1) },
        ],
        800,
        "ease-out",
      );
      if (cancelled) return;
      setWalker(false);
      setAway(false);
      say("mrrp!", 1400);
    };
    run();
    return () => {
      cancelled = true;
    };
  }, [walker, say]);

  const meow = () => {
    if (mode !== "awake") return; // a tap on a sleeping cat just wakes it (the pointerdown did that)
    say(n === 0 ? MEOWS[0] : MEOWS[1 + Math.floor(Math.random() * (MEOWS.length - 1))]);
  };

  const onMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
    setLean(Math.max(-1, Math.min(1, dx)) * 12);
  };

  // what the caption says: a meow or yawn wins over the purr
  const caption = line ?? (purr && mode === "awake" ? "prrr…" : mode === "sleep" ? null : null);
  const captionKey = line ? "l" + n : purr ? "purr" : "none";

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        onClick={meow}
        onPointerEnter={() => setPurr(true)}
        onPointerLeave={() => {
          setPurr(false);
          setLean(0);
        }}
        onPointerMove={onMove}
        aria-label="Pet the cat"
        className="relative block h-[clamp(62px,7.7vw,109px)] shrink-0 cursor-pointer rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-[#2E4DE8]"
      >
        {/* caption over its head: meows and yawns pop and fade, the purr stays while you pet it */}
        <span
          key={captionKey}
          role="status"
          aria-live="polite"
          className={
            "pointer-events-none absolute -top-9 left-1/2 z-10 whitespace-nowrap rounded-full bg-neutral-950 px-3 py-1 font-mono text-[13px] italic tracking-wide text-[#F4F0E8] shadow-[0_6px_16px_rgba(0,0,0,0.18)] " +
            (caption ? (line ? "about-cat-caption" : "about-cat-caption-hold") : "opacity-0")
          }
        >
          {caption ? "[ " + caption + " ]" : ""}
        </span>

        {/* z's drifting up while it sleeps */}
        {mode === "sleep" && (
          <span aria-hidden className="pointer-events-none absolute -top-2 right-0 font-mono text-[15px] font-bold text-[#2E4DE8]">
            <span className="about-cat-z" style={{ animationDelay: "0s" }}>z</span>
            <span className="about-cat-z" style={{ animationDelay: "0.8s" }}>z</span>
            <span className="about-cat-z" style={{ animationDelay: "1.6s" }}>Z</span>
          </span>
        )}

        <span className={"block h-full transition-opacity duration-200 " + (away ? "opacity-0" : "opacity-100")}>
          <CatArt mode={mode} purr={purr && !away && mode === "awake"} lean={lean} hop={!!line && line !== "*yaaawn*"} />
        </span>
      </button>

      {walker &&
        createPortal(
          <div ref={walkerRef} aria-hidden className="pointer-events-none fixed left-0 top-0 z-[60]" style={{ transformOrigin: "50% 50%" }}>
            <div className="h-full w-full">
              <CatArt />
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
