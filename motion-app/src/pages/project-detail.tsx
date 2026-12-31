import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";
import { WORK, type WorkItem } from "@/App";
import { COPY_NAME, COVER_NAME, isMorphDestination, markHeroLanded, openWithMorph } from "@/lib/project-morph";
import { slugOf } from "@/lib/slug";
import { storyFor } from "@/data/case-studies";
import { CONTAINER, PAGE_BG, PillLink, Reveal, StoryClosing, StorySections, type Story } from "@/components/ui/case-study-layout";
import { DriftImage, RevealItem, SplitHeading } from "@/components/ui/case-study-motion";
import { CblCbaPage } from "@/components/cbl-cba/cbl-cba-page";
import { MetadrobPage, WRAP } from "@/components/metadrob/metadrob-page";
import { MothersGracePage } from "@/components/mothers-grace/mothers-grace-page";
import "@/components/ui/cover-transition.css";

/* ---------------- /work/:slug ----------------
   Every case study uses one light layout (components/ui/case-study-layout.tsx),
   filled from its story in data/case-studies.ts: a hero with the cover in a grey
   panel, the story's sections, then More works and a call to action. */

export { slugOf };

/** Shown where a project has no cover image yet, so a card or hero is never blank. */
export const CoverPlaceholder = ({ title, light = false }: { title: string; light?: boolean }) => (
  <div
    role="img"
    aria-label={`${title}: cover image coming soon`}
    className={`flex h-full w-full items-center justify-center ${
      light ? "bg-[#E8E8E4]" : "border border-white/10 bg-[linear-gradient(145deg,#1a1a1a,#0b0b0b)]"
    }`}
  >
    <span className="text-[13px] text-neutral-500">Cover coming soon</span>
  </div>
);

/* Hero: the project name, the headline and lead, buttons and a meta row, then the
   cover in a wide grey panel. The panel is where a card's cover morphs to. */
