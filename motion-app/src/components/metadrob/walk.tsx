import { useEffect, useRef, useState } from "react";
import { ArrowDown } from "lucide-react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { getLenis } from "@/lib/lenis";
import { COPY_NAME, COVER_NAME } from "@/lib/project-morph";
import { CHAPTERS, chapterAt, copyOpacity, smooth } from "./walk-timeline";
import { WalkDemo, type WalkDemoHandle } from "./walk-demo";
import type { WalkScene } from "./walk-scene";
import { createStory, scrollFor, type Moment } from "./walk-story";

/* The full-screen walk at the top of the Metadrob page: a tall track with a
   sticky stage. A still of the opening shows first and takes the card morph,
   then the 3D scene fades in over it. With reduced motion, or without WebGL,
   the same chapters are shown as still pictures instead. */

const STILLS = "/projects/metadrob/walk/";
const TITLE = "text-[clamp(30px,3.3vw,50px)] font-medium leading-[1.04] tracking-[-0.035em] text-[#2A2019] [text-wrap:balance]";
const LINE = "mt-3 max-w-[36ch] text-[16px] leading-[1.55] text-[#4A3C31] md:text-[18px]";
const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#4A3C31]";
// Text over the shops always sits on its own cream card, so it reads the same whatever is behind it.
const CARD = "rounded-[20px] bg-[#FBF7F0] p-6 shadow-[0_18px_50px_-24px_rgba(42,32,25,0.45)] md:p-8";
/** This much scrolling up, in pixels, takes the visitor all the way back to the bag. */
const BACK_AFTER = 180;
const pad = (n: number) => String(n).padStart(2, "0");

interface Props {
  name: string;
  headline: string;
  lead?: string;
  /** This page is where a project card is morphing to. */
  morph: boolean;
}

const canRender3d = () => {
  try {
    return !!document.createElement("canvas").getContext("webgl2");
  } catch {
    return false;
  }
};

export function Walk(props: Props) {
  const [still, setStill] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches || !canRender3d());
  return still ? <StillWalk {...props} /> : <LiveWalk {...props} onFail={() => setStill(true)} />;
}

