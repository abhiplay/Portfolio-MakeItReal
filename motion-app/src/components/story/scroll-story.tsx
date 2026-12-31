import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ArrowDown } from "lucide-react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { watchBack } from "@/lib/glide-back";
import { getLenis } from "@/lib/lenis";
import { holdPage } from "@/lib/page-load";
import { COPY_NAME, COVER_NAME } from "@/lib/project-morph";
import { smooth, type Chapter } from "@/components/metadrob/walk-timeline";
import { createStory, scrollFor, type Moment, type Stretch } from "@/components/metadrob/walk-story";

/* A full-screen 3D story at the top of a project page: a tall track with a sticky stage, three chapters that play as
   the visitor scrolls, and a straight way back to the first picture. It works like the Metadrob walk; everything that
   belongs to one project (scene, words, colours) comes in from outside. With reduced motion, or without WebGL, the
   same chapters are shown as still pictures. */

export interface StoryScene {
  setProgress: (p: number, s: number) => void;
  setPaused: (v: boolean) => void;
  resize: () => void;
  dispose: () => void;
}

export interface StoryPlan {
  chapters: Chapter[];
  stretches: Stretch[];
  /** Folder with still-0 to still-3, each also as -tall. */
  stills: string;
  /** Text of the button at the start, and what follows after each chapter but the last. */
  start: string;
  hints: string[];
  copyOpacity: (i: number, p: number) => number;
  colours: { ink: string; text: string; quiet: string; card: string; back: string; hover: string };
  load: (o: { canvas: HTMLCanvasElement; lite: boolean; cancelled: () => boolean; onReady: () => void }) => Promise<StoryScene | null>;
}

interface Props {
  plan: StoryPlan;
  name: string;
  headline: string;
  lead?: string;
  /** This page is where a project card is morphing to. */
  morph: boolean;
}

const TITLE = "text-[clamp(30px,3.3vw,50px)] font-medium leading-[1.04] tracking-[-0.035em] text-(--ink) [text-wrap:balance]";
const LINE = "mt-3 max-w-[36ch] text-[16px] leading-[1.55] text-(--text) md:text-[18px]";
const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--text)";
const CARD = "rounded-[20px] bg-(--card) p-6 shadow-[0_18px_50px_-24px_rgba(42,32,25,0.5)] md:p-8";
const pad = (n: number) => String(n).padStart(2, "0");
const colours = ({ colours: c }: StoryPlan) => ({ "--ink": c.ink, "--text": c.text, "--quiet": c.quiet, "--card": c.card, "--back": c.back, "--hover": c.hover }) as CSSProperties;

const canRender3d = () => {
  try {
    return !!document.createElement("canvas").getContext("webgl2");
  } catch {
    return false;
  }
};

export function ScrollStory(props: Props) {
  const [still, setStill] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches || !canRender3d());
  return still ? <StillStory {...props} /> : <LiveStory {...props} onFail={() => setStill(true)} />;
}

