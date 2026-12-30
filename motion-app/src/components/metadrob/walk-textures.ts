import * as THREE from "three";
import { SURFACES, paintSurface, type Painted, type SurfaceKey } from "./walk-surfaces";

export interface PbrSet {
  map: THREE.Texture;
  normalMap: THREE.Texture;
  orm: THREE.Texture;
}
export type Surfaces = Record<SurfaceKey, PbrSet>;

function texture({ size, repeat }: Painted, data: Uint8Array<ArrayBuffer>, srgb: boolean) {
  const t = new THREE.DataTexture(data, size, size);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  t.repeat.set(repeat, repeat);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

/** Paints every surface, in a worker. If workers are not available it paints them here, one per frame. */
async function paintAll(size: number): Promise<Map<SurfaceKey, Painted>> {
  const done = new Map<SurfaceKey, Painted>();
  try {
    const worker = new Worker(new URL("./walk-surfaces.worker.ts", import.meta.url), { type: "module" });
    await new Promise<void>((resolve, reject) => {
      worker.onerror = () => reject(new Error("worker"));
      worker.onmessage = (e: MessageEvent<{ key: SurfaceKey; made: Painted }>) => {
        done.set(e.data.key, e.data.made);
        if (done.size === SURFACES.length) resolve();
      };
      worker.postMessage(size);
    }).finally(() => worker.terminate());
  } catch {
    for (const key of SURFACES) {
      if (done.has(key)) continue;
      await new Promise((r) => setTimeout(r, 0));
      done.set(key, paintSurface(key, size));
    }
  }
  return done;
}

export async function makeSurfaces(size: number) {
  const surfaces = {} as Surfaces;
  for (const [key, p] of await paintAll(size)) surfaces[key] = { map: texture(p, p.map, true), normalMap: texture(p, p.normalMap, false), orm: texture(p, p.orm, false) };
  const all = Object.values(surfaces).flatMap((s) => [s.map, s.normalMap, s.orm]);
  return { surfaces, all, dispose: () => all.forEach((t) => t.dispose()) };
}