function LiveWalk({ name, headline, lead, morph, onFail }: Props & { onFail: () => void }) {
  const trackRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const openingRef = useRef<HTMLDivElement>(null);
  const copyRefs = useRef<(HTMLDivElement | null)[]>([]);
  const lineRef = useRef<HTMLSpanElement>(null);
  const demoRef = useRef<WalkDemoHandle>(null);
  const ghostRef = useRef<HTMLCanvasElement>(null);
  const storyRef = useRef<ReturnType<typeof createStory> | null>(null);
  const [ready, setReady] = useState(false);
  const [chapter, setChapter] = useState(0);
  // the chapter bar has no background during the walk, only at its start and end
  const [clear, setClear] = useState(false);
  // the room has finished playing: say how to go on
  const [waiting, setWaiting] = useState(false);
  // on the way back to the bag: nothing is drawn over the shop
  const [back, setBack] = useState(false);
  // the still behind the canvas: the opening, then one per chapter, so the walk makes sense before the 3D is ready
  const [pic, setPic] = useState(0);
  const fail = useRef(onFail);

  useEffect(() => {
    const track = trackRef.current;
    const canvas = canvasRef.current;
    if (!track || !canvas) return;
    let gone = false;
    let onScreen = true;
    let scene: WalkScene | null = null;

    const show = (el: HTMLElement | null, o: number) => {
      if (!el) return;
      el.style.opacity = String(o);
      el.style.transform = `translateY(${(1 - o) * 14}px)`;
      // hidden text must not catch clicks or keyboard focus
      el.style.visibility = o < 0.02 ? "hidden" : "visible";
    };
    /** Lays the last picture over the scene and lets it fade, so a reset underneath is a soft change. */
    const dissolve = () => {
      const ghost = ghostRef.current;
      if (!scene || !ghost) return;
      // drawn again first: the canvas can only be copied right after
      scene.resize();
      ghost.width = canvas.width;
      ghost.height = canvas.height;
      ghost.getContext("2d")?.drawImage(canvas, 0, 0);
      ghost.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 900, easing: "ease-in-out" });
    };
    const apply = ({ p, story: s, cut, back: b }: Moment) => {
      if (cut) dissolve();
      scene?.setProgress(p, s);
      setBack(b);
      // on the way back the title waits until the bag has arrived
      show(openingRef.current, b ? 1 - smooth(0.002, 0.03, p) : copyOpacity(-1, p));
      copyRefs.current.forEach((el, i) => show(el, copyOpacity(i, p)));
      if (lineRef.current) lineRef.current.style.transform = `scaleX(${p})`;
      setChapter(chapterAt(p));
      setClear(p > 0.015 && p < 0.84);
      if (!scene) setPic(p < 0.1 ? 0 : chapterAt(p) + 1);
    };

    gsap.registerPlugin(ScrollTrigger);
    const st = ScrollTrigger.create({ trigger: track, start: "top top", end: "bottom bottom", onUpdate: (s) => storyRef.current?.scroll(s.progress), onRefresh: (s) => storyRef.current?.scroll(s.progress) });
    const story = (storyRef.current = createStory(st.progress));
    let shown: Moment = { p: -1, story: -1, cut: false, back: false };
    const tick = (_: number, ms: number) => {
      if (!onScreen) return;
      // the rooms start to play once they can be seen in 3D
      const m = scene ? story.step(Math.min(ms, 100) / 1000) : story.now();
      setWaiting(story.waiting());
      if (!m.cut && m.p === shown.p && m.story === shown.story && m.back === shown.back) return;
      shown = m;
      apply(m);
    };
    apply(story.now());
    gsap.ticker.add(tick);
    // scrolling up inside the walk goes straight back to the bag; scrolling down stops that
    let up = 0;
    let gliding = false;
    let finger = 0;
    let lifted = 0;
    const inside = () => {
      const { top, bottom } = track.getBoundingClientRect();
      return top < -8 && bottom >= window.innerHeight - 8;
    };
    const glideBack = () => {
      const lenis = getLenis();
      const top = track.getBoundingClientRect().top + window.scrollY;
      const far = (window.scrollY - top) / (track.offsetHeight - window.innerHeight);
      up = 0;
      if (!lenis) return;
      gliding = true;
      lenis.scrollTo(top, { duration: 1.3 + 2.4 * far, easing: (t) => (1 - Math.cos(Math.PI * t)) / 2, onComplete: () => (gliding = false) });
    };
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey) return;
      if (gliding && e.deltaY <= 0) {
        // already on the way: more scrolling up must not interrupt it
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      gliding = false;
      story.release();
      up = e.deltaY < 0 && inside() ? up - e.deltaY * (e.deltaMode === 1 ? 33 : 1) : 0;
      if (up < BACK_AFTER) return;
      e.preventDefault();
      e.stopPropagation();
      glideBack();
    };
    const onTouchStart = (e: TouchEvent) => {
      clearTimeout(lifted);
      gliding = false;
      up = 0;
      finger = e.touches[0].clientY;
    };
    const onTouchMove = (e: TouchEvent) => {
      story.release();
      const y = e.touches[0].clientY;
      up = y >= finger ? up + y - finger : 0;
      finger = y;
    };
    const onTouchEnd = () => {
      if (up <= BACK_AFTER / 2 || !inside()) return;
      // Lenis stops its own movement on the same event, so start after it
      clearTimeout(lifted);
      lifted = window.setTimeout(glideBack, 40);
    };
    window.addEventListener("wheel", onWheel, { passive: false, capture: true });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    window.addEventListener("touchend", onTouchEnd, { passive: true });

    const lite = window.matchMedia("(max-width: 767px), (pointer: coarse)").matches;
    import("./walk-scene")
      .then(({ createWalkScene }) => createWalkScene({ canvas, lite, tray: (i) => demoRef.current?.tray(i) ?? null, onFrame: (v) => demoRef.current?.update(v), cancelled: () => gone, onReady: () => !gone && setReady(true) }))
      .then((s) => {
        if (!s) return;
        if (gone) return s.dispose();
        scene = s;
        // the reader may have scrolled while the scene was loading
        const m = story.now();
        s.setProgress(m.p, m.story);
        s.setPaused(!onScreen);
      })
      .catch(() => !gone && fail.current());

    const io = new IntersectionObserver(([e]) => {
      onScreen = e.isIntersecting;
      scene?.setPaused(!onScreen);
    });
    io.observe(track);
    const ro = new ResizeObserver(() => scene?.resize());
    ro.observe(canvas);
    const lost = () => fail.current();
    canvas.addEventListener("webglcontextlost", lost);

    return () => {
      gone = true;
      canvas.removeEventListener("webglcontextlost", lost);
      io.disconnect();
      ro.disconnect();
      gsap.ticker.remove(tick);
      clearTimeout(lifted);
      window.removeEventListener("wheel", onWheel, { capture: true });
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
      st.kill();
      scene?.dispose();
    };
  }, []);

  /** To a chapter, which then plays from its start. */
  const goTo = (at: number) => {
    storyRef.current?.restart(at);
    const p = scrollFor(at);
    const track = trackRef.current;
    if (!track) return;
    const top = track.getBoundingClientRect().top + window.scrollY;
    const y = top + p * (track.offsetHeight - window.innerHeight);
    const lenis = getLenis();
    if (lenis) lenis.scrollTo(y, { duration: 2.4 });
    else window.scrollTo({ top: y, behavior: "smooth" });
  };

  return (
    <section ref={trackRef} data-header-clear="" aria-label={`${name} walkthrough`} className="relative h-[720vh]">
      <div className="sticky top-0 h-svh w-full overflow-hidden bg-[#F6F0E6]">
        <div data-project-cover="" className="absolute inset-0" style={morph ? { viewTransitionName: COVER_NAME } : undefined}>
          <picture>
            <source media="(max-aspect-ratio: 9/10)" srcSet={`${STILLS}still-${pic}-tall.webp`} />
            <img src={`${STILLS}still-${pic}.webp`} alt="" fetchPriority="high" className="h-full w-full object-cover" />
          </picture>
        </div>
        <canvas ref={canvasRef} aria-hidden className={`absolute inset-0 h-full w-full transition-opacity duration-700 ${ready ? "opacity-100" : "opacity-0"}`} />
        <canvas ref={ghostRef} aria-hidden className="pointer-events-none absolute inset-0 h-full w-full opacity-0" />
        <WalkDemo ref={demoRef} shown={ready && !back} />

        <div className="absolute inset-x-4 top-20 md:inset-x-[60px] md:top-32">
          <div className="relative">
            <div ref={openingRef} className={`max-w-[430px] ${CARD}`}>
              <div data-hero-copy="" style={morph ? { viewTransitionName: COPY_NAME } : undefined}>
                <p className="mb-4 text-[14px] text-[#6E5F52]">{name}</p>
                <h1 className={TITLE}>{headline}</h1>
                {lead && <p className={LINE}>{lead}</p>}
              </div>
              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
                <button type="button" onClick={() => goTo(CHAPTERS[0].at)} className={`inline-flex h-11 items-center gap-2 rounded-full bg-[#2A2019] px-5 text-[14px] font-medium text-[#F6F0E6] transition-[background-color,transform] duration-150 hover:bg-[#46372C] active:scale-[0.98] ${FOCUS}`}>
                  Start the walk
                  <ArrowDown className="h-4 w-4" aria-hidden />
                </button>
                <a href="#case-study" className={`text-[14px] text-[#4A3C31] underline decoration-[#6E5F52]/50 underline-offset-4 hover:decoration-[#2A2019] ${FOCUS}`}>
                  Skip to the case study
                </a>
              </div>
            </div>
            <div className={`pointer-events-none absolute inset-0 transition-opacity duration-300 ${back ? "opacity-0" : "opacity-100"}`}>
              {CHAPTERS.map((c, i) => (
                <div
                  key={c.name}
                  ref={(el) => {
                    copyRefs.current[i] = el;
                  }}
                  className={`absolute left-0 top-0 w-full max-w-[385px] ${CARD}`}
                  style={{ opacity: 0, visibility: "hidden" }}
                >
                  <h2 className={TITLE}>{c.headline}</h2>
                  <p className={LINE}>{c.line}</p>
                </div>
            ))}
            </div>
          </div>
        </div>

        {chapter < CHAPTERS.length - 1 && (
          <div className={`pointer-events-none absolute inset-x-0 flex justify-center transition-[opacity,transform,visibility] duration-500 md:bottom-[136px] ${chapter === 1 ? "bottom-[246px]" : "bottom-[124px]"} ${waiting && !back ? "visible translate-y-0 opacity-100" : "invisible translate-y-3 opacity-0"}`}>
            <button type="button" onClick={() => goTo(CHAPTERS[chapter + 1].at)} className={`pointer-events-auto inline-flex h-12 items-center gap-2.5 rounded-full bg-[#2A2019] pl-6 pr-5 text-[16px] font-medium text-[#F6F0E6] shadow-[0_18px_44px_-16px_rgba(20,12,6,0.7)] transition-colors duration-150 hover:bg-[#46372C] ${FOCUS}`}>
              {chapter === 0 ? "Scroll to publish the shop" : "Scroll to meet the customers"}
              <ArrowDown className="h-[18px] w-[18px] animate-bounce" aria-hidden />
            </button>
          </div>
        )}

        <nav aria-label="Chapters" className={`absolute inset-x-0 bottom-0 px-6 pb-6 pt-4 transition-[background-color] duration-500 md:px-[60px] md:pb-7 md:pt-5 ${clear ? "bg-[#FBF7F0]/0 [text-shadow:0_0_10px_rgba(251,247,240,0.9),0_0_3px_rgba(251,247,240,0.8)]" : "bg-[#FBF7F0]"}`}>
          <div className="grid grid-cols-[1fr_auto] items-end gap-4 md:grid-cols-[1fr_auto_1fr]">
            <p className={`hidden text-[14px] transition-colors duration-300 md:block ${clear ? "text-[#2A2019]" : "text-[#6E5F52]"}`}>{CHAPTERS[chapter].moment}</p>
            <ol className="flex items-baseline gap-6 md:gap-10">
              {CHAPTERS.map((c, i) => (
                <li key={c.name}>
                  <button type="button" onClick={() => goTo(c.at)} aria-current={i === chapter ? "step" : undefined} className={`py-1 text-[19px] tracking-[-0.02em] transition-colors duration-300 md:text-[24px] ${i === chapter ? "text-[#2A2019] underline decoration-[1.5px] underline-offset-[7px]" : clear ? "text-[#3A2E25] hover:text-[#2A2019]" : "text-[#6E5F52] hover:text-[#4A3C31]"} ${FOCUS}`}>
                    {c.name}
                  </button>
                </li>
              ))}
            </ol>
            <p className={`pb-1 text-right text-[14px] tabular-nums transition-colors duration-300 ${clear ? "text-[#2A2019]" : "text-[#6E5F52]"}`}>
              {pad(chapter + 1)} / {pad(CHAPTERS.length)}
            </p>
          </div>
          <div aria-hidden className={`relative mt-4 h-px transition-colors duration-300 ${clear ? "bg-[#2A2019]/40" : "bg-[#6E5F52]/25"}`}>
            <span ref={lineRef} className="absolute inset-0 origin-left scale-x-0 bg-[#2A2019]" />
            {CHAPTERS.slice(1).map((c) => (
              <span key={c.name} className="absolute -top-[3px] h-[7px] w-px bg-[#4A3C31]" style={{ left: `${c.from * 100}%` }} />
            ))}
          </div>
        </nav>
      </div>
    </section>
  );
}

