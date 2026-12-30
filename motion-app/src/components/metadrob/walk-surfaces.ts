/* The surfaces of the shops, painted in code so there is nothing to download. No three.js in here: this runs
   in a worker, so the page stays smooth meanwhile (walk-textures.ts turns the result into textures). Each surface
   starts as a height map. The normal map is its slope, the ambient occlusion is
   how far a point sits below its surroundings, and colour and roughness follow
   from the same height, so all four maps agree with each other. */

export interface Painted {
  size: number;
  /** How often the tile repeats per metre. */
  repeat: number;
  map: Uint8Array<ArrayBuffer>;
  normalMap: Uint8Array<ArrayBuffer>;
  /** Occlusion in red, roughness in green, the layout three.js reads. */
  orm: Uint8Array<ArrayBuffer>;
}
export type SurfaceKey = "leather" | "stone" | "plaster" | "tiles" | "boards" | "wood" | "cloth";

type Field = Float32Array;

function rng(seed: number) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

/** Tiling value noise, `cells` across. */
function noise(n: number, cells: number, seed: number): Field {
  const rnd = rng(seed);
  const g = Float32Array.from({ length: cells * cells }, rnd);
  const out = new Float32Array(n * n);
  for (let y = 0; y < n; y++) {
    const fy = (y / n) * cells;
    const y0 = Math.floor(fy);
    const ty = fy - y0;
    const sy = ty * ty * (3 - 2 * ty);
    const r0 = (y0 % cells) * cells;
    const r1 = ((y0 + 1) % cells) * cells;
    for (let x = 0; x < n; x++) {
      const fx = (x / n) * cells;
      const x0 = Math.floor(fx);
      const tx = fx - x0;
      const sx = tx * tx * (3 - 2 * tx);
      const c0 = x0 % cells;
      const c1 = (x0 + 1) % cells;
      out[y * n + x] = (g[r0 + c0] * (1 - sx) + g[r0 + c1] * sx) * (1 - sy) + (g[r1 + c0] * (1 - sx) + g[r1 + c1] * sx) * sy;
    }
  }
  return out;
}

/** Tiling cell pattern: distance to the nearest edge between cells, 0 in the creases. */
function cells(n: number, count: number, seed: number): Field {
  const rnd = rng(seed);
  const px = Float32Array.from({ length: count * count }, rnd);
  const py = Float32Array.from({ length: count * count }, rnd);
  const out = new Float32Array(n * n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const fx = (x / n) * count;
    const fy = (y / n) * count;
    const cx = Math.floor(fx);
    const cy = Math.floor(fy);
    let a = 9;
    let b = 9;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const k = ((cy + j + count) % count) * count + ((cx + i + count) % count);
      const d = Math.hypot(cx + i + px[k] - fx, cy + j + py[k] - fy);
      if (d < a) {
        b = a;
        a = d;
      } else if (d < b) b = d;
    }
    out[y * n + x] = Math.min(1, (b - a) * 2.2);
  }
  return out;
}

function blur(src: Field, n: number, r: number): Field {
  const pass = (a: Field, step: number, line: number) => {
    const o = new Float32Array(a.length);
    for (let l = 0; l < n; l++) {
      let sum = 0;
      const at = (i: number) => a[l * line + (((i % n) + n) % n) * step];
      for (let i = -r; i <= r; i++) sum += at(i);
      for (let i = 0; i < n; i++) {
        o[l * line + i * step] = sum / (2 * r + 1);
        sum += at(i + r + 1) - at(i - r);
      }
    }
    return o;
  };
  return pass(pass(src, 1, n), n, 1);
}

function paint(n: number, pixel: (i: number, out: number[]) => void) {
  const data = new Uint8Array(n * n * 4);
  const px = [0, 0, 0];
  for (let i = 0; i < n * n; i++) {
    pixel(i, px);
    for (let c = 0; c < 3; c++) data[i * 4 + c] = Math.max(0, Math.min(255, px[c] * 255));
    data[i * 4 + 3] = 255;
  }
  return data;
}

interface Recipe {
  /** Size of one tile in metres. */
  size: number;
  /** Depth of the relief in metres, used for true slopes. */
  depth: number;
  height: Field;
  /** Brightness of the colour map, 0 to 1. It multiplies the material's colour. */
  tone: (i: number, h: number, ao: number) => number;
  /** Colour of the surface itself. It multiplies the tone, and the material's colour on top. */
  tint: (i: number, h: number, ao: number) => Rgb;
  rough: (i: number, h: number, ao: number) => number;
}

type Rgb = [number, number, number];
const blend = (a: Rgb, b: Rgb, t: number): Rgb => {
  const k = Math.max(0, Math.min(1, t));
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
};

