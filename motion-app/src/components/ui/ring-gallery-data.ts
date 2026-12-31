import { slugOf } from "@/lib/slug";

/* Cards for the ring gallery: 27, nine on each of three rings (inner first).
   Each project appears once, with its hero or cover, on the inner ring. The outer
   rings hold personal notes and "Up next" slots: replace any of them with card(...)
   to add a project. A card without an image shows a name card. */

export interface RingCard {
  title: string;
  line: string;
  /** Image path under /public. Without it the card shows a name card. */
  img?: string;
  /** Keep the top of the image when the card crops it. */
  imgTop?: boolean;
  /** Where "Open project" goes. Without it the viewer shows no link. */
  href?: string;
  /** Small print at the bottom of a name card. */
  note?: string;
  /** A longer sentence for the viewer, for cards that are not projects. */
  about?: string;
}

const card = (title: string, line: string, img?: string): RingCard => ({ title, line, img, href: "/work/" + slugOf(title) });
// a personal note: a little about me and how I work
const note = (title: string, line: string, about: string): RingCard => ({ title, line, about, note: "A note from Abhinesh" });
// a slot for a project still being written up
const upNext = (): RingCard => ({
  title: "Up next",
  line: "A new case study is on its way.",
  about: "I am writing up another project for this ring. Check back soon, or ask me about it.",
  note: "Case study coming soon",
});

/** The avatar at the centre of the rings (also preloaded by the loading screen). */
export const MODEL_URL = "/models/designer.glb";

/** Card width: a ring's circle divided into this many slots. */
export const RING_SLOTS = 9;
export const RING_COUNTS = [9, 9, 9] as const;
export const CARD_TOTAL = RING_COUNTS.reduce((a, b) => a + b, 0);

const PROJECTS: RingCard[] = [
  card("Metadrob", "Enterprise SaaS · 3D commerce", "/projects/metadrob-cover.webp"),
  card("CBL CBA", "EdTech · Workflow design · Education", "/projects/cbl-cba/cover.webp"),
  card("Auroscholar", "EdTech · Learning platform", "/projects/auroscholar-hero.webp"),
  { ...card("Mother's Grace", "EdTech · Special education · Admin SaaS", "/projects/mothers-grace-cover.webp"), imgTop: true },
  card("Exploring Protopie", "Product design", "/projects/exploring-protopie.png"),
  card("FlowAI", "AI product design · Concept/MVP"),
  card("Project Inclusion", "Inclusive education · EdTech"),
  card("LAT Examination — KVS", "Education operations · Examination workflow"),
  // opens the live site instead of the case study
  { ...card("Bugchyo", "Brand identity · E-commerce concept", "/projects/bugchyo-cover.webp"), href: "https://bugchyo.vercel.app/" },
  { ...card("Car Configurator", "3D product configurator · Prototype", "/projects/car-configurator-cover.webp"), href: "https://carconfigurator-woad.vercel.app/" },
];

const NOTES: RingCard[] = [
  note("Seven years in", "EdTech · SaaS · 3D commerce", "Seven years of product design, from school dashboards and exam workflows to virtual stores in 3D."),
  note("2M learners", "Small details, at scale", "Some of my work reaches about 2 million users, so a single confusing button is never a small thing."),
  note("Sketch first", "Messy paper before neat pixels", "Every project starts on paper. Rough boxes and arrows, long before anything looks good."),
  note("Prototype early", "Often in code, often with AI", "I build working prototypes early, sometimes in code and with AI, so we argue about something real."),
  note("Watch, then fix", "Users show where they hesitate", "I put work in front of real people and watch where they slow down. That pause is where the design work is."),
  note("Close to engineers", "What ships is what we designed", "I sit close to the engineers through the build, so nothing gets lost between the design file and the product."),
  note("The messy middle", "My favourite part", "Not the blank page, not the launch: the tangled middle where the real problem finally shows itself."),
  upNext(),
  note("Clarity first", "Simplify the complicated", "My job is mostly taking something complicated and making it feel obvious."),
  note("How things work", "Curious by default", "I like knowing how things work under the hood. It makes for better questions and better designs."),
  note("Useful, not loud", "Products people come back to", "I would rather make something quietly useful than something that only looks good in a screenshot."),
  upNext(),
  note("Measure, learn", "Launch is the start", "Shipping is the middle of the story. Then we measure, learn and make it better."),
  note("Side quests", "Motion, 3D and experiments", "Outside client work I play with motion, 3D and small interaction ideas. This site is one of them."),
  note("One designer", "Sketch to shipped product", "Research, UX, UI and visual design in one pair of hands, so ideas do not get lost in handoffs."),
  upNext(),
  note("Say hello", "Your project could sit here", "Got a messy problem? I would love to hear about it. Scroll down and say hello."),
];

export const RING_CARDS: RingCard[] = [...PROJECTS, ...NOTES].slice(0, CARD_TOTAL);

/* Placeholder palette: deep navy through blue to a little orange, so the cards
   sit with the rest of the site. Returns two CSS colours for a diagonal gradient. */
export function placeholderColors(i: number): [string, string] {
  const sets: [string, string][] = [
    ["#2E4DE8", "#0b1230"],
    ["#1b2a6b", "#0a0f24"],
    ["#FF4B16", "#3a1208"],
    ["#3a5bff", "#101a4a"],
    ["#6b3fd6", "#150f33"],
    ["#0f8f9e", "#06202a"],
  ];
  return sets[i % sets.length];
}