/** The walk as four pictures, one per screen. */
function StillWalk({ name, headline, lead, morph }: Props) {
  const panels = [{ title: headline, text: lead, who: name }, ...CHAPTERS.map((c, i) => ({ title: c.headline, text: c.line, who: `${pad(i + 1)} ${c.name}, ${c.moment.toLowerCase()}` }))];
  return (
    <section data-header-clear="" aria-label={`${name} walkthrough`}>
      {panels.map((p, i) => (
        <div key={p.title} className="relative flex min-h-svh items-end overflow-hidden bg-[#F6F0E6] px-6 pb-16 pt-32 md:px-[60px] md:pb-20">
          <div {...(i === 0 ? { "data-project-cover": "" } : {})} className="absolute inset-0" style={i === 0 && morph ? { viewTransitionName: COVER_NAME } : undefined}>
            <picture>
              <source media="(max-aspect-ratio: 9/10)" srcSet={`${STILLS}still-${i}-tall.webp`} />
              <img src={`${STILLS}still-${i}.webp`} alt="" loading={i ? "lazy" : "eager"} className="h-full w-full object-cover" />
            </picture>
          </div>
          <div className={`relative max-w-[560px] ${CARD}`}>
            <p className="mb-4 text-[14px] text-[#6E5F52]">{p.who}</p>
            {i === 0 ? <h1 className={TITLE}>{p.title}</h1> : <h2 className={TITLE}>{p.title}</h2>}
            {p.text && <p className={LINE}>{p.text}</p>}
          </div>
        </div>
      ))}
    </section>
  );
}
