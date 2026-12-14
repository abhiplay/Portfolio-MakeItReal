import { useLayoutEffect, useRef } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";
import { WORK, type WorkItem } from "@/App";
import { COPY_NAME, COVER_NAME, isMorphDestination, markHeroLanded, openWithMorph } from "@/lib/project-morph";
import { slugOf } from "@/lib/slug";
import { storyFor } from "@/data/case-studies";
import { CONTAINER, PAGE_BG, PillLink, Reveal, StoryClosing, StorySections, type Story } from "@/components/ui/case-study-layout";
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
    <span className="text-[12px] uppercase tracking-[0.2em] text-neutral-500">Cover coming soon</span>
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
          className={`hero-rise hero-rise-2 mt-4 font-semibold tracking-[-0.035em] text-[#111] ${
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

      <div className="hero-rise hero-rise-4 mt-12 rounded-[24px] bg-[#F1F1EE] p-3 md:mt-16 md:p-5">
        <div
          data-project-cover=""
          className="hero-cover aspect-[16/10] overflow-hidden rounded-[14px] md:aspect-[16/9]"
          style={morph ? { viewTransitionName: COVER_NAME } : undefined}
        >
          {p.img ? (
            <img src={p.img} alt={p.title} className="h-full w-full object-cover" />
          ) : (
            <CoverPlaceholder title={p.title} light />
          )}
        </div>
      </div>

      {meta && meta.length > 0 && (
        <dl className="mt-10 grid grid-cols-2 gap-x-8 gap-y-6 border-t border-neutral-200 pt-8 md:grid-cols-4">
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

  const step = (dir: 1 | -1) => {
    const el = trackRef.current;
    if (!el) return;
    const card = el.firstElementChild as HTMLElement | null;
    const distance = card ? card.offsetWidth + parseFloat(getComputedStyle(el).columnGap || "0") : el.clientWidth;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: dir * distance, behavior: reduce ? "auto" : "smooth" });
  };

  const arrowClass =
    "flex h-10 w-10 items-center justify-center rounded-full border border-neutral-300 text-[#111] transition-colors hover:border-neutral-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111]";

  return (
    <>
      <div className="mb-10 flex items-end justify-between gap-6">
        <div>
          <p className="text-[13px] font-medium text-neutral-500">More work</p>
          <h2 className="mt-3 text-[clamp(30px,3.4vw,44px)] font-semibold leading-[1.1] tracking-[-0.025em] text-[#111]">Other projects</h2>
        </div>
        <div className="flex gap-2">
          <button type="button" aria-label="Previous project" onClick={() => step(-1)} className={arrowClass}>
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button type="button" aria-label="Next project" onClick={() => step(1)} className={arrowClass}>
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      </div>

      <div ref={trackRef} className="flex snap-x snap-mandatory gap-6 overflow-x-auto pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {items.map((m) => (
          <Link
            key={m.title}
            to={`/work/${slugOf(m.title)}`}
            onClick={(e) => openWithMorph(e, slugOf(m.title), navigate)}
            className="group block w-[calc((100%-1.5rem)/1.5)] shrink-0 snap-start sm:w-[calc((100%-1.5rem)/2)] md:w-[calc((100%-3rem)/3)]"
          >
            <div className="rounded-[20px] bg-[#F1F1EE] p-3">
              <div data-project-cover="" className="aspect-[4/3] overflow-hidden rounded-[12px]">
                {m.img ? (
                  <img
                    src={m.img}
                    alt={m.title}
                    loading="lazy"
                    className={`h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]${m.title === "Metadrob" ? " object-[70%_50%]" : ""}`}
                  />
                ) : (
                  <CoverPlaceholder title={m.title} light />
                )}
              </div>
            </div>
            <p className="mt-4 text-[15px] leading-[1.5] text-neutral-600">
              <span className="font-semibold text-[#111]">{m.title}.</span> {m.tag}
            </p>
          </Link>
        ))}
      </div>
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

  return (
    <main className="text-[#111]" style={{ backgroundColor: PAGE_BG }}>
      <Hero p={p} story={story} />
      <StorySections sections={story.sections} />
      {story.closing && <StoryClosing closing={story.closing} />}

      <section className={`${CONTAINER} py-20 md:py-32`}>
        <MoreWorksCarousel items={more} />
      </section>

      <section className={`${CONTAINER} pb-28 pt-8 text-center md:pb-40`}>
        <Reveal>
          <h2 className="text-[clamp(32px,4vw,52px)] font-semibold leading-[1.08] tracking-[-0.03em] text-[#111]">
            Have a messy problem
            <br />
            to solve?
          </h2>
          <a
            href="mailto:abhinesh.productdesign@gmail.com"
            className="mt-8 inline-flex items-center gap-1.5 rounded-full bg-[#111] px-5 py-2.5 text-[14px] font-medium text-white transition-colors hover:bg-neutral-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111]"
          >
            Let&apos;s talk
            <ArrowUpRight className="h-4 w-4" aria-hidden />
          </a>
        </Reveal>
      </section>
    </main>
  );
}
