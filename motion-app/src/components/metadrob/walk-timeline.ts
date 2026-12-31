/* The walk as numbers: where the camera is, how much of each room is solid and
   which chapter is showing, for a scroll progress from 0 to 1. No three.js in
   here, so the page can use it without loading the 3D code. */

export interface Chapter {
  /** Short name for the rail. */
  name: string;
  /** What is happening to the shop. */
  moment: string;
  headline: string;
  line: string;
  /** Scroll range of the chapter. */
  from: number;
  to: number;
  /** Where the chapter buttons and stills land. */
  at: number;
  /** When its headline fades in and out. */
  show: [number, number];
}

// One room for each part of the product: a showroom is built by drag and drop, published, then explored by customers.
export const CHAPTERS: Chapter[] = [
  { name: "Create", moment: "Build room", headline: "Build a store without code.", line: "Drag products in, drop them where they belong, and pick your colours.", from: 0.06, to: 0.42, at: 0.385, show: [0.085, 0.4] },
  { name: "Publish", moment: "Publish room", headline: "Then open the doors.", line: "Publish in one click. Share the showroom by link, QR code or embed.", from: 0.42, to: 0.68, at: 0.62, show: [0.465, 0.64] },
  { name: "Explore", moment: "Customer room", headline: "Walk in and shop.", line: "Customers walk around, look closely at the products and buy.", from: 0.68, to: 1.001, at: 0.98, show: [0.83, 1.1] },
];

/** The opening headline is gone by this point. */
export const OPENING_END = 0.075;

export type Key = { p: number; pos: [number, number, number]; look: [number, number, number] };

// Always backwards: each room stays in view through the door of the next one.
const KEYS: Key[] = [
  { p: 0, pos: [0.75, 1.66, 2.35], look: [-0.6, 1.42, 0] },
  { p: 0.06, pos: [0.72, 1.68, 2.7], look: [-0.45, 1.42, 0] },
  { p: 0.115, pos: [0.1, 1.85, 6.7], look: [0, 1.35, 0] },
  { p: 0.31, pos: [0, 1.88, 7.0], look: [0, 1.35, 0] },
  { p: 0.39, pos: [0, 1.9, 7.4], look: [0, 1.7, 0] },
  { p: 0.45, pos: [0, 1.9, 12.6], look: [0, 2.4, 3] },
  { p: 0.5, pos: [0.4, 1.9, 17.4], look: [0, 2.95, 8] },
  { p: 0.64, pos: [0.2, 1.95, 18.4], look: [0, 2.95, 8] },
  { p: 0.76, pos: [0, 2.05, 27.5], look: [0, 2.6, 15] },
  { p: 0.88, pos: [0.2, 2.1, 36.5], look: [0, 2.2, 22] },
  { p: 1, pos: [0, 2.15, 38.6], look: [0, 2.0, 24] },
];

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** Monotone cubic through the keys, so the camera never overshoots or turns back between them. */
function curve(keys: Key[], p: number, pick: (k: Key) => number) {
  const n = keys.length;
  let i = 0;
  while (i < n - 2 && p > keys[i + 1].p) i++;
  const slope = (a: number) => (pick(keys[a + 1]) - pick(keys[a])) / (keys[a + 1].p - keys[a].p);
  const tangent = (a: number) => {
    if (a === 0) return slope(0);
    if (a === n - 1) return slope(n - 2) * 0.4;
    const s0 = slope(a - 1);
    const s1 = slope(a);
    return s0 * s1 <= 0 ? 0 : (2 * s0 * s1) / (s0 + s1);
  };
  const h = keys[i + 1].p - keys[i].p;
  const t = clamp((p - keys[i].p) / h);
  const t2 = t * t;
  const t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * pick(keys[i]) + (t3 - 2 * t2 + t) * h * tangent(i) + (3 * t2 - 2 * t3) * pick(keys[i + 1]) + (t3 - t2) * h * tangent(i + 1);
}

export function cameraAt(p: number, keys = KEYS) {
  const at = (key: "pos" | "look") => [0, 1, 2].map((a) => curve(keys, clamp(p), (k) => k[key][a])) as [number, number, number];
  return { pos: at("pos"), look: at("look") };
}

/** Room one: what is dragged in from the tray, one after the other. */
export const DRAGS = 4;
const DRAG_FROM = 0.112;
const DRAG_STEP = 0.048;
/** One drag. `reach` is the hand going to the tray, `carry` the way into the room, `drop` the last bit down and
    `fill` the colour coming in. All 0 to 1, one after the other. */
export function dragAt(i: number, p: number) {
  const t = (p - DRAG_FROM) / DRAG_STEP - i;
  return { reach: smooth(0, 0.27, t), carry: smooth(0.3, 0.8, t), drop: smooth(0.82, 0.93, t), fill: smooth(0.9, 1.25, t) };
}
/** The tray with the products. It is gone when the room is finished, at 0.4. */
export const trayAt = (p: number, story: number) => smooth(0.085, 0.108, p) * (1 - smooth(0.387, 0.398, story));

/** The rest of the showroom follows once the last thing is dropped. */
export const buildAt = (p: number) => clamp((p - 0.298) / 0.045);

/** The hand picks the wall colour, then the walls change. */
export const SWATCH = [0.325, 0.35] as const;
export const paintAt = (p: number) => smooth(0.352, 0.38, p);

/** Room two: the hand goes to Publish and presses it, the doors open, and the ways to share appear. */
export const PRESS = [0.495, 0.525] as const;
export const publishedAt = (p: number) => smooth(0.53, 0.55, p);
export const panelAt = (p: number) => smooth(0.475, 0.495, p) * (1 - smooth(0.64, 0.665, p));
/** The front doors, 0 closed to 1 open. They close behind us on the way out of room one. */
export const doorsAt = (p: number) => 1 - smooth(0.435, 0.47, p) + smooth(0.535, 0.61, p);

/** Room three: the card of the product in front. */
export const cardAt = (p: number) => smooth(0.9, 0.93, p);

/** How far the colour of each room reaches, in metres. At 0 all of it is a pen drawing. */
export function revealAt(room: number, p: number): number {
  if (room === 0) return 1.45 + 17 * smooth(0.305, 0.36, p);
  if (room === 1) return 19 * smooth(0.53, 0.61, p);
  return 27 * smooth(0.68, 0.84, p);
}

/** 1 while the front of the showroom is the picture. */
export const frontAt = (p: number) => smooth(0.44, 0.5, p) * (1 - smooth(0.64, 0.73, p));
/** 1 at the end of the walk, by the product with the card. */
export const endAt = (p: number) => smooth(0.8, 0.94, p);
/** 1 while the tray is in use. */
export const benchAt = (p: number) => smooth(0.08, 0.115, p) * (1 - smooth(0.38, 0.42, p));

export const chapterAt = (p: number) => (p < CHAPTERS[1].from ? 0 : p < CHAPTERS[2].from ? 1 : 2);

/** Opacity of a chapter's headline; -1 is the opening. */
export function copyOpacity(i: number, p: number): number {
  if (i < 0) return 1 - smooth(0.03, OPENING_END, p);
  const [a, b] = CHAPTERS[i].show;
  return smooth(a, a + 0.035, p) * (1 - smooth(b, b + 0.035, p));
}
