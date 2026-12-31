import type { ReactNode } from "react";
import { Check } from "lucide-react";
import { CountUp, Reveal, RevealItem, SplitHeading } from "@/components/ui/case-study-motion";
import type { Section, Story } from "@/components/ui/case-study-layout";
import { ProcessPicture } from "./process-pictures";
import { TwoSides } from "./two-sides";
import { Walk } from "./walk";

/* The Metadrob case study: the 3D walk, then the story as further rooms of the same shop. Sections have the shop's
   wall colours, and most pictures come from the walk itself.
   All copy comes from data/case-studies.ts, looked up by section label. */

const SHOP = "/projects/metadrob/walk/";
export const WRAP = "mx-auto w-full max-w-[1320px] px-6 md:px-[60px]";
const H2 = "text-[clamp(32px,3.9vw,56px)] font-medium leading-[1.05] tracking-[-0.035em] text-[#2A2019] [text-wrap:balance]";
const BODY = "text-[16px] leading-[1.6] text-[#4A3C31] md:text-[18px]";
const TITLE = "text-[18px] font-medium leading-snug text-[#2A2019]";
const SMALL = "mt-1 text-[15px] leading-[1.55] text-[#4A3C31]";
// the same cards and dark panels as in the walk
const CARD = "rounded-[20px] bg-[#FBF7F0] shadow-[0_18px_50px_-24px_rgba(42,32,25,0.45)]";
const PANEL = "rounded-[18px] bg-[#1F1813] text-[#F6F0E6] shadow-[0_22px_60px_-22px_rgba(20,12,6,0.7)]";
/** The shop's walls, with the shadows of its roof beams across them. */
const WALLS = { sage: "#CFD3BA", clay: "#E8C6A8" };
const BEAMS = "linear-gradient(114deg, transparent 22%, rgba(84,58,28,0.075) 22.4% 29%, transparent 29.6% 58%, rgba(84,58,28,0.075) 58.4% 65%, transparent 65.6%)";

type Kind = Section["kind"];
function find<K extends Kind>(story: Story, kind: K, label: string) {
  return story.sections.find((s): s is Extract<Section, { kind: K }> => s.kind === kind && "label" in s && s.label === label);
}

function Head({ heading, text, className = "" }: { heading?: string; text?: string; className?: string }) {
  return (
    <div className={className}>
      {heading && <SplitHeading text={heading} className={`${H2} max-w-[17em]`} />}
      {text && (
        <RevealItem as="p" className={`${BODY} mt-5 max-w-[52ch]`}>
          {text}
        </RevealItem>
      )}
    </div>
  );
}

const Block = ({ children, className = "" }: { children: ReactNode; className?: string }) => <Reveal className={`${WRAP} py-20 md:py-28 ${className}`}>{children}</Reveal>;

/** A full-width painted wall. */
const Wall = ({ colour, children }: { colour: keyof typeof WALLS; children: ReactNode }) => (
  <section className="overflow-hidden" style={{ backgroundColor: WALLS[colour], backgroundImage: BEAMS }}>
    {children}
  </section>
);

const Shot = ({ src, alt }: { src: string; alt: string }) => (
  <img src={src} alt={alt} loading="lazy" className="block h-auto w-full rounded-[16px] bg-[#FBF7F0] shadow-[0_24px_60px_-28px_rgba(42,32,25,0.45)]" />
);

