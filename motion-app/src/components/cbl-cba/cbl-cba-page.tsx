import type { ReactNode } from "react";
import { ArrowUpRight } from "lucide-react";
import { Reveal, RevealItem, SplitHeading } from "@/components/ui/case-study-motion";
import type { Section, Story } from "@/components/ui/case-study-layout";
import { ScrollStory, type StoryPlan } from "@/components/story/scroll-story";
import { CHAPTERS, copyOpacity, STRETCHES } from "./plan-timeline";
import { FoldedNotes } from "./folded-notes";
import { PlanRoute } from "./plan-route";
import { SunPatch } from "./sun-patch";
import { TaskDesk } from "./task-desk";

/* The CBL CBA case study: one lesson plan goes from a teacher's desk to a library for all, then the story with the
   paper, planes and colours of that room. All copy comes from data/case-studies.ts. */

const HERE = "/projects/cbl-cba/";
const WRAP = "mx-auto w-full max-w-[1320px] px-6 md:px-[60px]";
const H2 = "text-[clamp(32px,3.9vw,56px)] font-medium leading-[1.05] tracking-[-0.035em] [text-wrap:balance]";
const BODY = "text-[16px] leading-[1.6] md:text-[18px]";

const PLAN: StoryPlan = {
  chapters: CHAPTERS,
  stretches: STRETCHES,
  stills: HERE,
  start: "Start the story",
  hints: ["Scroll to send it for review", "Scroll to share it"],
  copyOpacity,
  colours: { ink: "#33281F", text: "#5F4F42", quiet: "#2B2019", card: "#FFFCF7", back: "#DDD0C1", hover: "#5F4F42" },
  load: (o) => import("./plan-scene").then((m) => m.createPlanScene(o)),
};

type Kind = Section["kind"];
function find<K extends Kind>(story: Story, kind: K, name?: string) {
  return story.sections.find((s): s is Extract<Section, { kind: K }> => s.kind === kind && (!name || ("label" in s && s.label === name)));
}

function Head({ heading, text, className = "" }: { heading?: string; text?: string; className?: string }) {
  return (
    <div className={className}>
      {heading && <SplitHeading text={heading} className={`${H2} max-w-[17em] text-[#33281F]`} />}
      {text && (
        <RevealItem as="p" className={`${BODY} mt-5 max-w-[54ch] text-[#5F4F42]`}>
          {text}
        </RevealItem>
      )}
    </div>
  );
}

const Block = ({ children, className = "" }: { children: ReactNode; className?: string }) => <Reveal className={`${WRAP} py-20 md:py-28 ${className}`}>{children}</Reveal>;

const ROLES = [
  { src: "role-teacher.webp", alt: "A pencil finishes a lesson plan on the teacher's desk" },
  { src: "role-reviewer.webp", alt: "A stamp approves the lesson plan on the reviewer's desk" },
  { src: "role-admin.webp", alt: "The public library on a screen, between shelves full of books" },
];