function Hero({ p, story }: { p: WorkItem; story: Story }) {
  const slug = slugOf(p.title);
  const morph = isMorphDestination(slug);
  const { headline, lead, meta, links } = story.hero;
  return (
    <section className={`${CONTAINER} pb-16 pt-32 md:pb-24 md:pt-44`} data-header-tone="light">
      <div data-hero-copy="" style={morph ? { viewTransitionName: COPY_NAME } : undefined}>
        <p className="hero-rise hero-rise-1 text-[13px] font-medium text-neutral-500">
          {p.title} <span aria-hidden>·</span> {p.tag}
        </p>
        <h1
          className={`hero-rise hero-rise-2 mt-4 font-medium tracking-[-0.03em] text-[#111] ${
            // a long headline (built from a project summary) steps down a size to stay near two lines
            headline.length > 70
              ? "max-w-[1000px] text-[clamp(30px,3.6vw,46px)] leading-[1.12]"
              : "max-w-[900px] text-[clamp(38px,5.2vw,64px)] leading-[1.05]"
          }`}
        >
          {headline}
        </h1>
        {lead && <p className="hero-rise hero-rise-3 mt-5 max-w-[600px] text-[17px] leading-[1.6] text-neutral-600 md:text-[18px]">{lead}</p>}
        {links && links.length > 0 && (
          <div className="hero-rise hero-rise-3 mt-8 flex flex-wrap gap-3">
            {links.map((l, i) => (
              <PillLink key={l.href} href={l.href} label={l.label} primary={i === 0} />
            ))}
          </div>
        )}
      </div>

      <div className="hero-rise hero-rise-4 mt-12 rounded-[24px] bg-[#F1F1EE] p-4 md:mt-16">
        <div
          data-project-cover=""
          className="hero-cover aspect-[16/10] overflow-hidden rounded-[8px] md:aspect-[16/9]"
          style={morph ? { viewTransitionName: COVER_NAME } : undefined}
        >
          {p.img ? (
            <DriftImage src={p.img} alt={p.title} className={`h-full w-full object-cover${p.imgTop ? " object-top" : ""}`} />
          ) : (
            <CoverPlaceholder title={p.title} light />
          )}
        </div>
      </div>

      {meta && meta.length > 0 && (
        <dl className="hero-rise hero-rise-5 mt-10 grid grid-cols-2 gap-x-8 gap-y-6 border-t border-neutral-200 pt-8 md:grid-cols-4">
          {meta.map((m) => (
            <div key={m.label}>
              <dt className="text-[13px] text-neutral-500">{m.label}</dt>
              <dd className="mt-1 text-[15px] font-medium text-[#111]">{m.value}</dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}

/* More works: a horizontal row of the other projects. Three cards on desktop, two on
   tablet, one and a half on phones so the next card peeks in. Arrows step one card. */
function MoreWorksCarousel({ items }: { items: WorkItem[] }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const [ends, setEnds] = useState({ start: true, end: false });

  // Dim an arrow when the row cannot scroll further that way.
  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    const update = () => setEnds({ start: el.scrollLeft <= 2, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 2 });
    update();
    el.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      el.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  const step = (dir: 1 | -1) => {
    const el = trackRef.current;
    if (!el) return;
    const card = el.firstElementChild as HTMLElement | null;
    const distance = card ? card.offsetWidth + parseFloat(getComputedStyle(el).columnGap || "0") : el.clientWidth;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: dir * distance, behavior: reduce ? "auto" : "smooth" });
  };

  const arrowClass =
    "flex h-10 w-10 items-center justify-center rounded-[10px] border border-neutral-300 text-[#111] transition-[border-color,opacity,transform] duration-150 hover:border-neutral-500 active:scale-95 disabled:pointer-events-none disabled:opacity-35 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111]";

  return (
    <>
      <Reveal className="mb-10 flex items-end justify-between gap-6">
        <div>
          <RevealItem as="p" className="text-[13px] text-neutral-500">
            More work
          </RevealItem>
          <SplitHeading text="Other projects" className="mt-3 text-[clamp(30px,3.4vw,44px)] font-medium leading-[1.1] tracking-[-0.02em] text-[#111]" />
        </div>
        <div className="flex gap-2">
          <button type="button" aria-label="Previous project" onClick={() => step(-1)} disabled={ends.start} className={arrowClass}>
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button type="button" aria-label="Next project" onClick={() => step(1)} disabled={ends.end} className={arrowClass}>
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      </Reveal>

      <div ref={trackRef} className="flex snap-x snap-mandatory gap-6 overflow-x-auto pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {items.map((m) => (
          <Link
            key={m.title}
            to={`/work/${slugOf(m.title)}`}
            onClick={(e) => openWithMorph(e, slugOf(m.title), navigate)}
            className="group block rounded-[20px] transition-transform duration-150 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#111] w-[calc((100%-1.5rem)/1.5)] shrink-0 snap-start sm:w-[calc((100%-1.5rem)/2)] md:w-[calc((100%-3rem)/3)]"
          >
            <div className="rounded-[20px] bg-[#F1F1EE] p-3 transition-colors duration-150 group-hover:bg-[#EAEAE6]">
              <div data-project-cover="" className="aspect-[4/3] overflow-hidden rounded-[8px]">
                {m.img ? (
                  <img
                    src={m.img}
                    alt={m.title}
                    loading="lazy"
                    className={`h-full w-full object-cover${m.title === "Metadrob" ? " object-[70%_50%]" : ""}`}
                  />
                ) : (
                  <CoverPlaceholder title={m.title} light />
                )}
              </div>
            </div>
            <p className="mt-4 flex items-center gap-1.5 text-[15px] font-medium leading-[1.4] text-[#111]">
              {m.title}
              <ArrowUpRight
                className="h-4 w-4 -translate-x-1 translate-y-0.5 text-neutral-500 opacity-0 transition-[opacity,transform] duration-200 ease-out group-hover:translate-x-0 group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:opacity-100"
                aria-hidden
              />
            </p>
            <p className="mt-1 text-[15px] leading-[1.5] text-neutral-600">{m.tag}</p>
          </Link>
        ))}
      </div>
    </>
  );
}

/* Every project page ends the same way: the other projects, then a way to get in touch. */
function Ending({ items, wrap = CONTAINER, button = "rounded-[10px] bg-[#111] hover:bg-neutral-700" }: { items: WorkItem[]; wrap?: string; button?: string }) {
  return (
    <>
      <section className={`${wrap} py-10 md:py-14`}>
        <MoreWorksCarousel items={items} />
      </section>

      <section className={`${wrap} pb-24 pt-10 text-center md:pb-32 md:pt-14`}>
        <Reveal>
          <SplitHeading text="Have a messy problem to solve?" className="mx-auto max-w-[620px] text-[clamp(32px,4vw,52px)] font-medium leading-[1.08] tracking-[-0.03em] text-[#111]" />
          <a
            href="mailto:abhinesh.productdesign@gmail.com"
            className={`group mt-8 inline-flex h-11 items-center gap-1.5 px-5 text-[14px] font-medium text-white transition-[background-color,transform] duration-150 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111] ${button}`}
          >
            Let&apos;s talk
            <ArrowUpRight className="h-4 w-4 transition-transform duration-200 ease-out group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
          </a>
        </Reveal>
      </section>
    </>
  );
}

export function ProjectDetail() {
  const { slug } = useParams();
  // The page a card morph is taking the reader to reports that its hero is on screen.
  useLayoutEffect(() => {
    if (slug) markHeroLanded(slug);
  }, [slug]);
  const index = WORK.findIndex((p) => slugOf(p.title) === slug);

  if (index < 0) {
    return (
      <main className="min-h-screen px-6 pb-24 pt-40 text-[#111] sm:px-8 md:px-[120px]" style={{ backgroundColor: PAGE_BG }}>
        <p className="text-neutral-600">That project could not be found.</p>
        <Link to="/allprojects" className="mt-6 inline-block underline">
          See all projects
        </Link>
      </main>
    );
  }

  const p = WORK[index];
  const story = storyFor(slugOf(p.title), p);
  const more = WORK.filter((_, i) => i !== index);

  // Metadrob has its own page: a walk through a 3D shop in three rooms, then the story.
  if (slug === "metadrob") {
    return (
      <MetadrobPage story={story} name={p.title} morph={isMorphDestination(slug)}>
        <Ending items={more} wrap={WRAP} button="rounded-full bg-[#2A2019] hover:bg-[#46372C]" />
      </MetadrobPage>
    );
  }

  // Mother's Grace too: a room full of paper that becomes the app.
  if (slug === "mothers-grace") {
    return (
      <MothersGracePage story={story} name={p.title} morph={isMorphDestination(slug)}>
        <Ending items={more} wrap={WRAP} button="rounded-full bg-[#3A1D14] hover:bg-[#5E3A2C]" />
      </MothersGracePage>
    );
  }

  // And CBL CBA: one lesson plan on its way to a library for every teacher.
  if (slug === "cbl-cba") {
    return (
      <CblCbaPage story={story} name={p.title} morph={isMorphDestination(slug)}>
        <Ending items={more} wrap={WRAP} button="rounded-full bg-[#33281F] hover:bg-[#5F4F42]" />
      </CblCbaPage>
    );
  }

  return (
    <main className="text-[#111]" style={{ backgroundColor: PAGE_BG }}>
      <Hero p={p} story={story} />
      <StorySections sections={story.sections} />
      {story.closing && <StoryClosing closing={story.closing} />}

      <Ending items={more} />
    </main>
  );
}
