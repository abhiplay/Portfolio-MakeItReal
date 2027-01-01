/* When the site is updated, the files an open page has yet to ask for are gone. The page then reloads itself,
   once for each update, so the visitor gets the new version instead of a blank page. */

const KEY = "reloaded-for";
const mainScript = (doc: Document) => doc.querySelector<HTMLScriptElement>('script[type="module"][src]')?.getAttribute("src") ?? null;

export function reloadWhenUpdated() {
  const mine = mainScript(document);
  window.addEventListener("vite:preloadError", async () => {
    try {
      // only an update is worth a reload: a lost connection would end on the browser's error page
      const res = await fetch("/", { cache: "no-store" });
      if (!res.ok) return;
      const now = mainScript(new DOMParser().parseFromString(await res.text(), "text/html"));
      if (!now || now === mine || sessionStorage.getItem(KEY) === now) return;
      sessionStorage.setItem(KEY, now);
      window.location.reload();
    } catch {
      /* offline, or no storage: leave the page as it is */
    }
  });
}
