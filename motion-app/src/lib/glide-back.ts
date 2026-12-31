import { getLenis } from "./lenis";

/* For the scroll stories: scrolling up inside the track goes straight back to its first picture. */

/** This much scrolling up, in pixels, takes the visitor all the way back. */
const BACK_AFTER = 180;

/** Scrolling down stops the way back. `onHand` is called whenever the visitor scrolls by hand. Returns the clean-up. */
export function watchBack(track: HTMLElement, onHand: () => void) {
  let up = 0;
  let gliding = false;
  let finger = 0;
  let lifted = 0;
  const inside = () => {
    const { top, bottom } = track.getBoundingClientRect();
    return top < -8 && bottom >= window.innerHeight - 8;
  };
  const glideBack = () => {
    const lenis = getLenis();
    const top = track.getBoundingClientRect().top + window.scrollY;
    const far = (window.scrollY - top) / (track.offsetHeight - window.innerHeight);
    up = 0;
    if (!lenis) return;
    gliding = true;
    lenis.scrollTo(top, { duration: 1.3 + 2.4 * far, easing: (t) => (1 - Math.cos(Math.PI * t)) / 2, onComplete: () => (gliding = false) });
  };
  const onWheel = (e: WheelEvent) => {
    if (e.ctrlKey) return;
    if (gliding && e.deltaY <= 0) {
      // already on the way: more scrolling up must not interrupt it
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    gliding = false;
    onHand();
    up = e.deltaY < 0 && inside() ? up - e.deltaY * (e.deltaMode === 1 ? 33 : 1) : 0;
    if (up < BACK_AFTER) return;
    e.preventDefault();
    e.stopPropagation();
    glideBack();
  };
  const onTouchStart = (e: TouchEvent) => {
    clearTimeout(lifted);
    gliding = false;
    up = 0;
    finger = e.touches[0].clientY;
  };
  const onTouchMove = (e: TouchEvent) => {
    onHand();
    const y = e.touches[0].clientY;
    up = y >= finger ? up + y - finger : 0;
    finger = y;
  };
  const onTouchEnd = () => {
    if (up <= BACK_AFTER / 2 || !inside()) return;
    // Lenis stops its own movement on the same event, so start after it
    clearTimeout(lifted);
    lifted = window.setTimeout(glideBack, 40);
  };
  window.addEventListener("wheel", onWheel, { passive: false, capture: true });
  window.addEventListener("touchstart", onTouchStart, { passive: true });
  window.addEventListener("touchmove", onTouchMove, { passive: true });
  window.addEventListener("touchend", onTouchEnd, { passive: true });
  return () => {
    clearTimeout(lifted);
    window.removeEventListener("wheel", onWheel, { capture: true });
    window.removeEventListener("touchstart", onTouchStart);
    window.removeEventListener("touchmove", onTouchMove);
    window.removeEventListener("touchend", onTouchEnd);
  };
}
