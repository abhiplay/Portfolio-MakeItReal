import { useEffect, useLayoutEffect, useMemo } from "react";
import { Route, Routes, useLocation, useNavigate } from "react-router";
import { CinematicFooter } from "@/components/ui/motion-footer";
import RingGallery from "@/components/ui/ring-gallery";
import CloudLedgeHero from "@/components/ui/cloud-ledge-hero";
import { SiteHeader } from "@/components/ui/site-header";
import { PlayfulCursor } from "@/components/ui/playful-cursor";
import { CatLoader } from "@/components/ui/cat-loader";
import { BackToTop } from "@/components/ui/back-to-top";
import { AboutPage } from "@/pages/about-page";
import { InteractionIdeas } from "@/pages/interaction-ideas";
import { ContactForm } from "@/components/ui/contact-form";
import { Lab } from "@/components/ui/lab";
import { GithubContributionSkyline } from "@/components/ui/github-contribution-skyline";
import { destroyLenis, getLenis, initLenis } from "@/lib/lenis";
import { useHeroAboutParallax } from "@/lib/use-hero-about-parallax";
import { AllProjects } from "@/pages/all-projects";
import { ProjectDetail } from "@/pages/project-detail";
import {
  HoverPreviewStyles,
  useHoverPreview,
  type PreviewMap,
} from "@/components/ui/hover-preview";

export interface WorkItem {
  title: string;
  tag: string;
  question: string;
  img: string;
  /** Work page tier: featured case study, selected product work, or visual playground. */
  tier: "featured" | "selected" | "playground";
  /** One-line summary for the card, when the project needs more than the title. */
  summary?: string;
  /** Card line that states a capability, or an outcome only when it is evidenced. */
  cardOutcome?: string;
  /** Shown on the detail page when the work cannot be published in full. */
  confidentialityNote?: string;
  featured?: boolean;
  isNew?: boolean;
  /** Detail-page hero image, when it differs from the card image. */
  heroImg?: string;
  /** Metadrob-page hero background, the clean store scene. Falls back to heroImg. */
  heroScreen?: string;
  /** Keep off the home page's Selected Works grid; the project stays on /allprojects. */
  hideFromHome?: boolean;
  /** Show on the home Selected Works grid even without a cover image (shows a placeholder). */
  showOnHome?: boolean;
  /** Two-line filmstrip headline, e.g. "Funded\nGlobal". */
  cardTitle?: string;
  /** Short category for filmstrip meta. */
  category?: string;
  /** Backdrop hue for the filmstrip grade. */
  accent?: string;
  /** Ambience photo graded behind the filmstrip stage. */
  backdrop?: string;
  /** Year the project was published. */
  year?: string;
  /** Case-study text and images. Each section shows only when set. */
  context?: string;
  solution?: string;
  outcome?: string;
  /** How tasks move between roles. Shown as a section when set. */
  workflow?: string;
  /** My role on the project, shown as its own section when set. */
  role?: string;
  /** Design decisions, shown as a numbered list. */
  decisions?: string[];
  /** Limits of the work and what is left to validate, shown as a section. */
  limitations?: string;
  /** Steps shown as a visual flow on the detail page. */
  workflowSteps?: { role: string; action: string }[];
  gallery?: string[];
  /** Meta row on the detail page. */
  services?: string;
  client?: string;
  liveLink?: string;
  /** Replaces the generic detail sections with a meta row, numbered chapters and a closing block. */
  caseStudy?: CaseStudy;
}

export interface CaseStudyChapter {
  number: string;
  label: string;
  heading: string;
  text: string;
  /** Shown beside the copy. A placeholder stands in until a screen is set. */
  image?: string;
  imageSide?: "left" | "right";
  /** Section background from the case-study palette. Defaults to paper. */
  tone?: "paper" | "sky" | "blush" | "white";
  /** Extra visual: a numbered flow, a row of stats, or a row of screen cards. */
  visual?:
    | { kind: "flow"; steps: string[] }
    | { kind: "stats"; stats: { icon: "users" | "school" | "sprout" | "heart"; value?: string; label: string }[] }
    | { kind: "cards"; cards: { title: string; text: string; image?: string }[] }
    | { kind: "redesign" }
    | { kind: "product" };
}

export interface CaseStudy {
  meta: { label: string; value: string }[];
  chapters: CaseStudyChapter[];
  closing: { heading: string; text: string; image?: string; cta: { label: string; to: string } };
}

