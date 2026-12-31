import { cameraAt as along, smooth, type Chapter, type Key } from "@/components/metadrob/walk-timeline";
import type { Stretch } from "@/components/metadrob/walk-story";

/* The paper room as numbers, for a moment from 0 to 1: files pile up, fly off and become the app, and leave a calm
   room behind. No three.js in here, so the page can use it without loading the 3D code. */

export const CHAPTERS: Chapter[] = [
  { name: "Paper", moment: "Before", headline: "Every child's records were on paper.", line: "Therapists and special educators kept assessments, reports and session notes in physical files. Finding anything meant digging through folders, and when a child changed centres, screening was often repeated.", from: 0.07, to: 0.42, at: 0.34, show: [0.1, 0.38] },
  { name: "Connect", moment: "The change", headline: "One platform replaces the files.", line: "Mother's Grace brings student records, session scheduling and progress together. Each team sees only the information and actions it owns.", from: 0.42, to: 0.76, at: 0.72, show: [0.44, 0.75] },
  { name: "Care", moment: "Now", headline: "Now each child's care stays connected.", line: "Therapists and special educators use it every day to coordinate sessions and track progress. Records stay within reach when staff or centres change.", from: 0.76, to: 1.001, at: 0.99, show: [0.86, 1.1] },
];

/** The first two chapters play by themselves. */
export const STRETCHES: Stretch[] = [
  { q: [0, 0.12], p: [0, 0.12] },
  { q: [0.12, 0.3], p: [0.12, 0.36], seconds: 6.5 },
  { q: [0.3, 0.44], p: [0.36, 0.46] },
  { q: [0.44, 0.67], p: [0.46, 0.74], seconds: 10 },
  { q: [0.67, 1], p: [0.74, 1] },
];

// the text is on the left on wide screens and at the top on narrow ones, so each has its own camera
const WIDE: Key[] = [
  { p: 0, pos: [-1.0, 1.5, 3.55], look: [-2.05, 1.12, 0.5] },
  { p: 0.07, pos: [-0.9, 1.6, 4.1], look: [-1.9, 1.15, 0.4] },
  { p: 0.15, pos: [-0.5, 2.2, 7.6], look: [-0.75, 1.55, 0] },
  { p: 0.36, pos: [-0.2, 2.3, 8.4], look: [-0.65, 1.75, 0] },
  { p: 0.46, pos: [-0.2, 2.25, 8.6], look: [-0.6, 1.9, 0] },
  { p: 0.74, pos: [0.1, 2.2, 8.2], look: [-0.55, 1.9, 0] },
  { p: 1, pos: [0.3, 2.05, 7.5], look: [-0.55, 1.75, 0] },
];
const NARROW: Key[] = [
  { p: 0, pos: [-1.1, 1.7, 4.3], look: [-1.5, 1.75, 0.5] },
  { p: 0.07, pos: [-1.0, 1.8, 4.9], look: [-1.4, 1.75, 0.4] },
  { p: 0.15, pos: [0.1, 2.5, 8.0], look: [0.1, 2.35, 0] },
  { p: 0.36, pos: [0.4, 2.6, 8.4], look: [0.5, 2.6, 0] },
  { p: 0.46, pos: [0.45, 2.7, 9.4], look: [0.5, 2.95, 0] },
  { p: 0.74, pos: [0.45, 2.65, 9.4], look: [0.46, 2.95, 0] },
  { p: 1, pos: [0.45, 2.5, 9.2], look: [0.46, 2.9, 0] },
];

export function cameraAt(p: number, aspect: number) {
  const n = 1 - smooth(0.8, 1.35, aspect);
  const [a, b] = [along(p, WIDE), along(p, NARROW)];
  const mix = (u: number[], v: number[]) => u.map((x, i) => x + (v[i] - x) * n) as [number, number, number];
  return { pos: mix(a.pos, b.pos), look: mix(a.look, b.look) };
}

/** When the screen the papers fly to is there, and when all of them have become the app. */
export const panelAt = (s: number) => smooth(0.47, 0.53, s);
export const appAt = (s: number) => smooth(0.722, 0.738, s);
/** From dusty to sunny. */
export const warmAt = (s: number) => smooth(0.56, 0.8, s);
/** Things that make the room a place for children, one after the other. */
export const toyAt = (i: number, s: number) => smooth(0.7 + i * 0.022, 0.75 + i * 0.022, s);

export const chapterAt = (p: number) => (p < CHAPTERS[1].from ? 0 : p < CHAPTERS[2].from ? 1 : 2);

/** Opacity of a chapter's headline; -1 is the opening. */
export function copyOpacity(i: number, p: number): number {
  if (i < 0) return 1 - smooth(0.03, 0.08, p);
  const [a, b] = CHAPTERS[i].show;
  return smooth(a, a + 0.03, p) * (1 - smooth(b, b + 0.03, p));
}
