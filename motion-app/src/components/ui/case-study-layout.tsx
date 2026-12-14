import type { ReactNode } from "react";
import { ArrowRight, ArrowUpRight, Check } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";

/* One light layout for every case study, after a clean product landing page:
   a centred 1200px column, generous and even gaps between sections, a small
   eyebrow, a short heading, a short paragraph, and every image set inside a soft
   grey panel with its caption underneath. The stories themselves live in
   src/data/case-studies.ts; this file only draws them. */

export interface Card {
  title: string;
  text?: string;
  image?: string;
  /** A short tag above the title, e.g. "+200%" or "Before → After". */
  chip?: string;
  bullets?: string[];
}

export interface Step {
  title: string;
  text?: string;
  image?: string;
}

export type Section =
  | { kind: "split"; label?: string; heading: string; text?: string; bullets?: string[]; chips?: string[]; image?: string; imageAlt?: string; side?: "left" | "right" }
  | { kind: "grid"; label?: string; heading?: string; text?: string; cols?: 2 | 3 | 4; cards: Card[]; chips?: string[]; contain?: boolean; /** false: images only, the title is just the alt text */ captions?: boolean }
  | { kind: "steps"; label?: string; heading?: string; text?: string; steps: Step[]; chips?: string[]; chipsLabel?: string; image?: string; imageAlt?: string }
  | { kind: "stats"; label?: string; heading: string; text?: string; stats: { value: string; label: string }[] }
  | { kind: "compare"; label?: string; heading?: string; text?: string; rows: { title: string; before: string; after: string }[] }
  | { kind: "media"; image?: string; video?: string; poster?: string; alt: string; caption?: string }
  | { kind: "quote"; label?: string; text: string };

export interface Story {
  hero: {
    headline: string;
    lead?: string;
    meta?: { label: string; value: string }[];
    links?: { label: string; href: string }[];
  };
  sections: Section[];
  closing?: { heading: string; text: string; image?: string; cta?: { label: string; href: string } };
}

/* ---------- tokens ---------- */

export const PAGE_BG = "#FAFAF8";
const PANEL = "bg-[#F1F1EE]";
export const CONTAINER = "mx-auto w-full max-w-[1200px] px-6 md:px-10";
const SECTION = "py-20 md:py-32";
const H2 = "text-[clamp(30px,3.4vw,44px)] font-semibold leading-[1.1] tracking-[-0.025em] text-[#111]";
const BODY = "text-[16px] leading-[1.65] text-neutral-600 md:text-[17px]";
const EYEBROW = "text-[13px] font-medium text-neutral-500";

/* ---------- small parts ---------- */