export const WORK: WorkItem[] = [
  {
    title: "Metadrob",
    tier: "featured",
    summary: "A no-code editor for building immersive 3D stores.",
    tag: "Enterprise SaaS · 3D commerce",
    question: "Full case study on my Framer portfolio.",
    img: "/projects/metadrob-cover.webp",
    heroImg: "/projects/metadrob-hero.webp",
    heroScreen: "/projects/metadrob/hero-scene.webp",
    year: "2024",
    services: "UI UX Design",
    client: "Metadrob",
    context: "Metadrob lets merchants build immersive virtual stores. The challenge: keep editing clear inside a rich 3D scene. Users must know where they are, find the right controls and make changes without losing context.",
    decisions: [
      "Organise the editor around the most frequent tasks.",
      "Pair controls with the live preview, so each action shows its result.",
      "Use consistent patterns for controls, states and feedback.",
    ],
    solution: "The store canvas and editing controls now work as one workflow.",
    outcome: "After launch, new registrations for the Virtual Store Editor rose by 200%.",
  },
  {
    title: "CBL CBA",
    tier: "featured",
    summary: "One structured workflow for lesson planning, competency-based assessments, reviews and approvals.",
    cardOutcome: "Turned a fragmented assessment process into one role-based digital workflow.",
    tag: "EdTech · Workflow design · Education",
    question: "Full case study on my Framer portfolio.",
    img: "/projects/cbl-cba/hero-devices.webp",
    isNew: true,
    year: "2025",
    services: "UI UX Design | Product Design | Usability Testing",
    client: "Sri Aurobindo Society",
    liveLink: "https://cbe.rupantar.in/",
    context: "Lesson plans and competency-based assessments pass through many people and stages. Without a clear workflow, it was hard to track submissions, understand feedback and know when content was ready to publish.",
    decisions: [
      "Organise work into clear stages: prepare, submit, review, revise, approve, publish.",
      "Show review feedback and requested changes in context.",
      "Give each role its own actions and permissions.",
    ],
    solution: "Covers lesson plans, project work, SRT/CRT assessments, submissions, review, modification requests, approval and publishing.",
    workflow: "Super Admins set up roles and menus. Admins add concepts and manage users. Allocators assign tasks and track them in a team report. Teachers submit work; Reviewer 1 reviews it first, and Reviewer 2 accepts it or sends it back for rework. Every status flows back to the Allocator’s report.",
    workflowSteps: [
      { role: "Super Admin", action: "Sets up user types, roles and menus." },
      { role: "Admin", action: "Adds concepts and reference material, and manages users." },
      { role: "Allocator", action: "Assigns tasks to teachers and tracks each one in a team report." },
      { role: "Teacher", action: "Teachers in Kendriya Vidyalayas across India submit work for review." },
      { role: "Reviewer 1", action: "A subject expert does the first review and uploads the reviewed work." },
      { role: "Reviewer 2", action: "A second subject expert accepts the lesson plan or sends it back for rework." },
    ],
    gallery: ["/projects/gallery/cbl-cba-teacher.png", "/projects/gallery/cbl-cba-rework.png", "/projects/gallery/cbl-cba-admin-tasks.png", "/projects/gallery/cbl-cba-assign-task.png", "/projects/gallery/cbl-cba-screen-3.png"],
    outcome: "Replaced a fragmented, teacher-driven assessment process with one role-based workflow. Lesson planning, project work, Student Readiness Tests (SRT), Classroom Readiness Tests (CRT) and reviews now live in one place. Each stage has a clear owner, progress is easier to see, and assessments are prepared and reviewed the same way every time.",
  },
  {
    title: "FlowAI",
    tier: "featured",
    summary: "An AI procurement copilot that turns a plain-language request into a reviewable purchase workflow.",
    tag: "AI product design · Concept/MVP",
    question: "Concept and MVP prototype for AI-assisted procurement.",
    img: "",
    context: "A procurement request needs more than a product and a quantity. The requester has to settle details like operating system and deadline. The system has to check budget, inventory, vendor eligibility and approval policy. FlowAI is a prototype copilot that turns a plain-language need into a request a person reviews before it moves on.",
    decisions: [
      "Ask for missing constraints before recommending.",
      "Back each recommendation with evidence: compatibility, availability, delivery, cost and vendor rules.",
      "Require a review before submission, and send requests above a set threshold for approval.",
    ],
    solution: "AI recommends, evidence explains, humans decide, and the system enforces the rules. The chat and the request's status are kept separate, so a recommendation is never mistaken for an approved purchase.",
    outcome: "A working prototype of the full flow: request, clarifying questions, recommendations, review and editing, approval routing and demo processing. It is not production-ready, its impact on users has not been measured, and it makes no real purchase.",
    limitations: "Possible next steps: moderated usability testing, accessibility checks, saved data, sign-in and permissions, and carefully governed integrations.",
  },
  {
    title: "Mother's Grace",
    tier: "selected",
    summary: "One place for teachers and specialists to keep every student's notes, assessments and sessions in sync.",
    tag: "EdTech · Special education · Admin SaaS",
    question: "Role-based platform concept for a Centre of Excellence.",
    img: "/projects/mothers-grace-plate.webp",
    showOnHome: true,
    context: "A platform for student and specialist operations: intake, parent details, plans, specialist assignment, scheduling, assessments, session logs and admin oversight.",
    outcome: "Connected interfaces for managing student operations across roles.",
  },
  {
    title: "Auroscholar",
    tier: "selected",
    summary: "Contributed to the design of an educational digital experience built to support learners and their learning journey.",
    tag: "EdTech · Learning platform",
    question: "Full case study on my Framer portfolio.",
    img: "/projects/auroscholar-hero.webp",
    year: "2024",
    client: "Sri Aurobindo Society",
    caseStudy: {
      meta: [
        { label: "My role", value: "Product Design · UI/UX" },
        { label: "Platforms", value: "Web · Android" },
        { label: "Domain", value: "Education" },
        { label: "Users", value: "~2M+" },
      ],
      chapters: [
        {
          number: "01",
          label: "Overview",
          tone: "paper",
          heading: "Learning beyond the classroom.",
          text: "AuroScholar brings digital learning into students' everyday lives, connecting educational content and learning experiences through digital platforms.",
          visual: { kind: "redesign" },
        },
        {
          number: "02",
          label: "My Approach",
          tone: "sky",
          heading: "One learning experience. Two platforms.",
          text: "I focused on creating clear user journeys and consistent interface patterns across web and Android, adapting the experience to each platform's needs.",
          visual: { kind: "product" },
        },
        {
          number: "03",
          label: "The Design",
          tone: "blush",
          heading: "Built for every screen.",
          text: "Clear hierarchy and simple navigation, adapted to web and Android.",
          image: "/projects/auroscholar-screen-2.webp",
          imageSide: "right",
        },
        {
          number: "04",
          label: "Design in Detail",
          tone: "white",
          heading: "The key screens.",
          text: "Four screens, from picking a topic to seeing your rank.",
          visual: {
            kind: "cards",
            cards: [
              {
                title: "Home",
                text: "Learning, quizzes, progress and rewards in one place.",
                image: "/projects/auroscholar-home.webp",
              },
              {
                title: "Select Concepts",
                text: "Pick concepts, then start topic-wise quizzes.",
                image: "/projects/auroscholar-select-concepts.webp",
              },
              { title: "Assessments", text: "A simple, clear question screen.", image: "/projects/auroscholar-assessments.webp" },
              {
                title: "National Ranking",
                text: "Top learners ranked by nation, state, district and school.",
                image: "/projects/auroscholar-national-ranking.webp",
              },
            ],
          },
        },
        {
          number: "05",
          label: "Outcome",
          tone: "paper",
          heading: "One experience across web and Android.",
          text: "The web and Android apps now share one consistent design.",
          image: "/projects/auroscholar-dashboard.webp",
          visual: {
            kind: "stats",
            stats: [
              { icon: "users", value: "~2M+", label: "Users (mentioned)" },
              { icon: "school", label: "Students across India" },
              { icon: "sprout", label: "Holistic education" },
              { icon: "heart", label: "Built for Sri Aurobindo Society" },
            ],
          },
          imageSide: "right",
        },
      ],
      closing: {
        heading: "Good design starts with people.",
        text: "My approach: turn complex requirements into clear, accessible experiences.",
        image: "/projects/auroscholar-closing.webp",
        cta: { label: "Get the app", to: "https://play.google.com/store/apps/details?id=com.auro.application&hl=en_IN" },
      },
    },
  },
  {
    title: "Project Inclusion",
    tier: "selected",
    summary: "Digital experiences that help children with special needs take part in mainstream schools.",
    tag: "Inclusive education · EdTech",
    question: "Digital experiences supporting inclusion in mainstream schools.",
    img: "",
    showOnHome: true,
    context: "Project Inclusion supports children with special needs in mainstream schools. The design had to serve several groups of people, each with different needs.",
  },
  {
    title: "LAT Examination — KVS",
    tier: "selected",
    summary: "Exam coordination screens linking teacher mapping, student details, OMR sheet handling and uploads.",
    tag: "Education operations · Examination workflow",
    question: "Examination coordination interfaces for KVS.",
    img: "",
    context: "The LAT exam mixes offline and digital steps: coordinator spreadsheets, teacher mapping, student details, paper OMR sheets and OMR upload. I designed the screens that connect these steps.",
  },
  {
    title: "Exploring Protopie",
    tier: "playground",
    services: "Prototyping",
    client: "For Learning",
    context: "A dashboard overwhelms people unless it is carefully structured. I started by asking who would use it, what they needed, and which actions it should support.",
    solution: "Key metrics sit at the top. Tabs and collapsible panels hold secondary data, and charts open for more detail. Hover details, simulated live data and drag-and-drop layouts make it feel alive. ProtoPie let me test these interactions before committing to the final design.",
    year: "2024",
    tag: "Product design",
    question: "Full case study on my Framer portfolio.",
    img: "/projects/exploring-protopie.png",
    hideFromHome: true,
  },
  {
    title: "Bugchyo",
    tier: "selected",
    summary: "A brand and shopping experience for Bugchyo, inspired by a traditional Rajasthani bag or box.",
    tag: "Brand identity · E-commerce concept",
    question: "Brand and e-commerce concept inspired by a Rajasthani term.",
    img: "/projects/bugchyo-cover.webp",
    showOnHome: true,
    context: "Bugchyo is a brand concept for a single product, named after the Rajasthani term for a traditional bag or box. The challenge was to turn that cultural root into a modern identity and a shop that makes one hero product feel distinctive, useful and desirable.",
    outcome: "A consistent brand and e-commerce direction for a single product.",
  },
];

