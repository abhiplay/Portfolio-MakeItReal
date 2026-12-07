import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { IMG_BASE } from "@/components/ui/cloud-ledge-hero";

/* The way down from the hero to the gallery: you sink through the hero's own
   cloud sea. Three layers of the same painted clouds (the hero's sky image),
   each nearer one bigger, mirrored and lit brighter, pass at different speeds
   as you scroll, while soft mist slides sideways and night blue turns to white. */

const SKY = IMG_BASE + "sky.webp";
// the hero image's night blue, so the hero fade and this band are one colour
export const NIGHT = "#0f1a3c";
// the cloud-blue haze the hero's bottom clouds fade into; this band starts in it
const HAZE = "#3e4c75";
const OVERLAP = 48;

type Layer = {
  top: number; // band position, fraction of the section height
  height: number;
  flip: boolean; // mirror, so the layers do not repeat the same shapes
  posX: string; // which part of the image to show
  filter: string; // nearer layers are lit brighter, sinking into the light
  y: [number, number]; // yPercent travel over the scroll
  x: [number, number]; // xPercent drift
  mask?: string; // own fade, if it differs from the shared one
  glow: number; // strength of the passing sunrise light on this layer
};

const LAYERS: Layer[] = [
  // far: the cloud sea as it is in the hero, barely moving
  { top: -0.16, height: 0.55, flip: false, posX: "60%", filter: "none", y: [0, -10], x: [0, -3], glow: 0.95, mask: "linear-gradient(to bottom, transparent 0%, transparent 29%, rgba(0,0,0,.35) 40%, #000 58%, #000 78%, transparent 100%)" },
  // middle: bigger, mirrored, lifting into the light
  { top: 0.2, height: 0.55, flip: true, posX: "30%", filter: "brightness(1.45) saturate(.8)", y: [22, -26], x: [-2, 4], glow: 0.6 },
  // near: big, bright banks you pass through
  { top: 0.42, height: 0.6, flip: false, posX: "80%", filter: "brightness(2.3) saturate(.45) contrast(.85)", y: [45, -50], x: [3, -5], glow: 0.35 },
];

const MASK = "linear-gradient(to bottom, transparent 0%, #000 34%, #000 74%, transparent 100%)";

// the warm light that sweeps across: the hero's sunrise colour, soft at both edges
const SWEEP =
  "linear-gradient(to right, rgba(255,196,150,0) 0%, rgba(255,190,140,.55) 35%, rgba(255,214,176,.8) 50%, rgba(255,190,140,.55) 65%, rgba(255,196,150,0) 100%)";

// thin strands of mist that break off the near clouds and rise as you pass:
// left %, top %, width vw, height vh, tilt deg, when it starts and how long it rises (timeline units, 0..0.5)
const WISPS = [
  { left: 8, top: 50, w: 26, h: 3.2, rot: -6, at: 0.1, dur: 0.24, dx: 6 },
  { left: 34, top: 58, w: 20, h: 2.6, rot: 4, at: 0.13, dur: 0.22, dx: -4 },
  { left: 56, top: 46, w: 30, h: 3.6, rot: -3, at: 0.15, dur: 0.26, dx: 5 },
  { left: 74, top: 62, w: 18, h: 2.4, rot: 8, at: 0.18, dur: 0.2, dx: -6 },
  { left: 20, top: 66, w: 22, h: 2.8, rot: 2, at: 0.21, dur: 0.21, dx: 4 },
];

const GRAIN =
  "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .6 0'/></filter><rect width='100%25' height='100%25' filter='url(%23n)'/></svg>\")";