function LiveStory({ plan, name, headline, lead, morph, onFail }: Props & { onFail: () => void }) {
  const { chapters, stretches, stills } = plan;
  const trackRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const openingRef = useRef<HTMLDivElement>(null);
  const copyRefs = useRef<(HTMLDivElement | null)[]>([]);
  const lineRef = useRef<HTMLSpanElement>(null);
  const ghostRef = useRef<HTMLCanvasElement>(null);
  const storyRef = useRef<ReturnType<typeof createStory> | null>(null);
  const [ready, setReady] = useState(false);
  const [chapter, setChapter] = useState(0);
  // the chapter bar has no background during the story, only at its start and end
  const [clear, setClear] = useState(false);
  // the chapter has finished playing: say how to go on
  const [waiting, setWaiting] = useState(false);
  // on the way back to the start: nothing is drawn over the scene
  const [back, setBack] = useState(false);
  // the still behind the canvas, so the story makes sense before the 3D is ready
  const [pic, setPic] = useState(0);
  const fail = useRef(onFail);

  useEffect(() => {
    const track = trackRef.current;
    const canvas = canvasRef.current;
    if (!track || !canvas) return;
    const chapterAt = (p: number) => Math.max(0, plan.chapters.findLastIndex((c, i) => !i || p >= c.from));
    let gone = false;
    let onScreen = true;
    const release = holdPage();
    let scene: StoryScene | null = null;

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
      // on the way back the title waits until the first picture has arrived
      show(openingRef.current, b ? 1 - smooth(0.002, 0.03, p) : plan.copyOpacity(-1, p));
      copyRefs.current.forEach((el, i) => show(el, plan.copyOpacity(i, p)));
      if (lineRef.current) lineRef.current.style.transform = `scaleX(${p})`;
      setChapter(chapterAt(p));
      setClear(p > 0.015 && p < 0.9);
      if (!scene) setPic(p < 0.1 ? 0 : chapterAt(p) + 1);
    };

    gsap.registerPlugin(ScrollTrigger);
    const st = ScrollTrigger.create({ trigger: track, start: "top top", end: "bottom bottom", onUpdate: (s) => storyRef.current?.scroll(s.progress), onRefresh: (s) => storyRef.current?.scroll(s.progress) });
    const story = (storyRef.current = createStory(st.progress, plan.stretches));
    let shown: Moment = { p: -1, story: -1, cut: false, back: false };
    const tick = (_: number, ms: number) => {
      if (!onScreen) return;
      // the chapters start to play once they can be seen in 3D
      const m = scene ? story.step(Math.min(ms, 100) / 1000) : story.now();
      setWaiting(story.waiting());
      if (!m.cut && m.p === shown.p && m.story === shown.story && m.back === shown.back) return;
      shown = m;
      apply(m);
    };
    apply(story.now());
    gsap.ticker.add(tick);
    const unwatch = watchBack(track, () => story.release());

    const lite = window.matchMedia("(max-width: 767px), (pointer: coarse)").matches;
    plan
      .load({ canvas, lite, cancelled: () => gone, onReady: () => (release(), !gone && setReady(true)) })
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
      release();
      canvas.removeEventListener("webglcontextlost", lost);
      io.disconnect();
      ro.disconnect();
      gsap.ticker.remove(tick);
      unwatch();
      st.kill();
      scene?.dispose();
    };
  }, [plan]);

  /** To a chapter, which then plays from its start. */
  const goTo = (at: number) => {
    storyRef.current?.restart(at);
    const track = trackRef.current;
    if (!track) return;
    const y = track.getBoundingClientRect().top + window.scrollY + scrollFor(at, stretches) * (track.offsetHeight - window.innerHeight);
    const lenis = getLenis();
    if (lenis) lenis.scrollTo(y, { duration: 2.4 });
    else window.scrollTo({ top: y, behavior: "smooth" });
  };

  return (
    <section ref={trackRef} data-header-clear="" aria-label={`${name} story`} className="relative h-[620vh]" style={colours(plan)}>
      <div className="sticky top-0 h-svh w-full overflow-hidden bg-(--back)">
        <div data-project-cover="" className="absolute inset-0" style={morph ? { viewTransitionName: COVER_NAME } : undefined}>
          <picture>
            <source media="(max-aspect-ratio: 9/10)" srcSet={`${stills}still-${pic}-tall.webp`} />
            <img src={`${stills}still-${pic}.webp`} alt="" fetchPriority="high" className="h-full w-full object-cover" />
          </picture>
        </div>
        <canvas ref={canvasRef} aria-hidden className={`absolute inset-0 h-full w-full transition-opacity duration-700 ${ready ? "opacity-100" : "opacity-0"}`} />
        <canvas ref={ghostRef} aria-hidden className="pointer-events-none absolute inset-0 h-full w-full opacity-0" />

        <div className="absolute inset-x-4 top-20 md:inset-x-[60px] md:top-32">
          <div className="relative">
            <div ref={openingRef} className={`max-w-[430px] ${CARD}`}>
              <div data-hero-copy="" style={morph ? { viewTransitionName: COPY_NAME } : undefined}>
                <p className="mb-4 text-[14px] text-(--quiet)">{name}</p>
                <h1 className={TITLE}>{headline}</h1>
                {lead && <p className={LINE}>{lead}</p>}
              </div>
              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
                <button type="button" onClick={() => goTo(chapters[0].at)} className={`inline-flex h-11 items-center gap-2 rounded-full bg-(--ink) px-5 text-[14px] font-medium text-(--card) transition-[background-color,transform] duration-150 hover:bg-(--hover) active:scale-[0.98] ${FOCUS}`}>
                  {plan.start}
                  <ArrowDown className="h-4 w-4" aria-hidden />
                </button>
                <a href="#case-study" className={`text-[14px] text-(--text) underline decoration-(--quiet)/50 underline-offset-4 hover:decoration-(--ink) ${FOCUS}`}>
                  Skip to the case study
                </a>
              </div>
            </div>
            <div className={`pointer-events-none absolute inset-0 transition-opacity duration-300 ${back ? "opacity-0" : "opacity-100"}`}>
              {chapters.map((c, i) => (
                <div
                  key={c.name}
                  ref={(el) => {
                    copyRefs.current[i] = el;
                  }}
                  className={`absolute left-0 top-0 w-full max-w-[430px] ${CARD}`}
                  style={{ opacity: 0, visibility: "hidden" }}
                >
                  <h2 className={TITLE}>{c.headline}</h2>
                  <p className={LINE}>{c.line}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {chapter < chapters.length - 1 && (
          <div className={`pointer-events-none absolute inset-x-0 bottom-[124px] flex justify-center transition-[opacity,transform,visibility] duration-500 md:bottom-[136px] ${waiting && !back ? "visible translate-y-0 opacity-100" : "invisible translate-y-3 opacity-0"}`}>
            <button type="button" onClick={() => goTo(chapters[chapter + 1].at)} className={`pointer-events-auto inline-flex h-12 items-center gap-2.5 rounded-full bg-(--ink) pl-6 pr-5 text-[16px] font-medium text-(--card) shadow-[0_18px_44px_-16px_rgba(20,12,6,0.7)] transition-colors duration-150 hover:bg-(--hover) ${FOCUS}`}>
              {plan.hints[chapter]}
              <ArrowDown className="h-[18px] w-[18px] animate-bounce" aria-hidden />
            </button>
          </div>
        )}

        <nav aria-label="Chapters" className={`absolute inset-x-0 bottom-0 px-6 pb-6 pt-4 transition-[background-color] duration-500 md:px-[60px] md:pb-7 md:pt-5 ${clear ? "bg-(--card)/0 [text-shadow:0_0_10px_var(--card),0_0_3px_var(--card)]" : "bg-(--card)"}`}>
          <div className="grid grid-cols-[1fr_auto] items-end gap-4 md:grid-cols-[1fr_auto_1fr]">
            <p className={`hidden text-[14px] transition-colors duration-300 md:block ${clear ? "text-(--ink)" : "text-(--quiet)"}`}>{chapters[chapter].moment}</p>
            <ol className="flex items-baseline gap-6 md:gap-10">
              {chapters.map((c, i) => (
                <li key={c.name}>
                  <button type="button" onClick={() => goTo(c.at)} aria-current={i === chapter ? "step" : undefined} className={`py-1 text-[19px] tracking-[-0.02em] transition-colors duration-300 md:text-[24px] ${i === chapter ? "text-(--ink) underline decoration-[1.5px] underline-offset-[7px]" : clear ? "text-(--ink)" : "text-(--quiet) hover:text-(--text)"} ${FOCUS}`}>
                    {c.name}
                  </button>
                </li>
              ))}
            </ol>
            <p className={`pb-1 text-right text-[14px] tabular-nums transition-colors duration-300 ${clear ? "text-(--ink)" : "text-(--quiet)"}`}>
              {pad(chapter + 1)} / {pad(chapters.length)}
            </p>
          </div>
          <div aria-hidden className={`relative mt-4 h-px transition-colors duration-300 ${clear ? "bg-(--ink)/40" : "bg-(--quiet)/25"}`}>
            <span ref={lineRef} className="absolute inset-0 origin-left scale-x-0 bg-(--ink)" />
            {chapters.slice(1).map((c) => (
              <span key={c.name} className="absolute -top-[3px] h-[7px] w-px bg-(--text)" style={{ left: `${c.from * 100}%` }} />
            ))}
          </div>
        </nav>
      </div>
    </section>
  );
}

/** The story as four pictures, one per screen. */
function StillStory({ plan, name, headline, lead, morph }: Props) {
  const panels = [{ title: headline, text: lead, who: name }, ...plan.chapters.map((c, i) => ({ title: c.headline, text: c.line, who: `${pad(i + 1)} ${c.name}, ${c.moment.toLowerCase()}` }))];
  return (
    <section data-header-clear="" aria-label={`${name} story`} style={colours(plan)}>
      {panels.map((p, i) => (
        <div key={p.title} className="relative flex min-h-svh items-start overflow-hidden bg-(--back) px-4 pb-16 pt-20 md:px-[60px] md:pb-20 md:pt-32">
          <div {...(i === 0 ? { "data-project-cover": "" } : {})} className="absolute inset-0" style={i === 0 && morph ? { viewTransitionName: COVER_NAME } : undefined}>
            <picture>
              <source media="(max-aspect-ratio: 9/10)" srcSet={`${plan.stills}still-${i}-tall.webp`} />
              <img src={`${plan.stills}still-${i}.webp`} alt="" loading={i ? "lazy" : "eager"} className="h-full w-full object-cover" />
            </picture>
          </div>
          <div className={`relative max-w-[430px] ${CARD}`}>
            <p className="mb-4 text-[14px] text-(--quiet)">{p.who}</p>
            {i === 0 ? <h1 className={TITLE}>{p.title}</h1> : <h2 className={TITLE}>{p.title}</h2>}
            {p.text && <p className={LINE}>{p.text}</p>}
          </div>
        </div>
      ))}
    </section>
  );
}