// Home shows best + latest only; the full archive lives on /allprojects.
export const HOME_WORK = WORK.filter((p) => p.featured || p.isNew);

function Portfolio() {
  const previewItems: PreviewMap = useMemo(
    () => ({
      thinking: {
        image: "https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=600&auto=format&fit=crop&q=60",
        title: "Product thinking",
        subtitle: "Outcomes, constraints, trade-offs",
      },
      ux: {
        image: "https://images.unsplash.com/photo-1561070791-2526d30994b5?w=600&auto=format&fit=crop&q=60",
        title: "UX",
        subtitle: "Flows, systems, clarity",
      },
      ai: {
        image: "https://images.unsplash.com/photo-1620712943543-bcc4688e7485?w=600&auto=format&fit=crop&q=60",
        title: "AI",
        subtitle: "Prototypes, copilots, experiments",
      },
      code: {
        image: "https://images.unsplash.com/photo-1461749280684-dccba630e2f6?w=600&auto=format&fit=crop&q=60",
        title: "Code",
        subtitle: "Built, not just drawn",
      },
    }),
    []
  );
  useHoverPreview(previewItems);
  useHeroAboutParallax();
  const navigate = useNavigate();

  return (
    <>
    <main className="relative z-10 bg-background border-b border-white/10 shadow-md rounded-b-3xl">

        {/* HERO — painted night scene: clifftop, designer and a word in the sky */}
        <CloudLedgeHero
          eyebrow=""
          word="clarity"
          blurb="I’m Abhinesh — a Product Designer who enjoys figuring out how things work, simplifying the complicated and turning ideas into useful digital products."
          ctaLabel="See my work"
          ctaHref="/allprojects"
          onCtaClick={(e) => {
            e.preventDefault();
            navigate("/allprojects");
          }}
          name="Abhinesh"
          note="UI, UX and Visual Design"
          services={["interfaces", "prototypes", "AI"]}
          height="100svh"
        />

        {/* RING GALLERY — rotating 3D rings with a scroll camera */}
        <RingGallery />

        {/* LAB + CONTACT share one moon canvas, blended per reference */}
        <div className="relative z-20 ml-[calc(50%-50vw)] w-screen overflow-hidden rounded-t-[32px] bg-background shadow-[0_-24px_60px_-12px_rgba(0,0,0,0.35)]">
          <img
            src="/art/contact-moon.webp"
            alt=""
            aria-hidden
            loading="lazy"
            className="absolute bottom-0 left-0 h-auto w-full [mask-image:linear-gradient(to_bottom,transparent,black_35%)]"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "linear-gradient(to bottom, var(--background) 0%, transparent 18%)",
            }}
          />
          <div
            aria-hidden
            className="noise-overlay pointer-events-none absolute inset-0 opacity-40 mix-blend-overlay"
          />
          <div className="relative z-10 px-6 sm:px-8 md:px-[120px]">

          {/* CHAPTER 05 — THE LAB */}
          <Lab />

          {/* Contribution skyline, below the lab. Real GitHub data once synced. */}
          <div data-sticker="commits" className="py-20 md:py-24">
            <GithubContributionSkyline />
          </div>

          {/* CHAPTER 06 — WHAT'S NEXT */}
          <section id="contact" data-sticker="say hi" className="relative -mx-6 snap-start px-6 sm:-mx-8 sm:px-8 md:-mx-[120px] md:px-[120px]">
            <div
              aria-hidden
              className="pointer-events-none absolute -top-40 inset-x-0 bottom-0 bg-gradient-to-r from-black/60 via-black/15 to-transparent [mask-image:linear-gradient(to_bottom,transparent,black_45%)]"
            />

            <p
              aria-hidden
              className="font-hand absolute right-8 top-16 hidden w-36 rotate-3 whitespace-pre-line text-right text-3xl leading-tight text-[#E1E0CC]/70 lg:block"
            >
              {"Onward.\nTogether."}
            </p>

            <div className="relative z-10 w-full py-16 md:py-24">
              <h2 className="font-display max-w-3xl text-[clamp(36px,4vw,56px)] font-bold leading-[1.05] tracking-[-0.02em] text-white">
                What should
                <br />
                we build next?
              </h2>
              <p className="mt-6 max-w-xl text-base leading-relaxed text-neutral-300 md:text-lg">
                I&apos;m looking for difficult problems, ambitious teams and
                opportunities to turn ideas into something real.
              </p>
              <p className="mt-6 text-base font-medium text-white md:text-lg">
                Available for freelance, contract, full-time and short advisory sprints.
              </p>
              <ContactForm />
            </div>
          </section>
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 bottom-0 h-48"
            style={{
              background:
                "linear-gradient(to top, var(--background) 0%, transparent 100%)",
            }}
          />
          </div>
        </div>
    </main>
    </>
  );
}