function build(n: number, r: Recipe): Painted {
  const h = r.height;
  const wide = blur(h, n, Math.max(2, Math.round(n / 64)));
  const ao = h.map((v, i) => Math.max(0, Math.min(1, 1 - Math.max(0, wide[i] - v) * 2.6)));
  const slope = r.depth / ((2 * r.size) / n);
  return {
    size: n,
    repeat: 1 / r.size,
    map: paint(n, (i, o) => {
      const v = r.tone(i, h[i], ao[i]);
      const c = r.tint(i, h[i], ao[i]);
      o[0] = v * c[0];
      o[1] = v * c[1];
      o[2] = v * c[2];
    }),
    normalMap: paint(n, (i, o) => {
      const x = i % n;
      const y = (i - x) / n;
      const dx = (h[y * n + ((x + 1) % n)] - h[y * n + ((x + n - 1) % n)]) * slope;
      const dy = (h[((y + 1) % n) * n + x] - h[((y + n - 1) % n) * n + x]) * slope;
      const l = 1 / Math.hypot(dx, dy, 1);
      o[0] = -dx * l * 0.5 + 0.5;
      o[1] = -dy * l * 0.5 + 0.5;
      o[2] = l * 0.5 + 0.5;
    }),
    orm: paint(n, (i, o) => {
      o[0] = ao[i];
      o[1] = r.rough(i, h[i], ao[i]);
      o[2] = 0;
    }),
  };
}

const mix = (n: number, ...layers: [Field, number][]) => {
  const o = new Float32Array(n * n);
  for (const [f, w] of layers) for (let i = 0; i < o.length; i++) o[i] += f[i] * w;
  return o;
};

/** Wood grain: fine fibres stretched along y, over wavy growth rings. */
function oak(n: number, seed: number) {
  const f = noise(n, 128, seed);
  const bend = noise(n, 3, seed + 1);
  const grain = new Float32Array(n * n);
  const ring = new Float32Array(n * n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = y * n + x;
    const row = (o: number) => ((Math.floor(y / 24) + o) % Math.floor(n / 24)) * n;
    const k = (y % 24) / 24;
    ring[i] = 0.5 + 0.5 * Math.sin((x / n) * Math.PI * 2 * 7 + bend[i] * 9);
    grain[i] = (f[row(0) + x] * (1 - k) + f[row(1) + x] * k) * 0.7 + ring[i] * 0.3;
  }
  return { grain, ring };
}

