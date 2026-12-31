import { useState } from "react";
import { Plus } from "lucide-react";
import { RevealItem } from "@/components/ui/case-study-motion";

/* The five steps as files on a desk. The one the visitor points at, taps or reaches with the keyboard opens, and what
   is inside slides out. One is always open, so the others keep their place under the pointer. */

const HERE = "/projects/mothers-grace/";
const RULED = "repeating-linear-gradient(#FFFDF6 0 31px, #EBDDC6 31px 32px)";
const MOVE = "duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none";
/** The cover, and the darker inside of the same file. */
const COLOURS = [
  ["#E3BF83", "#C99F5C"],
  ["#F0A07F", "#D87F5C"],
  ["#A9C7D4", "#83A9BA"],
  ["#F0CC6C", "#D6AC42"],
  ["#F3E6CD", "#DCC7A0"],
];

type Inside = { lines: string[] } | { src: string; alt: string };

export function StepFolders({ steps, roles }: { steps: { title: string; text?: string }[]; roles: string[] }) {
  const [open, setOpen] = useState(0);
  const inside: Inside[] = [
    { lines: roles },
    { src: "screen-scheduling.webp", alt: "The booking screen: pick a date and a free time slot" },
    { src: "screen-progress.webp", alt: "The goals tracker with accuracy, support and duration" },
    { src: "screen-room.webp", alt: "The live platform, open on the assessment list" },
    { lines: ["Expanding now:", "Scheduling", "Coordination", "Operations"] },
  ];

  return (
    <ol className="flex flex-col lg:h-[430px] lg:flex-row lg:items-end">
      {steps.map((s, i) => {
        const on = i === open;
        const [cover, back] = COLOURS[i];
        const has = inside[i];
        return (
          <RevealItem as="li" key={s.title} className={`relative min-w-0 lg:basis-0 lg:transition-[flex-grow] ${MOVE} ${on ? "lg:grow-[2.1]" : "lg:grow"} ${i ? "-mt-5 lg:-ml-5 lg:mt-0" : ""}`}>
            <div onPointerEnter={(e) => e.pointerType === "mouse" && setOpen(i)} className="relative">
              {/* room for what slides out */}
              <div aria-hidden className={`transition-[height] ${MOVE} ${on ? "h-[196px]" : "h-0"}`} />
              <div className="relative">
                <span aria-hidden className="block h-7 w-[46%] rounded-t-[12px]" style={{ background: back }} />
                <span aria-hidden className="absolute inset-x-0 bottom-0 top-7 rounded-[14px] rounded-tl-none" style={{ background: back }} />
                <div id={`step-${i}`} aria-hidden={!on} className="pointer-events-none absolute inset-x-4 bottom-[calc(100%-68px)] h-[256px] overflow-hidden lg:left-5 lg:right-9">
                  <div className={`h-full overflow-hidden rounded-t-[10px] bg-[#FFFDF6] transition-transform ${MOVE} ${on ? "translate-y-2 delay-100" : "translate-y-full"}`}>
                    {"src" in has ? (
                      <img src={HERE + has.src} alt={has.alt} loading="lazy" className="min-h-[206px] w-full object-cover object-left-top" />
                    ) : (
                      <ul className="h-full px-5 pt-[7px] text-[16px] leading-[32px] text-[#4A2C20]" style={{ background: RULED }}>
                        {has.lines.map((l) => (
                          <li key={l} className="truncate">
                            {l}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
                <div
                  className={`relative origin-bottom rounded-[14px] rounded-tl-none px-6 pb-10 pt-4 shadow-[-14px_16px_34px_-20px_rgba(90,45,15,0.65)] transition-transform lg:min-h-[204px] lg:px-5 lg:pb-6 lg:pt-6 ${MOVE}`}
                  style={{ background: cover, transform: `perspective(900px) rotateX(${on ? -15 : 0}deg)` }}
                >
                  <h3 className="text-[clamp(24px,2vw,30px)] font-medium leading-tight tracking-[-0.025em] text-[#3A1D14]">{s.title}</h3>
                  <p className="mt-1.5 text-[16px] leading-[1.5] text-[#4A2C20]">{s.text}</p>
                  <Plus aria-hidden strokeWidth={1.8} className={`absolute right-5 top-5 h-6 w-6 text-[#3A1D14] transition-[opacity,rotate] lg:bottom-5 lg:left-5 lg:right-auto lg:top-auto ${MOVE} ${on ? "rotate-90 opacity-0" : "opacity-100"}`} />
                </div>
              </div>
              <button
                type="button"
                aria-expanded={on}
                aria-controls={`step-${i}`}
                aria-label={`Open ${s.title}`}
                onFocus={() => setOpen(i)}
                onClick={() => setOpen(i)}
                className="absolute inset-0 w-full cursor-pointer rounded-[14px] focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-[#3A1D14]"
              />
            </div>
          </RevealItem>
        );
      })}
    </ol>
  );
}
