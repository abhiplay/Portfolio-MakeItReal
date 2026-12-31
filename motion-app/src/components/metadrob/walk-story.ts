/* Scrolling moves the camera between the rooms. The story (what is built, published, coloured in) only goes forward:
   rooms one and two play by themselves on arrival, once, and stay finished when the visitor walks back.
   At the opening the finished shop stays as it is. The next scroll down resets it, and it is built again. */

/** Seconds the camera waits by the bag while the reset dissolves. */
const HOLD = 0.45;

/** `q` is how far the page has been scrolled along the walk, `p` the moment in walk-timeline.ts. Both 0 to 1. */
export type Stretch = { q: [number, number]; p: [number, number]; seconds?: number };
const STRETCHES: Stretch[] = [
  { q: [0, 0.11], p: [0, 0.112] },
  { q: [0.11, 0.3], p: [0.112, 0.4], seconds: 11.6 },
  { q: [0.3, 0.48], p: [0.4, 0.49] },
  { q: [0.48, 0.66], p: [0.49, 0.62], seconds: 5.5 },
  { q: [0.66, 1], p: [0.62, 1] },
];

const along = (v: number, a: [number, number], b: [number, number]) => b[0] + ((v - a[0]) / (a[1] - a[0])) * (b[1] - b[0]);

/** Where to scroll to for a moment. For one that plays by itself: just after its start. */
export function scrollFor(p: number, stretches = STRETCHES): number {
  const s = stretches.find((x) => p <= x.p[1]) ?? stretches[stretches.length - 1];
  return s.seconds ? s.q[0] + (s.q[1] - s.q[0]) * 0.3 : along(p, s.p, s.q);
}

/** The picture for one moment: `p` is where the camera is, `story` how far things have come. */
export interface Moment {
  p: number;
  story: number;
  /** The story was just set back. Hide the change with a dissolve. */
  cut: boolean;
  /** The visitor is on the way back: nothing is drawn over the shop. */
  back: boolean;
}

export function createStory(q: number, stretches = STRETCHES) {
  const stretchAt = (v: number) => Math.max(0, stretches.findIndex((s) => v <= s.q[1]));
  let at = stretchAt(q);
  // for each room that plays by itself: where the way on starts, which is where the visitor was when it finished
  let from = stretches.map((s) => s.q[1]);
  let story = stretches[at].seconds ? stretches[at].p[0] : 0;
  // what is left of a jump, so skipping a room is quick but never a cut
  let slack = 0;
  let last = -1;
  // the room that was asked for again, and plays from its start on arrival
  let again = -1;
  // the furthest point since the last turn, to tell the way back from a small wobble
  let turn = q;
  let back = false;
  // where a chapter button is taking us
  let aim = -1;
  // back at the bag, with the shop still finished: where the page was then
  let rested = -1;
  let hold = 0;

  const plays = (i: number) => !!stretches[i].seconds;
  const finished = (i: number) => plays(i) && story >= stretches[i].p[1];
  const goal = () => {
    const s = stretches[at];
    if (!plays(at)) return along(q, [at ? from[at - 1] : 0, s.q[1]], s.p);
    if (!finished(at)) return Math.max(s.p[0], story);
    const next = stretches[at + 1];
    return q <= from[at] ? along(q, [s.q[0], from[at]], s.p) : along(q, [from[at], next.q[1]], next.p);
  };
  const resetTo = (p: number) => {
    story = p;
    from = stretches.map((s, i) => (finished(i) ? from[i] : s.q[1]));
    slack = 0;
  };
  story = Math.max(story, goal());

  return {
    scroll(to: number) {
      const before = goal();
      q = Math.min(1, Math.max(0, to));
      if (back ? q < turn : q > turn) turn = q;
      else if (Math.abs(q - turn) > 0.003) {
        back = !back;
        turn = q;
      }
      const next = stretchAt(q);
      // finished rooms simply follow the scroll, one that is not finished makes a jump
      const jump = next !== at && stretches.some((_, i) => plays(i) && !finished(i) && i >= Math.min(at, next) && i <= Math.max(at, next));
      at = next;
      // a room that is well behind us gets its full length back, for an even walk through it
      from = from.map((v, i) => (at > i + 1 ? stretches[i].q[1] : v));
      if (jump || Math.abs(goal() - before) > 0.03) slack += before - goal();
    },
    /** Asks for a chapter. If it has played already, it plays again on arrival. */
    restart(p: number) {
      aim = scrollFor(p, stretches);
      const i = stretchAt(aim);
      again = plays(i) && (finished(i) || (i === at && story > stretches[i].p[0])) ? i : -1;
    },
    /** The visitor scrolls by hand again. */
    release() {
      again = -1;
      aim = -1;
    },
    /** Moves on by `dt` seconds. */
    step(dt: number): Moment {
      slack = Math.abs(slack) < 0.0005 ? 0 : slack * Math.exp(-dt / 0.32);
      let cut = false;
      if (aim >= 0 && Math.abs(q - aim) < 0.004) {
        aim = -1;
        back = false;
        turn = q;
      }
      if (at === again && Math.abs(q - scrollFor(stretches[at].p[1], stretches)) < 0.004) {
        again = -1;
        cut = true;
        resetTo(stretches[at].p[0]);
      }
      stretches.forEach(({ q: [start], p: [a, b], seconds }, i) => {
        if (!seconds || finished(i)) return;
        if (i === at && Math.abs(slack) < 0.004) {
          story = Math.min(b, Math.max(a, story) + (dt / seconds) * (b - a));
          if (finished(i)) from[i] = Math.max(q, start + 0.002);
        } else if (i > at && story > a + 0.01) {
          // left halfway, on the way back: it finishes quickly instead of standing half done
          story = Math.min(b, story + (dt / 1.2) * (b - a));
        }
      });
      let p = goal() + slack;
      if (rested >= 0 && q > rested + 0.0008) {
        // the first scroll down from the bag: set everything back, with the camera still until that has dissolved
        cut = true;
        resetTo(last);
        rested = -1;
        again = -1;
        hold = HOLD;
      } else if (story > 0.05 && !hold && p < 0.012 && Math.abs(p - last) < 0.0001) rested = rested < 0 ? q : Math.min(rested, q);
      if (hold) {
        hold = Math.max(0, hold - dt);
        p = last;
        slack = p - goal();
      }
      last = p;
      story = Math.max(story, p);
      return { p, story, cut, back };
    },
    now: (): Moment => ({ p: goal() + slack, story, cut: false, back }),
    /** The room has played and nothing moves until the visitor scrolls. */
    waiting: () => finished(at) && !slack && q > from[at] - 0.015 && q <= from[at] + 0.002,
  };
}
