import { slugOf } from "@/lib/slug";

/* Cards for the ring gallery: 27, nine on each of three rings (inner first).
   Each project appears once, with its hero or cover, on the inner ring. The rest
   are placeholders for projects still to come: replace one with card(...) to add it.
   A project without an image yet shows a name card until it gets an `img`. */

export interface RingCard {
  title: string;
  line: string;
  /** Image path under /public. Without it the card shows a name card. */
  img?: string;
  /** Where "Open project" goes. Without it the viewer shows no link. */
  href?: string;
}

const card = (title: string, line: string, img?: string): RingCard => ({ title, line, img, href: "/work/" + slugOf(title) });
const placeholder = (n: number): RingCard => ({ title: "Project " + String(n).padStart(2, "0"), line: "A new project goes here." });

/** Card width: a ring's circle divided into this many slots. */
export const RING_SLOTS = 9;
export const RING_COUNTS = [9, 9, 9] as const;
export const CARD_TOTAL = RING_COUNTS.reduce((a, b) => a + b, 0);

const PROJECTS: RingCard[] = [
  card("Metadrob", "Enterprise SaaS · 3D commerce", "/projects/metadrob-cover.webp"),
  card("CBL CBA", "EdTech · Workflow design · Education", "/projects/cbl-cba/hero-devices.webp"),
  card("Auroscholar", "EdTech · Learning platform", "/projects/auroscholar-hero.webp"),
  card("Mother's Grace", "EdTech · Special education · Admin SaaS", "/projects/mothers-grace-plate.webp"),
  card("Exploring Protopie", "Product design", "/projects/exploring-protopie.png"),
  card("FlowAI", "AI product design · Concept/MVP"),
  card("Project Inclusion", "Inclusive education · EdTech"),
  card("LAT Examination — KVS", "Education operations · Examination workflow"),
  card("Bugchyo", "Brand identity · E-commerce concept"),
];

export const RING_CARDS: RingCard[] = Array.from({ length: CARD_TOTAL }, (_, i) => PROJECTS[i] ?? placeholder(i + 1));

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
