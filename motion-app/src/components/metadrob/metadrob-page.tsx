import type { ReactNode } from "react";
import { Check } from "lucide-react";
import { CountUp, DrawLine, Reveal, RevealItem, SettleImage, SplitHeading } from "@/components/ui/case-study-motion";
import type { Section, Story } from "@/components/ui/case-study-layout";
import { Walk } from "./walk";

/* The Metadrob case study: the 3D walk, then the story on the same cream
   ground. All copy comes from data/case-studies.ts, looked up by section label. */

export const WRAP = "mx-auto w-full max-w-[1320px] px-6 md:px-[60px]";
const H2 = "text-[clamp(30px,3.6vw,50px)] font-medium leading-[1.08] tracking-[-0.03em] text-[#2A2019] [text-wrap:balance]";
const BODY = "text-[16px] leading-[1.65] text-[#6E5F52] md:text-[17px]";
const TITLE = "text-[17px] font-medium text-[#2A2019]";
const PANEL = "overflow-hidden rounded-[14px] bg-[#EADFD0]";

type Kind = Section["kind"];
function find<K extends Kind>(story: Story, kind: K, label: string) {
  return story.sections.find((s): s is Extract<Section, { kind: K }> => s.kind === kind && "label" in s && s.label === label);
}

function Head({ heading, text, className = "" }: { heading?: string; text?: string; className?: string }) {
  return (
    <div className={className}>
      {heading && <SplitHeading text={heading} className={`${H2} max-w-[17em]`} />}
      {text && (
        <RevealItem as="p" className={`${BODY} mt-5 max-w-[60ch]`}>
          {text}
        </RevealItem>
      )}
    </div>
  );
}

const Block = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
  <Reveal className={`${WRAP} py-16 md:py-24 ${className}`}>{children}</Reveal>
);

function Shot({ src, alt, ratio }: { src: string; alt: string; ratio: string }) {
  return (
    <div className={`${PANEL} ${ratio}`}>
      <SettleImage src={src} alt={alt} className="h-full w-full object-cover object-top" />
    </div>
  );
}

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
          <Block className="md:pt-32">
            <div className="grid gap-10 md:grid-cols-12 md:gap-16">
              <Head heading={overview.heading} text={overview.text} className="md:col-span-7" />
              <RevealItem className="md:col-span-5 md:pt-2">
                <ul className="grid gap-4">
                  {overview.bullets?.map((b) => (
                    <li key={b} className="flex gap-3 text-[16px] leading-[1.55]">
                      <Check className="mt-1 h-4 w-4 shrink-0 text-[#6E5F52]" aria-hidden />
                      {b}
                    </li>
                  ))}
                </ul>
              </RevealItem>
            </div>
            <DrawLine className="mt-14 !bg-[#6E5F52]/25" />
            <RevealItem>
              <dl className="mt-8 grid grid-cols-2 gap-x-8 gap-y-6 md:grid-cols-4">
                {story.hero.meta?.map((m) => (
                  <div key={m.label}>
                    <dt className="text-[14px] text-[#6E5F52]">{m.label}</dt>
                    <dd className="mt-1 text-[16px] font-medium text-[#2A2019]">{m.value}</dd>
                  </div>
                ))}
              </dl>
            </RevealItem>
          </Block>
        )}

        {chance && (
          <Block>
            <Head heading={chance.heading} text={chance.text} className="mb-12" />
            <div className="grid items-start gap-6 md:grid-cols-12">
              {chance.cards.map((c, i) => (
                <RevealItem key={c.title} className={i === 0 ? "md:col-span-4" : "md:col-span-8"}>
                  {/* the flat page is small, the store is wide: the same height side by side */}
                  <div className={`${PANEL} aspect-[4/3] md:aspect-auto md:h-[clamp(300px,34vw,420px)]`}>
                    <SettleImage src={c.image ?? ""} alt={c.title} className={`h-full w-full object-cover ${i === 0 ? "object-top opacity-80 saturate-50" : ""}`} />
                  </div>
                  <h3 className={`${TITLE} mt-5`}>{c.title}</h3>
                  <p className="mt-1.5 max-w-[46ch] text-[15px] leading-[1.55] text-[#6E5F52]">{c.text}</p>
                </RevealItem>
              ))}
            </div>
          </Block>
        )}

        {product && create && publish && explore && (
          <Block>
            <Head heading={product.heading} text={product.text} className="mb-12" />
            <div className="grid gap-x-6 gap-y-12 md:grid-cols-12">
              {[
                { c: create, span: "md:col-span-7", ratio: "aspect-[3/2]" },
                { c: publish, span: "md:col-span-5 md:self-end", ratio: "aspect-[3/2] md:aspect-[5/4]" },
                { c: explore, span: "md:col-span-12", ratio: "aspect-[16/9]" },
              ].map(({ c, span, ratio }) => (
                <RevealItem key={c.title} className={span}>
                  <Shot src={c.image ?? ""} alt={c.title} ratio={ratio} />
                  <h3 className={`${TITLE} mt-5`}>{c.title}</h3>
                  <p className="mt-1.5 max-w-[52ch] text-[15px] leading-[1.55] text-[#6E5F52]">{c.text}</p>
                </RevealItem>
              ))}
            </div>
          </Block>
        )}

        {process && (
          <Block>
            <div className="grid gap-12 md:grid-cols-12 md:gap-16">
              <div className="md:col-span-5">
                <Head heading={process.heading} text={process.text} className="md:sticky md:top-28" />
              </div>
              <ol className="md:col-span-7">
                {process.steps.map((s, i) => (
                  <RevealItem as="li" key={s.title}>
                    <DrawLine className="!bg-[#6E5F52]/25" />
                    <div className="grid grid-cols-[2.5rem_1fr] py-6 md:grid-cols-[3.5rem_9rem_1fr]">
                      <span className="text-[15px] tabular-nums text-[#6E5F52]">{i + 1}</span>
                      <h3 className={TITLE}>{s.title}</h3>
                      <p className="col-start-2 mt-1 text-[16px] leading-[1.55] text-[#6E5F52] md:col-start-3 md:mt-0">{s.text}</p>
                    </div>
                  </RevealItem>
                ))}
              </ol>
            </div>
          </Block>
        )}

        {impact && (
          <Block>
            <div className="grid items-end gap-10 md:grid-cols-12 md:gap-16">
              <RevealItem className="md:col-span-7">
                <CountUp value={impact.stats[0].value} className="block text-[clamp(88px,17vw,236px)] font-medium tabular-nums leading-[0.86] tracking-[-0.06em] text-[#2A2019]" />
              </RevealItem>
              <Head heading={impact.heading} text={impact.text} className="md:col-span-5" />
            </div>
          </Block>
        )}

        {end && (
          <Block className="pb-20 md:pb-32">
            <Head heading={end.heading} text={end.text} />
            {quote && (
              <RevealItem>
                <blockquote className="mt-14 max-w-[26em] border-t border-[#6E5F52]/25 pt-10 text-[clamp(22px,2.4vw,32px)] font-medium leading-[1.32] tracking-[-0.02em] text-[#4A3C31]">{quote.text}</blockquote>
              </RevealItem>
            )}
          </Block>
        )}

        <p className={`${WRAP} pb-10 text-[13px] leading-[1.6] text-[#6E5F52]`}>
          3D models adapted from Poly Haven and Mint.
        </p>
      </div>

      {children}
    </main>
  );
}
