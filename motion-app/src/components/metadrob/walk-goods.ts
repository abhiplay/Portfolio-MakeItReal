import * as THREE from "three";
import { block, place, softBox, type MatKey, type Model } from "./walk-models";

/* Shop fittings: shelves and benches. Metres, standing on y = 0. The goods themselves are in walk-props.ts. */

const leg = (x: number, z: number, h: number, r = 0.022): Model[number] => ({ mat: "wood", geo: new THREE.CylinderGeometry(r * 1.25, r * 0.8, h, 12, 3).translate(x, h / 2, z) });
const cushion = (w: number, h: number, d: number, puff = 0.03, n = 12) =>
  softBox(w, h, d, Math.min(h, d) * 0.42, n, 6, 8, (p) => {
    const k = (1 - (2 * p.x / w) ** 2) * (1 - (2 * p.z / d) ** 2);
    p.y += Math.sign(p.y) * puff * Math.max(0, k);
  });

/** Open wooden shelves against a wall, facing +z. Returns the heights things stand at. */
export function shelves(w: number, rows: number[], d = 0.42): Model {
  const top = rows[rows.length - 1] + 0.75;
  const parts: Model = [];
  for (const x of [-1, 1]) parts.push(...place(block(0.06, top, d, "wood"), x * (w / 2 - 0.03), 0, 0));
  for (const y of [...rows.map((r) => r - 0.05), top - 0.05]) parts.push(...place(block(w - 0.12, 0.05, d, "wood"), 0, y, 0));
  return parts;
}

/** A low bench with a cushion, facing +z. */
export function bench(w: number, fabric: MatKey): Model {
  const parts: Model = [...place(block(w, 0.06, 0.5, "wood"), 0, 0.34, 0), { mat: fabric, geo: cushion(w - 0.06, 0.1, 0.46, 0.01, 16).translate(0, 0.45, 0) }];
  for (const x of [-1, 1]) for (const z of [-1, 1]) parts.push(leg(x * (w / 2 - 0.15), z * 0.18, 0.35));
  return parts;
}
