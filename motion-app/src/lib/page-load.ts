/* What the page on screen is still waiting for, so the cat loader knows when a page is slow.
   A 3D scene holds the page until it is ready; pictures and fonts are looked up as they are. */

const holds = new Set<symbol>();

/** Says "not ready yet". Call what it returns once ready, or when leaving; calling it again does nothing. */
export function holdPage(): () => void {
  const id = Symbol("hold");
  holds.add(id);
  return () => void holds.delete(id);
}

const onScreen = (img: HTMLImageElement) => {
  // a picture that has not arrived may have no height yet, so only one that is not shown at all is left out
  if (!img.getClientRects().length) return false;
  const r = img.getBoundingClientRect();
  return r.bottom > 0 && r.right > 0 && r.top < window.innerHeight && r.left < window.innerWidth;
};

/** How many things on the first screen are still on their way. A picture that failed counts as done. */
export function stillLoading(): number {
  const pictures = [...document.querySelectorAll<HTMLImageElement>("main img")].filter((img) => !img.complete && onScreen(img)).length;
  return holds.size + pictures + (document.fonts?.status === "loading" ? 1 : 0);
}
