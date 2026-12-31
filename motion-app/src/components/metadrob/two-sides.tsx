import { useEffect, useRef, useState } from "react";
import { animate, useInView, useReducedMotion } from "motion/react";
import { ChevronsLeftRight } from "lucide-react";
import { EASE } from "@/components/ui/case-study-motion";

/* One shop from both sides: drag to change between the merchant's shop in the making and the same shop open to
   customers. Both pictures are the last view of the walk, taken from exactly the same spot. */

const SHOP = "/projects/metadrob/walk/";
const THUMB = 52;
const LABEL = "absolute top-3 rounded-full px-3.5 py-1.5 text-[14px] font-medium md:top-5 md:px-4 md:py-2 md:text-[15px]";
const PICTURE = "absolute inset-0 h-full w-full object-cover";

export function TwoSides() {
  const box = useRef<HTMLDivElement>(null);
  const seen = useInView(box, { once: true, amount: 0.6 });
  const reduce = useReducedMotion();
  const touched = useRef(false);
  const [at, setAt] = useState(50);

  // one sweep when it comes into view, to show that it moves
  useEffect(() => {
    if (!seen || reduce || touched.current) return;
    const sweep = animate(50, [50, 78, 24, 50], { duration: 2.6, ease: EASE, delay: 0.5, onUpdate: (v) => (touched.current ? sweep.stop() : setAt(v)) });
    return () => sweep.stop();
  }, [seen, reduce]);

  // the browser keeps the slider's thumb inside the picture, so the edge follows the middle of the thumb
  const edge = `calc(${at}% + ${(0.5 - at / 100) * THUMB}px)`;
  const take = () => {
    touched.current = true;
  };

  return (
    <div ref={box} className="relative aspect-[4/3] select-none overflow-hidden rounded-[16px] bg-[#EBE1D4] has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-4 has-[:focus-visible]:outline-[#2A2019] md:aspect-video md:rounded-[20px]">
      <div className="absolute inset-0" style={{ clipPath: `inset(0 0 0 ${edge})` }}>
        <img src={`${SHOP}still-3.webp`} alt="" loading="lazy" draggable={false} className={PICTURE} />
        <span className={`${LABEL} right-3 bg-[#FBF7F0] text-[#2A2019] md:right-5`}>Customers shop</span>
      </div>
      <div className="absolute inset-0" style={{ clipPath: `inset(0 calc(100% - ${edge}) 0 0)` }}>
        <img src={`${SHOP}view-merchant.webp`} alt="" loading="lazy" draggable={false} className={PICTURE} />
        {/* the bag the merchant is placing: positions are in the uncropped 16:9 picture */}
        <div className="absolute left-1/2 top-0 aspect-video h-full -translate-x-1/2">
          <div className="absolute left-[12.6%] top-[53%] h-[39%] w-[19.6%] border-2 border-[#D9633A]">
            {["-left-1.5 -top-1.5", "-right-1.5 -top-1.5", "-bottom-1.5 -left-1.5", "-bottom-1.5 -right-1.5"].map((c) => (
              <span key={c} className={`absolute h-2.5 w-2.5 border-2 border-[#D9633A] bg-white ${c}`} />
            ))}
          </div>
        </div>
        <span className={`${LABEL} left-3 bg-[#1F1813] text-[#F6F0E6] md:left-5`}>Merchants build</span>
      </div>

      <div aria-hidden className="pointer-events-none absolute inset-y-0 w-[3px] -translate-x-1/2 bg-white shadow-[0_0_14px_rgba(40,25,10,0.45)]" style={{ left: edge }}>
        <span className="absolute left-1/2 top-1/2 grid -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-[#2A2019] shadow-[0_6px_20px_-4px_rgba(40,25,10,0.6)]" style={{ width: THUMB, height: THUMB }}>
          <ChevronsLeftRight className="h-6 w-6" strokeWidth={1.8} />
        </span>
      </div>
      <input
        type="range"
        min={0}
        max={100}
        step="any"
        value={at}
        onPointerDown={take}
        onKeyDown={(e) => {
          take();
          // step "any" makes the browser's own steps uneven, so the arrow keys move it here
          const by = { ArrowLeft: -5, ArrowDown: -5, ArrowRight: 5, ArrowUp: 5 }[e.key];
          if (!by) return;
          e.preventDefault();
          setAt((v) => Math.min(100, Math.max(0, v + by)));
        }}
        onChange={(e) => {
          take();
          setAt(Number(e.target.value));
        }}
        aria-label="Change between the merchant's view and the customers' view of the same shop"
        aria-valuetext={`${Math.round(at)}% merchant's view, ${100 - Math.round(at)}% customers' view`}
        className="absolute inset-0 h-full w-full cursor-ew-resize touch-pan-y appearance-none bg-transparent opacity-0 [&::-moz-range-thumb]:h-[52px] [&::-moz-range-thumb]:w-[52px] [&::-webkit-slider-thumb]:h-[52px] [&::-webkit-slider-thumb]:w-[52px] [&::-webkit-slider-thumb]:appearance-none"
      />
    </div>
  );
}