// A layout effect, so the reset lands in the same commit as the new page, before any view-transition capture.
// force lets it run while Lenis is stopped (during the intro).
function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useLayoutEffect(() => {
    const lenis = getLenis();
    if (lenis) lenis.scrollTo(0, { immediate: true, force: true });
    else window.scrollTo(0, 0);
    // a link like /#lab: once the page has laid out, jump to that section
    if (!hash) return;
    const id = window.setTimeout(() => {
      const el = document.querySelector(hash);
      if (!el) return;
      const l = getLenis();
      if (l) l.scrollTo(el as HTMLElement, { immediate: true, force: true });
      else el.scrollIntoView();
    }, 400);
    return () => window.clearTimeout(id);
  }, [pathname, hash]);
  return null;
}

export default function App() {
  useEffect(() => {
    initLenis();
    return () => destroyLenis();
  }, []);
  return (
    <div className="dark relative w-full bg-background min-h-screen font-sans selection:bg-white/20 overflow-x-clip">
      <HoverPreviewStyles />
      <PlayfulCursor />
      <ScrollToTop />
      <CatLoader />
      <SiteHeader />
      <BackToTop />
      <Routes>
        <Route path="/" element={<Portfolio />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/allprojects" element={<AllProjects />} />
        <Route path="/interaction-ideas" element={<InteractionIdeas />} />
        <Route path="/work/:slug" element={<ProjectDetail />} />
      </Routes>

      {/* Portfolio footer — same cinematic component, portfolio content */}
      <CinematicFooter
        giantText="ABHI"
        heading="Let's build."
        marqueeItems={[
          "Problem First",
          "Prototype Early",
          "Ship Small",
          "Test With Users",
          "Learn Loudly",
        ]}
        primaryPills={[
          { label: "Start a project", href: "mailto:abhinesh.productdesign@gmail.com" },
          { label: "View résumé", href: "/resume.pdf" },
        ]}
        secondaryPills={[
          { label: "Designer", href: "/allprojects" },
          { label: "Thinker", href: "/about#build" },
          { label: "Builder", href: "#lab" },
          { label: "Email", href: "mailto:abhinesh.productdesign@gmail.com" },
          { label: "LinkedIn", href: "https://www.linkedin.com/in/abhibhadoria/" },
        ]}
        brandName="ABHINESH B."
        copyright="© 2026 Abhinesh. All rights reserved."
      />

    </div>
  );
}
