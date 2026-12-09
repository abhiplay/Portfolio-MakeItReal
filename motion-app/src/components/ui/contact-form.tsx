"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

/* ---------------- Contact: one question at a time ----------------
   A short conversation instead of a form. Each question fills the area; a chip
   tap or Enter moves on, Back goes back, and a summary lets the visitor check
   and edit every answer before sending. Answers go to FORM_ENDPOINT (a form
   service that forwards to the inbox); while it is empty, sending opens the
   visitor's mail app instead. A hidden "company" field catches bots. */

const FORM_ENDPOINT = "https://formspree.io/f/mjyyokpw";
const EMAIL = "abhinesh.productdesign@gmail.com";

type Answers = Record<string, string>;
type Step = {
  id: string;
  /** Short name used on the summary card. */
  label: string;
  prompt: string;
  kind: "chips" | "text" | "textarea" | "email";
  options?: string[];
  placeholder?: string;
  /** Leave this question out for some visitors. */
  skipIf?: (a: Answers) => boolean;
};

// people who are not here about a project skip the project questions
const notAProject = (a: Answers) => a.role === "Recruiter" || a.role === "Just saying hi";

const STEPS: Step[] = [
  { id: "role", label: "Who", prompt: "First, who are you?", kind: "chips", options: ["Founder", "Product team", "Agency", "Recruiter", "Just saying hi"] },
  { id: "need", label: "Help with", prompt: "What can I help with?", kind: "chips", options: ["New product", "Redesign", "UX audit", "Prototype", "Something else"] },
  { id: "message", label: "About it", prompt: "Tell me a little about it.", kind: "textarea", placeholder: "A product, a problem, or an idea you want to explore." },
  { id: "timeline", label: "Timeline", prompt: "When are you hoping to start?", kind: "chips", options: ["Just exploring", "Within a month", "One to three months", "Longer term"], skipIf: notAProject },
  { id: "budget", label: "Budget", prompt: "Roughly what budget do you have in mind?", kind: "chips", options: ["Under $2k", "$2k–5k", "$5k–15k", "$15k+", "Not sure yet"], skipIf: notAProject },
  { id: "name", label: "Name", prompt: "What's your name?", kind: "text", placeholder: "Your name" },
  { id: "email", label: "Email", prompt: "And where can I reach you?", kind: "email", placeholder: "you@company.com" },
];
const SUMMARY = "summary";

type Status = "idle" | "sending" | "sent" | "error";

const fieldClass =
  "w-full rounded-xl border border-white/15 bg-white/[0.04] px-4 py-3 text-lg text-white placeholder:text-neutral-500 focus:border-[#FF4B16] focus:outline-none";
const ghostBtn =
  "rounded-full border border-white/20 px-4 py-2 text-sm text-neutral-300 transition-colors hover:border-white/50 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF4B16] disabled:opacity-40";
const primaryBtn =
  "inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-bold text-black glass-hover disabled:opacity-60 sm:text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF4B16]";

const validEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());
const problem = (step: Step, value: string) => {
  if (!value.trim()) return step.kind === "chips" ? "Pick one to continue." : "This one needs an answer.";
  if (step.kind === "email" && !validEmail(value)) return "That email doesn't look right.";
  return "";
};

