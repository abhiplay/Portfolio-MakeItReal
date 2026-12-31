import { cameraAt as along, smooth, type Chapter, type Key } from "@/components/metadrob/walk-timeline";
import type { Stretch } from "@/components/metadrob/walk-story";

/* One lesson plan as numbers, for a moment from 0 to 1: it is put together on a teacher's desk, flies to a reviewer,
   comes back once for rework, is approved, and lands in the library. No three.js in here. */

export const CHAPTERS: Chapter[] = [
  { name: "Create", moment: "The teacher", headline: "A teacher builds a lesson plan.", line: "Teachers get a task with a grade, a chapter and a date. They put together a lesson plan, project work or an assessment, and submit it in the same place.", from: 0.07, to: 0.4, at: 0.33, show: [0.1, 0.36] },
  { name: "Review", moment: "The reviewer", headline: "A reviewer helps to make it better.", line: "The reviewer reads it and marks what to change. It goes back to the teacher for rework, comes in again, and is approved when it is ready.", from: 0.4, to: 0.77, at: 0.75, show: [0.44, 0.765] },
  { name: "Share", moment: "The library", headline: "Then every teacher can use it.", line: "Approved work goes to a public library. Teachers find it by grade, subject and chapter, and use it in their own class.", from: 0.77, to: 1.001, at: 0.99, show: [0.86, 1.1] },
];

/** The first two chapters play by themselves. */
export const STRETCHES: Stretch[] = [
  { q: [0, 0.11], p: [0, 0.11] },
  { q: [0.11, 0.3], p: [0.11, 0.34], seconds: 7.5 },
  { q: [0.3, 0.45], p: [0.34, 0.45] },
  { q: [0.45, 0.66], p: [0.45, 0.765], seconds: 13 },
  { q: [0.66, 1], p: [0.765, 1] },
];

/** Where the two stands and the library screen are. The scene and the camera both use them. */
export const TEACHER = { x: -2.1, y: 2.36, z: 1.1 };
export const REVIEWER = { x: 3.5, y: 2.36, z: 0.2 };
export const LIBRARY = { x: 0.95, y: 3.35, z: -3.62 };

// the text is on the left on wide screens and at the top on narrow ones, so each has its own camera
const WIDE: Key[] = [
  { p: 0, pos: [-1.9, 2.5, 5.5], look: [-3.0, 1.98, 1.0] },
  { p: 0.07, pos: [-1.8, 2.55, 5.9], look: [-3.0, 2.0, 1.0] },
  { p: 0.14, pos: [-1.6, 2.7, 6.9], look: [-3.0, 2.15, 1.0] },
  { p: 0.35, pos: [-1.6, 2.65, 6.6], look: [-3.0, 2.15, 1.0] },
  { p: 0.45, pos: [3.9, 2.65, 5.9], look: [2.5, 2.15, 0.1] },
  { p: 0.545, pos: [3.9, 2.65, 5.9], look: [2.5, 2.15, 0.1] },
  { p: 0.6, pos: [-1.5, 2.6, 6.3], look: [-3.0, 2.15, 1.0] },
  { p: 0.655, pos: [-1.5, 2.6, 6.3], look: [-3.0, 2.15, 1.0] },
  { p: 0.71, pos: [3.9, 2.6, 5.7], look: [2.5, 2.15, 0.1] },
  { p: 0.77, pos: [3.9, 2.6, 5.7], look: [2.5, 2.15, 0.1] },
  { p: 0.87, pos: [0.5, 3.2, 7.8], look: [-0.7, 2.85, -2] },
  { p: 1, pos: [0.3, 3.3, 9.9], look: [-1.5, 2.55, -2] },
];
const NARROW: Key[] = [
  { p: 0, pos: [-2.0, 2.9, 6.4], look: [-2.1, 3.1, 1.0] },
  { p: 0.07, pos: [-2.0, 2.9, 6.8], look: [-2.1, 3.1, 1.0] },
  { p: 0.14, pos: [-1.9, 3.0, 7.8], look: [-2.1, 3.2, 1.0] },
  { p: 0.35, pos: [-1.9, 3.0, 7.6], look: [-2.1, 3.2, 1.0] },
  { p: 0.45, pos: [3.5, 3.0, 6.9], look: [3.45, 3.2, 0.1] },
  { p: 0.545, pos: [3.5, 3.0, 6.9], look: [3.45, 3.2, 0.1] },
  { p: 0.6, pos: [-1.9, 3.0, 7.6], look: [-2.1, 3.2, 1.0] },
  { p: 0.655, pos: [-1.9, 3.0, 7.6], look: [-2.1, 3.2, 1.0] },
  { p: 0.71, pos: [3.5, 3.0, 6.9], look: [3.45, 3.2, 0.1] },
  { p: 0.77, pos: [3.5, 3.0, 6.9], look: [3.45, 3.2, 0.1] },
  { p: 0.87, pos: [0.95, 3.4, 8.4], look: [0.95, 4.2, -2] },
  { p: 1, pos: [0.95, 3.3, 8.8], look: [0.95, 4.2, -2] },
];

export function cameraAt(p: number, aspect: number) {
  const n = 1 - smooth(0.8, 1.35, aspect);
  const [a, b] = [along(p, WIDE), along(p, NARROW)];
  const mix = (u: number[], v: number[]) => u.map((x, i) => x + (v[i] - x) * n) as [number, number, number];
  return { pos: mix(a.pos, b.pos), look: mix(a.look, b.look) };
}

/** The four parts of the plan land on the sheet, one after the other. */
export const partAt = (i: number, s: number) => smooth(0.13 + i * 0.042, 0.178 + i * 0.042, s);
export const PARTS_DONE = 0.305;

/** The four flights: fold from a to b, in the air from b to c, open again from c to d. */
export const FLIGHTS = [
  { a: 0.345, b: 0.385, c: 0.432, d: 0.45 },
  { a: 0.535, b: 0.556, c: 0.592, d: 0.608 },
  { a: 0.66, b: 0.678, c: 0.71, d: 0.724 },
  { a: 0.775, b: 0.805, c: 0.862, d: 0.9 },
];
/** The red pen marks, the pencil improves, the stamp comes down. */
export const markAt = (s: number) => smooth(0.462, 0.52, s);
export const fixAt = (s: number) => smooth(0.612, 0.652, s);
export const STAMP = { down: 0.742, up: 0.765 };
/** At the end copies come back to both desks: flying from a to b, open at c. */
export const LANDINGS = [
  { a: 0.9, b: 0.955, c: 0.98 },
  { a: 0.912, b: 0.965, c: 0.988 },
];
/** The library lights up, fills from the middle, and sends copies out. */
export const libraryAt = (s: number) => smooth(0.85, 0.88, s);

/** Opacity of a chapter's text; -1 is the opening. */
export function copyOpacity(i: number, p: number): number {
  if (i < 0) return 1 - smooth(0.03, 0.08, p);
  const [a, b] = CHAPTERS[i].show;
  return smooth(a, a + 0.03, p) * (1 - smooth(b, b + 0.03, p));
}
