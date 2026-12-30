/* Scrolling moves the camera between the rooms. The story (what is built, published, coloured in) only goes forward:
   rooms one and two play by themselves on arrival, once, and stay finished when the visitor walks back.
   Back at the opening, with only the bag in view, everything is reset and can be built again. */

/** `q` is how far the page has been scrolled along the walk, `p` the moment in walk-timeline.ts. Both 0 to 1. */
type Stretch = { q: [number, number]; p: [number, number]; seconds?: number };
const STRETCHES: Stretch[] = [
  { q: [0, 0.11], p: [0, 0.112] },
  { q: [0.11, 0.3], p: [0.112, 0.4], seconds: 11.6 },
  { q: [0.3, 0.48], p: [0.4, 0.49] },
  { q: [0.48, 0.66], p: [0.49, 0.62], seconds: 5.5 },
  { q: [0.66, 1], p: [0.62, 1] },
];

const stretchAt = (q: number) => Math.max(0, STRETCHES.findIndex((s) => q <= s.q[1]));
const along = (v: number, a: [number, number], b: [number, number]) => b[0] + ((v - a[0]) / (a[1] - a[0])) * (b[1] - b[0]);

/** Where to scroll to for a moment. For one that plays by itself: just after its start. */
export function scrollFor(p: number): number {
  const s = STRETCHES.find((x) => p <= x.p[1]) ?? STRETCHES[STRETCHES.length - 1];
  return s.seconds ? s.q[0] + (s.q[1] - s.q[0]) * 0.3 : along(p, s.p, s.q);
}

/** The picture for one moment: `p` is where the camera is, `story` how far things have come. */
export interface Moment {
  p: number;
  story: number;
  /** The story was just set back. Hide the change with a dissolve. */
  cut: boolean;
}

export function createStory(q: number) {
  let at = stretchAt(q);
  // for each room that plays by itself: where the way on starts, which is where the visitor was when it finished
  let from = STRETCHES.map((s) => s.q[1]);
  let story = STRETCHES[at].seconds ? STRETCHES[at].p[0] : 0;
  // what is left of a jump, so skipping a room is quick but never a cut
  let slack = 0;
  let last = -1;
  // the room that was asked for again, and plays from its start on arrival
  let again = -1;

  const plays = (i: number) => !!STRETCHES[i].seconds;
  const finished = (i: number) => plays(i) && story >= STRETCHES[i].p[1];
  const goal = () => {
    const s = STRETCHES[at];
    if (!plays(at)) return along(q, [at ? from[at - 1] : 0, s.q[1]], s.p);
    if (!finished(at)) return Math.max(s.p[0], story);
    const next = STRETCHES[at + 1];
    return q <= from[at] ? along(q, [s.q[0], from[at]], s.p) : along(q, [from[at], next.q[1]], next.p);
  };
  const resetTo = (p: number) => {
    story = p;
    from = STRETCHES.map((s, i) => (finished(i) ? from[i] : s.q[1]));
    slack = 0;
  };
  story = Math.max(story, goal());

  return {
    scroll(to: number) {
      const before = goal();
      q = Math.min(1, Math.max(0, to));
      const next = stretchAt(q);
      // finished rooms simply follow the scroll, one that is not finished makes a jump
      const jump = next !== at && STRETCHES.some((_, i) => plays(i) && !finished(i) && i >= Math.min(at, next) && i <= Math.max(at, next));
      at = next;
      // a room that is well behind us gets its full length back, for an even walk through it
      from = from.map((v, i) => (at > i + 1 ? STRETCHES[i].q[1] : v));
      if (jump || Math.abs(goal() - before) > 0.03) slack += before - goal();
    },
    /** Asks for a chapter. If it has played already, it plays again on arrival. */
    restart(p: number) {
      const i = stretchAt(scrollFor(p));
      again = plays(i) && (finished(i) || (i === at && story > STRETCHES[i].p[0])) ? i : -1;
    },
    /** The visitor scrolls by hand again. */
    release() {
      again = -1;
    },
    /** Moves on by `dt` seconds. */
    step(dt: number): Moment {
      slack = Math.abs(slack) < 0.0005 ? 0 : slack * Math.exp(-dt / 0.32);
      let cut = false;
      if (at === again && Math.abs(q - scrollFor(STRETCHES[at].p[1])) < 0.004) {
        again = -1;
        cut = true;
        resetTo(STRETCHES[at].p[0]);
      }
      STRETCHES.forEach(({ q: [start], p: [a, b], seconds }, i) => {
        if (!seconds || finished(i)) return;
        if (i === at && Math.abs(slack) < 0.004) {
          story = Math.min(b, Math.max(a, story) + (dt / seconds) * (b - a));
          if (finished(i)) from[i] = Math.max(q, start + 0.002);
        } else if (i > at && story > a + 0.01) {
          // left halfway, on the way back: it finishes quickly instead of standing half done
          story = Math.min(b, story + (dt / 1.2) * (b - a));
        }
      });
      const p = goal() + slack;
      // once the camera rests on the bag, so the bag itself does not move in the dissolve
      const still = Math.abs(p - last) < 0.0001;
      last = p;
      if (p < 0.012 && still && story > 0.05) {
        cut = true;
        resetTo(p);
      }
      story = Math.max(story, p);
      return { p, story, cut };
    },
    now: (): Moment => ({ p: goal() + slack, story, cut: false }),
    /** The room has played and nothing moves until the visitor scrolls. */
    waiting: () => finished(at) && !slack && q > from[at] - 0.015 && q <= from[at] + 0.002,
  };
}
