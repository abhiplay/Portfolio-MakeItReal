import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";
import { useInView, useReducedMotion } from "motion/react";

/* The six steps as stops on a flight. A paper plane goes from stop to stop, by itself until the visitor picks one,
   and what happens at that stop shows underneath. */

const HERE = "/projects/cbl-cba/";
/** Where each stop is, in percent of the route's width and height. */
const STOPS: [number, number][] = [[6, 74], [23.6, 34], [41.2, 66], [58.8, 26], [76.4, 62], [94, 28]];
const WHO = ["The allocator", "The teacher", "The teacher", "The reviewer", "The teacher", "Every teacher"];
const EVERY = 4600;

const line = STOPS.map(([x, y], i) => {
  if (!i) return `M ${x} ${y}`;
  const [px, py] = STOPS[i - 1];
  const half = (x - px) / 2;
  return `C ${px + half} ${py}, ${x - half} ${y}, ${x} ${y}`;
}).join(" ");

const pic = "absolute block bg-white shadow-[0_30px_60px_-26px_undefined]";
const Sheet = ({ name, alt, className }: { name: string; alt: string; className: string }) => <img src={`${HERE}sheet-${name}.webp`} alt={alt} width={1024} height={1434} loading="lazy" className={`${pic} rounded-[3px] ${className}`} />;
/** A part of the real task list, large enough to read: the dates and the buttons. */
const Row = ({ src, alt, className }: { src: string; alt: string; className: string }) => (
  <span className={`${pic} block overflow-hidden rounded-[10px] ${className}`}>
    <img src={HERE + src} alt={alt} width={1324} height={239} loading="lazy" className="block float-right w-[230%] max-w-none md:w-[157%]" />
  </span>
);

const SHOWN: ReactNode[] = [
  <Fragment key="assign">
    <img src={`${HERE}screen-admin.webp`} alt="The list of assigned tasks, with region, type, grade and subject" width={1189} height={736} loading="lazy" className={`${pic} left-0 top-[4%] w-[92%] rounded-[12px]`} />
    <img src={`${HERE}screen-assign.webp`} alt="The form to assign a task: region, logos, grade, subject and date" width={450} height={619} loading="lazy" className="absolute bottom-0 right-0 block h-[82%] w-auto rounded-[12px] shadow-[0_10px_44px_rgba(30,22,48,0.42)]" />
  </Fragment>,
  <Sheet key="create" name="draft" alt="A lesson plan on triangles for grade 9, with a competency, an activity and a check" className="left-[24%] top-[2%] w-[54%] -rotate-2" />,
  <Fragment key="submit">
    <Sheet name="draft" alt="" className="left-[32%] top-[2%] w-[44%] rotate-3" />
    <Row src="screen-new.webp" alt="New tasks in the teacher's list, each with a View task button and an upload button" className="inset-x-0 bottom-[14%]" />
  </Fragment>,
  <Sheet key="review" name="marked" alt="The same lesson plan with the reviewer's marks: Rework, add a real-life example" className="left-[24%] top-[-12%] w-[58%] rotate-2" />,
  <Fragment key="rework">
    <Sheet name="better" alt="The improved lesson plan: Find triangles around the school" className="left-[26%] top-[-14%] w-[52%] -rotate-3" />
    <Row src="screen-rework.webp" alt="The Rework list, with buttons to download the feedback and upload a new version" className="inset-x-0 bottom-[6%]" />
  </Fragment>,
  <img key="share" src={`${HERE}screen-library.webp`} alt="The public library: find resources by grade, subject, chapter and concept" width={2880} height={1800} loading="lazy" className={`${pic} inset-x-0 top-[6%] w-full rounded-[12px]`} />,
];

