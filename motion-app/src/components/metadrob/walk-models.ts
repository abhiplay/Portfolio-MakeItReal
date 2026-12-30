import * as THREE from "three";
import { mergeGeometries, mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";

/* The building blocks of the Metadrob shop, modelled in code: walls, arches, doors
   and plinths. Fittings are in walk-goods.ts and the goods in walk-props.ts. Every shape has an even grid of faces,
   because the same geometry is also drawn as the wireframe. Units are metres. */

export type MatKey = "stone" | "plaster" | "floor" | "clay" | LeatherKey | "metal" | ClothKey | "leaf" | "wood" | "rubber" | "shade" | "glow";
export type LeatherKey = "leather" | "leatherCream" | "leatherOlive" | "leatherEspresso" | "leatherClay";
export type ClothKey = "cloth" | "clothSage" | "clothRust" | "clothCream";
/** How something gets to its place while the shop is set up: it comes from this far away, x, y and z, at this
    moment between 0 and 1. A moment of 1 means it was there from the start. */
export type Arrive = [number, number, number, number];
export type Part = { geo: THREE.BufferGeometry; mat: MatKey; arrive?: Arrive };
export type Model = Part[];

export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** Same attributes on every geometry, so they can be merged. Texture coordinates are in metres, laid on
    each triangle from the side it faces, so every surface shows its texture at the right scale. With
    `grain`, the texture runs along the longest side of the part, the way wood is cut. */
function clean(g: THREE.BufferGeometry, grain = false) {
  const out = g.index ? g.toNonIndexed() : g.clone();
  for (const name of Object.keys(out.attributes)) if (!["position", "normal"].includes(name)) out.deleteAttribute(name);
  const p = out.attributes.position;
  const uv = new Float32Array(p.count * 2);
  const [a, b, c] = [V(0, 0, 0), V(0, 0, 0), V(0, 0, 0)];
  out.computeBoundingBox();
  const size = out.boundingBox!.getSize(V(0, 0, 0));
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i);
    b.fromBufferAttribute(p, i + 1).sub(a);
    c.fromBufferAttribute(p, i + 2).sub(a);
    b.cross(c);
    const [ax, ay, az] = [Math.abs(b.x), Math.abs(b.y), Math.abs(b.z)];
    for (let k = i; k < i + 3; k++) {
      const top = ay > ax && ay > az;
      uv[k * 2] = !top && ax > az ? p.getZ(k) : p.getX(k);
      uv[k * 2 + 1] = top ? p.getZ(k) : p.getY(k);
      const across = !top && ax > az ? size.z : size.x;
      if (grain && across > (top ? size.z : size.y)) [uv[k * 2], uv[k * 2 + 1]] = [uv[k * 2 + 1], uv[k * 2]];
    }
  }
  out.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return out;
}

/** Gives a shape its way in, for the shaders in walk-materials.ts. */
export function setArrive(g: THREE.BufferGeometry, arrive: Arrive = [0, 0, 0, 1]) {
  const n = g.attributes.position.count;
  const data = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) data.set(arrive, i * 4);
  return g.setAttribute("arrive", new THREE.BufferAttribute(data, 4));
}

export const arriving = (model: Model, arrive: Arrive): Model => model.map((p) => ({ ...p, arrive }));

export function place(model: Model, x: number, y: number, z: number, ry = 0, s = 1): Model {
  const m = new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), V(s, s, s));
  return model.map((p) => ({ ...p, geo: p.geo.clone().applyMatrix4(m) }));
}

export function mergeByMaterial(parts: Part[]): Map<MatKey, THREE.BufferGeometry> {
  const groups = new Map<MatKey, THREE.BufferGeometry[]>();
  for (const p of parts) groups.set(p.mat, [...(groups.get(p.mat) ?? []), setArrive(clean(p.geo, p.mat === "wood"), p.arrive)]);
  const out = new Map<MatKey, THREE.BufferGeometry>();
  for (const [k, list] of groups) out.set(k, mergeGeometries(list)!);
  return out;
}

/** A box with rounded edges and an even grid, welded so it can be bent smoothly. */
export function softBox(w: number, h: number, d: number, r: number, nx: number, ny: number, nz: number, bend?: (p: THREE.Vector3) => void) {
  let g: THREE.BufferGeometry = new THREE.BoxGeometry(w, h, d, nx, ny, nz);
  const pos = g.attributes.position as THREE.BufferAttribute;
  const p = new THREE.Vector3();
  const inner = new THREE.Vector3();
  const half = V(w / 2 - r, h / 2 - r, d / 2 - r);
  for (let i = 0; i < pos.count; i++) {
    p.fromBufferAttribute(pos, i);
    inner.set(THREE.MathUtils.clamp(p.x, -half.x, half.x), THREE.MathUtils.clamp(p.y, -half.y, half.y), THREE.MathUtils.clamp(p.z, -half.z, half.z));
    p.sub(inner);
    if (p.lengthSq() > 0) p.setLength(r);
    p.add(inner);
    bend?.(p);
    pos.setXYZ(i, p.x, p.y, p.z);
  }
  g.deleteAttribute("uv");
  g.deleteAttribute("normal");
  g = mergeVertices(g, 1e-4);
  g.computeVertexNormals();
  return g;
}