/** Fades a block up once as it scrolls into view; still under reduced motion. */
export function Reveal({ children, className = "" }: { children: ReactNode; className?: string }) {
  const reduce = useReducedMotion();
  if (reduce) return <div className={className}>{children}</div>;
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

const isExternal = (href: string) => /^https?:/.test(href);

export function PillLink({ href, label, primary = true }: { href: string; label: string; primary?: boolean }) {
  const ext = isExternal(href);
  return (
    <a
      href={href}
      {...(ext ? { target: "_blank", rel: "noreferrer" } : {})}
      className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[14px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111] ${
        primary ? "bg-[#111] text-white hover:bg-neutral-700" : "border border-neutral-300 text-[#111] hover:border-neutral-500"
      }`}
    >
      {label}
      {ext ? <ArrowUpRight className="h-4 w-4" aria-hidden /> : <ArrowRight className="h-4 w-4" aria-hidden />}
    </a>
  );
}

/** An image in the grey panel. `fit` "contain" shows the whole picture; "cover" fills the frame. */
export function Panel({ src, alt, ratio = "aspect-[4/3]", fit = "contain" }: { src: string; alt: string; ratio?: string; fit?: "contain" | "cover" }) {
  return (
    <div className={`${PANEL} rounded-[20px] p-4 md:p-6`}>
      <div className={`${ratio} overflow-hidden rounded-[12px]`}>
        <img
          src={src}
          alt={alt}
          loading="lazy"
          className={`h-full w-full ${fit === "cover" ? "object-cover shadow-[0_1px_2px_rgba(0,0,0,0.06)]" : "object-contain"}`}
        />
      </div>
    </div>
  );
}

function Chips({ items }: { items: string[] }) {
  return (
    <ul className="flex flex-wrap gap-2">
      {items.map((c) => (
        <li key={c} className="rounded-full border border-neutral-200 bg-white px-3 py-1 text-[13px] text-neutral-700">
          {c}
        </li>
      ))}
    </ul>
  );
}

function Bullets({ items, cols = 2 }: { items: string[]; cols?: 1 | 2 }) {
  return (
    <ul className={`grid gap-x-8 gap-y-3 ${cols === 2 ? "sm:grid-cols-2" : ""}`}>
      {items.map((b) => (
        <li key={b} className="flex gap-2.5 text-[15px] leading-snug text-neutral-700">
          <Check className="mt-[3px] h-4 w-4 shrink-0 text-neutral-400" aria-hidden />
          <span>{b}</span>
        </li>
      ))}
    </ul>
  );
}

/** Eyebrow, heading and paragraph: the head of every section. */
function Head({ label, heading, text, className = "" }: { label?: string; heading?: string; text?: string; className?: string }) {
  if (!label && !heading && !text) return null;
  return (
    <div className={className}>
      {label && <p className={EYEBROW}>{label}</p>}
      {heading && <h2 className={`${H2} ${label ? "mt-3" : ""} max-w-[720px]`}>{heading}</h2>}
      {text && <p className={`${BODY} mt-4 max-w-[560px]`}>{text}</p>}
    </div>
  );
}

/** A caption under a panel, or a text card: bold title, then muted text. */
function Caption({ card }: { card: Card }) {
  return (
    <div>
      {card.chip && <p className="mb-2 text-[13px] font-medium text-neutral-500">{card.chip}</p>}
      <p className="text-[15px] leading-[1.55] text-neutral-600">
        <span className="font-semibold text-[#111]">{card.title}.</span> {card.text}
      </p>
      {card.bullets && (
        <div className="mt-4">
          <Bullets items={card.bullets} cols={1} />
        </div>
      )}
    </div>
  );
}

const GRID_COLS = { 2: "md:grid-cols-2", 3: "md:grid-cols-3", 4: "sm:grid-cols-2 lg:grid-cols-4" } as const;

/* ---------- sections ---------- */

function Split({ s, flip }: { s: Extract<Section, { kind: "split" }>; flip: boolean }) {
  const text = (
    <div className={s.image ? "md:col-span-5" : "md:col-span-12"}>
      <Head label={s.label} heading={s.heading} text={s.text} />
      {s.bullets && (
        <div className="mt-8">
          <Bullets items={s.bullets} cols={s.image ? 1 : 2} />
        </div>
      )}
      {s.chips && (
        <div className="mt-8">
          <Chips items={s.chips} />
        </div>
      )}
    </div>
  );
  if (!s.image) return text;
  const left = s.side ? s.side === "left" : flip;
  return (
    <div className="grid grid-cols-1 items-center gap-10 md:grid-cols-12 md:gap-16">
      <div className={`md:col-span-7 ${left ? "md:order-first" : "md:order-last"}`}>
        <Panel src={s.image} alt={s.imageAlt ?? s.heading} />
      </div>
      {text}
    </div>
  );
}

function Grid({ s }: { s: Extract<Section, { kind: "grid" }> }) {
  const cols = s.cols ?? (s.cards.length % 3 === 0 ? 3 : s.cards.length === 4 ? 4 : 2);
  return (
    <>
      <Head label={s.label} heading={s.heading} text={s.text} className="mb-10 md:mb-14" />
      {s.chips && (
        <div className="-mt-4 mb-10">
          <Chips items={s.chips} />
        </div>
      )}
      <div className={`grid grid-cols-1 gap-6 ${GRID_COLS[cols]}`}>
        {s.cards.map((c) =>
          c.image ? (
            <div key={c.title} className="flex flex-col gap-4">
              <Panel src={c.image} alt={c.title} fit={s.contain === false ? "cover" : "contain"} />
              {s.captions !== false && <Caption card={c} />}
            </div>
          ) : (
            <div key={c.title} className={`${PANEL} rounded-[20px] p-6 md:p-7`}>
              <Caption card={c} />
            </div>
          ),
        )}
      </div>
    </>
  );
}

function Steps({ s }: { s: Extract<Section, { kind: "steps" }> }) {
  const n = s.steps.length;
  const cols = n === 6 ? "sm:grid-cols-2 lg:grid-cols-3" : n === 5 ? "sm:grid-cols-2 lg:grid-cols-5" : n === 4 ? "sm:grid-cols-2 lg:grid-cols-4" : "md:grid-cols-3";
  return (
    <>
      <Head label={s.label} heading={s.heading} text={s.text} className="mb-10 md:mb-14" />
      {s.image && (
        <div className="mb-10">
          <Panel src={s.image} alt={s.imageAlt ?? s.heading ?? ""} ratio="aspect-[16/9]" />
        </div>
      )}
      <ol className={`grid grid-cols-1 gap-6 ${cols}`}>
        {s.steps.map((st, i) => (
          <li key={st.title} className="flex flex-col gap-4">
            {st.image && <Panel src={st.image} alt="" ratio="aspect-square" />}
            <div className="border-t border-neutral-200 pt-4">
              <p className="text-[13px] font-medium tabular-nums text-neutral-400">{String(i + 1).padStart(2, "0")}</p>
              <p className="mt-1 text-[16px] font-semibold text-[#111]">{st.title}</p>
              {st.text && <p className="mt-1.5 text-[15px] leading-[1.55] text-neutral-600">{st.text}</p>}
            </div>
          </li>
        ))}
      </ol>
      {s.chips && (
        <div className="mt-12">
          {s.chipsLabel && <p className={`${EYEBROW} mb-3`}>{s.chipsLabel}</p>}
          <Chips items={s.chips} />
        </div>
      )}
    </>
  );
}

function Stats({ s }: { s: Extract<Section, { kind: "stats" }> }) {
  return (
    <div className="grid grid-cols-1 gap-10 md:grid-cols-12 md:gap-16">
      <Head label={s.label} heading={s.heading} text={s.text} className="md:col-span-6" />
      <dl className="grid grid-cols-2 gap-x-8 gap-y-10 md:col-span-6 md:self-end">
        {s.stats.map((st) => (
          <div key={st.label}>
            <dt className="sr-only">{st.label}</dt>
            <dd>
              <span className="block text-[clamp(40px,5vw,64px)] font-semibold leading-none tracking-[-0.03em] text-[#111]">{st.value}</span>
              <span className="mt-3 block text-[14px] text-neutral-500">{st.label}</span>
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function Compare({ s }: { s: Extract<Section, { kind: "compare" }> }) {
  return (
    <>
      <Head label={s.label} heading={s.heading} text={s.text} className="mb-10 md:mb-14" />
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {s.rows.map((r) => (
          <div key={r.title} className={`${PANEL} rounded-[20px] p-6 md:p-7`}>
            <p className="text-[13px] font-medium text-neutral-500">{r.title}</p>
            <p className="mt-3 text-[15px] text-neutral-500 line-through decoration-neutral-300">{r.before}</p>
            <p className="mt-1 flex items-start gap-2 text-[16px] font-semibold text-[#111]">
              <ArrowRight className="mt-[3px] h-4 w-4 shrink-0" aria-hidden />
              {r.after}
            </p>
          </div>
        ))}
      </div>
    </>
  );
}

function Media({ s }: { s: Extract<Section, { kind: "media" }> }) {
  return (
    <figure>
      {s.video ? (
        <div className={`${PANEL} rounded-[20px] p-4 md:p-6`}>
          <video className="aspect-[16/9] w-full rounded-[12px] object-contain" src={s.video} poster={s.poster} muted loop playsInline autoPlay aria-label={s.alt} />
        </div>
      ) : (
        s.image && <Panel src={s.image} alt={s.alt} ratio="aspect-[16/9]" />
      )}
      {s.caption && <figcaption className="mt-4 text-[15px] text-neutral-500">{s.caption}</figcaption>}
    </figure>
  );
}

function Quote({ s }: { s: Extract<Section, { kind: "quote" }> }) {
  return (
    <figure className="mx-auto max-w-[860px] text-center">
      {s.label && <p className={EYEBROW}>{s.label}</p>}
      <blockquote className="mt-4 text-[clamp(24px,2.8vw,36px)] font-medium leading-[1.3] tracking-[-0.02em] text-[#111]">“{s.text}”</blockquote>
    </figure>
  );
}

/** Every section of a story, numbered by its label ("02 · The Challenge"). */
export function StorySections({ sections }: { sections: Section[] }) {
  let n = 0;
  let splits = 0;
  return (
    <>
      {sections.map((s, i) => {
        const labelled = "label" in s && s.label ? { ...s, label: `${String(++n).padStart(2, "0")} · ${s.label}` } : s;
        // a section that continues the one before it (no heading of its own) sits closer
        const continues = !("heading" in s && s.heading) && !("label" in s && s.label) && i > 0;
        const flip = s.kind === "split" && s.image ? splits++ % 2 === 1 : false;
        return (
          <section key={i} className={`${CONTAINER} ${continues ? "pb-20 md:pb-32" : SECTION}`}>
            <Reveal>
              {labelled.kind === "split" && <Split s={labelled} flip={flip} />}
              {labelled.kind === "grid" && <Grid s={labelled} />}
              {labelled.kind === "steps" && <Steps s={labelled} />}
              {labelled.kind === "stats" && <Stats s={labelled} />}
              {labelled.kind === "compare" && <Compare s={labelled} />}
              {labelled.kind === "media" && <Media s={labelled} />}
              {labelled.kind === "quote" && <Quote s={labelled} />}
            </Reveal>
          </section>
        );
      })}
    </>
  );
}

/** The story's own closing block: centred heading, text, optional image and button. */
export function StoryClosing({ closing }: { closing: NonNullable<Story["closing"]> }) {
  return (
    <section className={`${CONTAINER} ${SECTION} text-center`}>
      <Reveal>
        <h2 className={`${H2} mx-auto`}>{closing.heading}</h2>
        <p className={`${BODY} mx-auto mt-4 max-w-[560px]`}>{closing.text}</p>
        {closing.cta && (
          <div className="mt-8 flex justify-center">
            <PillLink href={closing.cta.href} label={closing.cta.label} />
          </div>
        )}
        {closing.image && (
          <div className="mt-14 text-left">
            <Panel src={closing.image} alt={closing.heading} ratio="aspect-[16/9]" />
          </div>
        )}
      </Reveal>
    </section>
  );
}
