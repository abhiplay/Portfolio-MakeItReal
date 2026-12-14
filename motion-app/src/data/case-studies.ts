import type { WorkItem } from "@/App";
import type { Section, Story } from "@/components/ui/case-study-layout";

/* The case-study stories, by project slug. Every page is drawn by the same
   layout (components/ui/case-study-layout.tsx); a project without an entry here
   gets a story built from its WORK fields by storyFromWork(). Images are clean
   screens and photos only, each shown inside the layout's grey panel. */

const M = "/projects/metadrob/";
const C = "/projects/cbl-cba/";
const G = "/projects/gallery/";
const P = "/projects/";

const STORIES: Record<string, Story> = {
  metadrob: {
    hero: {
      headline: "Shopping should feel like an experience.",
      lead: "I helped design Metadrob, a 3D commerce platform where merchants build virtual stores and shoppers explore them.",
      meta: [
        { label: "Role", value: "Founding Designer" },
        { label: "Scope", value: "End-to-end Product Design" },
        { label: "Platform", value: "Web / 3D Commerce" },
        { label: "Year", value: "2024" },
      ],
    },
    sections: [
      {
        kind: "split",
        label: "Overview",
        heading: "A 3D commerce platform for digital retail.",
        text: "I designed the product from the ground up. That covered both sides: the merchant's store builder and the shopper's virtual store.",
        bullets: [
          "Organise the editor around the most frequent tasks.",
          "Pair controls with the live preview, so each action shows its result.",
          "Use consistent patterns for controls, states and feedback.",
        ],
        image: M + "hero-bag.webp",
        imageAlt: "A product in the Metadrob virtual store",
      },
      {
        kind: "grid",
        label: "The Opportunity",
        heading: "What if an online store felt more like a real store?",
        text: "In a physical store, people explore, discover and experience a brand. Most e-commerce struggles to match that. Metadrob set out to bring it online.",
        cols: 2,
        cards: [
          { title: "Traditional e-commerce", text: "Static browsing, limited discovery and no brand experience.", image: M + "traditional-store.webp" },
          { title: "Virtual retail with Metadrob", text: "Explore in 3D, discover naturally and get a richer brand experience.", image: M + "virtual-store.webp" },
        ],
      },
      {
        kind: "grid",
        label: "The Product Ecosystem",
        heading: "One platform, two experiences.",
        text: "Merchants build and publish. Customers explore and buy.",
        cards: [
          { chip: "Create", title: "Build your virtual store", text: "A no-code 3D editor to design and brand a store.", image: M + "metadrob-studio-hd.webp" },
          { chip: "Publish", title: "Go live and share", text: "Preview, then share by link, QR code or embed.", image: M + "publish-modal-hd.webp" },
          { chip: "Explore", title: "Walk in and shop", text: "Customers walk the store and buy products.", image: M + "virtual-store.webp" },
        ],
      },
      {
        kind: "steps",
        label: "The Design Process",
        heading: "From idea to an immersive store.",
        text: "An iterative, user-centred process. It balanced merchant control, shopper experience and technical feasibility.",
        steps: [
          { title: "Discover", text: "Merchant needs, user goals and market gaps.", image: M + "process-discover.webp" },
          { title: "Define", text: "The core problem, personas and success metrics.", image: M + "process-define.webp" },
          { title: "Design", text: "Flows and immersive UI for building and shopping.", image: M + "process-design.webp" },
          { title: "Build", text: "A modular, no-code 3D store editor.", image: M + "process-build.webp" },
          { title: "Validate", text: "Test with merchants and shoppers, then iterate.", image: M + "process-validate.webp" },
        ],
        chipsLabel: "Key deliverables",
        chips: ["User Flows", "Wireframes", "3D UI & Interactions", "Design System", "Prototype", "Usability Testing"],
      },
      { kind: "media", video: M + "cat-laptop-clean.mp4", poster: M + "process-cat-clean.webp", alt: "Designing the Metadrob store editor" },
      {
        kind: "stats",
        label: "The Impact",
        heading: "Real results, beyond just a store.",
        text: "After launch, new registrations for the Virtual Store Editor rose by 200%.",
        stats: [
          { value: "+200%", label: "New registrations after launch" },
          { value: "No-code", label: "3D store building for merchants" },
        ],
      },
      {
        kind: "grid",
        cards: [
          { title: "Explore in 3D", text: "Browse and buy in 3D." },
          { title: "Discover naturally", text: "Found by exploring, not scrolling." },
          { title: "A richer brand experience", text: "The spatial feel of physical retail, online." },
        ],
      },
      {
        kind: "split",
        label: "Conclusion",
        heading: "Making commerce simple in 3D.",
        text: "The Store Creator turned a complex 3D process into a no-code one. Brands build and launch immersive stores faster.",
        image: M + "metadrob-studio-hd.webp",
        imageAlt: "The Metadrob store editor",
      },
      {
        kind: "grid",
        heading: "The outcome",
        cards: [
          { chip: "No-code · for merchants", title: "Build without code", text: "Merchants design and brand stores with no code." },
          { chip: "+200% · new registrations", title: "More sign-ups", text: "New registrations for the Virtual Store Editor after launch." },
          { chip: "Scalable · design system", title: "Greater flexibility", text: "One system that adapts across brands and stores." },
        ],
      },
      { kind: "quote", label: "Key takeaway", text: "Good product design can make emerging tech like 3D commerce practical for real businesses." },
    ],
  },

  "cbl-cba": {
    hero: {
      headline: "Making assessment a collaborative learning experience.",
      lead: "A platform where teachers create competency-based learning activities, get them reviewed, and improve them.",
      meta: [
        { label: "My role", value: "Product Designer" },
        { label: "Domain", value: "EdTech" },
        { label: "Platform", value: "Web Application" },
        { label: "Client", value: "Sri Aurobindo Society" },
      ],
      links: [{ label: "Open live site", href: "https://cbe.rupantar.in/" }],
    },
    sections: [
      {
        kind: "split",
        label: "The Challenge",
        heading: "Traditional assessment made it hard to focus on real learning.",
        text: "Assessments were content-heavy and fragmented, with no shared review process. Competency-based activities were hard to create and improve at scale.",
        bullets: ["Disjointed workflows", "Limited peer review", "Time-consuming and manual", "Focused on content, not competencies"],
      },
      {
        kind: "grid",
        label: "The Opportunity",
        heading: "Design one platform to create and review competency-based activities.",
        cards: [
          { title: "Bring structure", text: "Lesson plans, project work and assessments in one place." },
          { title: "Enable collaboration", text: "Teachers review and improve each other's work." },
          { title: "Save time", text: "One clear flow from task to approval." },
          { title: "Focus on competencies", text: "Shift from content to competencies." },
        ],
      },
      {
        kind: "grid",
        label: "The Product Ecosystem",
        heading: "A connected platform for collaborative assessment.",
        text: "Teachers, allocators and reviewers share one platform. Each role has a clear job, from task creation to a shared library of approved resources.",
        contain: false,
        cards: [
          {
            title: "Teacher",
            text: "Create, submit and improve activities.",
            image: C + "eco-teacher.webp",
            bullets: ["Work on assigned tasks", "Create lesson plans & project work", "Submit for review", "Revise from feedback", "Reuse approved resources"],
          },
          {
            title: "Reviewer",
            text: "Evaluate, give feedback, approve.",
            image: C + "eco-reviewer.webp",
            bullets: ["Review submissions", "Give structured feedback", "Request changes", "Approve for publishing"],
          },
          {
            title: "Allocator / Admin",
            text: "Assign, track and manage.",
            image: C + "eco-allocator.webp",
            bullets: ["Create and manage tasks", "Assign to teachers", "Track status", "Oversee review & approval", "Manage the public library"],
          },
        ],
      },
      {
        kind: "steps",
        label: "The Workflow",
        heading: "One path from assignment to publication, with feedback built in.",
        steps: [
          { title: "Assign Task", text: "Allocator assigns tasks to teachers." },
          { title: "Create Content", text: "Teacher drafts a lesson plan, project or assessment." },
          { title: "Submit", text: "Teacher uploads it for review." },
          { title: "Review", text: "Reviewer evaluates it and gives feedback." },
          { title: "Rework", text: "Teacher revises if needed and resubmits." },
          { title: "Publish & Share", text: "Approved work goes to a public library for every teacher to use." },
        ],
      },
      {
        kind: "grid",
        label: "The Teacher Experience",
        heading: "A focused workspace for teachers.",
        text: "One simple place to manage tasks, create activities, submit work and act on feedback.",
        cols: 2,
        captions: false,
        cards: [
          { title: "CBL CBA teacher workspace", image: G + "cbl-cba-teacher.png" },
          { title: "CBL CBA rework screen", image: G + "cbl-cba-rework.png" },
          { title: "CBL CBA task administration", image: G + "cbl-cba-admin-tasks.png" },
          { title: "CBL CBA task assignment", image: G + "cbl-cba-assign-task.png" },
        ],
      },
      { kind: "media", image: G + "cbl-cba-screen-3.png", alt: "CBL CBA screen" },
      {
        kind: "grid",
        cards: [
          { title: "See assigned work", text: "All your tasks in one place." },
          { title: "Create with guidance", text: "Structured templates and resources." },
          { title: "Act on feedback", text: "Read comments, revise, resubmit." },
          { title: "Track your progress", text: "In progress, in review or approved." },
        ],
      },
      {
        kind: "split",
        label: "Conclusion",
        heading: "Designing beyond the classroom.",
        text: "Teachers don't just complete a process. They create, get feedback, improve and share. After approval, each piece becomes a shared resource other teachers can find, adapt and use in class.",
        chips: ["One submission", "Shared knowledge", "Better learning experiences"],
        image: C + "conclusion-art.webp",
        imageAlt: "Approved work published to the shared resource library",
      },
    ],
  },

  "mothers-grace": {
    hero: {
      headline: "From paper records to connected care.",
      lead: "A care-management platform where therapists and special educators track progress, coordinate sessions and manage each child's care.",
      meta: [
        { label: "Role", value: "Founding Designer" },
        { label: "Domain", value: "Special Education" },
        { label: "Product", value: "Care Management" },
      ],
    },
    sections: [
      {
        kind: "split",
        label: "The Beginning",
        heading: "Care was happening. The records were the problem.",
        text: "Before Mother's Grace, therapists and special educators tracked every child on paper. The files grew hard to organise, find and share.",
        image: P + "mothers-grace-beginning-photo.webp",
        imageAlt: "Paper files before Mother's Grace",
      },
      {
        kind: "grid",
        cols: 3,
        cards: [
          { title: "Paper records", text: "Assessments, reports and session notes lived in physical files." },
          { title: "Slow retrieval", text: "Finding past information meant digging through folders." },
          { title: "Broken continuity", text: "When a child changed centres, old records were hard to reach, so screening was often repeated." },
          { title: "Manual scheduling", text: "Specialist availability, appointments and session logs meant extra admin work." },
          { title: "Low visibility", text: "Each professional handled one part of a child's journey, so coordination was hard." },
        ],
      },
      {
        kind: "grid",
        label: "The Opportunity",
        heading: "What if every child's journey lived in one connected platform?",
        text: "Not just digitised documents: one platform connecting student information, people and processes across the whole care journey.",
        chips: ["Clinical Psychologist", "COE Admin", "Therapist / Special Educator", "Super Admin", "Case Manager"],
        cols: 3,
        cards: [
          { title: "Central Records", text: "Student details, assessments and reports, all digital." },
          { title: "Connected Workflows", text: "Each team sees only the information and actions it owns." },
          { title: "Simple Scheduling", text: "Easy scheduling, rescheduling and recurring sessions." },
          { title: "Progress Visibility", text: "Goals, session history, attendance and progress, organised." },
          { title: "Continuity of Care", text: "Records stay within reach when staff or centres change." },
        ],
      },
      {
        kind: "split",
        label: "My Role",
        heading: "Building the product from the ground up.",
        text: "As a founding designer, I helped take Mother's Grace from concept to live platform, turning complex on-ground workflows into a scalable, easy-to-use product.",
        image: P + "mothers-grace-role-phone.webp",
        imageAlt: "Mother's Grace on a phone",
      },
      {
        kind: "grid",
        heading: "My contributions",
        cards: [
          { title: "Discovery", text: "Mapped on-ground workflows, user needs and pain points across centres." },
          { title: "UX Architecture", text: "Information architecture, user journeys and role-based flows." },
          { title: "Product Design", text: "Student records, session scheduling and specialist coordination." },
          { title: "Design Systems", text: "Reusable components and patterns for consistency at scale." },
          { title: "Collaboration", text: "Worked with stakeholders and developers from discovery to rollout." },
          { title: "Product Delivery", text: "Helped launch the platform and the ongoing Phase 2 rollout." },
        ],
      },
      {
        kind: "steps",
        steps: [
          { title: "Discover", text: "Users and workflows" },
          { title: "Design", text: "Flows and screens" },
          { title: "Build", text: "With engineering" },
          { title: "Launch", text: "Core platform live" },
          { title: "Evolve", text: "Phase 2 rollout" },
        ],
      },
      {
        kind: "compare",
        label: "The Outcome",
        heading: "A real shift in how care is managed.",
        text: "Paper processes became one connected platform. Therapists and special educators now support each child in a more structured, collaborative way.",
        rows: [
          { title: "Documentation", before: "Physical files", after: "Structured digital records" },
          { title: "Student Information", before: "Disconnected records", after: "Centralised student profiles" },
          { title: "Session Management", before: "Manual coordination", after: "Digital scheduling workflows" },
          { title: "Specialist Coordination", before: "Separate processes", after: "Connected assignment" },
          { title: "Progress Tracking", before: "Paper-based records", after: "Structured progress information" },
          { title: "Operations", before: "Manual tasks", after: "Role-based digital workflows" },
        ],
      },
      { kind: "media", image: P + "mothers-grace-outcome-phone.webp", alt: "Mother's Grace on a laptop" },
      {
        kind: "grid",
        heading: "Where it stands",
        cols: 2,
        cards: [
          { title: "Live platform", text: "In daily use by therapists and special educators across centres." },
          { title: "Phase 2 rollout", text: "Expanding scheduling, coordination and operations." },
        ],
      },
    ],
  },

  auroscholar: {
    hero: {
      headline: "Making student progress easier to understand.",
      lead: "A redesign of AuroScholar's learning app, from sign-up to results.",
      meta: [
        { label: "My role", value: "Product Design · UI/UX" },
        { label: "Platforms", value: "Web · Android" },
        { label: "Domain", value: "Education" },
        { label: "Users", value: "~2M+" },
      ],
      links: [{ label: "Get the app", href: "https://play.google.com/store/apps/details?id=com.auro.application&hl=en_IN" }],
    },
    sections: [
      {
        kind: "split",
        label: "The Redesign",
        heading: "Rethinking how students experience learning.",
        text: "The platform was already in place. My task: rethink how students use it. I modernised the interface, simplified navigation and made learning information clearer.",
        bullets: [
          "Visual Design: a cleaner, friendlier, modern look.",
          "Navigation: simpler access to key features.",
          "Onboarding: a guided registration flow.",
          "Dashboard: clearer hierarchy and visible progress.",
          "Assessment: results and feedback by competency.",
        ],
        image: P + "auroscholar-redesign-phones.webp",
        imageAlt: "The existing and redesigned AuroScholar app",
      },
      {
        kind: "grid",
        label: "Product Thinking",
        heading: "From user problems to meaningful product decisions.",
        text: "I looked past the interface: what was getting in the way of learning, and which decisions would remove it.",
        cards: [
          { chip: "What wasn't working", title: "Role Selection", text: "Unclear entry point for each user type." },
          { chip: "What wasn't working", title: "Student Onboarding", text: "One long, cluttered form. High cognitive load." },
          { chip: "What wasn't working", title: "Dashboard", text: "Key learning activities lacked hierarchy." },
          { chip: "What wasn't working", title: "Assessment Report", text: "Scores were hard to read and act on." },
        ],
      },
      {
        kind: "grid",
        heading: "The opportunity",
        text: "What each fix should achieve.",
        cards: [
          { title: "Guided experience", text: "Get each user started in the right role." },
          { title: "Simpler onboarding", text: "Make registration feel manageable." },
          { title: "Focused dashboard", text: "Put core learning activities first." },
          { title: "Meaningful progress", text: "Make results easy to act on." },
        ],
      },
      {
        kind: "steps",
        heading: "Key design decisions",
        text: "Three decisions that shaped the redesign.",
        image: P + "auroscholar-product-phones.webp",
        imageAlt: "The redesigned onboarding, dashboard and results",
        steps: [
          { title: "Simplified Onboarding", text: "Turned one long form into a guided, step-by-step flow." },
          { title: "Reorganised Dashboard", text: "Built around Learn, Practice, Assess and Progress, so the next step is clear." },
          { title: "Meaningful Performance", text: "Competency-wise results that show strengths and areas to improve." },
        ],
      },
      {
        kind: "split",
        label: "The Design",
        heading: "Built for every screen.",
        text: "Clear hierarchy and simple navigation, adapted to web and Android.",
        image: P + "auroscholar-screen-2.webp",
        imageAlt: "AuroScholar designs on a monitor",
      },
      {
        kind: "grid",
        label: "Design in Detail",
        heading: "The key screens.",
        text: "Four screens, from picking a topic to seeing your rank.",
        cards: [
          { title: "Home", text: "Learning, quizzes, progress and rewards in one place.", image: P + "auroscholar-home.webp" },
          { title: "Select Concepts", text: "Pick concepts, then start topic-wise quizzes.", image: P + "auroscholar-select-concepts.webp" },
          { title: "Assessments", text: "A simple, clear question screen.", image: P + "auroscholar-assessments.webp" },
          { title: "National Ranking", text: "Top learners ranked by nation, state, district and school.", image: P + "auroscholar-national-ranking.webp" },
        ],
      },
      {
        kind: "split",
        label: "Outcome",
        heading: "One experience across web and Android.",
        text: "The web and Android apps now share one consistent design.",
        chips: ["~2M+ users (mentioned)", "Students across India", "Holistic education", "Built for Sri Aurobindo Society"],
        image: P + "auroscholar-dashboard.webp",
        imageAlt: "AuroScholar on a laptop and phone",
      },
    ],
    closing: {
      heading: "Good design starts with people.",
      text: "My approach: turn complex requirements into clear, accessible experiences.",
      image: P + "auroscholar-closing.webp",
      cta: { label: "Get the app", href: "https://play.google.com/store/apps/details?id=com.auro.application&hl=en_IN" },
    },
  },
};

