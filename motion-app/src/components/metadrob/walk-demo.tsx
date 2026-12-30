import { useImperativeHandle, useRef, type ReactNode, type Ref } from "react";
import { Check, Code, Link2, QrCode, ShoppingBag } from "lucide-react";
import { cardAt, dragAt, DRAGS, paintAt, panelAt, PRESS, publishedAt, smooth, SWATCH, trayAt } from "./walk-timeline";
import type { FrameView, Spot } from "./walk-scene";

/* The product at work, drawn over the 3D rooms: the tray and the hand that drags things into room one,
   the Publish panel of room two and the product card of room three. It shows how Metadrob works and
   follows the scroll. Nothing in it can be pressed, and screen readers get the chapter text instead. */

export interface WalkDemoHandle {
  /** Follows one drawn picture of the scene. */
  update: (view: FrameView) => void;
  /** The middle of a tray picture, measured on the stage. */
  tray: (i: number) => Spot | null;
}

const THUMBS = "/projects/metadrob/walk/thumbs/";
const TRAY = [
  { name: "Olive tote", file: "olive.webp" },
  { name: "Clay tote", file: "clay.webp" },
  { name: "Bag shelf", file: "shelf.webp" },
  { name: "Plant", file: "plant.webp" },
];
// The panels are dark, like the Metadrob editor, so they read as the product and not as page text.
const PANEL = "absolute rounded-[18px] bg-[#1F1813] text-[#F6F0E6] shadow-[0_22px_60px_-22px_rgba(20,12,6,0.7)]";
const MUTED = "text-[#CDBFAF]";

const show = (el: HTMLElement | null, o: number) => {
  if (!el) return;
  el.style.opacity = String(o);
  el.style.visibility = o < 0.02 ? "hidden" : "visible";
};
const mix = (a: Spot, b: Spot, t: number): Spot => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });

