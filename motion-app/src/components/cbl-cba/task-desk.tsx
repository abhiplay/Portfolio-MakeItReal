import { useState, type CSSProperties } from "react";

/* The teacher's real task page, with the four things it does. Each one lights up its own part of the page. */

/** The part to look at, in percent: left, top, width, height. Then how far the page moves, in percent: across and down
    on narrow screens, and down on wide ones. */
const SPOTS: { spot: [number, number, number, number]; near: [number, number, number] }[] = [
  { spot: [0.7, 10.6, 98.4, 29.6], near: [0, 6, 0] },
  { spot: [84.8, 23.8, 13.9, 15.6], near: [100, 6, 0] },
  { spot: [0.7, 42, 98.4, 29.6], near: [0, 62, 50] },
  { spot: [0.7, 73.2, 98.4, 26.4], near: [50, 100, 100] },
];

export function TaskDesk({ ideas }: { ideas: { title: string; text?: string }[] }) {
  const [at, setAt] = useState<number | null>(null);
  const [nx, ny, wide] = SPOTS[at ?? 0].near;
  return (
    <div className="flex flex-col gap-6 md:gap-7" onPointerLeave={(e) => e.pointerType === "mouse" && setAt(null)}>
      <div className="relative aspect-[5/4] overflow-hidden rounded-[18px] bg-white shadow-[0_40px_80px_-40px_undefined] md:order-2 md:aspect-[2/1]">
        {/* narrow screens see it larger, one part at a time */}
        <div
          className="absolute aspect-[1358/830] w-[230%] transition-[left,top] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none max-md:left-[var(--x)] max-md:top-[var(--y)] md:left-0 md:top-[var(--w)] md:w-full"
          style={{ "--x": `${-130 * (nx / 100)}%`, "--y": `${-75.7 * (ny / 100)}%`, "--w": `${-22.2 * (wide / 100)}%` } as CSSProperties}
        >
          <img src="/projects/cbl-cba/screen-tasks.webp" alt="A teacher's task page: new tasks, tasks that need rework, and submitted tasks" width={1358} height={830} loading="lazy" className="h-full w-full" />
          {SPOTS.map(({ spot: [x, y, w, h] }, i) => (
            <div key={i} aria-hidden className={`absolute rounded-[10px] shadow-[0_0_0_2000px_rgba(64,48,34,0.34)] transition-opacity duration-300 motion-reduce:transition-none ${i === at ? "opacity-100" : "opacity-0"}`} style={{ left: `${x}%`, top: `${y}%`, width: `${w}%`, height: `${h}%` }} />
          ))}
        </div>
      </div>
      <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {ideas.map((c, i) => (
          <li key={c.title}>
            <button
              type="button"
              aria-pressed={i === at}
              onPointerEnter={(e) => e.pointerType === "mouse" && setAt(i)}
              onFocus={() => setAt(i)}
              onClick={() => setAt(i)}
              className={`flex h-full w-full cursor-pointer flex-col rounded-[16px] px-5 py-4 text-left text-[#33281F] transition-colors duration-300 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#33281F] ${i === at ? "bg-white" : "hover:bg-white/50"}`}
            >
              <span className="block text-[20px] font-medium leading-snug tracking-[-0.015em]">{c.title}</span>
              <span className="mt-1 block text-[16px] leading-[1.5]">{c.text}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
