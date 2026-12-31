import type { ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import { Reveal, RevealItem, SplitHeading } from "@/components/ui/case-study-motion";
import type { Section, Story } from "@/components/ui/case-study-layout";
import { DragCompare } from "@/components/ui/drag-compare";
import { ScrollStory, type StoryPlan } from "@/components/story/scroll-story";
import { CHAPTERS, copyOpacity, STRETCHES } from "./care-timeline";
import { ScreenTour } from "./screen-tour";
import { StepFolders } from "./step-folders";

/* The Mother's Grace case study: a room full of paper becomes the app, then the story in the colours and objects of
   that room. All copy comes from data/case-studies.ts. */

const HERE = "/projects/mothers-grace/";
export const WRAP = "mx-auto w-full max-w-[1320px] px-6 md:px-[60px]";
const H2 = "text-[clamp(32px,3.9vw,56px)] font-medium leading-[1.05] tracking-[-0.035em] [text-wrap:balance]";
const BODY = "text-[16px] leading-[1.6] md:text-[18px]";

const PLAN: StoryPlan = {
  chapters: CHAPTERS,
  stretches: STRETCHES,
  stills: HERE,
  start: "Start the story",
  hints: ["Scroll to clear the paper", "Scroll to see the room now"],
  copyOpacity,
  colours: { ink: "#3A1D14", text: "#5E3A2C", quiet: "#84543F", card: "#FFFAF0", back: "#A98067", hover: "#5E3A2C" },
  load: (o) => import("./care-scene").then((m) => m.createCareScene(o)),
};

type Kind = Section["kind"];
function find<K extends Kind>(story: Story, kind: K, name?: string) {
  return story.sections.find((s): s is Extract<Section, { kind: K }> => s.kind === kind && (!name || ("label" in s && s.label === name) || ("heading" in s && s.heading === name)));
}

function Head({ heading, text, className = "", light = false }: { heading?: string; text?: string; className?: string; light?: boolean }) {
  return (
    <div className={className}>
      {heading && <SplitHeading text={heading} className={`${H2} max-w-[17em] ${light ? "text-[#FFFAF0]" : "text-[#3A1D14]"}`} />}
      {text && (
        <RevealItem as="p" className={`${BODY} mt-5 max-w-[52ch] ${light ? "text-[#F6E2CF]" : "text-[#5E3A2C]"}`}>
          {text}
        </RevealItem>
      )}
    </div>
  );
}

const Block = ({ children, className = "" }: { children: ReactNode; className?: string }) => <Reveal className={`${WRAP} py-20 md:py-28 ${className}`}>{children}</Reveal>;

/** Loose sheets, as they lie on the floor of the paper room. */
const SHEETS = ["md:-rotate-[3.2deg]", "md:rotate-[1.8deg] md:translate-y-9", "md:-rotate-[1.2deg] md:-translate-y-2", "md:rotate-[3deg] md:translate-y-7", "md:-rotate-[2.2deg] md:translate-y-1"];
const RULED = "repeating-linear-gradient(#FFFDF6 0 31px, #EBDDC6 31px 32px)";
const LABEL = "absolute top-3 rounded-full px-3.5 py-1.5 text-[14px] font-medium md:top-5 md:px-4 md:py-2 md:text-[15px]";
const PICTURE = "absolute inset-0 h-full w-full object-cover";

export function MothersGracePage({ story, name, morph, children }: { story: Story; name: string; morph: boolean; children: ReactNode }) {
  const beginning = find(story, "split", "The Beginning");
  const problems = story.sections.find((s): s is Extract<Section, { kind: "grid" }> => s.kind === "grid" && !s.label && !s.heading);
  const chance = find(story, "grid", "The Opportunity");
  const role = find(story, "split", "My Role");
  const work = find(story, "grid", "My contributions");
  const steps = find(story, "steps");
  const outcome = find(story, "compare", "The Outcome");
  const now = find(story, "grid", "Where it stands");

  return (
    <main className="bg-[#FFF6E6] text-[#5E3A2C]">
      <ScrollStory plan={PLAN} name={name} headline={story.hero.headline} lead={story.hero.lead} morph={morph} />

      <div id="case-study" className="scroll-mt-16">
        {beginning && (
          <section className="relative isolate overflow-hidden bg-[#3B2217]">
            {/* a real desk seen from above, darker behind the words so they stay easy to read */}
            <img src={`${HERE}desk.webp`} alt="" loading="lazy" className="absolute inset-0 -z-10 h-full w-full object-cover" />
            <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(90%_62%_at_42%_30%,rgba(38,19,11,0.62),rgba(38,19,11,0.2)_78%)] max-md:bg-[#26130B]/55" />
            <Block className="md:!pb-32">
              <div className="grid items-end gap-10 md:grid-cols-12 md:gap-16">
                <Head light heading={beginning.heading} text={beginning.text} className="md:col-span-8" />
                <RevealItem className="md:col-span-4">
                  <dl className="grid gap-4">
                    {story.hero.meta?.map((m) => (
                      <div key={m.label} className="grid grid-cols-[84px_1fr] items-baseline gap-4">
                        <dt className="text-[15px] text-[#F0D3BC]">{m.label}</dt>
                        <dd className="text-[18px] font-medium text-[#FFFAF0]">{m.value}</dd>
                      </div>
                    ))}
                  </dl>
                </RevealItem>
              </div>
              <ul className="mt-14 grid gap-4 sm:grid-cols-2 md:mt-20 md:grid-cols-5 md:gap-0">
                {problems?.cards.map((c, i) => (
                  <RevealItem as="li" key={c.title} className="md:-mx-1.5">
                    <div className={`h-full rounded-[3px] px-5 pb-8 pt-[33px] shadow-[0_22px_40px_-20px_rgba(40,18,8,0.75)] md:min-h-[310px] ${SHEETS[i]}`} style={{ background: RULED }}>
                      <h3 className="text-[21px] font-medium leading-[32px] tracking-[-0.02em] text-[#C23A26]">{c.title}</h3>
                      <p className="text-[16px] leading-[32px] text-[#4A2C20]">{c.text}</p>
                    </div>
                  </RevealItem>
                ))}
              </ul>
            </Block>
          </section>
        )}

        {/* the same centre from the same spot, full of records and with the platform */}
        {chance && (
          <>
            <Block>
              <Head heading={chance.heading} text={chance.text} className="mb-10 md:mb-14" />
              <RevealItem>
                <DragCompare
                  label="Change between a centre full of paper records and the same desk with Mother's Grace on a laptop"
                  leftName="paper"
                  rightName="Mother's Grace"
                  right={
                    <>
                      <img src={`${HERE}centre-now.webp`} alt="" loading="lazy" draggable={false} className={PICTURE} />
                      <span className={`${LABEL} right-3 bg-[#FFFAF0] text-[#3A1D14] md:right-5`}>One platform</span>
                    </>
                  }
                  left={
                    <>
                      <img src={`${HERE}centre-paper.webp`} alt="" loading="lazy" draggable={false} className={PICTURE} />
                      <span className={`${LABEL} left-3 bg-[#3A1D14] text-[#FFFAF0] md:left-5`}>Paper files</span>
                    </>
                  }
                />
              </RevealItem>
            </Block>
            <section className="bg-[#FFDFA8]">
              <Block>
                <RevealItem>
                  <ScreenTour ideas={chance.cards.map((c) => ({ title: c.title, text: c.text ?? "" }))} roles={chance.chips ?? []} />
                </RevealItem>
              </Block>
            </section>
          </>
        )}

        {role && work && (
          <Block className="md:!pb-20">
            <div className="grid gap-12 md:grid-cols-12 md:gap-16">
              <Head heading={role.heading} text={role.text} className="md:col-span-5" />
              <dl className="grid gap-x-10 gap-y-9 sm:grid-cols-2 md:col-span-7 md:pt-2">
                {work.cards.map((c) => (
                  <RevealItem key={c.title}>
                    <dt className="text-[20px] font-medium leading-snug tracking-[-0.015em] text-[#3A1D14]">{c.title}</dt>
                    <dd className="mt-1.5 text-[16px] leading-[1.55]">{c.text}</dd>
                  </RevealItem>
                ))}
              </dl>
            </div>
          </Block>
        )}

        {/* the way there, filed in order: each file opens */}
        {steps && (
          <Reveal className={`${WRAP} pb-20 md:pb-28`}>
            <StepFolders steps={steps.steps} roles={chance?.chips ?? []} />
          </Reveal>
        )}

        <section className="overflow-hidden bg-[linear-gradient(100deg,#FF9C7C,#FFC463_78%)]">
          {outcome && (
            <Block>
              <Head heading={outcome.heading} text={outcome.text} className="mb-12 [&_p]:!text-[#3A1D14] md:mb-16" />
              <div className="grid gap-9 md:gap-3.5">
                {outcome.rows.map((r, i) => (
                  <RevealItem key={r.title}>
                    <div className="grid items-center gap-2.5 md:grid-cols-[1fr_1.25fr_44px_1.5fr] md:gap-4">
                      <h3 className="text-[18px] font-medium text-[#3A1D14]">{r.title}</h3>
                      <p className={`rounded-[2px] bg-[#FFFDF6] px-5 py-[15px] text-[17px] leading-[1.35] text-[#6B4636] shadow-[0_12px_22px_-14px_rgba(90,35,10,0.8)] ${i % 2 ? "md:rotate-[0.9deg]" : "md:-rotate-[1.1deg]"}`}>
                        <span className="sr-only">Before: </span>
                        {r.before}
                      </p>
                      <ArrowRight className="hidden h-6 w-6 justify-self-center text-[#3A1D14] md:block" strokeWidth={1.8} aria-hidden />
                      <p className="rounded-[14px] bg-[#3A1D14] px-6 py-[15px] text-[18px] font-medium leading-[1.35] text-[#FFFAF0]">
                        <span className="sr-only">Now: </span>
                        {r.after}
                      </p>
                    </div>
                  </RevealItem>
                ))}
              </div>
            </Block>
          )}
          {now && (
            <Block className="!pt-0">
              <div className="grid gap-10 md:grid-cols-12 md:gap-16">
                <Head heading={now.heading} className="md:col-span-5" />
                <div className="grid gap-8 md:col-span-7 md:grid-cols-2 md:gap-10">
                  {now.cards.map((c) => (
                    <RevealItem key={c.title}>
                      <h3 className="text-[22px] font-medium leading-snug tracking-[-0.02em] text-[#3A1D14]">{c.title}</h3>
                      <p className="mt-1.5 text-[17px] leading-[1.55] text-[#3A1D14]">{c.text}</p>
                    </RevealItem>
                  ))}
                </div>
              </div>
            </Block>
          )}
        </section>
      </div>

      {children}
    </main>
  );
}