/** A square stone block with softened edges, standing on y = 0. */
export const block = (w: number, h: number, d: number, mat: MatKey = "stone"): Model => {
  const n = (v: number) => Math.min(48, Math.max(3, Math.round(v * 6)));
  return [{ mat, geo: softBox(w, h, d, 0.018, n(w), n(h), n(d)).translate(0, h / 2, 0) }];
};

/** A round stone plinth, standing on y = 0, with a light strip hidden under its lip. */
export function drum(r: number, h: number, strip = true): Model {
  const e = 0.02;
  const pts: THREE.Vector2[] = [new THREE.Vector2(0.001, h)];
  for (let i = 1; i <= 6; i++) pts.push(new THREE.Vector2(((r - e) * i) / 6, h));
  pts.push(new THREE.Vector2(r, h - e));
  const rows = Math.max(2, Math.round(h * 7));
  for (let i = 1; i <= rows; i++) pts.push(new THREE.Vector2(r, h - e - ((h - e - 0.05) * i) / rows));
  pts.push(new THREE.Vector2(r - 0.07, 0.05), new THREE.Vector2(r - 0.07, 0));
  const g = new THREE.LatheGeometry(pts.reverse(), 56);
  const parts: Model = [{ mat: "stone", geo: g }];
  if (strip) parts.push({ mat: "glow", geo: new THREE.TorusGeometry(r - 0.055, 0.012, 6, 96).rotateX(Math.PI / 2).translate(0, 0.03, 0) });
  return parts;
}

/** A flat wall in the x-y plane with a round-topped opening, its moulding and its inside faces. */
export function archWall(width: number, height: number, open: number, spring: number, depth: number): Model {
  const r = open / 2;
  const parts: Model = [];
  // Wall face as rings of quads from the opening's edge out to the wall's edge, so the wireframe follows the arch.
  const edge: THREE.Vector2[] = [];
  const cols = 14;
  for (let i = 0; i <= cols; i++) edge.push(new THREE.Vector2(-r, (spring * i) / cols));
  for (let i = 1; i < 36; i++) edge.push(new THREE.Vector2(-Math.cos((i / 36) * Math.PI) * r, spring + Math.sin((i / 36) * Math.PI) * r));
  for (let i = cols; i >= 0; i--) edge.push(new THREE.Vector2(r, (spring * i) / cols));
  const outer = edge.map((e) => {
    if (e.y <= spring && Math.abs(e.x) === r) return new THREE.Vector2(Math.sign(e.x) * (width / 2), e.y);
    const dx = e.x;
    const dy = e.y - spring;
    const k = Math.min(Math.abs(dx) > 1e-6 ? width / 2 / Math.abs(dx) : Infinity, dy > 1e-6 ? (height - spring) / dy : Infinity);
    return new THREE.Vector2(dx * k, spring + dy * k);
  });
  // the point nearest each top corner moves onto it, so the wall has square corners
  for (const sx of [-1, 1]) {
    const corner = new THREE.Vector2((sx * width) / 2, height);
    outer.reduce((best, o) => (o.distanceTo(corner) < best.distanceTo(corner) ? o : best)).copy(corner);
  }
  const strip = (rows: number, at: (i: number, t: number) => THREE.Vector3) => {
    const pos: number[] = [];
    const idx: number[] = [];
    for (let j = 0; j <= rows; j++) for (let i = 0; i < edge.length; i++) pos.push(...at(i, j / rows).toArray());
    const n = edge.length;
    for (let j = 0; j < rows; j++) for (let i = 0; i < n - 1; i++) {
      const a = j * n + i;
      idx.push(a, a + 1, a + n, a + 1, a + n + 1, a + n);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  };
  const face = (z: number, flip: boolean) => {
    const g = strip(12, (i, t) => V(THREE.MathUtils.lerp(edge[i].x, outer[i].x, t), THREE.MathUtils.lerp(edge[i].y, outer[i].y, t), z));
    if (flip) g.index!.array.reverse();
    g.computeVertexNormals();
    return g;
  };
  parts.push({ mat: "plaster", geo: face(depth / 2, true) }, { mat: "plaster", geo: face(-depth / 2, false) });
  parts.push({ mat: "stone", geo: strip(6, (i, t) => V(edge[i].x, edge[i].y, (t - 0.5) * depth)) });
  // moulding: three stepped bands around the opening, on both faces
  const path = new THREE.CatmullRomCurve3(edge.map((e) => V(e.x, e.y, 0)), false, "catmullrom", 0.1);
  for (const side of [1, -1]) {
    [[0.05, 0.045], [0.19, 0.03], [0.3, 0.055]].forEach(([off, rad]) => {
      const s = 1 + off / r;
      const g = new THREE.TubeGeometry(path, 76, rad, 6).scale(s, 1 + off / (spring + r), 1).translate(0, 0, side * (depth / 2 + 0.01));
      parts.push({ mat: "stone", geo: g });
    });
  }
  return parts;
}

/** A fluted column with a square base and cap, standing on y = 0. */
export function column(h: number, r = 0.32): Model {
  const g = new THREE.CylinderGeometry(r * 0.88, r, h - 0.5, 80, 14, true);
  const pos = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const a = Math.atan2(pos.getZ(i), pos.getX(i));
    const k = 1 - 0.05 * Math.pow(Math.abs(Math.cos(a * 10)), 0.6);
    pos.setX(i, pos.getX(i) * k);
    pos.setZ(i, pos.getZ(i) * k);
  }
  g.computeVertexNormals();
  g.translate(0, h / 2, 0);
  const ring = (y: number, rr: number, t: number) => new THREE.TorusGeometry(rr, t, 8, 48).rotateX(Math.PI / 2).translate(0, y, 0);
  return [
    { mat: "stone", geo: g },
    { mat: "stone", geo: ring(0.25, r * 1.02, 0.05) },
    { mat: "stone", geo: ring(h - 0.27, r * 0.92, 0.045) },
    ...block(r * 2.7, 0.2, r * 2.7),
    ...place(block(r * 2.6, 0.2, r * 2.6), 0, h - 0.2, 0),
  ];
}

