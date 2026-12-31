import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { smooth } from "@/components/metadrob/walk-timeline";
import { runStage } from "@/components/story/stage";
import type { StoryScene } from "@/components/story/scroll-story";
import { cameraAt, FLIGHTS, fixAt, LANDINGS, LIBRARY, libraryAt, markAt, partAt, PARTS_DONE, REVIEWER, STAMP, TEACHER } from "./plan-timeline";
import { drawPage, makeFold, PARTS, SHEET, type Page } from "./plan-sheet";

/* Two desks in front of a library. Everything is placed by one number, the moment of the story. */

const SCREEN = "/projects/cbl-cba/screen-library.webp";
const VIEW = { w: 4.3, h: 2.56 };
const TILT = -0.13;
const DESK = 1.18;
const COLOURS = [0x7c728e, 0xc9b184, 0xba927e, 0x93a294, 0xae7f85, 0xf3eee6, 0xaea6ba, 0x8894a1];

const clamp = (v: number) => Math.min(1, Math.max(0, v));
/** Arrives a little too big, then settles. */
const pop = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2);
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export async function createPlanScene({ canvas, lite, cancelled, onReady }: { canvas: HTMLCanvasElement; lite: boolean; cancelled: () => boolean; onReady: () => void }): Promise<StoryScene | null> {
  const [library] = await Promise.all([new THREE.TextureLoader().loadAsync(SCREEN), document.fonts.load('600 40px "Hanken Grotesk"').catch(() => null)]);
  const textures: THREE.Texture[] = [library];
  const ready = <T extends THREE.Texture>(t: T) => {
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 16;
    return t;
  };
  ready(library);
  if (cancelled()) {
    library.dispose();
    return null;
  }
  const pages = Object.fromEntries(
    (["empty", "draft", "marked", "better", "approved"] as Page[]).map((p) => {
      const t = ready(new THREE.CanvasTexture(drawPage(p, lite ? 0.75 : 1.25)));
      textures.push(t);
      return [p, t];
    }),
  ) as unknown as Record<Page, THREE.Texture>;

  let seed = 7;
  const r = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const between = (a: number, b: number) => a + (b - a) * r();

  const scene = new THREE.Scene();
  const paint = (color: number, roughness = 0.5) => new THREE.MeshStandardMaterial({ color, roughness });
  const solid = (geo: THREE.BufferGeometry, color: number, at: [number, number, number] = [0, 0, 0], roughness = 0.5) => {
    const m = new THREE.Mesh(geo, paint(color, roughness));
    m.position.set(...at);
    m.castShadow = m.receiveShadow = true;
    return m;
  };
  const block = (w: number, h: number, d: number, color: number, at: [number, number, number], round = 0.04) => solid(new RoundedBoxGeometry(w, h, d, 4, Math.min(round, h / 2.1, w / 2.1, d / 2.1)), color, at);
  const group = (at: THREE.Vector3, ...parts: THREE.Object3D[]) => {
    const g = new THREE.Group();
    g.position.copy(at);
    if (parts.length) g.add(...parts);
    scene.add(g);
    return g;
  };

  /* The room: a wooden floor and a plaster wall, with light from tall windows falling across both. */
  const BACK = LIBRARY.z - 0.98;
  const room = (() => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute([-28, 0, 16, 28, 0, 16, -28, 0, BACK, 28, 0, BACK, -28, 0, BACK, 28, 0, BACK, -28, 18, BACK, 28, 18, BACK], 3));
    geo.setIndex([0, 1, 2, 2, 1, 3, 4, 5, 6, 6, 5, 7]);
    geo.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial({ roughness: 0.8 });
    mat.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vAt; varying float vWall;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvAt = position; vWall = normal.z;");
      s.fragmentShader = s.fragmentShader
        .replace(
          "#include <common>",
          `#include <common>
          varying vec3 vAt; varying float vWall;
          float dots(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
          float cloud(vec2 p) {
            vec2 i = floor(p), f = fract(p);
            f = f * f * (3.0 - 2.0 * f);
            return mix(mix(dots(i), dots(i + vec2(1, 0)), f.x), mix(dots(i + vec2(0, 1)), dots(i + 1.0), f.x), f.y);
          }
          // one window of panes: p from its corner, its number of panes, the size of one, and how soft the edges are
          float panes(vec2 p, vec2 n, vec2 size, float soft) {
            vec2 g = p / size, e = min(fract(g), 1.0 - fract(g)) * size;
            vec2 inside = step(vec2(0.0), g) * step(g, n);
            return smoothstep(0.05, 0.05 + soft, e.x) * smoothstep(0.05, 0.05 + soft, e.y) * inside.x * inside.y;
          }`,
        )
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
          float sun;
          vec3 base;
          if (vWall > 0.5) {
            base = vec3(0.70, 0.655, 0.60) * (0.965 + 0.07 * (cloud(vAt.xy * 1.3) * 0.6 + cloud(vAt.xy * 5.0) * 0.4));
            vec2 p = vec2(vAt.x + vAt.y * 0.34, vAt.y + vAt.x * 0.1);
            sun = max(panes(p - vec2(0.2, 5.1), vec2(3, 3), vec2(1.25, 1.5), 0.1), panes(p - vec2(-7.4, 1.1), vec2(3, 4), vec2(1.25, 1.5), 0.1));
            // the shadow of leaves outside
            sun *= 0.55 + 0.45 * smoothstep(0.34, 0.56, cloud(vAt.xy * 1.5 + 4.0) * 0.7 + cloud(vAt.xy * 4.0) * 0.3);
            base *= mix(vec3(0.93, 0.93, 0.95), vec3(1.28, 1.24, 1.13), sun);
          } else {
            float row = floor(vAt.z * 2.9);
            float along = vAt.x * 0.34 + dots(vec2(row, 3.0)) * 7.0;
            float plank = dots(vec2(row, floor(along)));
            float grain = cloud(vec2(vAt.x * 1.3 + plank * 40.0, vAt.z * 34.0)) * 0.6 + cloud(vec2(vAt.x * 4.0, vAt.z * 95.0)) * 0.4;
            base = mix(vec3(0.33, 0.24, 0.17), vec3(0.475, 0.365, 0.27), plank * 0.5 + grain * 0.5);
            // far away the joints are thinner than a pixel, so they fade out
            float z = fract(vAt.z * 2.9), wide = fwidth(vAt.z * 2.9);
            base *= mix(1.0, 0.68, (1.0 - smoothstep(0.02, 0.03 + wide, min(z, 1.0 - z))) * smoothstep(0.5, 0.1, wide));
            base *= mix(0.7, 1.0, smoothstep(0.0, 0.004 + fwidth(along), fract(along)));
            vec2 p = vec2(vAt.x + vAt.z * 0.5, vAt.z);
            sun = max(panes(p - vec2(-6.2, 1.2), vec2(3, 3), vec2(1.2, 1.7), 0.14), panes(p - vec2(1.4, 1.9), vec2(3, 3), vec2(1.2, 1.7), 0.14));
            base *= mix(vec3(0.94, 0.94, 0.96), vec3(1.38, 1.34, 1.24), sun);
          }
          // darker where the wall meets the floor
          base *= 0.8 + 0.2 * smoothstep(0.0, 0.9, vWall > 0.5 ? vAt.y : vAt.z + 4.6);
          diffuseColor.rgb = base;`,
        );
    };
    const m = new THREE.Mesh(geo, mat);
    m.receiveShadow = true;
    return m;
  })();
  scene.add(room);
  scene.add(block(56, 0.22, 0.05, 0xf6efe4, [0, 0.11, BACK + 0.03], 0.015));

  const book = (w: number, h: number, d: number, color: number, y: number, turn: number) => {
    const g = new THREE.Group();
    g.add(block(w, h, d, color, [0, 0, 0], 0.025), solid(new THREE.BoxGeometry(w - 0.03, h * 0.74, d - 0.02), 0xf7f1e6, [0.025, 0, 0.018], 0.9));
    g.position.y = y + h / 2;
    g.rotation.y = turn;
    return g;
  };

  const grain = (() => {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 512;
    const g = c.getContext("2d")!;
    g.fillStyle = "#D3BA98";
    g.fillRect(0, 0, 1024, 512);
    for (let i = 0; i < 260; i++) {
      const y = r() * 512;
      g.strokeStyle = r() < 0.6 ? `rgba(118,86,58,${between(0.05, 0.22)})` : `rgba(240,226,204,${between(0.08, 0.3)})`;
      g.lineWidth = between(0.6, 3.4);
      g.beginPath();
      g.moveTo(0, y);
      g.bezierCurveTo(340, y + between(-14, 14), 680, y + between(-14, 14), 1024, y + between(-8, 8));
      g.stroke();
    }
    // the joints between the boards
    g.fillStyle = "rgba(90,66,44,0.35)";
    [128, 256, 384].forEach((y) => g.fillRect(0, y, 1024, 2));
    const t = ready(new THREE.CanvasTexture(c));
    textures.push(t);
    return t;
  })();
  /** A desk with a stand that holds the sheet. */
  const desk = (at: typeof TEACHER, turn: number) => {
    const top = group(V(at.x, DESK, at.z), block(4.1, 0.13, 1.9, 0xcfb492, [0, -0.065, 0.12], 0.05));
    const board = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 1.8).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: grain, roughness: 0.48 }));
    board.position.set(0, 0.002, 0.12);
    board.receiveShadow = true;
    top.add(board);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([x, z]) => {
      const leg = solid(new THREE.CylinderGeometry(0.075, 0.05, DESK - 0.1, 24), 0xf4f0ea, [x * 1.8, -DESK / 2 - 0.05, 0.12 + z * 0.75]);
      leg.rotation.set(z * 0.07, 0, x * -0.07);
      top.add(leg);
    });
    const stand = group(V(at.x, at.y, at.z), block(SHEET.w + 0.24, SHEET.h + 0.2, 0.07, 0x453a33, [0, 0, -0.055], 0.05), block(SHEET.w + 0.36, 0.07, 0.2, 0xc9b184, [0, -SHEET.h / 2 - 0.05, 0.04], 0.03));
    stand.rotation.set(TILT, turn, 0);
    const prop = solid(new THREE.CylinderGeometry(0.045, 0.045, 1.8, 16), 0xc9b184, [0, -0.35, -0.42]);
    prop.rotation.x = 0.4;
    stand.add(prop);
    stand.updateMatrixWorld();
    return stand;
  };
  const stands = [desk(TEACHER, 0.1), desk(REVIEWER, -0.12)];
  const rest = stands.map((s) => ({ at: V(0, 0, 0.012).applyMatrix4(s.matrixWorld), q: s.quaternion.clone() }));

  /** A folded card at the front of a desk that says who works there. */
  const card = (at: typeof TEACHER, name: string) => {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 352;
    const g = c.getContext("2d")!;
    g.fillStyle = "#FFFDF8";
    g.fillRect(0, 0, 1024, 352);
    g.fillStyle = "#6A5A8F";
    g.fillRect(0, 322, 1024, 30);
    g.fillStyle = "#2F2547";
    g.font = `600 190px "Hanken Grotesk", "Segoe UI", system-ui, sans-serif`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(name, 512, 168);
    const t = ready(new THREE.CanvasTexture(c));
    textures.push(t);
    const [w, h, lean] = [1.08, 0.371, 0.36];
    const tent = group(V(at.x - 0.98, DESK + 0.004, at.z + 0.8));
    [1, -1].forEach((way) => {
      const side = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.012), way > 0 ? new THREE.MeshStandardMaterial({ map: t, roughness: 0.7 }) : paint(0xf7f1e6, 0.8));
      // both halves meet at the fold on top
      side.position.set(0, (h / 2) * Math.cos(lean), way * (h / 2) * Math.sin(lean));
      side.rotation.x = -way * lean;
      side.castShadow = side.receiveShadow = true;
      tent.add(side);
    });
    tent.rotation.y = 0.1;
  };
  card(TEACHER, "Teacher");
  card(REVIEWER, "Reviewer");

  /* The teacher's things. */
  const pencil = (color: number, tip = 0x2f2547) => {
    const g = new THREE.Group();
    const flat = (m: THREE.Mesh) => {
      (m.material as THREE.MeshStandardMaterial).flatShading = true;
      return m;
    };
    g.add(
      flat(solid(new THREE.CylinderGeometry(0.062, 0.062, 1.15, 6), color, [0, 0.88, 0], 0.35)),
      solid(new THREE.ConeGeometry(0.062, 0.24, 24).rotateX(Math.PI), 0xf6d3a5, [0, 0.185, 0], 0.8),
      solid(new THREE.ConeGeometry(0.022, 0.085, 16).rotateX(Math.PI), tip, [0, 0.1, 0]),
      solid(new THREE.CylinderGeometry(0.066, 0.066, 0.12, 24), 0xd9d6e6, [0, 1.5, 0], 0.25),
      solid(new THREE.CylinderGeometry(0.06, 0.06, 0.13, 24), 0xc4a0a2, [0, 1.61, 0], 0.7),
    );
    scene.add(g);
    return g;
  };
  const writer = pencil(0xbd8a6b);
  const red = pencil(0xae7f85, 0xae7f85);
  const globe = (() => {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 512;
    const g = c.getContext("2d")!;
    g.fillStyle = "#93A5B2";
    g.fillRect(0, 0, 1024, 512);
    // soft shapes that read as land, not a map of any place
    [[180, 170, 95], [250, 330, 60], [520, 150, 80], [560, 290, 85], [760, 160, 130], [880, 350, 55], [40, 380, 50]].forEach(([x, y, n]) => {
      for (let i = 0; i < 16; i++) {
        g.fillStyle = i % 3 ? "#A3B18A" : "#D9C79A";
        g.beginPath();
        g.ellipse(x + between(-n, n) * 0.8, y + between(-n, n) * 0.6, between(0.25, 0.55) * n, between(0.2, 0.45) * n, r() * 3, 0, 7);
        g.fill();
      }
    });
    const t = ready(new THREE.CanvasTexture(c));
    textures.push(t);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.4, 48, 32), new THREE.MeshStandardMaterial({ map: t, roughness: 0.32 }));
    ball.castShadow = true;
    ball.position.y = 0.68;
    const ring = solid(new THREE.TorusGeometry(0.46, 0.024, 12, 48, Math.PI * 1.08), 0xc9b184, [0, 0.68, 0], 0.3);
    ring.rotation.z = -2.0;
    return group(V(TEACHER.x + 1.45, DESK, TEACHER.z + 0.05), ball, ring, solid(new THREE.CylinderGeometry(0.035, 0.05, 0.2, 20), 0xc9b184, [0, 0.14, 0], 0.3), solid(new THREE.CylinderGeometry(0.25, 0.29, 0.07, 40), 0xc9b184, [0, 0.035, 0], 0.3));
  })();
  const cup = new THREE.Group();
  cup.add(solid(new THREE.CylinderGeometry(0.19, 0.17, 0.42, 40, 1, true), 0x93a294, [0, 0.21, 0]), solid(new THREE.CylinderGeometry(0.17, 0.17, 0.02, 40), 0x7c8c7e, [0, 0.03, 0]));
  (cup.children[0] as THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>).material.side = THREE.DoubleSide;
  [0xc9b184, 0x7c728e, 0xae7f85].forEach((c, i) => {
    const p = pencil(c);
    p.scale.setScalar(0.52);
    p.position.set(Math.cos(i * 2.1) * 0.06, 0.05, Math.sin(i * 2.1) * 0.06);
    p.rotation.set(Math.sin(i * 2.1) * 0.24, 0, -Math.cos(i * 2.1) * 0.24);
    cup.add(p);
  });
  group(V(TEACHER.x - 1.42, DESK, TEACHER.z + 0.2), cup);
  group(V(TEACHER.x - 1.38, DESK, TEACHER.z - 0.4), book(0.95, 0.15, 0.66, 0x7c728e, 0, 0.1), book(0.86, 0.12, 0.62, 0xba927e, 0.15, -0.12), book(0.78, 0.13, 0.56, 0x93a294, 0.27, 0.2));
  const rule = solid(new RoundedBoxGeometry(1.3, 0.03, 0.17, 3, 0.012), 0xeadcb8, [TEACHER.x + 0.82, DESK + 0.018, TEACHER.z + 0.5]);
  rule.rotation.y = -0.16;
  for (let i = 0; i < 25; i++) rule.add(solid(new THREE.BoxGeometry(0.006, 0.002, i % 5 ? 0.04 : 0.075), 0x4a3d68, [-0.6 + i * 0.05, 0.0165, i % 5 ? -0.06 : -0.043]));
  scene.add(rule);

  /* The reviewer's things. */
  const mug = new THREE.Group();
  mug.add(solid(new THREE.CylinderGeometry(0.2, 0.18, 0.4, 48, 1, true), 0xffffff, [0, 0.2, 0], 0.25), solid(new THREE.CylinderGeometry(0.185, 0.185, 0.01, 48), 0x5b3218, [0, 0.34, 0], 0.15), solid(new THREE.TorusGeometry(0.115, 0.032, 14, 32), 0xffffff, [0.23, 0.21, 0], 0.25));
  (mug.children[0] as THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>).material.side = THREE.DoubleSide;
  group(V(REVIEWER.x + 1.4, DESK, REVIEWER.z + 0.5), mug);
  group(V(REVIEWER.x - 1.4, DESK, REVIEWER.z - 0.2), book(0.9, 0.16, 0.64, 0x8894a1, 0, -0.14), book(0.8, 0.13, 0.58, 0xc9b184, 0.16, 0.1));
  const pad = V(REVIEWER.x + 1.3, DESK, REVIEWER.z - 0.25);
  group(pad, block(0.62, 0.08, 0.44, 0x2f2547, [0, 0.04, 0], 0.03), block(0.52, 0.03, 0.34, 0x6c8a78, [0, 0.082, 0], 0.012));
  const stamp = new THREE.Group();
  stamp.add(
    block(0.56, 0.05, 0.24, 0x6c8a78, [0, 0.025, 0], 0.015),
    block(0.6, 0.15, 0.28, 0xcfb492, [0, 0.125, 0], 0.04),
    solid(new THREE.LatheGeometry([[0.001, 0], [0.09, 0], [0.065, 0.12], [0.06, 0.24], [0.12, 0.36], [0.13, 0.45], [0.09, 0.53], [0.001, 0.55]].map(([x, y]) => new THREE.Vector2(x, y)), 48), 0x7c728e, [0, 0.2, 0], 0.3),
  );
  scene.add(stamp);
  const star = (() => {
    const s = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const [a, n] = [(i / 10) * Math.PI * 2 + Math.PI / 2, i % 2 ? 0.17 : 0.36];
      s[i ? "lineTo" : "moveTo"](Math.cos(a) * n, Math.sin(a) * n);
    }
    const m = solid(new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelSize: 0.05, bevelThickness: 0.06, bevelSegments: 6 }).translate(0, 0, -0.04), 0xd0b47c, [0, 0, 0], 0.28);
    scene.add(m);
    return m;
  })();

  /* The library: shelves with a screen in the middle. */
  const [wide, high] = [18, 5.5];
  const shelf = group(V(LIBRARY.x, 0, LIBRARY.z - 0.42));
  const wood = 0xd8c3a3;
  const levels = [0.06, 1.12, 2.0, 3.24, 4.4];
  shelf.add(solid(new THREE.BoxGeometry(wide, high, 0.06), 0xb9a184, [0, high / 2, -0.42], 0.8));
  levels.concat(high).forEach((y) => shelf.add(block(wide, 0.09, 0.86, wood, [0, y, 0], 0.02)));
  const uprights = [-wide / 2, -6.75, -4.55, -2.36, 2.36, 4.55, 6.75, wide / 2];
  uprights.forEach((x) => shelf.add(block(0.09, high, 0.86, wood, [x, high / 2, 0], 0.02)));
  const frame = block(VIEW.w + 0.26, VIEW.h + 0.26, 0.12, 0x2c2522, [LIBRARY.x, LIBRARY.y, LIBRARY.z + 0.02], 0.09);
  scene.add(frame);
  library.repeat.set(1, VIEW.h / VIEW.w / (1800 / 2880));
  library.offset.set(0, 1 - library.repeat.y);
  const dark = new THREE.Color(0x2b2831);
  const view = new THREE.Mesh(new THREE.PlaneGeometry(VIEW.w, VIEW.h), new THREE.MeshBasicMaterial({ map: library, toneMapped: false }));
  view.position.set(LIBRARY.x, LIBRARY.y, LIBRARY.z + 0.09);
  scene.add(view);
  const ripple = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 96), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, toneMapped: false }));
  ripple.position.copy(view.position).z += 0.02;
  scene.add(ripple);

  type Book = { at: THREE.Vector3; size: THREE.Vector3; lean: number; lands: number };
  const books: Book[] = [];
  const bays: [number, number, number][] = [];
  uprights.slice(1).forEach((x, i) => {
    const middle = i === 3;
    levels.forEach((_, k) => {
      // the screen takes the middle of the upper shelves
      if (middle && k > 1) return;
      bays.push([uprights[i] + 0.1, x - 0.1, k]);
    });
  });
  bays.forEach(([a, b, k]) => {
    const room = (levels[k + 1] ?? high) - levels[k] - 0.2;
    for (let x = a; ; ) {
      const w = between(0.075, 0.19);
      if (x + w > b) break;
      const h = room * between(0.66, 0.95);
      const tilt = r() < 0.07 ? between(0.06, 0.14) : 0;
      if (r() > 0.045) books.push({ at: V(LIBRARY.x + x + w / 2, levels[k] + 0.045 + h / 2, LIBRARY.z - 0.42 + between(-0.02, 0.12)), size: V(w * 0.95, h, between(0.5, 0.62)), lean: tilt, lands: r() < 0.24 ? -1 : 0.868 + Math.abs(x + w / 2) * 0.0095 + r() * 0.016 });
      x += w + tilt * h * 0.9;
    }
  });
  const spines = new THREE.InstancedMesh(new RoundedBoxGeometry(1, 1, 1, 2, 0.035), paint(0xffffff, 0.55), books.length);
  const tint = new THREE.Color();
  books.forEach((_, i) => spines.setColorAt(i, tint.set(COLOURS[Math.floor(r() * COLOURS.length)])));
  spines.castShadow = spines.receiveShadow = true;
  spines.frustumCulled = false;
  scene.add(spines);

  /* The sheet. Two pages at a time, with a line that moves down between them. */
  const uA = { value: pages.empty };
  const uB = { value: pages.draft };
  const uLine = { value: 0 };
  const paper = (one: boolean) => {
    const m = new THREE.MeshStandardMaterial({ map: pages.draft, side: THREE.DoubleSide, roughness: 0.78 });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { uA, uB, uLine });
      s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform sampler2D uA; uniform sampler2D uB; uniform float uLine;").replace(
        "#include <map_fragment>",
        `vec4 page = ${one ? "texture2D(map, vMapUv)" : "vMapUv.y > 1.0 - uLine ? texture2D(uB, vMapUv) : texture2D(uA, vMapUv)"};
        // the back is plain, with a band of colour along the edge
        float edge = step(0.965, abs(vMapUv.x - 0.5) * 2.0);
        diffuseColor *= gl_FrontFacing ? page : vec4(mix(vec3(0.93, 0.91, 0.96), vec3(0.67, 0.45, 0.17), edge), 1.0);`,
      );
    };
    return m;
  };
  const fold = makeFold();
  const sheet = new THREE.Mesh(fold.geometry, paper(false));
  sheet.castShadow = sheet.receiveShadow = true;
  sheet.frustumCulled = false;
  scene.add(sheet);

  /* The parts of the plan on their way to the sheet. */
  // they wait in the air around it
  const from = [V(1.18, 0.78, 0.55), V(-1.0, 0.42, 0.5), V(1.08, 0.06, 0.95), V(-0.86, -0.42, 0.75)].map((v) => v.applyMatrix4(stands[0].matrixWorld));
  const parts = PARTS.map(([a, b], i) => {
    const [x0, x1] = [0.036, 0.964];
    const geo = new THREE.PlaneGeometry(SHEET.w * (x1 - x0), SHEET.h * (b - a));
    const uv = geo.attributes.uv;
    for (let k = 0; k < 4; k++) uv.setXY(k, x0 + uv.getX(k) * (x1 - x0), 1 - b + uv.getY(k) * (b - a));
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: pages.draft, side: THREE.DoubleSide, roughness: 0.7 }));
    m.castShadow = true;
    scene.add(m);
    return { m, from: from[i], to: V(0, SHEET.h * (0.5 - (a + b) / 2), 0.02).applyMatrix4(stands[0].matrixWorld), spin: i % 2 ? 1 : -1 };
  });

  /* Copies that fly out to other teachers at the end. */
  const flock = lite ? 6 : 9;
  const wing = makeFold();
  wing.set(1);
  const copies = new THREE.InstancedMesh(wing.geometry, paint(0xffffff, 0.7), flock);
  (copies.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
  copies.castShadow = true;
  copies.frustumCulled = false;
  scene.add(copies);
  // where they are in the last picture: over the room, never behind the text on the left
  const ends = [V(4.7, 3.9, 0.6), V(2.4, 5.35, -0.6), V(-1.7, 5.3, -1.6), V(5.9, 2.7, -1.0), V(0.2, 1.75, 2.0), V(3.5, 5.0, -2.0), V(0.95, 1.2, 1.7), V(5.7, 4.7, -2.2), V(-0.6, 4.7, -0.4)];
  const routes = ends.slice(0, flock).map((e, i) => {
    copies.setColorAt(i, tint.set([0xffffff, 0xe6d3a4, 0xffffff, 0xe0bda9, 0xffffff, 0xd3c9e2][i % 6]));
    const start = V(LIBRARY.x, LIBRARY.y, LIBRARY.z + 0.15);
    const out = e.clone().sub(start);
    return new THREE.CatmullRomCurve3([start, start.clone().add(V(out.x * 0.15, 0.25 + (i % 3) * 0.2, 1.1)), start.clone().addScaledVector(out, 0.62).add(V(0, 0.55, 0.5)), e]);
  });

  /* The four flights of the plan itself. */
  const out = (q: THREE.Quaternion) => V(0, 0, 1).applyQuaternion(q);
  const [A, B] = rest;
  const flights = [
    new THREE.CatmullRomCurve3([A.at, A.at.clone().add(out(A.q).multiplyScalar(0.55)).add(V(0.35, 0.3, 0)), V(0.3, 3.35, 1.7), V(2.2, 3.15, 1.3), B.at.clone().add(out(B.q).multiplyScalar(0.4)), B.at]),
    new THREE.CatmullRomCurve3([B.at, B.at.clone().add(out(B.q).multiplyScalar(0.55)).add(V(-0.35, 0.3, 0)), V(1.2, 3.3, 1.5), V(-0.7, 3.1, 1.9), A.at.clone().add(out(A.q).multiplyScalar(0.4)), A.at]),
    new THREE.CatmullRomCurve3([A.at, A.at.clone().add(out(A.q).multiplyScalar(0.55)).add(V(0.35, 0.3, 0)), V(0.3, 3.35, 1.7), V(2.2, 3.15, 1.3), B.at.clone().add(out(B.q).multiplyScalar(0.4)), B.at]),
    new THREE.CatmullRomCurve3([B.at, B.at.clone().add(out(B.q).multiplyScalar(0.6)).add(V(-0.2, 0.4, 0.2)), V(2.7, 3.7, 1.5), V(1.3, 3.75, 0.5), V(LIBRARY.x, LIBRARY.y + 0.1, -1.8), V(LIBRARY.x, LIBRARY.y, LIBRARY.z + 0.2)]),
  ];

  const landings = rest.map(({ at, q }, i) => {
    const f = makeFold();
    const mesh = new THREE.Mesh(f.geometry, paper(true));
    (mesh.material as THREE.MeshStandardMaterial).map = pages.approved;
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    scene.add(mesh);
    const near = at.clone().add(out(q).multiplyScalar(0.5));
    return { fold: f, mesh, way: new THREE.CatmullRomCurve3([V(LIBRARY.x, LIBRARY.y, LIBRARY.z + 0.15), V(LIBRARY.x + (i ? 1 : -1), LIBRARY.y + 0.5, -1.2), near.clone().add(V(i ? -0.7 : 0.8, 0.75, 0.5)), near, at]) };
  });

  const [m4, pos, rot, size, dir, side, up, basis] = [new THREE.Matrix4(), V(0, 0, 0), new THREE.Quaternion(), V(1, 1, 1), V(0, 0, 0), V(0, 0, 0), V(0, 0, 0), new THREE.Matrix4()];
  const spin = new THREE.Quaternion();
  /** A paper plane that points along `d`, leaning by `bank`. */
  const heading = (d: THREE.Vector3, bank: number, into: THREE.Quaternion) => {
    dir.copy(d).normalize();
    side.crossVectors(dir, up.set(0, 1, 0)).normalize();
    up.crossVectors(side, dir);
    return into.setFromRotationMatrix(basis.makeBasis(side, dir, up)).multiply(spin.setFromAxisAngle(up.set(0, 1, 0), bank));
  };
  /** A pencil whose point touches the sheet on a stand, at x and y from its middle. */
  const touch = (o: THREE.Object3D, stand: THREE.Object3D, x: number, y: number, lift: number) => {
    o.position.set(x, y, 0.02 + lift).applyMatrix4(stand.matrixWorld);
    o.quaternion.copy(stand.quaternion).multiply(spin.setFromEuler(new THREE.Euler(0.95, 0, -0.62)));
  };

  const place = (s: number) => {
    // the pages
    const [a, b, line]: [Page, Page, number] = s < PARTS_DONE ? ["empty", "draft", 0] : s < 0.53 ? ["draft", "marked", markAt(s)] : s < 0.6 ? ["draft", "marked", 1] : s < STAMP.down ? ["marked", "better", fixAt(s)] : ["better", "approved", 1];
    uA.value = pages[a];
    uB.value = pages[b];
    // a page that is finished shows whole, also at the very edge
    uLine.value = line >= 1 ? 2 : line;

    // the sheet: flat on a stand, or a plane in the air
    const k = FLIGHTS.findLastIndex((f) => s >= f.a);
    const f = FLIGHTS[k];
    const home = rest[k < 0 ? 0 : k % 2 ? 0 : 1];
    if (!f || (s >= f.d && k < 3)) {
      fold.set(0);
      sheet.position.copy(home.at);
      sheet.quaternion.copy(home.q);
      sheet.scale.setScalar(1);
      sheet.visible = true;
    } else {
      const start = rest[k % 2];
      const folded = smooth(f.a, f.b, s) * (k < 3 ? 1 - smooth(f.c, f.d, s) : 1);
      fold.set(folded);
      const t = smooth(f.b - (f.b - f.a) * 0.25, k < 3 ? f.c + (f.d - f.c) * 0.5 : f.c, s);
      flights[k].getPointAt(t, pos);
      flights[k].getTangentAt(Math.min(0.999, Math.max(0.001, t)), size);
      sheet.position.copy(pos);
      // it lifts off the stand a little to fold
      sheet.position.addScaledVector(dir.set(0, 0, 1).applyQuaternion(start.q), 0.35 * Math.sin(Math.PI * clamp((s - f.a) / (f.b - f.a))) * (t < 0.02 ? 1 : 1 - t));
      heading(size, Math.sin(t * Math.PI) * (k % 2 ? 0.5 : -0.5), rot);
      const flying = smooth(f.a + (f.b - f.a) * 0.45, f.b + 0.006, s) * (k < 3 ? 1 - smooth(f.c - 0.006, f.d, s) : 1);
      sheet.quaternion.copy(t < 0.5 ? start.q : k < 3 ? home.q : rot).slerp(rot, flying);
      // smaller in the air, and into the screen at the end
      sheet.scale.setScalar((1 - 0.38 * flying) * (k < 3 ? 1 : 1 - 0.85 * smooth(0.8, 1, t)));
      sheet.visible = k < 3 || s < f.c;
    }

    // the parts fly in
    parts.forEach(({ m, from: start, to, spin: way }, i) => {
      const t = partAt(i, s);
      m.visible = s < PARTS_DONE;
      pos.lerpVectors(start, to, t);
      pos.y += Math.sin(t * Math.PI) * 0.35;
      pos.z += Math.sin(t * Math.PI) * 0.6;
      m.position.copy(pos);
      m.quaternion.copy(stands[0].quaternion).multiply(spin.setFromEuler(new THREE.Euler((1 - t) * -0.12 + Math.sin(t * Math.PI) * 0.8, way * (1 - t) * 0.42 + Math.sin(t * Math.PI) * way * 0.9, way * (1 - t) * 0.16)));
      m.scale.setScalar(0.6 + 0.4 * t);
    });
    globe.children[0].rotation.y = 3.4 + smooth(0.11, 0.34, s) * 5;

    // the teacher's pencil: draws, later improves, and lies on the desk in between
    const drawing = smooth(0.298, 0.31, s) * (1 - smooth(0.334, 0.345, s));
    const fixing = smooth(0.6, 0.613, s) * (1 - smooth(0.652, 0.664, s));
    const busy = Math.max(drawing, fixing);
    const tick = smooth(0.308, 0.334, s);
    if (fixing > 0) touch(writer, stands[0], -0.62 + ((fixAt(s) * 6) % 1) * 0.95, SHEET.h * (0.5 - Math.min(0.72, Math.max(0.64, fixAt(s)))), 0.02);
    else touch(writer, stands[0], -0.58 + tick * 0.05 + Math.sin(tick * 30) * 0.03, SHEET.h * (0.5 - 0.84 - 0.06 * tick), 0.02 + 0.05 * Math.abs(Math.sin(tick * 9)));
    pos.set(TEACHER.x - 0.22, DESK + 0.062, TEACHER.z + 0.93);
    rot.setFromEuler(new THREE.Euler(0, 0.12, -Math.PI / 2, "YXZ"));
    writer.position.lerpVectors(pos, writer.position.clone(), busy).y += Math.sin(busy * Math.PI) * 0.4;
    writer.quaternion.copy(rot.slerp(writer.quaternion, busy));

    // the reviewer's red one
    const marking = smooth(0.45, 0.464, s) * (1 - smooth(0.52, 0.534, s));
    const m = markAt(s);
    touch(red, stands[1], -0.45 + Math.sin(m * 26) * 0.34 + 0.35 * m, SHEET.h * (0.5 - Math.min(0.72, Math.max(0.42, m))), 0.02);
    pos.set(REVIEWER.x - 0.22, DESK + 0.062, REVIEWER.z + 0.9);
    rot.setFromEuler(new THREE.Euler(0, -0.1, -Math.PI / 2, "YXZ"));
    red.position.lerpVectors(pos, red.position.clone(), marking).y += Math.sin(marking * Math.PI) * 0.4;
    red.quaternion.copy(rot.slerp(red.quaternion, marking));

    // the stamp
    const come = smooth(0.724, 0.737, s) * (1 - smooth(STAMP.up - 0.012, STAMP.up + 0.004, s));
    const press = smooth(0.737, STAMP.down, s) * (1 - smooth(STAMP.down + 0.004, STAMP.up - 0.01, s));
    pos.set(0.38, -0.65, 0.02 + 0.62 * (1 - press)).applyMatrix4(stands[1].matrixWorld);
    stamp.position.set(pad.x, pad.y + 0.095, pad.z).lerp(pos, come).y += Math.sin(come * Math.PI) * 0.35;
    stamp.quaternion.identity().slerp(rot.copy(stands[1].quaternion).multiply(spin.setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0.16, "ZXY"))), come);
    const shine = pop(smooth(0.749, 0.768, s));
    star.visible = shine > 0;
    star.position.set(REVIEWER.x + 0.82, REVIEWER.y + 1.16, REVIEWER.z + 0.05);
    star.scale.setScalar(Math.max(0.001, shine));
    star.rotation.set(0, (1 - shine) * 5 - 0.2, 0.14);

    // the library
    const lit = libraryAt(s);
    view.material.color.copy(dark).lerp(tint.set(0xffffff), lit);
    const wave = clamp((s - FLIGHTS[3].c) / 0.05);
    ripple.visible = wave > 0 && wave < 1;
    ripple.scale.setScalar(0.2 + wave * 2.1);
    ripple.material.opacity = 0.75 * (1 - wave);
    books.forEach((o, i) => {
      const v = o.lands < 0 ? 1 : pop(clamp((s - o.lands) / 0.03));
      pos.copy(o.at);
      pos.z += (1 - Math.min(1, v)) * 1.1;
      spines.setMatrixAt(i, m4.compose(pos, rot.setFromAxisAngle(dir.set(0, 0, 1), -o.lean), size.copy(o.size).multiplyScalar(Math.max(v, 0.0001))));
    });
    spines.instanceMatrix.needsUpdate = true;

    // two copies land on the desks and open up
    landings.forEach(({ fold: f, mesh, way }, i) => {
      const { a, b, c } = LANDINGS[i];
      mesh.visible = s > a;
      if (!mesh.visible) return;
      const open = smooth(b - 0.004, c, s);
      const t = smooth(a, b + 0.008, s);
      f.set(1 - open);
      way.getPointAt(t, mesh.position);
      way.getTangentAt(Math.min(0.999, Math.max(0.001, t)), size);
      mesh.quaternion.copy(heading(size, i ? 0.4 : -0.4, rot)).slerp(rest[i].q, smooth(b - 0.012, c - 0.004, s));
      mesh.scale.setScalar(0.1 + 0.5 * smooth(0, 0.4, t) + 0.4 * open);
    });

    routes.forEach((c, i) => {
      const t = smooth(0, 1, clamp((s - 0.885 - i * 0.006) / 0.062));
      c.getPointAt(t, pos);
      c.getTangentAt(Math.min(0.999, Math.max(0.001, t)), size);
      heading(size.setY(size.y * 0.6 + 0.12), Math.sin(i * 2.4) * 0.5, rot);
      copies.setMatrixAt(i, m4.compose(pos, rot, size.setScalar(t > 0 ? 0.1 + 0.3 * smooth(0, 0.5, t) : 0.0001)));
    });
    copies.instanceMatrix.needsUpdate = true;
  };

  return runStage({
    canvas,
    lite,
    scene,
    cameraAt,
    place,
    busy: 0.89,
    cancelled,
    onReady,
    extras: textures,
    finish: { sharpen: 0.22, colour: 0.32 },
    light: (renderer) => {
      const sun = new THREE.DirectionalLight(0xfff9ef, 2.4);
      sun.position.set(-5, 11, 10);
      sun.target.position.set(0.6, 1, -1);
      sun.castShadow = true;
      sun.shadow.mapSize.setScalar(lite ? 1024 : 2048);
      Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 7.5, bottom: -6.5, near: 1, far: 34 });
      sun.shadow.normalBias = 0.03;
      sun.shadow.bias = -0.0004;
      sun.shadow.radius = 5;
      const rim = new THREE.DirectionalLight(0xf6f1ea, 0.7);
      rim.position.set(8, 5, 3);
      scene.add(sun, sun.target, rim);

      const around = new THREE.Scene();
      const lamp = (c: number, k: number, w: number, h: number, at: [number, number, number]) => {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide }));
        m.position.set(...at);
        m.lookAt(0, 0, 0);
        around.add(m);
      };
      around.background = new THREE.Color(0xf6f3ee);
      lamp(0xffffff, 2.4, 14, 14, [0, 9, 0]);
      lamp(0xffffff, 5, 6, 6, [-8, 5, 6]);
      lamp(0xc9bba8, 0.9, 16, 16, [0, -7, 0]);
      const pmrem = new THREE.PMREMGenerator(renderer);
      const env = pmrem.fromScene(around, 0.05);
      around.traverse((o) => o instanceof THREE.Mesh && (o.geometry.dispose(), (o.material as THREE.Material).dispose()));
      scene.environment = env.texture;
      scene.environmentIntensity = 0.6;
      return [env, pmrem, sun];
    },
  });
}