const RECIPES: Record<SurfaceKey, (n: number) => Recipe> = {
  // pebbled full-grain leather: cells with worn tops and darker creases
  leather: (n) => {
    const c = cells(n, 34, 11);
    const wear = noise(n, 5, 7);
    const h = mix(n, [c.map((v) => Math.pow(v, 0.55)), 0.75], [noise(n, 9, 3), 0.2], [noise(n, 120, 5), 0.05]);
    return { size: 0.24, depth: 0.0011, height: h, tone: (_i, v, a) => 0.66 + 0.32 * v * a, tint: (i, v) => blend([0.86, 0.72, 0.66], [1, 1, 1], 0.62 + 0.25 * v + 0.2 * wear[i]), rough: (_i, v) => 0.62 - 0.2 * v };
  },
  // honed travertine: soft bands with scattered open pores
  stone: (n) => {
    const warp = noise(n, 5, 31);
    const fine = noise(n, 90, 33);
    const pore = noise(n, 46, 35);
    const band = new Float32Array(n * n);
    for (let i = 0; i < band.length; i++) band[i] = 0.5 + 0.5 * Math.sin((Math.floor(i / n) / n) * Math.PI * 2 * 9 + warp[i] * 2.6);
    const h = new Float32Array(n * n);
    for (let i = 0; i < h.length; i++) h[i] = 0.8 + 0.06 * fine[i] + 0.05 * band[i] - 0.4 * Math.max(0, pore[i] - 0.84) * 5 * band[i];
    return { size: 1.3, depth: 0.006, height: h, tone: (i, _v, a) => (0.84 + 0.05 * band[i] + 0.09 * fine[i]) * (0.45 + 0.55 * a), tint: (i) => blend([1, 0.96, 0.9], [0.92, 0.76, 0.6], band[i] * 0.5 * (0.4 + warp[i])), rough: (i, _v, a) => 0.62 + 0.14 * fine[i] + 0.2 * (1 - a) };
  },
  // trowelled plaster
  plaster: (n) => {
    const big = noise(n, 4, 41);
    const mid = noise(n, 13, 43);
    const grain = noise(n, 90, 49);
    const h = mix(n, [big, 0.45], [mid, 0.35], [noise(n, 60, 45), 0.12], [noise(n, 170, 47), 0.08]);
    return { size: 2.4, depth: 0.007, height: h, tone: (i) => 0.93 + 0.03 * big[i] + 0.02 * mid[i] + 0.02 * grain[i], tint: (i) => blend([0.97, 0.94, 0.9], [1, 1, 0.98], big[i] * 0.6 + mid[i] * 0.4), rough: (i) => 0.78 + 0.16 * mid[i] };
  },
  // honed limestone tiles, two by two, each a slightly different shade, with soft fossils and fine joints
  tiles: (n) => {
    const cloud = noise(n, 6, 55);
    const fine = noise(n, 60, 57);
    const fleck = noise(n, 38, 59);
    const joint = new Float32Array(n * n);
    const shade = new Float32Array(n * n);
    for (let i = 0; i < joint.length; i++) {
      const x = (i % n) / n;
      const y = Math.floor(i / n) / n;
      const e = (v: number) => Math.min((v * 2) % 1, 1 - ((v * 2) % 1));
      joint[i] = Math.min(1, Math.min(e(x), e(y)) * 110);
      shade[i] = [0.3, 0.9, 0.65, 0.1][Math.floor(x * 2) + 2 * Math.floor(y * 2)];
    }
    const h = joint.map((j, i) => j * 0.9 + cloud[i] * 0.04 + fine[i] * 0.03);
    return { size: 2, depth: 0.003, height: h, tone: (i) => (0.8 + 0.07 * cloud[i] + 0.07 * fine[i] + 0.05 * shade[i]) * (0.62 + 0.38 * joint[i]), tint: (i) => blend([0.93, 0.83, 0.7], [1, 0.95, 0.86], 0.35 * cloud[i] + 0.4 * shade[i] + (fleck[i] > 0.76 ? 0.5 : 0)), rough: (i) => 0.4 + 0.16 * cloud[i] + 0.4 * (1 - joint[i]) };
  },
  // oak floorboards: eight across, staggered ends, each board cut from different wood
  boards: (n) => {
    const { grain, ring } = oak(n, 71);
    const gap = new Float32Array(n * n);
    const shade = new Float32Array(n * n);
    const rnd = rng(77);
    const tone = Float32Array.from({ length: 16 }, rnd);
    for (let i = 0; i < gap.length; i++) {
      const x = ((i % n) / n) * 8;
      const b = Math.floor(x);
      const y = (Math.floor(i / n) / n + b * 0.37) % 1;
      gap[i] = Math.min(1, Math.min(x % 1, 1 - (x % 1)) * 26, Math.min(y, 1 - y) * 200);
      shade[i] = tone[b];
    }
    const h = gap.map((v, i) => v * 0.85 + grain[i] * 0.12);
    return { size: 1.5, depth: 0.0025, height: h, tone: (i) => (0.74 + 0.12 * shade[i] + 0.1 * grain[i]) * (0.45 + 0.55 * gap[i]), tint: (i) => blend([0.86, 0.7, 0.52], [1, 0.89, 0.73], 0.35 * shade[i] + 0.45 * grain[i] + 0.3 * ring[i]), rough: (i) => 0.46 + 0.16 * (1 - grain[i]) + 0.3 * (1 - gap[i]) };
  },
  // planed oak, grain running up the texture
  wood: (n) => {
    const { grain, ring } = oak(n, 81);
    return { size: 0.9, depth: 0.0012, height: grain, tone: (i) => 0.9 + 0.09 * grain[i], tint: (i) => blend([0.9, 0.78, 0.64], [1, 0.93, 0.82], 0.7 * grain[i] + 0.3 * ring[i]), rough: (i) => 0.5 + 0.18 * (1 - grain[i]) };
  },
  // a plain weave
  cloth: (n) => {
    const h = new Float32Array(n * n);
    const slub = noise(n, 24, 61);
    const k = 40;
    for (let i = 0; i < h.length; i++) {
      const x = ((i % n) / n) * k;
      const y = (Math.floor(i / n) / n) * k;
      const over = (Math.floor(x) + Math.floor(y)) % 2 === 0;
      const warp = Math.sin((x % 1) * Math.PI);
      const weft = Math.sin((y % 1) * Math.PI);
      h[i] = (over ? warp : weft) * 0.8 + slub[i] * 0.2;
    }
    return { size: 0.09, depth: 0.0007, height: h, tone: (i, v) => 0.66 + 0.24 * v + 0.1 * slub[i], tint: (i, v) => blend([0.86, 0.8, 0.74], [1, 1, 1], v + 0.3 * slub[i]), rough: () => 0.88 };
  },
};

export const SURFACES = Object.keys(RECIPES) as SurfaceKey[];
export const paintSurface = (key: SurfaceKey, size: number): Painted => build(size, RECIPES[key](size));