export function CblCbaPage({ story, name, morph, children }: { story: Story; name: string; morph: boolean; children: ReactNode }) {
  const challenge = find(story, "split", "The Challenge");
  const chance = find(story, "grid", "The Opportunity");
  const people = find(story, "grid", "The Product Ecosystem");
  const steps = find(story, "steps");
  const desk = find(story, "grid", "The Teacher Experience");
  const ideas = story.sections.find((s): s is Extract<Section, { kind: "grid" }> => s.kind === "grid" && !s.label && !s.heading);
  const end = find(story, "split", "Conclusion");
  const site = story.hero.links?.[0];

  return (
    <main className="bg-[#EDE0CF] bg-[url(/projects/cbl-cba/plaster.webp)] bg-[length:640px_640px] text-[#5F4F42]">
      <ScrollStory plan={PLAN} name={name} headline={story.hero.headline} lead={story.hero.lead} morph={morph} />

      <div id="case-study" className="scroll-mt-16">
        {challenge && chance && (
          <section className="relative isolate overflow-x-clip">
            <SunPatch className="top-[2%] right-[4%] w-[74vw] md:w-[36vw]" />
            <Block>
              <div className="grid items-end gap-10 md:grid-cols-12 md:gap-16">
                <Head heading={challenge.heading} text={challenge.text} className="md:col-span-8" />
                <RevealItem className="md:col-span-4">
                  <dl className="grid gap-4">
                    {story.hero.meta?.map((m) => (
                      <div key={m.label} className="grid grid-cols-[84px_1fr] items-baseline gap-4">
                        <dt className="text-[15px]">{m.label}</dt>
                        <dd className="text-[18px] font-medium text-[#33281F]">{m.value}</dd>
                      </div>
                    ))}
                  </dl>
                </RevealItem>
              </div>
              <Head heading={chance.heading} className="mb-10 mt-20 md:mb-12 md:mt-28 [&_h2]:text-[clamp(26px,2.7vw,38px)] [&_h2]:leading-[1.12]" />
              <FoldedNotes notes={chance.cards.map((c, i) => ({ problem: challenge.bullets?.[i] ?? "", title: c.title, text: c.text ?? "" }))} />
            </Block>
          </section>
        )}

        {people && (
          <section className="relative isolate overflow-x-clip">
            <SunPatch className="right-[2%] top-[2%] w-[70vw] md:w-[30vw]" />
            <Block>
              <Head heading={people.heading} text={people.text} className="mb-12 md:mb-16" />
              <ul className="grid gap-14 md:grid-cols-3 md:gap-6 lg:gap-8">
                {people.cards.map((c, i) => (
                  <RevealItem as="li" key={c.title} className={i === 1 ? "md:mt-20" : i === 2 ? "md:mt-10" : ""}>
                    <div className="overflow-hidden rounded-[20px]">
                      <img src={HERE + ROLES[i].src} alt={ROLES[i].alt} width={1200} height={1300} loading="lazy" className="aspect-[12/13] w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-[1.04] motion-reduce:transition-none" />
                    </div>
                    <h3 className="mt-6 text-[28px] font-medium leading-tight tracking-[-0.025em] text-[#33281F]">{c.title}</h3>
                    <p className="mt-1.5 text-[18px] font-medium leading-[1.45] text-[#65548C]">{c.text}</p>
                    <ul className="mt-4 grid gap-1.5 text-[17px] leading-[1.45]">
                      {c.bullets?.map((b) => (
                        <li key={b}>{b}</li>
                      ))}
                    </ul>
                  </RevealItem>
                ))}
              </ul>
            </Block>
          </section>
        )}

        {steps && (
          <section className="relative isolate overflow-x-clip">
            <SunPatch className="bottom-[2%] left-[3%] w-[74vw] md:w-[30vw]" />
            <Block>
              <Head heading={steps.heading} className="mb-14 md:mb-16" />
              <RevealItem>
                <PlanRoute steps={steps.steps} />
              </RevealItem>
            </Block>
          </section>
        )}

        {desk && (
          <section className="relative isolate overflow-x-clip">
            <SunPatch className="right-[5%] top-[3%] w-[70vw] md:w-[33vw]" />
            <Block>
              <Head heading={desk.heading} text={desk.text} className="mb-10 md:mb-14" />
              <RevealItem>
                <TaskDesk ideas={ideas?.cards ?? []} />
              </RevealItem>
            </Block>
          </section>
        )}

        {/* the library at the end of the story, with room for the words on its wall */}
        {end && (
          <section className="relative isolate overflow-x-clip">
            <picture>
              <source media="(max-width: 767px)" srcSet={`${HERE}library-tall.webp`} />
              <img src={`${HERE}library.webp`} alt="The library with approved plans open on two desks and copies flying out to other teachers" width={1920} height={1300} loading="lazy" className="absolute inset-0 -z-10 h-full w-full object-cover object-bottom [mask-image:linear-gradient(transparent,#000_38%)]" />
            </picture>
            <Reveal className={`${WRAP} pb-[108vw] pt-20 md:pb-[46vw] md:pt-28`}>
              <div className="grid gap-8 md:grid-cols-12 md:gap-16">
                <SplitHeading text={end.heading ?? ""} className={`${H2} text-[#33281F] md:col-span-6`} />
                <div className="md:col-span-6">
                  <RevealItem as="p" className={`${BODY} max-w-[52ch] text-[#33281F]`}>
                    {end.text}
                  </RevealItem>
                  {site && (
                    <RevealItem className="mt-7">
                      <a href={site.href} target="_blank" rel="noreferrer" className="inline-flex h-12 items-center gap-2 rounded-full bg-[#33281F] px-6 text-[16px] font-medium text-white transition-colors hover:bg-[#5F4F42] focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-[#33281F]">
                        {site.label}
                        <ArrowUpRight className="h-[18px] w-[18px]" aria-hidden />
                      </a>
                    </RevealItem>
                  )}
                </div>
              </div>
            </Reveal>
          </section>
        )}
      </div>

      {children}
    </main>
  );
}