export function MetadrobPage({ story, name, morph, children }: { story: Story; name: string; morph: boolean; children: ReactNode }) {
  const overview = find(story, "split", "Overview");
  const chance = find(story, "grid", "The Opportunity");
  const product = find(story, "grid", "The Product Ecosystem");
  const process = find(story, "steps", "The Design Process");
  const impact = find(story, "stats", "The Impact");
  const end = find(story, "split", "Conclusion");
  const quote = find(story, "quote", "Key takeaway");
  const [create, publish, explore] = product?.cards ?? [];

  return (
    <main className="bg-[#F6F0E6] text-[#4A3C31]">
      <Walk name={name} headline={story.hero.headline} lead={story.hero.lead} morph={morph} />

      <div id="case-study" className="scroll-mt-16">
        {overview && (
          <Block>
            <div className="grid items-end gap-10 md:grid-cols-12 md:gap-16">
              <Head heading={overview.heading} text={overview.text} className="md:col-span-7" />
              {/* what guided the editor, ticked off like the products in the walk's tray */}
              <RevealItem className="md:col-span-5">
                <ul className={`${PANEL} grid gap-4 p-6 md:p-7`}>
                  {overview.bullets?.map((b) => (
                    <li key={b} className="flex gap-3.5 text-[16px] leading-[1.5]">
                      <Check className="mt-0.5 h-5 w-5 shrink-0 rounded-full bg-[#A9B08E] p-1 text-[#1F1813]" strokeWidth={3.5} aria-hidden />
                      {b}
                    </li>
                  ))}
                </ul>
              </RevealItem>
            </div>
            <RevealItem>
              <dl className="mt-14 grid grid-cols-2 gap-x-8 gap-y-6 md:mt-20 md:grid-cols-4">
                {story.hero.meta?.map((m) => (
                  <div key={m.label}>
                    <dt className="text-[14px] text-[#6E5F52]">{m.label}</dt>
                    <dd className="mt-1 text-[17px] font-medium text-[#2A2019]">{m.value}</dd>
                  </div>
                ))}
              </dl>
            </RevealItem>
          </Block>
        )}

        {/* the flat page is just a picture, the virtual store is a doorway you could walk through */}
        {chance && (
          <Wall colour="sage">
            <Block className="!pb-0">
              <div className="grid gap-14 md:grid-cols-12 md:gap-16">
                <div className="md:col-span-5 md:pb-28">
                  <Head heading={chance.heading} text={chance.text} />
                  <RevealItem className="mt-12 max-w-[360px]">
                    <Shot src={chance.cards[0].image ?? ""} alt="A flat online store with a grid of handbags" />
                    <h3 className={`${TITLE} mt-6`}>{chance.cards[0].title}</h3>
                    <p className={SMALL}>{chance.cards[0].text}</p>
                  </RevealItem>
                </div>
                <RevealItem className="relative self-end md:col-span-7">
                  <div className="rounded-t-full bg-[#F3E9D6] p-[7px] pb-0 shadow-[0_0_0_1px_rgba(110,84,50,0.18),18px_10px_50px_-10px_rgba(70,54,30,0.4)] md:p-[10px] md:pb-0">
                    <div className="rounded-t-full bg-[#DCCBAC] p-[4px] pb-0 md:p-[6px] md:pb-0">
                      <div className="rounded-t-full bg-[#F3E9D6] p-[7px] pb-0 md:p-[10px] md:pb-0">
                        <img src={`${SHOP}still-3.webp`} alt="Looking through a doorway into the 3D shop" loading="lazy" className="block aspect-[5/9] w-full rounded-t-full object-cover md:aspect-[1/1.06]" />
                      </div>
                    </div>
                  </div>
                  <div className={`${CARD} absolute inset-x-5 bottom-5 p-4 md:inset-x-auto md:bottom-9 md:left-9 md:max-w-[340px] md:p-6`}>
                    <h3 className={TITLE}>{chance.cards[1].title}</h3>
                    <p className={SMALL}>{chance.cards[1].text}</p>
                  </div>
                </RevealItem>
              </div>
            </Block>
          </Wall>
        )}

        {/* one shop, two sides: first the shop itself, then who does what in it, in order */}
        {product && create && publish && explore && (
          <Block>
            <Head heading={product.heading} text={product.text} className="mb-10 md:mb-14" />
            <RevealItem>
              <TwoSides />
            </RevealItem>
            <div className="mt-14 grid gap-14 md:mt-20 md:grid-cols-3 md:gap-6">
              {[
                { who: "For merchants", steps: [create, publish], span: "md:col-span-2", inner: "md:grid-cols-2" },
                { who: "For customers", steps: [explore], span: "", inner: "" },
              ].map(({ who, steps, span, inner }) => (
                <div key={who} className={span}>
                  <h3 className="border-b-2 border-[#6B4226] pb-3 text-[18px] font-medium text-[#6B4226]">{who}</h3>
                  <div className={`mt-6 grid gap-x-6 gap-y-12 ${inner}`}>
                    {steps.map((c) => (
                      <RevealItem key={c.title}>
                        <img src={c.image} alt={`${c.chip}: ${c.title}`} loading="lazy" className="block aspect-video w-full rounded-[16px] object-cover shadow-[0_24px_60px_-28px_rgba(42,32,25,0.45)]" />
                        <h4 className="mt-6 text-[clamp(28px,2.6vw,38px)] font-medium leading-none tracking-[-0.03em] text-[#2A2019]">{c.chip}</h4>
                        <p className={`${TITLE} mt-3`}>{c.title}</p>
                        <p className={`${SMALL} max-w-[34ch]`}>{c.text}</p>
                      </RevealItem>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </Block>
        )}

        {process && (
          <div className="bg-[#EBE1D4]">
            <Block>
              <Head heading={process.heading} text={process.text} className="mb-12 md:mb-16" />
              <ol className="grid gap-x-6 gap-y-12 md:grid-cols-6 md:gap-y-14">
                {process.steps.map((s, i) => (
                  <RevealItem as="li" key={s.title} className={i < 3 ? "md:col-span-2" : "md:col-span-3"}>
                    <ProcessPicture step={i} />
                    <h3 className={`${TITLE} mt-5`}>
                      <span className="mr-2 tabular-nums text-[#6E5F52]">{i + 1}</span>
                      {s.title}
                    </h3>
                    <p className={SMALL}>{s.text}</p>
                  </RevealItem>
                ))}
              </ol>
            </Block>
          </div>
        )}

        <Wall colour="clay">
          {impact && (
            <Block className="md:!pb-20">
              <div className="grid items-end gap-8 md:grid-cols-12 md:gap-16">
                {/* lettered on the wall, like the shop's name */}
                <RevealItem className="md:col-span-7">
                  <CountUp value={impact.stats[0].value} className="block text-[clamp(96px,17.5vw,248px)] font-semibold tabular-nums leading-[0.86] tracking-[-0.06em] text-[#6B4226]" />
                </RevealItem>
                <Head heading={impact.heading} text={impact.text} className="md:col-span-5" />
              </div>
            </Block>
          )}
          {end && (
            <Block className="!pt-0">
              <div className="grid items-end gap-12 md:grid-cols-12 md:gap-16">
                <Head heading={end.heading} text={end.text} className="md:col-span-6" />
                {quote && (
                  <RevealItem className="md:col-span-6">
                    <blockquote className={`${CARD} p-7 text-[clamp(21px,2vw,28px)] font-medium leading-[1.32] tracking-[-0.02em] text-[#2A2019] md:p-10`}>{quote.text}</blockquote>
                  </RevealItem>
                )}
              </div>
            </Block>
          )}
        </Wall>

        <p className={`${WRAP} pb-4 pt-8 text-[13px] leading-[1.6] text-[#6E5F52]`}>
          3D models adapted from Poly Haven and Mint.
        </p>
      </div>

      {children}
    </main>
  );
}