function ShareRow({ icon, title, text }: { icon: ReactNode; title: string; text: string }) {
  return (
    <li className="flex items-center gap-3">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[10px] bg-[#F6F0E6]/10 md:h-10 md:w-10">{icon}</span>
      <span className="min-w-0">
        <span className="block text-[14px] font-medium leading-tight">{title}</span>
        <span className={`hidden truncate text-[13px] md:block ${MUTED}`}>{text}</span>
      </span>
    </li>
  );
}

export function WalkDemo({ ref, ready }: { ref: Ref<WalkDemoHandle>; ready: boolean }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const trayRef = useRef<HTMLDivElement>(null);
  const thumbRefs = useRef<(HTMLDivElement | null)[]>([]);
  const swatchRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const publishRef = useRef<HTMLDivElement>(null);
  const pressRef = useRef<HTMLSpanElement>(null);
  const readyRef = useRef<HTMLDivElement>(null);
  const sharedRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const dotRef = useRef<HTMLSpanElement>(null);
  const handRef = useRef<HTMLDivElement>(null);

  useImperativeHandle(ref, () => {
    const middle = (el: HTMLElement | null | undefined): Spot | null => {
      const stage = stageRef.current;
      if (!el || !stage) return null;
      const a = stage.getBoundingClientRect();
      const b = el.getBoundingClientRect();
      return { x: b.left - a.left + b.width / 2, y: b.top - a.top + b.height / 2 };
    };
    const tray = (i: number) => middle(thumbRefs.current[i]);

    /** Where the hand is, how visible, and whether it is holding or pressing. */
    const handAt = ({ progress, story: p, width, height, held }: FrameView) => {
      const rest = { x: width * 0.72, y: height * 0.62 };
      let spot = rest;
      let down = false;
      if (p < 0.45) {
        for (let i = 0; i < DRAGS; i++) {
          const d = dragAt(i, p);
          const thumb = tray(i);
          if (d.reach <= 0 || !thumb) break;
          spot = d.reach < 1 ? mix(spot, thumb, d.reach) : held(i);
          down = d.reach >= 0.98 && d.drop < 0.9;
        }
        const swatch = middle(swatchRefs.current[1]);
        const go = smooth(SWATCH[0], SWATCH[1], p);
        if (go > 0 && swatch) {
          spot = mix(spot, swatch, go);
          down = go >= 1 && paintAt(p) < 0.25;
        }
        return { spot, down, seen: trayAt(progress, p) };
      }
      const button = middle(pressRef.current);
      const go = smooth(PRESS[0], PRESS[1], p);
      if (button) spot = mix(rest, button, go);
      return { spot, down: go >= 1 && publishedAt(p) < 0.6, seen: panelAt(progress) * (1 - smooth(0.56, 0.58, p)) };
    };

    const update = (view: FrameView) => {
      // where the visitor is, and how far the story has come
      const p = view.progress;
      const { story } = view;
      show(trayRef.current, trayAt(p, story));
      thumbRefs.current.forEach((el, i) => {
        if (!el) return;
        const d = dragAt(i, story);
        el.dataset.state = d.drop >= 1 ? "placed" : d.reach >= 1 ? "held" : "waiting";
      });
      const painted = paintAt(story) > 0.05;
      swatchRefs.current.forEach((el, i) => el && (el.dataset.on = String((i === 1) === painted)));

      const done = publishedAt(story);
      show(publishRef.current, panelAt(p));
      show(readyRef.current, 1 - done);
      show(sharedRef.current, done);

      const card = cardAt(p);
      show(cardRef.current, card);
      show(dotRef.current, smooth(0.86, 0.89, p));
      if (cardRef.current && dotRef.current) {
        const { offsetWidth: w, offsetHeight: h } = cardRef.current;
        dotRef.current.style.transform = `translate(${view.featured.x}px, ${view.featured.y}px)`;
        // above the bag, and always whole on the screen
        const x = Math.min(view.width - w - 16, Math.max(16, view.featured.x - w / 2));
        const y = Math.max(view.height * 0.12, view.above.y - h - 10 + (1 - card) * 14);
        cardRef.current.style.transform = `translate(${x}px, ${y}px)`;
      }

      const hand = handAt(view);
      show(handRef.current, hand.seen);
      if (handRef.current) {
        handRef.current.style.transform = `translate(${hand.spot.x}px, ${hand.spot.y}px)`;
        handRef.current.dataset.down = String(hand.down);
      }
    };
    return { update, tray };
  }, []);

  const hidden = { opacity: 0, visibility: "hidden" } as const;
  return (
    <div ref={stageRef} aria-hidden className={`pointer-events-none absolute inset-0 select-none overflow-hidden transition-opacity duration-700 ${ready ? "opacity-100" : "opacity-0"}`}>
      <div ref={trayRef} style={hidden} className={`${PANEL} inset-x-4 bottom-[112px] p-3 md:inset-x-auto md:bottom-[136px] md:left-1/2 md:w-[480px] md:-translate-x-1/2 md:p-3.5`}>
        <div className="mb-2.5 flex items-center justify-between px-0.5">
          <p className="text-[14px] font-medium">Products</p>
          <p className={`flex items-center gap-2 text-[13px] ${MUTED}`}>
            Walls
            {["#F8EFE1", "#A9B08E"].map((c, i) => (
              <span
                key={c}
                ref={(el) => {
                  swatchRefs.current[i] = el;
                }}
                style={{ background: c }}
                className="h-5 w-5 rounded-full ring-offset-2 ring-offset-[#1F1813] data-[on=true]:ring-2 data-[on=true]:ring-[#F6F0E6]"
              />
            ))}
          </p>
        </div>
        <div className="grid grid-cols-4 gap-2">
          {TRAY.map((t, i) => (
            <div
              key={t.name}
              ref={(el) => {
                thumbRefs.current[i] = el;
              }}
              data-state="waiting"
              className="group relative grid h-[68px] place-items-center rounded-[12px] bg-[#F6F0E6] transition-shadow duration-200 data-[state=held]:shadow-[0_0_0_2px_#E0693A] md:h-[76px]"
            >
              <img src={THUMBS + t.file} alt="" className="h-[54px] w-[54px] object-contain transition-opacity duration-200 group-data-[state=held]:opacity-20 group-data-[state=placed]:opacity-35 md:h-[62px] md:w-[62px]" />
              <Check className="absolute right-1.5 top-1.5 h-4 w-4 rounded-full bg-[#2A2019] p-[3px] text-[#F6F0E6] opacity-0 group-data-[state=placed]:opacity-100" strokeWidth={3} />
            </div>
          ))}
        </div>
      </div>

      <div ref={publishRef} style={hidden} className="absolute inset-x-4 bottom-[112px] md:inset-x-auto md:bottom-[136px] md:left-[60px] md:w-[385px]">
        <div className="relative">
          <div ref={readyRef} className={`${PANEL} inset-x-0 bottom-0 flex items-center justify-between gap-4 p-4 md:p-6`}>
            <div>
              <p className="text-[16px] font-medium">The Bag Shop</p>
              <p className={`mt-0.5 text-[14px] ${MUTED}`}>Ready to publish</p>
            </div>
            <span ref={pressRef} className="inline-flex h-11 items-center rounded-full bg-[#F6F0E6] px-6 text-[15px] font-medium text-[#2A2019]">
              Publish
            </span>
          </div>
          <div ref={sharedRef} style={hidden} className={`${PANEL} inset-x-0 bottom-0 p-4 md:p-6`}>
            <p className="flex items-center gap-2 text-[16px] font-medium">
              <Check className="h-5 w-5 rounded-full bg-[#A9B08E] p-1 text-[#1F1813]" strokeWidth={3.5} />
              Your showroom is live
            </p>
            <ul className="mt-3.5 grid grid-cols-3 gap-2 md:grid-cols-1 md:gap-3">
              <ShareRow icon={<Link2 className="h-[18px] w-[18px]" />} title="Link" text="Send it to customers" />
              <ShareRow icon={<QrCode className="h-[18px] w-[18px]" />} title="QR code" text="Print it, or show it in a shop" />
              <ShareRow icon={<Code className="h-[18px] w-[18px]" />} title="Embed" text="Put the showroom in a website" />
            </ul>
          </div>
        </div>
      </div>

      <span ref={dotRef} style={hidden} className="absolute left-0 top-0">
        <span className="absolute -left-2 -top-2 h-4 w-4 rounded-full border-[3px] border-white bg-[#E0693A] shadow-[0_2px_10px_rgba(20,12,6,0.5)]" />
      </span>
      <div ref={cardRef} style={hidden} className="absolute left-0 top-0 w-[224px] rounded-[16px] bg-white p-4 text-[#2A2019] shadow-[0_22px_60px_-22px_rgba(20,12,6,0.6)]">
        <p className="text-[16px] font-medium leading-tight">Clay tote</p>
        <p className="mt-1 text-[13px] leading-snug text-[#6E5F52]">Structured leather bag with a gold clasp.</p>
        <div className="mt-3 flex items-center justify-between">
          <p className="text-[18px] font-medium tabular-nums">$127</p>
          <span className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#2A2019] px-3.5 text-[13px] font-medium text-[#F6F0E6]">
            <ShoppingBag className="h-3.5 w-3.5" />
            Add to cart
          </span>
        </div>
      </div>

      <div ref={handRef} style={hidden} data-down="false" className="group absolute left-0 top-0">
        <span className="absolute -left-5 -top-5 h-10 w-10 scale-50 rounded-full bg-[#E0693A]/35 opacity-0 transition-[transform,opacity] duration-200 group-data-[down=true]:scale-100 group-data-[down=true]:opacity-100" />
        <svg width="30" height="34" viewBox="0 0 30 34" className="absolute -left-[3px] -top-[3px] origin-top-left drop-shadow-[0_3px_5px_rgba(20,12,6,0.4)] transition-transform duration-150 group-data-[down=true]:scale-[0.88]">
          <path d="M3 3 L3 25 L9 19.5 L13 29 L17.4 27.1 L13.4 17.9 L21.5 17.5 Z" fill="#2A2019" stroke="#fff" strokeWidth="2.2" strokeLinejoin="round" />
        </svg>
      </div>
    </div>
  );
}
