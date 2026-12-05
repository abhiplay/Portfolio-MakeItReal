"use client";

import { useEffect, useRef } from "react";

/* A small orange bubble that trails the pointer. It stretches with speed,
   grows over links and buttons, and becomes a labelled pill over anything
   marked data-cursor="Label". Add data-cursor-img="/path.webp" and it shows
   a thumbnail of the thing instead. On open ground it carries a small
   sticker whose word comes from the nearest data-sticker="word" section.
   The native cursor stays visible, so nothing is hidden from keyboard,
   screen reader or low-vision users. It switches itself off on touch
   devices and keeps still under reduced motion. */

const INTERACTIVE = 'a, button, [role="button"], summary, input[type="submit"]';
const TEXT_FIELD = 'input:not([type="submit"]):not([type="button"]), textarea, select, [contenteditable="true"]';

type State = "hidden" | "idle" | "link" | "label" | "preview" | "down";
type Kind = "idle" | "link" | "label" | "preview";

export function PlayfulCursor() {
  const outer = useRef<HTMLDivElement>(null);
  const text = useRef<HTMLSpanElement>(null);
  const thumb = useRef<HTMLImageElement>(null);
  const sticker = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (!finePointer) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const el = outer.current;
    const label = text.current;
    const image = thumb.current;
    const tag = sticker.current;
    if (!el || !label || !image || !tag) return;

    let tx = 0;
    let ty = 0;
    let x = 0;
    let y = 0;
    let seen = false;
    let pressed = false;
    let kind: Kind = "idle";
    let current: State = "hidden";
    let word = "";
    let flip = false;
    let raf = 0;

    const setState = (next: State) => {
      if (next === current) return;
      current = next;
      el.dataset.state = next;
    };
    const settle = () => setState(!seen ? "hidden" : pressed ? "down" : kind);

    const setSticker = (next: string) => {
      if (next === word) return;
      word = next;
      el.dataset.sticker = next ? "1" : "0";
      if (!next) return;
      tag.textContent = next;
      if (!reduced) {
        tag.animate(
          [{ scale: "0.6" }, { scale: "1.12" }, { scale: "1" }],
          { duration: 240, easing: "ease-out" },
        );
      }
    };

    const onMove = (e: PointerEvent) => {
      tx = e.clientX;
      ty = e.clientY;
      if (!seen) {
        seen = true;
        x = tx;
        y = ty;
      }
      const target = e.target instanceof Element ? e.target : null;
      if (!target || target.closest(TEXT_FIELD)) {
        kind = "idle";
        setSticker("");
        setState("hidden");
        return;
      }
      const tagged = target.closest<HTMLElement>("[data-cursor], [data-cursor-img]");
      const src = tagged?.dataset.cursorImg;
      if (tagged && src) {
        if (image.getAttribute("src") !== src) image.setAttribute("src", src);
        label.textContent = tagged.dataset.cursor ?? "View";
        kind = "preview";
      } else if (tagged?.dataset.cursor) {
        if (label.textContent !== tagged.dataset.cursor) label.textContent = tagged.dataset.cursor;
        kind = "label";
      } else {
        kind = target.closest(INTERACTIVE) ? "link" : "idle";
      }
      setSticker(target.closest<HTMLElement>("[data-sticker]")?.dataset.sticker ?? "");
      settle();
    };
    const onDown = () => {
      pressed = true;
      settle();
    };
    const onUp = () => {
      pressed = false;
      settle();
    };
    const onLeave = (e: MouseEvent) => {
      if (e.relatedTarget === null) {
        seen = false;
        settle();
      }
    };

    const tick = () => {
      const ease = reduced ? 1 : 0.2;
      const vx = tx - x;
      const vy = ty - y;
      x += vx * ease;
      y += vy * ease;
      let transform = `translate3d(${x}px, ${y}px, 0)`;
      if (!reduced) {
        const speed = Math.min(Math.hypot(vx, vy) / 90, 0.45);
        if (current === "label") {
          const tilt = Math.max(-8, Math.min(8, vx * 0.12));
          transform += ` rotate(${tilt}deg)`;
        } else if (current !== "preview" && speed > 0.01) {
          const angle = (Math.atan2(vy, vx) * 180) / Math.PI;
          transform += ` rotate(${angle}deg) scale(${1 + speed}, ${1 - speed * 0.5}) rotate(${-angle}deg)`;
        }
      }
      el.style.transform = transform;
      const nearRight = x > window.innerWidth - 240;
      if (nearRight !== flip) {
        flip = nearRight;
        el.dataset.flip = nearRight ? "1" : "0";
      }
      raf = requestAnimationFrame(tick);
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });
    document.addEventListener("mouseout", onLeave);
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      document.removeEventListener("mouseout", onLeave);
    };
  }, []);

  return (
    <div
      ref={outer}
      aria-hidden
      data-state="hidden"
      data-sticker="0"
      data-flip="0"
      className="group pointer-events-none fixed left-0 top-0 z-[9999] will-change-transform"
    >
      {/* The dot: open ground, links and presses. */}
      <span className="absolute left-0 top-0 block h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#FF4B16] opacity-0 transition-[transform,opacity] duration-200 ease-out group-data-[state=idle]:opacity-100 group-data-[state=link]:scale-[2.6] group-data-[state=link]:opacity-40 group-data-[state=down]:scale-75 group-data-[state=down]:opacity-100 motion-reduce:transition-none" />

      {/* Sticker: a word for the section under the pointer, on open ground only. */}
      <span
        ref={sticker}
        className="absolute left-4 top-3 block -rotate-6 whitespace-nowrap rounded-md bg-[#E1E0CC] px-2 py-1 text-[11px] font-medium leading-none text-black opacity-0 transition-opacity duration-200 group-data-[state=idle]:group-data-[sticker=1]:opacity-100 motion-reduce:transition-none"
      />

      {/* Thumbnail card over project links. */}
      <img
        ref={thumb}
        alt=""
        className="absolute left-0 top-0 block aspect-[3/2] w-[168px] max-w-none origin-top-left translate-x-5 translate-y-5 scale-75 rounded-xl border border-white/15 bg-neutral-900 object-cover opacity-0 transition-[transform,opacity] duration-200 ease-out group-data-[flip=1]:-translate-x-[calc(100%+20px)] group-data-[state=preview]:scale-100 group-data-[state=preview]:opacity-100 motion-reduce:transition-none"
      />

      {/* The label pill: over tagged elements, and under the thumbnail. */}
      <span
        ref={text}
        className="absolute left-0 top-0 block -translate-x-1/2 -translate-y-1/2 scale-50 whitespace-nowrap rounded-full bg-[#FF4B16] px-4 py-2 text-[13px] font-medium leading-none text-black opacity-0 transition-[transform,opacity] duration-200 ease-out group-data-[state=label]:scale-100 group-data-[state=label]:opacity-100 group-data-[state=preview]:translate-x-5 group-data-[state=preview]:translate-y-[7.4rem] group-data-[state=preview]:scale-100 group-data-[state=preview]:opacity-100 group-data-[flip=1]:group-data-[state=preview]:-translate-x-[calc(100%+20px)] motion-reduce:transition-none"
      />
    </div>
  );
}

export default PlayfulCursor;