export function PlanRoute({ steps }: { steps: { title: string; text?: string }[] }) {
  const box = useRef<HTMLDivElement>(null);
  const seen = useInView(box, { amount: 0.45 });
  const reduce = useReducedMotion();
  const [at, setAt] = useState(0);
  const [picked, setPicked] = useState(false);

  useEffect(() => {
    if (!seen || picked || reduce) return;
    const t = window.setInterval(() => setAt((v) => (v + 1) % steps.length), EVERY);
    return () => window.clearInterval(t);
  }, [seen, picked, reduce, steps.length]);

  const [x, y] = STOPS[at];
  // the plane points the way the line goes at this stop
  const tilt = at === steps.length - 1 ? -6 : STOPS[at + 1][1] > y ? 8 : -10;

  return (
    <div ref={box}>
      <div className="relative h-[150px] md:h-[190px]">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden>
          <path d={line} fill="none" stroke="#9C8A79" strokeWidth="2" strokeDasharray="7 8" vectorEffect="non-scaling-stroke" />
        </svg>
        <ol>
          {steps.map((s, i) => (
            <li key={s.title} className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${STOPS[i][0]}%`, top: `${STOPS[i][1]}%` }}>
              <button
                type="button"
                aria-pressed={i === at}
                aria-label={s.title}
                onClick={() => {
                  setPicked(true);
                  setAt(i);
                }}
                className={`relative grid h-11 w-11 cursor-pointer place-items-center rounded-full text-[17px] font-semibold transition-colors duration-300 focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-[#33281F] ${i === at ? "bg-[#65548C] text-white" : "bg-[#FFFCF7] text-[#33281F] hover:bg-white"}`}
              >
                {i + 1}
                <span className={`absolute left-1/2 top-full mt-2 hidden -translate-x-1/2 whitespace-nowrap text-[16px] font-medium md:block ${i === at ? "text-[#65548C]" : "text-[#33281F]"}`}>{s.title}</span>
              </button>
            </li>
          ))}
        </ol>
        <span aria-hidden className="pointer-events-none absolute transition-[left,top] duration-[1100ms] ease-[cubic-bezier(0.5,0,0.2,1)] motion-reduce:transition-none" style={{ left: `${x}%`, top: `${y}%` }}>
          <svg viewBox="0 0 64 44" className="absolute -left-8 -top-[72px] w-16 drop-shadow-[0_6px_5px_rgba(70,45,20,0.35)] transition-transform duration-700 motion-reduce:transition-none" style={{ transform: `rotate(${tilt}deg)` }}>
            <path d="M62 10 2 4l18 14z" fill="#fff" />
            <path d="M62 10 20 18l5 22z" fill="#CFC6DC" />
            <path d="M62 10 25 40l9-18z" fill="#fff" />
          </svg>
        </span>
      </div>

      <div className="mt-8 grid gap-6 md:mt-12 md:grid-cols-12 md:gap-14">
        <div className="grid md:col-span-4 md:content-center">
          {steps.map((s, i) => (
            <div key={s.title} aria-hidden={i !== at} className={`col-start-1 row-start-1 transition-opacity duration-500 motion-reduce:transition-none ${i === at ? "opacity-100 delay-200" : "opacity-0"}`}>
              <h3 className="text-[clamp(28px,2.9vw,42px)] font-medium leading-[1.08] tracking-[-0.03em] text-[#33281F]">{s.title}</h3>
              <p className="mt-3 max-w-[30ch] text-[18px] leading-[1.55] text-[#5F4F42]">{s.text}</p>
              <p className="mt-5 text-[16px] font-medium text-[#65548C]">{WHO[i]}</p>
            </div>
          ))}
        </div>
        <div className="relative h-[270px] overflow-hidden rounded-[24px] bg-[#B99A78] bg-[url(/projects/cbl-cba/desk.webp)] bg-cover shadow-[0_30px_60px_-34px_rgba(70,45,20,0.8)] sm:h-[400px] md:col-span-8 md:h-[430px]">
          {SHOWN.map((what, i) => (
            <div key={i} aria-hidden={i !== at} className={`absolute inset-x-5 inset-y-5 transition-[opacity,transform] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none md:inset-x-12 md:inset-y-10 ${i === at ? "opacity-100 delay-200" : i < at ? "-translate-x-10 opacity-0" : "translate-x-10 opacity-0"}`}>
              {what}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