export function ContactForm() {
  const reduced = useReducedMotion();
  const [answers, setAnswers] = useState<Answers>({});
  const [at, setAt] = useState<string>(STEPS[0].id);
  const [dir, setDir] = useState(1);
  const [error, setError] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [backToSummary, setBackToSummary] = useState(false);
  const honeypot = useRef<HTMLInputElement>(null);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const steps = STEPS.filter((s) => !s.skipIf?.(answers));
  const index = at === SUMMARY ? steps.length : steps.findIndex((s) => s.id === at);
  const step = steps[index];

  // focus follows the questions only once the visitor has started, never on page load
  const [started, setStarted] = useState(false);
  const go = (id: string, d: number) => {
    setStarted(true);
    setError("");
    setDir(d);
    setAt(id);
  };
  // move on from a step, given the answer it just got (skips depend on it)
  const next = (from: Step, value: string) => {
    const msg = problem(from, value);
    if (msg) return setError(msg);
    const all = { ...answers, [from.id]: value.trim() };
    setAnswers(all);
    const visible = STEPS.filter((s) => !s.skipIf?.(all));
    // editing from the summary: straight back to it, unless the change revealed a question still to answer
    if (backToSummary) return go(visible.find((s) => !all[s.id])?.id ?? SUMMARY, 1);
    const i = visible.findIndex((s) => s.id === from.id);
    go(visible[i + 1]?.id ?? SUMMARY, 1);
  };
  const back = () => {
    if (index > 0) go(steps[index - 1].id, -1);
  };
  const pick = (s: Step, option: string) => {
    setAnswers((a) => ({ ...a, [s.id]: option }));
    window.clearTimeout(timer.current);
    // a beat so the chosen chip shows before the next question
    timer.current = window.setTimeout(() => next(s, option), reduced ? 0 : 260);
  };

  const send = async () => {
    if (honeypot.current?.value) return;
    const data = new FormData();
    data.set("company", "");
    for (const s of steps) data.set(s.id, answers[s.id] ?? "");
    data.set("_subject", `Portfolio: ${answers.name} (${answers.role})`);
    if (!FORM_ENDPOINT) {
      const body = steps.map((s) => `${s.label}: ${answers[s.id]}`).join("\n");
      window.location.href = `mailto:${EMAIL}?subject=${encodeURIComponent("Let's talk")}&body=${encodeURIComponent(body)}`;
      return;
    }
    setStatus("sending");
    try {
      const res = await fetch(FORM_ENDPOINT, { method: "POST", headers: { Accept: "application/json" }, body: data });
      if (!res.ok) throw new Error(`Form service responded ${res.status}`);
      setStatus("sent");
    } catch {
      setStatus("error");
    }
  };
  const restart = () => {
    setAnswers({});
    setStatus("idle");
    setBackToSummary(false);
    go(STEPS[0].id, -1);
  };

  const slide = reduced
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } }
    : {
        initial: { opacity: 0, y: 28 * dir },
        animate: { opacity: 1, y: 0 },
        exit: { opacity: 0, y: -28 * dir },
      };

  return (
    <div className="mt-12 max-w-2xl">
      {/* Honeypot for bots. Hidden from people and from screen readers. */}
      <input ref={honeypot} type="text" name="company" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />

      {status !== "sent" && (
        <div className="mb-6 flex items-center gap-4">
          <span className="font-mono text-xs tracking-[0.2em] text-neutral-500">
            {String(Math.min(index + 1, steps.length)).padStart(2, "0")} / {String(steps.length).padStart(2, "0")}
          </span>
          <div className="flex gap-1.5" aria-label="Questions">
            {steps.map((s, i) => {
              const done = !!answers[s.id];
              const current = i === index;
              return (
                <button
                  key={s.id}
                  type="button"
                  disabled={!done && !current}
                  onClick={() => go(s.id, i < index ? -1 : 1)}
                  aria-label={`${s.label}${done ? ": " + answers[s.id] : ""}`}
                  aria-current={current ? "step" : undefined}
                  className={`h-1.5 rounded-full transition-all ${current ? "w-6 bg-[#FF4B16]" : done ? "w-1.5 bg-white/70 hover:bg-white" : "w-1.5 bg-white/20"}`}
                />
              );
            })}
          </div>
        </div>
      )}

      <div className="relative min-h-[300px]">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={status === "sent" ? "sent" : at} {...slide} transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}>
            {status === "sent" ? (
              <div>
                <h3 className="font-display text-[clamp(26px,3vw,36px)] leading-tight text-white">Thanks, {answers.name}.</h3>
                <p className="mt-3 text-neutral-400">Your message is on its way. I usually reply within a couple of days.</p>
                <button type="button" onClick={restart} className={`${ghostBtn} mt-8`}>
                  Send another
                </button>
              </div>
            ) : step ? (
              <Question step={step} value={answers[step.id] ?? ""} error={error} onPick={pick} autoFocus={started}
                onChange={(v) => { setAnswers((a) => ({ ...a, [step.id]: v })); if (error) setError(""); }}
                onNext={(v) => next(step, v)} />
            ) : (
              <div>
                <h3 className="font-display text-[clamp(26px,3vw,36px)] leading-tight text-white">Here's what I'll get.</h3>
                <ul className="mt-6 divide-y divide-white/10 rounded-xl border border-white/15 bg-white/[0.03]">
                  {steps.map((s) => (
                    <li key={s.id}>
                      <button type="button" onClick={() => { setBackToSummary(true); go(s.id, -1); }}
                        className="group flex w-full items-start gap-4 px-4 py-3 text-left focus-visible:outline-2 focus-visible:outline-[#FF4B16]">
                        <span className="w-24 shrink-0 text-xs uppercase tracking-[0.16em] text-neutral-500 pt-1">{s.label}</span>
                        <span className="flex-1 whitespace-pre-line text-white/90 line-clamp-3">{answers[s.id]}</span>
                        <span className="text-xs text-neutral-500 group-hover:text-[#FF4B16]" aria-hidden>Edit</span>
                        <span className="sr-only">Edit {s.label}</span>
                      </button>
                    </li>
                  ))}
                </ul>
                <div className="mt-6 flex flex-wrap items-center gap-4">
                  <button type="button" data-cursor="Send it" onClick={send} disabled={status === "sending"} className={primaryBtn}>
                    {status === "sending" ? "Sending…" : "Send message"}
                  </button>
                  {status === "error" && (
                    <p className="text-sm text-neutral-400" role="alert">
                      Something went wrong. Please email{" "}
                      <a href={`mailto:${EMAIL}`} className="text-white underline underline-offset-4">{EMAIL}</a>.
                    </p>
                  )}
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {status !== "sent" && (
        <div className="mt-6 flex flex-wrap items-center gap-4">
          <button type="button" onClick={back} disabled={index === 0} className={ghostBtn}>
            ← Back
          </button>
          <p className="text-sm text-neutral-400">
            Or email{" "}
            <a href={`mailto:${EMAIL}`} className="text-white underline underline-offset-4">{EMAIL}</a>
          </p>
        </div>
      )}
    </div>
  );
}

