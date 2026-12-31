import { useEffect, useRef, useState } from "react";
import { useInView, useReducedMotion } from "motion/react";

/* The five ideas, each with the real screen where it can be seen. It goes through them by itself until the visitor
   picks one. */

const HERE = "/projects/mothers-grace/";
/** One for each idea, in order: the screen, what it shows, and the part to look at in percent: left, top, width, height. */
const SCREENS: { src: string; alt: string; spot: [number, number, number, number] }[] = [
  { src: "screen-records.webp", alt: "A child's profile with a list of assessments to view or download", spot: [1.2, 56.5, 97.4, 45] },
  { src: "screen-workflows.webp", alt: "The assessment list: the psychologist's case history next to the therapist's Start Assessment button", spot: [1.2, 40.6, 98, 22] },
  { src: "screen-scheduling.webp", alt: "Booking a therapy session: pick a date and one of the free time slots", spot: [17.6, 4.6, 64.7, 90.8] },
  { src: "screen-progress.webp", alt: "The goals tracker with accuracy, level of support and duration for each goal", spot: [42.4, 17, 56.2, 66] },
  { src: "screen-continuity.webp", alt: "A child's case history in ten sections, each with its progress", spot: [1.5, 0.9, 27, 96.8] },
];
const EVERY = 4200;

export function ScreenTour({ ideas, roles }: { ideas: { title: string; text: string }[]; roles: string[] }) {
  const box = useRef<HTMLDivElement>(null);
  const seen = useInView(box, { amount: 0.4 });
  const reduce = useReducedMotion();
  const [at, setAt] = useState(0);
  const [picked, setPicked] = useState(false);

  useEffect(() => {
    if (!seen || picked || reduce) return;
    const t = window.setInterval(() => setAt((v) => (v + 1) % ideas.length), EVERY);
    return () => window.clearInterval(t);
  }, [seen, picked, reduce, ideas.length]);

  return (
    <div ref={box} className="grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
      <div className="relative aspect-[7/4] overflow-hidden rounded-[18px] bg-white shadow-[0_34px_80px_-36px_rgba(122,52,20,0.6)] max-lg:sticky max-lg:top-20 max-lg:z-10 lg:order-2 lg:col-span-8">
        {SCREENS.map(({ src, alt, spot: [x, y, w, h] }, i) => (
          <div key={src} aria-hidden={i !== at} className={`absolute inset-0 overflow-hidden transition-opacity duration-700 motion-reduce:transition-none ${i === at ? "opacity-100" : "opacity-0"}`}>
            <img src={HERE + src} alt={alt} loading="lazy" className="absolute inset-0 h-full w-full" />
            <div
              aria-hidden
              className={`absolute rounded-[10px] shadow-[0_0_0_2000px_rgba(58,29,20,0.17)] transition-opacity duration-700 motion-reduce:transition-none ${i === at ? "opacity-100 delay-500" : "opacity-0"}`}
              style={{ left: `${x}%`, top: `${y}%`, width: `${w}%`, height: `${h}%` }}
            />
          </div>
        ))}
      </div>

      <ul className="grid gap-1.5 lg:col-span-4">
        {ideas.map((idea, i) => (
          <li key={idea.title}>
            <button
              type="button"
              aria-pressed={i === at}
              onClick={() => {
                setPicked(true);
                setAt(i);
              }}
              className={`w-full rounded-[16px] px-5 py-4 text-left transition-colors duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3A1D14] ${i === at ? "bg-[#FFFAF0]" : "hover:bg-[#FFFAF0]/50"}`}
            >
              <span className="block text-[20px] font-medium leading-snug tracking-[-0.015em] text-[#3A1D14]">{idea.title}</span>
              <span className="mt-1 block text-[16px] leading-[1.5] text-[#5E3A2C]">{idea.text}</span>
              {i === 1 && <span className="mt-2 block text-[14px] leading-[1.5] text-[#7A4B37]">{roles.join(", ")}</span>}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