/** A half-circle rib that springs from two columns. */
export const rib = (r: number, y: number, t: number): Model => [{ mat: "wood", geo: new THREE.TorusGeometry(r, t, 10, 72, Math.PI).translate(0, y, 0) }];

/** One half of a pair of arched wooden doors, for an opening of 2r wide. The hinge is at x = 0 and it reaches
    towards `s`: 1 is right, -1 is left. */
export function doorLeaf(s: number, r: number, spring: number): Model {
  const w = r - 0.012;
  const top = (x: number) => spring + Math.sqrt(Math.max(0, r * r - (r - x) ** 2)) - 0.02;
  const slab = (x0: number, x1: number, y0: number, drop: number, depth: number) => {
    const shape = new THREE.Shape().moveTo(s * x0, y0).lineTo(s * x1, y0);
    for (let i = 0; i <= 20; i++) {
      const x = x1 + ((x0 - x1) * i) / 20;
      shape.lineTo(s * x, Math.max(y0 + 0.01, top(x) - drop));
    }
    return new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false }).translate(0, 0, -depth / 2);
  };
  const parts: Model = [{ mat: "wood", geo: slab(0.01, w, 0.02, 0, 0.07) }];
  // raised panels, two low and two that follow the arch
  const mid = w / 2;
  for (const [a, b] of [[0.16, mid - 0.07], [mid + 0.07, w - 0.16]]) {
    parts.push({ mat: "wood", geo: slab(a, b, 1.32, 0.2, 0.2) });
    parts.push(...place(block(b - a, 0.9, 0.2, "wood"), (s * (a + b)) / 2, 0.2, 0));
  }
  parts.push({ mat: "metal", geo: new THREE.CylinderGeometry(0.02, 0.02, 0.7, 12, 1).translate(s * (w - 0.08), 1.25, 0.16) });
  for (const y of [0.95, 1.55]) parts.push({ mat: "metal", geo: new THREE.CylinderGeometry(0.014, 0.014, 0.14, 8, 1).rotateX(Math.PI / 2).translate(s * (w - 0.08), y, 0.09) });
  return parts;
}

export const plane = (w: number, h: number, step: number, mat: MatKey): Part => {
  const geo = new THREE.PlaneGeometry(w, h, Math.round(w / step), Math.round(h / step));
  return { mat, geo };
};