/* One question: chips (a radio group) or a text field, with its own Next button. */
function Question({ step, value, error, onPick, onChange, onNext, autoFocus }: {
  step: Step;
  autoFocus: boolean;
  value: string;
  error: string;
  onPick: (s: Step, option: string) => void;
  onChange: (v: string) => void;
  onNext: (v: string) => void;
}) {
  const chipRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const fieldRef = useRef<HTMLInputElement & HTMLTextAreaElement>(null);
  const id = "q-" + step.id;
  const selected = step.options?.indexOf(value) ?? -1;

  // focus the answer as the question arrives, so typing or arrows work at once
  useEffect(() => {
    if (!autoFocus) return;
    const t = window.setTimeout(() => {
      if (step.kind === "chips") chipRefs.current[Math.max(0, selected)]?.focus({ preventScroll: true });
      else fieldRef.current?.focus({ preventScroll: true });
    }, 340);
    return () => window.clearTimeout(t);
  }, [step.id, step.kind, selected, autoFocus]);

  const onChipKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const n = step.options!.length;
    const move = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (move) {
      e.preventDefault();
      chipRefs.current[(i + move + n) % n]?.focus();
    }
  };
  const onFieldKey = (e: KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !(step.kind === "textarea" && e.shiftKey)) {
      e.preventDefault();
      onNext(value);
    }
  };

  return (
    <div>
      <h3 id={id} className="font-display text-[clamp(26px,3vw,36px)] leading-tight text-white">{step.prompt}</h3>
      {step.kind === "chips" ? (
        <div role="radiogroup" aria-labelledby={id} className="mt-7 flex flex-wrap gap-2.5">
          {step.options!.map((o, i) => {
            const on = o === value;
            return (
              <button
                key={o}
                ref={(el) => { chipRefs.current[i] = el; }}
                type="button"
                role="radio"
                aria-checked={on}
                tabIndex={i === Math.max(0, selected) ? 0 : -1}
                onClick={() => onPick(step, o)}
                onKeyDown={(e) => onChipKey(e, i)}
                className={`rounded-full border px-5 py-2.5 text-base transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF4B16] ${
                  on ? "scale-[1.04] border-white bg-white text-black" : "border-white/15 bg-white/[0.04] text-white hover:border-white/40 hover:bg-white/[0.08]"
                }`}
              >
                {o}
              </button>
            );
          })}
        </div>
      ) : (
        <div className="mt-7">
          {step.kind === "textarea" ? (
            <textarea ref={fieldRef} aria-labelledby={id} rows={4} value={value} placeholder={step.placeholder}
              onChange={(e) => onChange(e.target.value)} onKeyDown={onFieldKey} className={`${fieldClass} resize-y`} />
          ) : (
            <input ref={fieldRef} aria-labelledby={id} value={value} placeholder={step.placeholder}
              type={step.kind === "email" ? "email" : "text"} autoComplete={step.kind === "email" ? "email" : "name"}
              onChange={(e) => onChange(e.target.value)} onKeyDown={onFieldKey} className={fieldClass} />
          )}
          <div className="mt-4 flex items-center gap-4">
            <button type="button" onClick={() => onNext(value)} className={primaryBtn}>
              {step.kind === "email" ? "Review" : "Next"} →
            </button>
            <span className="text-xs text-neutral-500">
              Enter ↵{step.kind === "textarea" ? " · Shift + Enter for a new line" : ""}
            </span>
          </div>
        </div>
      )}
      <p className="mt-3 min-h-5 text-sm text-[#FF8A5C]" role="alert" aria-live="assertive">{error}</p>
    </div>
  );
}
