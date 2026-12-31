import * as THREE from "three";
import { smooth } from "@/components/metadrob/walk-timeline";

/* The lesson plan: what is written on it at each step, and the sheet itself, which folds into a paper plane along
   its real creases. All creases run through the middle of the top edge, so folding is only a matter of turning. */

export const SHEET = { w: 1.5, h: 2.1 };
/** The four parts of the page, from the top down, as shares of its height. */
export const PARTS: [number, number][] = [[0.03, 0.225], [0.235, 0.405], [0.415, 0.735], [0.745, 0.97]];
export type Page = "empty" | "draft" | "marked" | "better" | "approved";

const [W, H] = [1024, 1434];
const INK = "#2F2547";
const FONT = `"Hanken Grotesk", "Segoe UI", system-ui, sans-serif`;

/** Draws the page as it looks at one step. */
export function drawPage(page: Page, scale = 1): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = W * scale;
  c.height = H * scale;
  const g = c.getContext("2d")!;
  g.scale(scale, scale);
  g.fillStyle = "#FFFFFF";
  g.fillRect(0, 0, W, H);
  g.lineJoin = g.lineCap = "round";
  const text = (s: string, x: number, y: number, size: number, weight = 500, colour = INK) => {
    g.fillStyle = colour;
    g.font = `${weight} ${size}px ${FONT}`;
    g.fillText(s, x, y);
  };
  const box = (x: number, y: number, w: number, h: number, r: number, colour: string) => {
    g.fillStyle = colour;
    g.beginPath();
    g.roundRect(x, y, w, h, r);
    g.fill();
  };
  const top = (i: number) => PARTS[i][0] * H;
  const tall = (i: number) => (PARTS[i][1] - PARTS[i][0]) * H;

  if (page === "empty") {
    g.setLineDash([16, 14]);
    g.lineWidth = 4;
    g.strokeStyle = "#CFC6DC";
    PARTS.forEach((_, i) => {
      g.beginPath();
      g.roundRect(46, top(i) + 6, W - 92, tall(i) - 12, 24);
      g.stroke();
    });
    return c;
  }

  // title
  box(40, top(0), W - 80, tall(0), 28, "#6A5A8F");
  box(76, top(0) + 38, 216, 56, 28, "#E3C88C");
  text("Lesson plan", 104, top(0) + 77, 32, 600);
  text("Grade 9", 324, top(0) + 78, 34, 500, "#E6DFF0");
  text("Triangles", 74, top(0) + 212, 116, 600, "#FFFFFF");
  // competency
  box(40, top(1), W - 80, tall(1), 28, "#EFEBF4");
  text("Competency", 76, top(1) + 66, 38, 600, "#6A5A8F");
  text("Sort triangles by their sides", 76, top(1) + 132, 48);
  text("and angles.", 76, top(1) + 192, 48);
  // activity
  box(40, top(2), W - 80, tall(2), 28, "#F6EEDD");
  text("Activity", 76, top(2) + 66, 38, 600, "#8A5A33");
  const tri = (pts: [number, number][], colour: string) => {
    g.fillStyle = colour;
    g.beginPath();
    pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.closePath();
    g.fill();
  };
  const base = top(2) + 312;
  tri([[92, base], [312, base], [202, base - 190]], "#CB8F72");
  tri([[404, base], [644, base], [404, base - 190]], "#8272A6");
  tri([[724, base], [936, base], [780, base - 190]], "#8FAA93");
  const improved = page === "better" || page === "approved";
  if (improved) {
    text("Find triangles around", 76, top(2) + 380, 48, 600);
    text("the school.", 76, top(2) + 436, 48, 600);
  } else text("Cut, fold and measure.", 76, top(2) + 396, 48);
  // check
  box(40, top(3), W - 80, tall(3), 28, "#E8EFE7");
  text("Check", 76, top(3) + 66, 38, 600, "#4C6B57");
  ["Names each type", "Explains why"].forEach((s, i) => {
    const y = top(3) + 134 + i * 86;
    g.lineWidth = 6;
    g.strokeStyle = "#4C6B57";
    g.strokeRect(80, y - 38, 44, 44);
    text(s, 152, y, 46);
  });

  if (page === "marked") {
    // what the reviewer writes
    g.strokeStyle = "#B4566A";
    g.lineWidth = 10;
    g.beginPath();
    g.ellipse(330, top(2) + 380, 292, 54, -0.03, 0, 6.6);
    g.stroke();
    g.save();
    g.translate(640, top(2) + 30);
    g.rotate(-0.04);
    box(0, 0, 330, 74, 18, "#B4566A");
    text("Rework", 92, 51, 40, 600, "#FFFFFF");
    g.restore();
    text("Add a real-life", 664, top(2) + 378, 44, 600, "#9E4257");
    text("example", 664, top(2) + 430, 44, 600, "#9E4257");
  }
  if (page === "approved") {
    g.save();
    g.translate(772, top(3) + 168);
    g.rotate(-0.16);
    g.strokeStyle = g.fillStyle = "#4F7F63";
    g.lineWidth = 12;
    g.beginPath();
    g.roundRect(-206, -68, 412, 136, 24);
    g.stroke();
    g.font = `700 69px ${FONT}`;
    g.textAlign = "center";
    g.fillText("Approved", 0, 27);
    g.restore();
  }
  return c;
}

