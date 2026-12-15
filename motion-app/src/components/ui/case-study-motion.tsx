import { useEffect, useRef, useState, type ReactNode } from "react";
import { animate, motion, useInView, useReducedMotion, useScroll, useTransform, type Variants } from "motion/react";

/* Motion for the case-study pages. One easing curve and a few durations. A section
   fades in as it scrolls into view, and its parts follow in a short stagger:
   heading words rise out of a mask, then text, cards and steps. Images settle from a
   slight zoom as they come into view. With reduced motion everything is simply
   there: Reveal renders a plain div, so the children keep their resting state. */

export const EASE = [0.22, 1, 0.36, 1] as const;

const container: Variants = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE, staggerChildren: 0.07, delayChildren: 0.04 } },
};

const item: Variants = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: EASE } },
};

/** Fades a block in once as it scrolls into view and staggers its RevealItems. */
export function Reveal({ children, className = "" }: { children: ReactNode; className?: string }) {
  const reduce = useReducedMotion();
  if (reduce) return <div className={className}>{children}</div>;
  return (
    <motion.div className={className} variants={container} initial="hidden" whileInView="show" viewport={{ once: true, amount: 0.12 }}>
      {children}
    </motion.div>
  );
}

/** One step of a Reveal's stagger. */
export function RevealItem({ children, className = "", as = "div" }: { children: ReactNode; className?: string; as?: "div" | "li" | "p" }) {
  const C = as === "li" ? motion.li : as === "p" ? motion.p : motion.div;
  return (
    <C className={className} variants={item}>
      {children}
    </C>
  );
}

const words: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.035 } } };
const word: Variants = {
  hidden: { y: "105%" },
  show: { y: "0%", transition: { duration: 0.7, ease: EASE } },
};

/** A heading whose words rise out of a mask, one after another. Screen readers get the plain text. */
export function SplitHeading({ text, className = "", as = "h2" }: { text: string; className?: string; as?: "h2" | "h3" }) {
  const H = as === "h3" ? motion.h3 : motion.h2;
  const parts = text.split(" ");
  return (
    <H className={className} variants={words} aria-label={text}>
      {parts.map((w, i) => (
        <span key={i} aria-hidden className="-mb-[0.12em] inline-block overflow-hidden pb-[0.12em] align-bottom">
          <motion.span className="inline-block" variants={word}>
            {w}
          </motion.span>
          {i < parts.length - 1 && " "}
        </span>
      ))}
    </H>
  );
}

/** A hairline that draws from the left as its Reveal comes in. */
export function DrawLine({ className = "" }: { className?: string }) {
  return (
    <motion.span
      aria-hidden
      className={`block h-px origin-left bg-neutral-200 ${className}`}
      variants={{ hidden: { scaleX: 0 }, show: { scaleX: 1, transition: { duration: 0.9, ease: EASE } } }}
    />
  );
}

/** An image that settles from a slight zoom to rest as it scrolls toward the middle of the screen. */
export function SettleImage({ src, alt, className = "" }: { src: string; alt: string; className?: string }) {
  const ref = useRef<HTMLImageElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "center center"] });
  const scale = useTransform(scrollYProgress, [0, 1], [1.06, 1]);
  return <motion.img ref={ref} src={src} alt={alt} loading="lazy" className={className} style={reduce ? undefined : { scale }} />;
}

/** The hero cover drifts and zooms a little as the hero scrolls away. */
export function DriftImage({ src, alt, className = "" }: { src: string; alt: string; className?: string }) {
  const ref = useRef<HTMLImageElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const scale = useTransform(scrollYProgress, [0, 1], [1, 1.08]);
  const y = useTransform(scrollYProgress, [0, 1], ["0%", "3%"]);
  return <motion.img ref={ref} src={src} alt={alt} className={className} style={reduce ? undefined : { scale, y }} />;
}

/** Counts the number inside a value like "+200%" or "~2M+" up from zero once it is in view. Text without a number stays as it is. */
export function CountUp({ value, className = "" }: { value: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.6 });
  const reduce = useReducedMotion();
  const m = value.match(/^(\D*)(\d+(?:\.\d+)?)(.*)$/);
  const [shown, setShown] = useState(m && !reduce ? `${m[1]}0${m[3]}` : value);

  useEffect(() => {
    if (!m || reduce || !inView) return;
    const [, pre, num, post] = m;
    const target = parseFloat(num);
    const decimals = num.includes(".") ? num.split(".")[1].length : 0;
    const controls = animate(0, target, {
      duration: 1.4,
      ease: EASE,
      onUpdate: (v) => setShown(`${pre}${v.toFixed(decimals)}${post}`),
    });
    return () => controls.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inView, reduce, value]);

  return (
    <span ref={ref} className={className}>
      <span className="sr-only">{value}</span>
      <span aria-hidden>{shown}</span>
    </span>
  );
}