/** A number for every corner, the same for corners at the same place. */
export function weld(geo: THREE.BufferGeometry, precision = 1e4): Int32Array {
  const p = geo.attributes.position;
  const ids = new Int32Array(p.count);
  const spots = new Int32Array(p.count * 3);
  let size = 16;
  while (size < p.count * 2) size *= 2;
  const table = new Int32Array(size).fill(-1);
  let n = 0;
  for (let i = 0; i < p.count; i++) {
    const x = Math.round(p.getX(i) * precision);
    const y = Math.round(p.getY(i) * precision);
    const z = Math.round(p.getZ(i) * precision);
    let h = (Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)) >>> 0;
    h = (h ^ (h >>> 15)) & (size - 1);
    while (table[h] >= 0 && (spots[table[h] * 3] !== x || spots[table[h] * 3 + 1] !== y || spots[table[h] * 3 + 2] !== z)) h = (h + 1) & (size - 1);
    if (table[h] < 0) {
      table[h] = n;
      spots.set([x, y, z], n++ * 3);
    }
    ids[i] = table[h];
  }
  return ids;
}

/** The edges where a surface turns by more than `angle` degrees or ends, as pairs of points. Gives what three's
    EdgesGeometry gives, several times faster. */
export function creases(geo: THREE.BufferGeometry, angle: number): THREE.BufferGeometry {
  const p = geo.attributes.position;
  const index = geo.index;
  const count = index ? index.count : p.count;
  const id = weld(geo);
  const most = Math.cos((angle * Math.PI) / 180);
  const normals = new Float32Array(count);
  // an edge seen once waits here for the triangle on its other side
  const open = new Map<number, number>();
  const ends: number[] = [];
  const out: number[] = [];
  const draw = (a: number, b: number) => out.push(p.getX(a), p.getY(a), p.getZ(a), p.getX(b), p.getY(b), p.getZ(b));
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  for (let t = 0; t < count; t += 3) {
    const v = [0, 1, 2].map((k) => (index ? index.getX(t + k) : t + k));
    if (id[v[0]] === id[v[1]] || id[v[1]] === id[v[2]] || id[v[2]] === id[v[0]]) continue;
    a.fromBufferAttribute(p, v[0]);
    b.fromBufferAttribute(p, v[1]).sub(a);
    c.fromBufferAttribute(p, v[2]).sub(a);
    b.cross(c).normalize().toArray(normals, t);
    for (let k = 0; k < 3; k++) {
      const from = v[k];
      const to = v[(k + 1) % 3];
      const back = id[to] * p.count + id[from];
      const mate = open.get(back);
      if (mate !== undefined && ends[mate] >= 0) {
        const o = ends[mate + 2];
        if (normals[t] * normals[o] + normals[t + 1] * normals[o + 1] + normals[t + 2] * normals[o + 2] <= most) draw(from, to);
        ends[mate] = -1;
        continue;
      }
      const key = id[from] * p.count + id[to];
      if (open.has(key)) continue;
      open.set(key, ends.length);
      ends.push(from, to, t);
    }
  }
  for (let e = 0; e < ends.length; e += 3) if (ends[e] >= 0) draw(ends[e], ends[e + 1]);
  return new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(out, 3));
}

/** The pen drawing of a room: only the edges where a surface turns or ends, and a grid on the floor.
    `outlines` are the goods, already as pairs of points. */
export function linesOf(parts: Part[], outlines: { geo: THREE.BufferGeometry; arrive?: Arrive }[]) {
  const pos: number[] = [];
  const weight: number[] = [];
  const arrive: number[] = [];
  const add = (g: THREE.BufferGeometry, w: number, way: Arrive = [0, 0, 0, 1]) => {
    const p = g.attributes.position;
    for (let k = 0; k < p.count; k++) {
      pos.push(p.getX(k), p.getY(k), p.getZ(k));
      weight.push(w);
      arrive.push(...way);
    }
  };
  for (const part of parts) {
    if (part.mat === "glow") continue;
    if (part.mat === "floor") {
      part.geo.computeBoundingBox();
      const { min, max } = part.geo.boundingBox!;
      const line = (...v: number[]) => {
        pos.push(...v);
        weight.push(0.72, 0.72);
        arrive.push(0, 0, 0, 1, 0, 0, 0, 1);
      };
      // one metre apart, in short pieces so each fades with its own distance
      for (let x = Math.ceil(min.x); x <= max.x; x++) for (let z = min.z; z < max.z; z++) line(x, 0, z, x, 0, Math.min(z + 1, max.z));
      for (let z = Math.ceil(min.z); z <= max.z; z++) line(min.x, 0, z, max.x, 0, z);
      continue;
    }
    add(creases(part.geo, 24), 1, part.arrive);
  }
  outlines.forEach((o) => add(o.geo, 0.9, o.arrive));
  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute("weight", new THREE.Float32BufferAttribute(weight, 1));
  out.setAttribute("arrive", new THREE.Float32BufferAttribute(arrive, 4));
  return out;
}