const RAD = Math.PI / 180;
/** Creases on one side, as angles from the middle line. The bottom corner lies between two of them. */
const CORNER = Math.atan(SHEET.w / 2 / SHEET.h);
const RAYS = [0, 11.25 * RAD, CORNER, ...[22.5, 33.75, 45, 56.25, 67.5, 78.75, 90].map((d) => d * RAD)];
const far = (a: number) => (a <= CORNER ? SHEET.h / Math.cos(a) : SHEET.w / 2 / Math.sin(a));

export interface Fold {
  geometry: THREE.BufferGeometry;
  /** 0 is flat, 1 is a paper plane with its nose along +y and its top along +z. */
  set: (fold: number) => void;
}

export function makeFold(): Fold {
  const count = (RAYS.length - 1) * 2 * 3;
  const pos = new THREE.BufferAttribute(new Float32Array(count * 3), 3);
  const uv = new Float32Array(count * 2);
  const geometry = new THREE.BufferGeometry();
  const flat = RAYS.map((a) => [Math.sin(a) * far(a), SHEET.h / 2 - Math.cos(a) * far(a)]);
  let k = 0;
  const each = (put: (side: number, i: number) => void) => {
    for (const side of [1, -1]) for (let i = 0; i < RAYS.length - 1; i++) [-1, side > 0 ? i : i + 1, side > 0 ? i + 1 : i].forEach((r) => put(side, r));
  };
  each((side, i) => {
    const [x, y] = i < 0 ? [0, SHEET.h / 2] : flat[i];
    uv.set([(side * x) / SHEET.w + 0.5, y / SHEET.h + 0.5], k);
    k += 2;
  });
  geometry.setAttribute("position", pos);
  geometry.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  const [d, t, n, a, b] = [0, 0, 0, 0, 0].map(() => new THREE.Vector3());
  const ends = RAYS.map(() => new THREE.Vector3());
  let was = -1;

  const set = (fold: number) => {
    if (fold === was) return;
    was = fold;
    const corners = smooth(0, 0.42, fold);
    const again = smooth(0.34, 0.74, fold);
    const wings = smooth(0.66, 1, fold);
    const keel = 78 * wings;
    const wing = 70 * wings;
    // one bend for each crease, in the order of RAYS
    const bends = [keel, -wing, 0, 176 * again, wing, 178 * corners + 8 * again, -wing, 175 * again, wing, 0].map((v) => v * RAD);
    d.set(0, -1, 0);
    t.set(1, 0, 0);
    n.set(0, 0, 1);
    RAYS.forEach((ray, i) => {
      if (i) {
        const step = ray - RAYS[i - 1];
        a.copy(d).multiplyScalar(Math.cos(step)).addScaledVector(t, Math.sin(step));
        t.multiplyScalar(Math.cos(step)).addScaledVector(d, -Math.sin(step));
        d.copy(a);
      }
      ends[i].copy(d).multiplyScalar(far(ray));
      ends[i].y += SHEET.h / 2;
      b.copy(t).multiplyScalar(Math.cos(bends[i])).addScaledVector(n, Math.sin(bends[i]));
      n.multiplyScalar(Math.cos(bends[i])).addScaledVector(t, -Math.sin(bends[i]));
      t.copy(b);
    });
    let j = 0;
    each((side, i) => (i < 0 ? pos.setXYZ(j++, 0, SHEET.h / 2, 0) : pos.setXYZ(j++, side * ends[i].x, ends[i].y, ends[i].z)));
    pos.needsUpdate = true;
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
  };
  set(0);
  return { geometry, set };
}
