/* Shared downloads: the loader fetches heavy files once, with byte progress, and
   the parts of the site that use them read the same promise instead of fetching
   again. A failed download resolves to null, and the user falls back to its own fetch. */

const cache = new Map<string, Promise<ArrayBuffer | null>>();

/** Download a file once. onProgress gets 0..1 while it streams (when the size is known). */
export function fetchOnce(url: string, onProgress?: (f: number) => void): Promise<ArrayBuffer | null> {
  const hit = cache.get(url);
  if (hit) return hit;
  const p = (async () => {
    try {
      const res = await fetch(url);
      if (!res.ok) return null;
      const total = Number(res.headers.get("content-length")) || 0;
      if (!res.body || !total || !onProgress) return await res.arrayBuffer();
      // collect chunks: with compression the header counts compressed bytes, so cap progress at 1
      const reader = res.body.getReader();
      const chunks: Uint8Array[] = [];
      let got = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
        got += value.length;
        onProgress(Math.min(0.99, got / total));
      }
      const out = new Uint8Array(got);
      let at = 0;
      for (const c of chunks) {
        out.set(c, at);
        at += c.length;
      }
      onProgress(1);
      return out.buffer;
    } catch {
      return null;
    }
  })();
  cache.set(url, p);
  // a failure is not kept, so a later caller can try again
  p.then((b) => b === null && cache.delete(url));
  return p;
}

/** The download already started for this url, if any. */
export const pendingDownload = (url: string) => cache.get(url) ?? null;
