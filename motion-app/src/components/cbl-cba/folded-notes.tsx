import { useEffect, useRef, useState } from "react";
import { useInView } from "motion/react";
import { RevealItem } from "@/components/ui/case-study-motion";

/* Four folded notes. The problem is on the outside; the note unfolds and the answer is written on the inside. They
   open one after the other when they come into view, and a click folds or unfolds each one. */

const COLOURS = [
  ["#EDD79C", "#DAC592"],
  ["#E8B79C", "#D2A58D"],
  ["#B9D1B1", "#AEBFA9"],
  ["#E6BAC1", "#CFABB0"],
];

export function FoldedNotes({ notes }: { notes: { problem: string; title: string; text: string }[] }) {
  const box = useRef<HTMLUListElement>(null);
  const seen = useInView(box, { once: true, amount: 0.35 });
  const [open, setOpen] = useState<boolean[]>(() => notes.map(() => false));

  useEffect(() => {
    if (!seen) return;
    const timers = notes.map((_, i) => window.setTimeout(() => setOpen((v) => v.map((o, k) => (k === i ? true : o))), 700 + i * 320));
    return () => timers.forEach((t) => window.clearTimeout(t));
    // once, when they first come into view
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seen]);

  return (
    <ul ref={box} className="grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
      {notes.map((n, i) => {
        const on = open[i];
        const [front, inside] = COLOURS[i % COLOURS.length];
        return (
          <RevealItem as="li" key={n.title}>
            <button
              type="button"
              aria-expanded={on}
              onClick={() => setOpen((v) => v.map((o, k) => (k === i ? !o : o)))}
              className="group block w-full cursor-pointer text-left text-[#33281F] [perspective:1100px] focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-[#6A5A8F]"
            >
              <span className="relative z-10 flex h-[136px] items-end rounded-t-[4px] px-6 pb-5 transition-transform duration-300 group-hover:-translate-y-1 motion-reduce:transition-none" style={{ background: front }}>
                <span className="text-[clamp(21px,1.7vw,24px)] font-medium leading-[1.2] tracking-[-0.02em]">{n.problem}</span>
              </span>
              <span
                className="block min-h-[172px] origin-top rounded-b-[4px] px-6 pb-7 pt-6 transition-[transform,filter] duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)] [backface-visibility:hidden] motion-reduce:transition-none"
                style={{ background: `linear-gradient(${inside}, ${front} 46px)`, transform: `rotateX(${on ? 0 : -178}deg)`, filter: on ? "none" : "brightness(0.8)" }}
              >
                <span className="block text-[20px] font-semibold leading-[1.25] tracking-[-0.015em]">{n.title}</span>
                <span className="mt-2 block text-[17px] leading-[1.5]">{n.text}</span>
              </span>
            </button>
          </RevealItem>
        );
      })}
    </ul>
  );
}