export default function SkyDescent() {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        scrollTrigger: { trigger: root, start: "top bottom", end: "bottom top", scrub: true },
      });
      LAYERS.forEach((l, i) => {
        tl.fromTo(
          root.querySelector('[data-cloud="' + i + '"]'),
          { yPercent: l.y[0], xPercent: l.x[0] },
          { yPercent: l.y[1], xPercent: l.x[1], ease: "none" },
          0,
        );
      });
      // mist strips slide across in opposite directions
      tl.fromTo(root.querySelector('[data-mist="a"]'), { xPercent: -12 }, { xPercent: 10, ease: "none" }, 0);
      tl.fromTo(root.querySelector('[data-mist="b"]'), { xPercent: 10 }, { xPercent: -14, ease: "none" }, 0);
      // wisps: lift off, stretch thin as they rise, then fade out
      WISPS.forEach((w, i) => {
        const el = root.querySelector('[data-wisp="' + i + '"]');
        tl.fromTo(el, { yPercent: 0, xPercent: 0, scaleX: 0.6 }, { yPercent: -900, xPercent: w.dx, scaleX: 1.25, ease: "power1.out", duration: w.dur }, w.at);
        tl.fromTo(el, { opacity: 0 }, { opacity: 0.85, ease: "none", duration: w.dur * 0.3 }, w.at);
        tl.to(el, { opacity: 0, ease: "none", duration: w.dur * 0.45 }, w.at + w.dur * 0.55);
      });
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      className="relative z-10 h-[125svh] overflow-hidden"
      style={{
        // pulled up over the hero by OVERLAP px, starting see-through, so the join sits under a soft blend
        marginTop: -OVERLAP,
        background: `linear-gradient(to bottom, rgba(62,76,117,0) 0px, ${HAZE} ${OVERLAP}px, #46547d 20%, #66749b 40%, #98a4c0 56%, #c9d0e0 70%, #edf0f5 84%, #FAFAFA 94%)`,
      }}
    >
      {LAYERS.map((l, i) => (
        <div
          key={i}
          data-cloud={i}
          className="absolute left-[-10%] w-[120%] will-change-transform"
          style={{ top: l.top * 100 + "%", height: l.height * 100 + "%", maskImage: l.mask ?? MASK, WebkitMaskImage: l.mask ?? MASK }}
        >
          <div
            className="absolute inset-0"
            style={{
              backgroundImage: `url(${SKY})`,
              backgroundSize: "cover",
              backgroundPosition: `${l.posX} 92%`,
              backgroundRepeat: "no-repeat",
              transform: l.flip ? "scaleX(-1)" : undefined,
              filter: l.filter,
            }}
          />
          {/* sunrise light passing over: masked by the cloud image's own brightness, so it lights the
              cloud tops and not the dark gaps between them */}
          <div
            className="absolute inset-0 overflow-hidden"
            style={{
              opacity: l.glow,
              mixBlendMode: "screen",
              transform: l.flip ? "scaleX(-1)" : undefined,
              maskImage: `url(${SKY})`,
              WebkitMaskImage: `url(${SKY})`,
              maskSize: "cover",
              WebkitMaskSize: "cover",
              maskPosition: `${l.posX} 92%`,
              WebkitMaskPosition: `${l.posX} 92%`,
              maskRepeat: "no-repeat",
              WebkitMaskRepeat: "no-repeat",
              maskMode: "luminance",
            }}
          >
            <div
              className="sky-sweep absolute inset-y-0 left-0 w-[40%] will-change-transform"
              style={{
                background: SWEEP,
                // the far clouds catch the light first, the nearer ones a moment later
                animationDelay: -6 + i * 0.9 + "s",
                // mirrored layer: run backwards so the light still travels right to left on screen
                animationDirection: l.flip ? "reverse" : undefined,
              }}
            />
          </div>
        </div>
      ))}

      {/* soft mist, wider than the screen, sliding sideways as you scroll */}
      <div
        data-mist="a"
        className="absolute left-[-20%] top-[40%] h-[30%] w-[140%] will-change-transform"
        style={{
          background:
            "radial-gradient(40% 50% at 25% 50%, rgba(235,240,250,.4), rgba(235,240,250,0) 70%)," +
            "radial-gradient(35% 45% at 70% 55%, rgba(235,240,250,.32), rgba(235,240,250,0) 70%)",
          filter: "blur(18px)",
        }}
      />
      <div
        data-mist="b"
        className="absolute left-[-20%] top-[64%] h-[34%] w-[140%] will-change-transform"
        style={{
          background:
            "radial-gradient(45% 50% at 35% 50%, rgba(250,250,250,.8), rgba(250,250,250,0) 70%)," +
            "radial-gradient(40% 50% at 80% 45%, rgba(250,250,250,.7), rgba(250,250,250,0) 70%)",
          filter: "blur(22px)",
        }}
      />

      {/* mist wisps rising off the near clouds */}
      {WISPS.map((w, i) => (
        <div
          key={i}
          data-wisp={i}
          className="pointer-events-none absolute will-change-transform"
          style={{
            left: w.left + "%",
            top: w.top + "%",
            width: w.w + "vw",
            height: w.h + "vh",
            opacity: 0,
            rotate: w.rot + "deg",
            background: "radial-gradient(50% 50% at 50% 50%, rgba(255,255,255,.75), rgba(255,255,255,.25) 45%, rgba(255,255,255,0) 72%)",
            filter: "blur(5px)",
          }}
        />
      ))}

      {/* everything settles into the gallery white */}
      <div
        className="absolute inset-x-0 bottom-0 h-[22%]"
        style={{ background: "linear-gradient(to bottom, rgba(250,250,250,0), #FAFAFA 75%)" }}
      />

      {/* fine grain, so the gradient has texture instead of flat colour */}
      <div className="pointer-events-none absolute inset-0 opacity-[0.06] mix-blend-overlay" style={{ backgroundImage: GRAIN, maskImage: `linear-gradient(to bottom, transparent 0px, #000 ${OVERLAP * 3}px)`, WebkitMaskImage: `linear-gradient(to bottom, transparent 0px, #000 ${OVERLAP * 3}px)` }} />
    </div>
  );
}