/** Splits copy into its first sentence (used as a heading) and the rest. */
function headAndRest(text: string): { heading: string; text?: string } {
  const [first, ...rest] = text.split(/(?<=[.!?])\s+/);
  return { heading: first, text: rest.length ? rest.join(" ") : undefined };
}

/** A story from a project's WORK fields, for projects without their own entry. */
export function storyFromWork(p: WorkItem): Story {
  const sections: Section[] = [];
  if (p.context) sections.push({ kind: "split", label: "The Context", ...headAndRest(p.context) });
  if (p.role) sections.push({ kind: "split", label: "My Role", ...headAndRest(p.role) });
  if (p.decisions?.length) sections.push({ kind: "steps", label: "Key Decisions", steps: p.decisions.map((d) => ({ title: d })) });
  if (p.solution) sections.push({ kind: "split", label: "The Solution", ...headAndRest(p.solution) });
  if (p.gallery?.length) sections.push({ kind: "grid", cols: 2, captions: false, cards: p.gallery.map((src, i) => ({ title: `${p.title} screen ${i + 1}`, image: src })) });
  if (p.outcome) sections.push({ kind: "split", label: "The Outcome", ...headAndRest(p.outcome) });
  if (p.limitations) sections.push({ kind: "split", label: "Limitations", ...headAndRest(p.limitations) });

  const meta = [
    { label: "Services", value: p.services },
    { label: "Client", value: p.client },
    { label: "Year", value: p.year },
  ].filter((m): m is { label: string; value: string } => !!m.value);

  return {
    hero: {
      headline: p.summary ?? p.question,
      meta,
      links: p.liveLink ? [{ label: "Open live site", href: p.liveLink }] : undefined,
    },
    sections,
  };
}

export function storyFor(slug: string, p: WorkItem): Story {
  return STORIES[slug] ?? storyFromWork(p);
}
