import * as THREE from "three";
import { bench, shelves } from "./walk-goods";
import { archWall, arriving, block, column, doorLeaf, drum, mergeByMaterial, place, plane, linesOf, rib, type Arrive, type Model, type Part } from "./walk-models";
import { BRAND_WALLS, EXPOSURE, PLAIN_WALLS, UNTONE, makeMaterials, makePoster, makeReveal, makeWireMaterial, PALETTES, type Mirror, type Reveal } from "./walk-materials";
import { buildGoods, goodsOutlines, loadGoods, type GoodName, type Goods, type Placed, type Skin } from "./walk-props";
import { loadPeople, type Person } from "./walk-people";
import { makeSurfaces } from "./walk-textures";
import { benchAt, buildAt, cameraAt, doorsAt, DRAGS, dragAt, endAt, frontAt, paintAt, revealAt } from "./walk-timeline";

/* The Metadrob walk: three rooms in a row along z, one for each part of the product. In the first a showroom is
   built by drag and drop, in the second it is published and its doors open, in the third customers explore the
   products. The hand, the tray and the panels are drawn by walk-demo.tsx over this picture.
   Loaded on demand by walk.tsx. */

/** A point on the canvas, in CSS pixels. */
export type Spot = { x: number; y: number };
/** What walk-demo.tsx needs to know about a drawn picture. */
export interface FrameView {
  progress: number;
  /** How far the story has come. Ahead of `progress` when the visitor walks back. */
  story: number;
  width: number;
  height: number;
  /** Where the middle of a dragged thing is on screen. */
  held: (i: number) => Spot;
  /** Where the product with the card is, and the top of its handle. */
  featured: Spot;
  above: Spot;
}

export interface WalkScene {
  /** `p` places the camera, `story` is how much has been built. `clock` puts the shoppers at a moment of their
      round, in seconds, for the stills. */
  setProgress: (p: number, story: number, clock?: number) => void;
  setPaused: (paused: boolean) => void;
  resize: () => void;
  dispose: () => void;
}

export interface WalkOptions {
  canvas: HTMLCanvasElement;
  /** Phones: no shadows and fewer pixels. */
  lite: boolean;
  /** Where a thing lies in the tray on the page. */
  tray?: (i: number) => Spot | null;
  /** Called after every picture. */
  onFrame?: (view: FrameView) => void;
  /** Called once the first full frame is on screen. */
  onReady: () => void;
  /** Return true to stop building, when the page has gone away. */
  cancelled: () => boolean;
}

const POSTERS = "/projects/metadrob/walk/";
const BG = 0xf1e7d8;
const turn = Math.PI / 2;

type Poster = { src: string; w: number; h: number; x: number; y: number; z: number; ry: number };
/** One half of the front doors. It turns round its hinge at x, z. */
type Door = { x: number; z: number; side: number; model: Model };
type RoomPlan = { parts: Model; goods: Placed[]; posters: Poster[]; doors?: Door[]; start: number; centre: [number, number, number] };

const floor = (w: number, z0: number, z1: number): Part => {
  const p = plane(w, z1 - z0, 0.75, "floor");
  p.geo.rotateX(-turn).translate(0, 0, (z0 + z1) / 2);
  return p;
};

/** A side wall with raised panels, facing the middle of the room. */
function sideWall(x: number, z0: number, z1: number, h: number): Model {
  const s = Math.sign(x);
  const len = z1 - z0;
  const wall = plane(len, h, 0.6, "plaster");
  wall.geo.rotateY(-s * turn).translate(x, h / 2, (z0 + z1) / 2);
  const parts: Model = [wall];
  for (const y of [0.09, h - 0.12]) parts.push(...place(block(0.12, 0.18, len), x - s * 0.05, y - 0.09, (z0 + z1) / 2));
  return parts;
}

function framed(p: Poster): Model {
  const parts: Model = [];
  const t = 0.05;
  for (const s of [-1, 1]) {
    parts.push(...place(block(p.w + t * 2, t, 0.07, "metal"), 0, (s * (p.h + t)) / 2 - t / 2, 0));
    parts.push(...place(block(t, p.h, 0.07, "metal"), (s * (p.w + t)) / 2, -p.h / 2, 0));
  }
  return place(parts, p.x, p.y, p.z, p.ry);
}

/** Timber beams from wall to wall under the open sky. The sun draws them on the floor. */
const beams = (w: number, y: number, zs: number[]): Model => zs.flatMap((z) => place(block(w, 0.2, 0.14, "wood"), 0, y, z));

/** Collects the goods of a room. `near` ones are seen from close by and keep their full detail. */
function stock() {
  const goods: Placed[] = [];
  const add = (name: GoodName, x: number, y: number, z: number, ry = 0, k = 1, skin?: Skin, near = false, arrive?: Arrive) => void goods.push({ name, x, y, z, ry, k, skin, near, arrive });
  return { goods, add };
}

/** A plain gold plate over each handbag's clasp. */
function clasp(b: Placed): Model {
  const shape = new THREE.Shape().absellipse(0, 0, 0.098, 0.066, 0, Math.PI * 2);
  const plate = new THREE.ExtrudeGeometry(shape, { depth: 0.012, bevelEnabled: true, bevelThickness: 0.009, bevelSize: 0.009, bevelSegments: 3, curveSegments: 20 }).translate(0, 0.588, 0.258);
  return place([{ mat: "metal", geo: plate }], b.x, b.y, b.z, b.ry, b.k);
}

const BAGS = ["tan", "olive", "cream", "clay", "espresso"];
const DOOR = { r: 2.2, spring: 2.9, z: 8 };

/** Something that is dragged in from the tray. Its shapes stand on their own origin; `x, y, z` is where it belongs. */
type Item = { x: number; y: number; z: number; tall: number; parts: Model; goods: Placed[] };

const ROWS = [0.4, 1.25, 2.1];
/** A shelf full of bags, standing on its own origin. */
function bagShelf(shift: number, messengerAt: number): { parts: Model; goods: Placed[] } {
  const { goods, add } = stock();
  ROWS.forEach((y, r) => [-0.6, 0.6].forEach((dx, c) => {
    if (r === 1 && c === messengerAt) add("messenger", dx, y, 0.03, 0, 0.6);
    else add("bag", dx, y, 0.03, 0, 0.48, BAGS[(r * 2 + c + shift) % 5]);
  }));
  return { goods, parts: [...shelves(2.5, ROWS), ...goods.filter((g) => g.name === "bag").flatMap(clasp)] };
}
const moved = (list: Placed[], x: number, z: number, arrive?: Arrive): Placed[] => list.map((g) => ({ ...g, x: g.x + x, z: g.z + z, arrive }));

/** In the order of the tray: two bags, a shelf and a plant. */
function items(): Item[] {
  const bag = (skin: string, ry: number) => {
    const { goods, add } = stock();
    add("bag", 0, 0, 0, ry, 0.85, skin, true);
    return { goods, parts: clasp(goods[0]) };
  };
  const plant = stock();
  plant.add("plant", 0, 0, 0, 1, 1.05);
  return [
    { x: -2.35, y: 0.55, z: -0.2, tall: 0.75, ...bag("olive", 0.4) },
    { x: 2.35, y: 0.55, z: -0.2, tall: 0.75, ...bag("clay", -0.4) },
    { x: 4.5, y: 0, z: -5.45, tall: 2.8, ...bagShelf(0, 1) },
    { x: -4.2, y: 0, z: -1.9, tall: 1.3, goods: plant.goods, parts: [] },
  ];
}

/** Room one. The plinths stand ready; the items above are dragged in and the rest follows by itself. */
function buildRoom(): RoomPlan {
  const { goods, add } = stock();
  const posters: Poster[] = [
    { src: "bags-1.webp", w: 1.7, h: 2.55, x: -6.38, y: 2.35, z: 2.2, ry: turn },
    { src: "bags-2.webp", w: 1.7, h: 2.55, x: 6.38, y: 2.35, z: 2.2, ry: -turn },
  ];
  const parts: Model = [
    floor(13, -12, 8),
    ...place(archWall(13, 6, 5.2, 2.2, 0.5), 0, 0, -6),
    ...sideWall(-6.5, -6, 8, 6),
    ...sideWall(6.5, -6, 8, 6),
    ...beams(13, 5.7, [-3.6, -1.2, 1.2, 3.6, 6]),
    ...drum(0.95, 0.8),
    ...posters.flatMap(framed),
  ];
  add("bag", 0, 0.8, 0, -0.32, 1, "tan", true);
  parts.push(...clasp(goods[0]));
  for (const s of [-1, 1]) {
    parts.push(...place(drum(0.62, 0.55), s * 2.35, 0, -0.2));
    parts.push(...arriving(place(block(1.3, 0.72, 0.9, "wood"), s * 4.6, 0, 2.4, -s * 0.5), [s * 2, 0, 0, 0.2]));
    add(s < 0 ? "messenger" : "duffel", s * 4.6, 0.72, 2.4, -s * 0.7, s < 0 ? 0.95 : 0.85, undefined, true, [0, 1.2, 0, 0.6]);
    add("plant", s * 2.1, 0, -9.4, s * 2, 1.35);
  }
  const shelf = bagShelf(2, 0);
  parts.push(...arriving(place(shelf.parts, -4.5, 0, -5.45), [-3, 0, 0, 0.05]));
  goods.push(...moved(shelf.goods, -4.5, -5.45, [-3, 0, 0, 0.05]));
  add("plant", 5.6, 0, -2.6, 1, 1.05, undefined, false, [1.6, 0, 0, 0.4]);
  return { parts, goods, posters, start: -20, centre: [0, 1.5, 0] };
}

/** Room two: the front of the showroom, with its doors. */
function publishRoom(): RoomPlan {
  const { goods, add } = stock();
  const pictures: Poster[] = [-1, 1].map((s) => ({ src: s < 0 ? "bags-1.webp" : "bags-2.webp", w: 1.7, h: 2.55, x: s * 4.7, y: 2.4, z: DOOR.z + 0.38, ry: 0 }));
  const posters: Poster[] = [{ src: "sign:The Bag Shop", w: 4.2, h: 0.66, x: 0, y: 5.95, z: DOOR.z + 0.34, ry: 0 }, ...pictures];
  const parts: Model = [floor(17, DOOR.z, 22), ...place(archWall(17, 7.2, DOOR.r * 2, DOOR.spring, 0.6), 0, 0, DOOR.z), ...sideWall(-8.5, DOOR.z, 22, 6.5), ...sideWall(8.5, DOOR.z, 22, 6.5), ...beams(17, 6.7, [12.2, 14.6, 17, 19.4]), ...pictures.flatMap(framed)];
  for (const s of [-1, 1]) {
    parts.push(...place(bench(2.2, s < 0 ? "clothRust" : "clothSage"), s * 7.4, 0, 13.4, -s * turn));
    add("plant", s * 3.2, 0, DOOR.z + 0.95, s * 1.4, 1.0, undefined, true);
    add("plant", s * 7.4, 0, DOOR.z + 1.1, s * 2.2, 1.25);
  }
  return { parts, goods, posters, doors: [-1, 1].map((s) => ({ x: s * DOOR.r, z: DOOR.z + 0.3, side: -s, model: doorLeaf(-s, DOOR.r, DOOR.spring) })), start: 7.4, centre: [0, 2, 8.3] };
}

/** The bag with the card, in room three. */
const FEATURED = new THREE.Vector3(1.95, 1.05, 33.2);

/** Room three: the products, with customers among them. */
function customerRoom(): RoomPlan {
  const { goods, add } = stock();
  const posters: Poster[] = [
    { src: "bags-2.webp", w: 1.9, h: 2.85, x: -8.38, y: 2.6, z: 29.9, ry: turn },
    { src: "bags-1.webp", w: 1.9, h: 2.85, x: 8.38, y: 2.6, z: 29.9, ry: -turn },
  ];
  const parts: Model = [floor(17, 22, 44), ...place(archWall(17, 8.6, 6, 3.4, 0.7), 0, 0, 22), ...sideWall(-8.5, 22, 44, 5.4), ...sideWall(8.5, 22, 44, 5.4), ...posters.flatMap(framed)];
  for (const z of [24.6, 28.2, 31.8, 35.4, 39]) {
    parts.push(...place(rib(7.3, 4.6, 0.13), 0, 0, z));
    for (const s of [-1, 1]) parts.push(...place(column(4.6, 0.32), s * 7.3, 0, z));
  }
  for (const a of [0.5, 1.02, Math.PI - 1.02, Math.PI - 0.5]) parts.push(...place(block(0.14, 0.14, 14.6, "wood"), Math.cos(a) * 7.3, 4.6 + Math.sin(a) * 7.3, 31.8));
  for (const s of [-1, 1]) {
    const right = s > 0;
    const shelf = bagShelf(right ? 3 : 1, right ? 1 : 0);
    parts.push(...place(shelf.parts, s * 5.4, 0, 22.65));
    goods.push(...moved(shelf.goods, s * 5.4, 22.65));
    const show = (x: number, z: number, r: number, h: number, skin: string, k: number, near = false) => {
      parts.push(...place(drum(r, h), s * x, 0, z));
      add("bag", s * x, h, z, -s * 0.45, k, skin, near);
      parts.push(...clasp(goods[goods.length - 1]));
    };
    show(1.95, 33.2, 0.72, 0.6, right ? "clay" : "olive", 0.95, true);
    show(3.6, 30.2, 0.62, 0.9, right ? "cream" : "tan", 0.85, true);
    show(3.2, 26.2, 0.7, 0.6, right ? "tan" : "cream", 0.9);
    parts.push(...place(block(1.3, 0.72, 0.9, "wood"), s * 5.4, 0, 28.6));
    add(right ? "duffel" : "messenger", s * 5.4, 0.72, 28.6, -s * 0.5, 0.9);
    add("plant", s * 7.4, 0, 26.4, s, 1.15);
    add("plant", s * 5.6, 0, 33.6, s * 2, 1.1, undefined, true);
  }
  return { parts, goods, posters, start: 21.2, centre: [0, 3, 22] };
}

/** A soft morning sky: cream at the horizon, pale blue above, thin clouds. */
function makeSky() {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: { uFill: { value: 0 } },
    vertexShader: `varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); gl_Position.z = gl_Position.w * 0.99999; }`,
    fragmentShader: `
      varying vec3 vDir; uniform float uFill;
      ${UNTONE}
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
      float fbm(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++) { s += a * n(p); p = p * 2.03 + 7.1; a *= 0.5; } return s; }
      void main(){
        vec3 d = normalize(vDir);
        float up = max(d.y, 0.0);
        vec3 col = mix(vec3(0.97, 0.92, 0.84), vec3(0.66, 0.78, 0.85), smoothstep(0.0, 0.55, up));
        col = mix(col, vec3(0.93, 0.87, 0.78), smoothstep(0.02, -0.12, d.y));
        vec2 q = d.xz / (up + 0.22) * 1.5 + 3.7;
        float c = fbm(q + fbm(q * 0.7) * 0.9);
        col = mix(col, vec3(0.985, 0.965, 0.93), smoothstep(0.42, 0.8, c) * smoothstep(-0.02, 0.14, d.y) * 0.8);
        // brighter while the room reflections are baked, so the sky fills the shadows
        gl_FragColor = vec4(uFill > 0.5 ? col : untone(col), 1.0);
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(60, 32, 20), mat);
  mesh.frustumCulled = false;
  // after everything solid, so only the sky that shows is worked out
  mesh.renderOrder = 1;
  return { mesh, mat };
}

const nextFrame = () => new Promise<void>((r) => setTimeout(r, 0));

export async function createWalkScene({ canvas, lite, tray, onFrame, onReady, cancelled }: WalkOptions): Promise<WalkScene | null> {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
  // asking for errors makes the browser wait for every shader, so only while developing
  renderer.debug.checkShaderErrors = import.meta.env.DEV;
  renderer.setClearColor(BG, 1);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = EXPOSURE;
  renderer.shadowMap.enabled = !lite;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(BG, 0.003);
  const camera = new THREE.PerspectiveCamera(42, 1, 0.08, 140);

  const pmrem = new THREE.PMREMGenerator(renderer);

  // One real light: the sun, in lux, low enough to throw the beams and door frames across the floor.
  // There is no flat ambient light. Fill comes from each room's own surroundings, baked below.
  const sun = new THREE.DirectionalLight(0xffecd6, 4);
  sun.position.set(-14, 20, 40);
  sun.target.position.set(0, 0, 17);
  sun.castShadow = !lite;
  sun.shadow.mapSize.set(4096, 4096);
  Object.assign(sun.shadow.camera, { left: -32, right: 32, top: 26, bottom: -26, near: 1, far: 90 });
  sun.shadow.normalBias = 0.04;
  sun.shadow.bias = -0.0005;
  sun.shadow.radius = 4;
  scene.add(sun, sun.target);

  const sky = makeSky();
  scene.add(sky.mesh);

  const bin: { dispose: () => void }[] = [renderer, pmrem, sky.mat, sky.mesh.geometry];

  // the floor's mirror: the scene drawn again from below the floor, at reduced size
  const mirrorTarget = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
  const mirrorCam = new THREE.PerspectiveCamera();
  const mirror: Mirror = { uMirror: { value: mirrorTarget.texture }, uMirrorMatrix: { value: new THREE.Matrix4() }, uMirrorOn: { value: 0 } };
  bin.push(mirrorTarget);

  // The picture is drawn here in linear light, then tone mapped onto the canvas. The mirror and the baked
  // reflections are linear too, so every material needs compiling only once.
  const picture = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4, stencilBuffer: true });
  const develop = new THREE.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: { tPicture: { value: picture.texture } },
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader: "varying vec2 vUv; uniform sampler2D tPicture; void main(){ gl_FragColor = vec4(texture2D(tPicture, vUv).rgb, 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}",
  });
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), develop);
  sheet.frustumCulled = false;
  bin.push(picture, develop, sheet.geometry);
  const rooms: { group: THREE.Group; solid: THREE.Group; wires: THREE.LineSegments[]; rv: Reveal; start: number; full: number; floor?: THREE.Mesh; mats: THREE.MeshStandardMaterial[]; swap: { mesh: THREE.Mesh; cut: THREE.Material; plain: THREE.Material }[] }[] = [];

  let dead = false;
  let plainReady = false;
  const dispose = () => {
    if (dead) return;
    dead = true;
    cancelAnimationFrame(raf);
    window.removeEventListener("pointermove", onPointer);
    bin.reverse().forEach((b) => b.dispose());
  };

  let progress = 0;
  let story = 0;
  // posters that have arrived: each one means the picture on screen is out of date
  let loaded = 0;
  let paused = false;
  let raf = 0;
  const aim = { x: 0, y: 0 };
  const lean = { x: 0, y: 0 };
  const onPointer = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    aim.x = e.clientX / window.innerWidth - 0.5;
    aim.y = e.clientY / window.innerHeight - 0.5;
  };

  // the goods download while the surfaces are made
  const painting = makeSurfaces(lite ? 256 : 512);
  const plans: RoomPlan[] = [];
  for (const plan of [buildRoom, publishRoom, customerRoom]) {
    plans.push(plan());
    await nextFrame();
  }
  const wanted = items().slice(0, DRAGS);
  let goods!: Goods;
  let trouble: unknown;
  const download = loadGoods([...plans, ...wanted].flatMap((p) => p.goods), lite).then(
    (g) => {
      goods = g;
      if (dead) g.dispose();
      else bin.push(g);
    },
    (e: unknown) => void (trouble = e ?? new Error("models")),
  );

  const reveals = plans.map((p) => makeReveal(...p.centre));
  let people: Person[] = [];
  const arrive = loadPeople(lite, reveals[2], sun.position.clone().sub(sun.target.position)).then((g) => {
    people = g.people;
    if (dead) g.dispose();
    else bin.push(g);
  });

  // The light of the sky, and the last step of every picture, are made ready while the files download.
  await nextFrame();
  if (cancelled()) {
    dispose();
    return null;
  }
  const size = lite ? 128 : 256;
  const skyOnly = new THREE.Scene();
  sky.mat.uniforms.uFill.value = 1;
  skyOnly.add(sky.mesh);
  const outside = pmrem.fromScene(skyOnly, 0, 0.1, 100, { size });
  scene.add(sky.mesh);
  bin.push(outside);
  const developed = renderer.compileAsync(sheet, camera);

  const [painted] = await Promise.all([painting, download, arrive, developed]);
  const { surfaces } = painted;
  bin.push(painted);
  if (cancelled()) {
    dispose();
    return null;
  }
  // without its goods the shop makes no sense: the page falls back to its pictures
  if (trouble) {
    dispose();
    throw trouble;
  }

  // hand the pictures to the graphics card a few at a time, so the page never freezes for long
  let since = performance.now();
  for (const t of [...painted.all, ...goods.textures]) {
    renderer.initTexture(t);
    if (performance.now() - since < 12) continue;
    await nextFrame();
    if (cancelled()) {
      dispose();
      return null;
    }
    since = performance.now();
  }

  const doors: { hinge: THREE.Group; side: number }[] = [];
  // one part at a time, letting the page breathe in between
  for (const plan of plans) {
    await nextFrame();
    if (cancelled()) {
      dispose();
      return null;
    }
    const { parts, posters, start } = plan;
    const merged = mergeByMaterial(parts);
    await nextFrame();
    const wireGeo = linesOf(parts, goodsOutlines(plan.goods, goods));
    if (cancelled()) {
      dispose();
      return null;
    }
    await nextFrame();
    const rv = reveals[rooms.length];
    const mats = makeMaterials(rv, surfaces, mirror, PALETTES[rooms.length]);
    const plain = makeMaterials(null, surfaces, mirror, PALETTES[rooms.length]);
    const swap: (typeof rooms)[number]["swap"] = [];
    const group = new THREE.Group();
    const solid = new THREE.Group();
    let floorMesh: THREE.Mesh | undefined;
    for (const [key, geo] of merged) {
      const mesh = new THREE.Mesh(geo, plain[key]);
      swap.push({ mesh, cut: mats[key], plain: plain[key] });
      mesh.castShadow = key !== "floor" && key !== "glow";
      mesh.receiveShadow = key !== "glow";
      // nearest shop first, and its goods before its walls, so hidden pixels are skipped
      mesh.renderOrder = -2 * rooms.length - (key === "floor" || key === "plaster" ? 1 : 2);
      if (key === "floor") floorMesh = mesh;
      solid.add(mesh);
      bin.push(geo);
    }
    const own: THREE.MeshStandardMaterial[] = [];
    for (const g of buildGoods(plan.goods, goods, rv, lite, surfaces.leather.normalMap)) {
      const mesh = new THREE.Mesh(g.geo, g.plain);
      swap.push({ mesh, cut: g.cut, plain: g.plain });
      own.push(g.cut, g.plain);
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.renderOrder = -2 * rooms.length - 2;
      solid.add(mesh);
      bin.push(g.geo);
    }
    bin.push(...Object.values(mats), ...Object.values(plain), ...own);
    for (const p of posters) {
      const made = makePoster(p.src, POSTERS, rv, p.w / p.h, () => void loaded++);
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(p.w, p.h), made.material);
      mesh.position.set(p.x, p.y, p.z);
      mesh.rotation.y = p.ry;
      solid.add(mesh);
      own.push(made.material);
      bin.push(made, mesh.geometry);
    }
    const wireMat = makeWireMaterial(rv);
    const wire = new THREE.LineSegments(wireGeo, wireMat);
    bin.push(wireGeo, wireMat);
    const wires = [wire];
    for (const d of plan.doors ?? []) {
      const hinge = new THREE.Group();
      hinge.position.set(d.x, 0, d.z);
      for (const [key, geo] of mergeByMaterial(d.model)) {
        const mesh = new THREE.Mesh(geo, plain[key]);
        swap.push({ mesh, cut: mats[key], plain: plain[key] });
        mesh.castShadow = mesh.receiveShadow = true;
        mesh.renderOrder = -2 * rooms.length - 2;
        hinge.add(mesh);
        bin.push(geo);
      }
      const lines = linesOf(d.model, []);
      wires.push(new THREE.LineSegments(lines, wireMat));
      hinge.add(wires[wires.length - 1]);
      bin.push(lines);
      solid.add(hinge);
      doors.push({ hinge, side: d.side });
    }
    if (rooms.length === 2) {
      for (const p of people) {
        group.add(p.root);
        own.push(p.material);
      }
    }
    group.add(solid, wire);
    scene.add(group);
    rooms.push({ group, solid, wires, rv, start, full: [18, 18.5, 26.5][rooms.length], floor: floorMesh, mats: [...Object.values(mats), ...Object.values(plain), ...own], swap });
  }

  // what is dragged in: each has its own reveal, so it can turn real as soon as it is dropped
  type Held = { group: THREE.Group; wire: THREE.LineSegments; rv: Reveal; home: THREE.Vector3; tall: number; size: number; mats: THREE.MeshStandardMaterial[]; swap: { mesh: THREE.Mesh; cut: THREE.Material; plain: THREE.Material }[] };
  const held: Held[] = [];
  for (const item of wanted) {
    await nextFrame();
    if (cancelled()) {
      dispose();
      return null;
    }
    const home = new THREE.Vector3(item.x, item.y, item.z);
    const rv = makeReveal(item.x, item.y + item.tall / 2, item.z);
    // drawn in the accent colour while it is carried, see walk-materials.ts
    const carried: Arrive = [0, 0, 0, 0.5];
    const parts = arriving(item.parts, carried);
    const own = item.goods.map((g) => ({ ...g, arrive: carried }));
    const cutMats = makeMaterials(rv, surfaces, mirror, PALETTES[0]);
    const plainMats = makeMaterials(null, surfaces, mirror, PALETTES[0]);
    const group = new THREE.Group();
    const swap: Held["swap"] = [];
    const mats: THREE.MeshStandardMaterial[] = [...Object.values(cutMats), ...Object.values(plainMats)];
    const add = (geo: THREE.BufferGeometry, cut: THREE.Material, plain: THREE.Material) => {
      const mesh = new THREE.Mesh(geo, cut);
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.renderOrder = -2;
      swap.push({ mesh, cut, plain });
      group.add(mesh);
      bin.push(geo);
    };
    for (const [key, geo] of mergeByMaterial(parts)) add(geo, cutMats[key], plainMats[key]);
    for (const g of buildGoods(own, goods, rv, lite, surfaces.leather.normalMap)) {
      add(g.geo, g.cut, g.plain);
      mats.push(g.cut, g.plain);
    }
    const lines = linesOf(parts, goodsOutlines(own, goods));
    const wireMat = makeWireMaterial(rv);
    const wire = new THREE.LineSegments(lines, wireMat);
    wire.frustumCulled = false;
    group.add(wire);
    group.position.copy(home);
    rooms[0].group.add(group);
    rooms[0].mats.push(...mats);
    bin.push(lines, wireMat, ...mats);
    held.push({ group, wire, rv, home, tall: item.tall, size: item.tall * 0.75 + 0.6, mats, swap });
  }

  // the shop's walls, in both versions of their material
  const walls = rooms[0].swap.flatMap((m) => (m.cut instanceof THREE.MeshStandardMaterial && m.cut.color.getHex() === BRAND_WALLS ? [m.cut, m.plain as THREE.MeshStandardMaterial] : []));
  const plainWalls = new THREE.Color(PLAIN_WALLS);
  const brandWalls = new THREE.Color(BRAND_WALLS);

  // seconds the shoppers have been walking
  let clock = 0;
  // the shadows are first drawn with the doors open and everything in its place
  let doorsDrawn = 1;
  const view = new THREE.Frustum();
  const viewMatrix = new THREE.Matrix4();
  const ball = new THREE.Sphere();
  /** Is anyone in the picture? If not, there is nothing to redraw while the page is still. */
  const company = () => {
    view.setFromProjectionMatrix(viewMatrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    return people.some((p) => {
      if (!rooms[2].group.visible) return false;
      ball.set(p.root.position, 1.6);
      return view.intersectsSphere(ball);
    });
  };

  const from = new THREE.Vector3();
  /** Puts each dragged thing where the hand has it: in the tray, on its way, or in its place. */
  const carry = () => {
    const w = canvas.clientWidth || 1;
    const h = canvas.clientHeight || 1;
    held.forEach((t, i) => {
      const { reach, carry: way, drop, fill } = dragAt(i, story);
      t.group.visible = reach >= 1;
      if (!t.group.visible) return;
      // it starts close to the eye, in front of its picture in the tray, and small
      const s = tray?.(i) ?? { x: w / 2, y: h * 0.8 };
      from.set((s.x / w) * 2 - 1, 1 - (s.y / h) * 2, 0.5).unproject(camera).sub(camera.position).normalize().multiplyScalar(camera.position.distanceTo(t.home) * 0.42).add(camera.position);
      const k = THREE.MathUtils.lerp(0.42 * Math.min(1, 0.62 / t.tall), 1, way);
      from.y -= (t.tall / 2) * k;
      t.group.scale.setScalar(k);
      t.group.position.lerpVectors(from, t.home, way);
      t.group.position.y += 0.3 * way * (1 - drop);
      t.rv.uB.value = drop < 1 ? 0.501 : 1.2;
      const done = fill >= 1;
      t.rv.uR.value = fill > 0 ? t.size * 1.35 * fill : -1;
      t.wire.visible = !done;
      for (const m of t.swap) m.mesh.material = done && plainReady ? m.plain : m.cut;
    });
  };

  const mark = new THREE.Vector3();
  const onScreen = (v: THREE.Vector3): Spot => {
    v.project(camera);
    return { x: ((v.x + 1) / 2) * canvas.clientWidth, y: ((1 - v.y) / 2) * canvas.clientHeight };
  };
  const view3d: FrameView = {
    progress: 0,
    story: 0,
    width: 0,
    height: 0,
    held: (i) => {
      const t = held[i];
      return onScreen(mark.set(0, t.tall / 2, 0).multiplyScalar(t.group.scale.x).add(t.group.position));
    },
    featured: { x: 0, y: 0 },
    above: { x: 0, y: 0 },
  };

  const look = new THREE.Vector3();
  const frame = (reflect = true) => {
    const { pos, look: l } = cameraAt(progress);
    const reach = 0.16 + pos[2] * 0.012;
    camera.position.set(pos[0] + lean.x * reach, pos[1] - lean.y * reach * 0.6, pos[2]);
    look.set(...l);
    // on a tall screen the opening bag sits in the middle and lower down, clear of the text above it
    if (camera.aspect < 0.9) {
      const opening = Math.max(0, 1 - progress / 0.11);
      look.x *= 1 - opening;
      look.y += 0.24 * opening;
    }
    // make room for the text at the top, and in the first room for the tray at the bottom
    const front = frontAt(progress);
    const bench = benchAt(progress);
    const tall = camera.aspect < 0.9;
    look.y += tall ? 2.4 * front - 0.1 * bench : 0.4 * front - 0.25 * bench;
    look.x -= tall ? 0 : 2.4 * front;
    if (tall) {
      // a narrow screen turns towards the bag with the card
      const end = endAt(progress);
      camera.position.x += 0.7 * end;
      // and steps back in the first room, so the bags at the sides fit
      camera.position.z += 1.7 * bench;
      look.x += 2.7 * end;
    }
    camera.position.z += tall ? 0 : Math.max(0, 1.6 - camera.aspect) * 3.5 * front;
    camera.lookAt(look);
    camera.updateMatrixWorld();
    rooms.forEach((r, i) => {
      r.group.visible = pos[2] > r.start - 0.5;
      const R = revealAt(i, story);
      // below zero there is no real part at all, only the drawing
      r.rv.uR.value = R > 0.01 ? R : -1;
      // once a room is real all over, its lines and the cut are switched off
      const done = R >= r.full;
      r.wires.forEach((w) => (w.visible = !done));
      for (const m of r.swap) m.mesh.material = done && plainReady ? m.plain : m.cut;
      if (i === 2 && r.group.visible) people.forEach((p) => {
        p.outline.visible = !done;
        p.move(clock);
      });
    });
    rooms[0].rv.uB.value = buildAt(story) * 1.2;
    walls.forEach((m) => m.color.lerpColors(plainWalls, brandWalls, paintAt(story)));
    const open = doorsAt(story);
    if (open !== doorsDrawn) {
      doorsDrawn = open;
      doors.forEach((d) => (d.hinge.rotation.y = -d.side * open * 1.9));
      renderer.shadowMap.needsUpdate = true;
    }
    carry();
    if (!lite && reflect) drawMirror();
    renderer.setRenderTarget(picture);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.render(sheet, camera);
    if (!onFrame || !started) return;
    Object.assign(view3d, { progress, story, width: canvas.clientWidth, height: canvas.clientHeight, featured: onScreen(mark.copy(FEATURED)), above: onScreen(mark.set(FEATURED.x, 1.5, FEATURED.z)) });
    onFrame(view3d);
  };

  const drawMirror = () => {
    mirrorCam.projectionMatrix.copy(camera.projectionMatrix);
    mirrorCam.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
    mirrorCam.position.set(camera.position.x, -camera.position.y, camera.position.z);
    mirrorCam.up.set(0, -1, 0);
    mirrorCam.lookAt(look.x, -look.y, look.z);
    mirrorCam.updateMatrixWorld();
    mirror.uMirrorMatrix.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(mirrorCam.projectionMatrix).multiply(mirrorCam.matrixWorldInverse);
    const near = rooms.map((r) => r.group.visible);
    people.forEach((p) => p.shade.forEach((s) => (s.visible = false)));
    // only the rooms close enough to show in the polish
    rooms.forEach((r, i) => {
      if (r.floor) r.floor.visible = false;
      if (rooms[i + 2]?.group.visible) r.group.visible = false;
    });
    renderer.setRenderTarget(mirrorTarget);
    renderer.clear();
    renderer.render(scene, mirrorCam);
    renderer.setRenderTarget(null);
    people.forEach((p) => p.shade.forEach((s) => (s.visible = true)));
    rooms.forEach((r, i) => {
      if (r.floor) r.floor.visible = true;
      r.group.visible = near[i];
    });
  };

  // Shadows are drawn again only when the doors move. The shoppers bring their own.
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;

  // Draws when the view changes, and while shoppers are in the picture: 60 times a second, or 30 on a computer
  // that cannot keep that up. If frames come slowly while scrolling, it drops the resolution
  // a step, and draws one full-sharpness picture once the view is still again.
  let drawn = "";
  let last = 0;
  let slow = 0;
  let scale = 1;
  let still = 0;
  let sharp = false;
  let count = 0;
  let average = 16;
  let before = 0;
  let settled = false;
  let ticked = 0;
  let shown = 0;
  let lag = 0;
  let every = 15;
  let late = 0;
  const loop = (now: number) => {
    if (dead || paused) return;
    raf = requestAnimationFrame(loop);
    if (ticked) clock += Math.min(100, now - ticked) / 1000;
    ticked = now;
    lean.x += (aim.x - lean.x) * 0.06;
    lean.y += (aim.y - lean.y) * 0.06;
    const key = [progress.toFixed(5), story.toFixed(5), lean.x.toFixed(3), lean.y.toFixed(3), loaded].join();
    if (key === drawn) {
      last = 0;
      // the last frame of a scroll may have used the reflection from the one before
      if (still === 0) frame();
      still++;
      if (scale < 1 && !sharp && still > 12 && lag < 12) {
        sharp = true;
        resize();
      } else if (now - shown > every && company()) {
        // when most frames miss 60 a second, an even 30 looks smoother
        if (every < 30) {
          late = now - shown > 21 ? late + 1 : Math.max(0, late - 0.5);
          if (late > 24) every = 30;
        }
        // full sharpness is only kept if this computer can also keep the shoppers moving
        if (sharp) lag = now - shown > 60 ? lag + 1 : Math.max(0, lag - 0.5);
        if (sharp && lag >= 12) {
          sharp = false;
          resize();
        } else frame(++count % 2 === 0);
        shown = now;
      }
      return;
    }
    drawn = key;
    shown = now;
    still = 0;
    if (sharp) {
      sharp = false;
      resize();
    }
    const dt = last ? now - last : 0;
    last = now;
    if (dt > 0 && dt < 400) average += (dt - average) * 0.12;
    slow = dt > 24 && dt < 400 ? slow + 1 : Math.max(0, slow - 0.5);
    if (slow > 14 && !settled) {
      slow = 0;
      // when the last step down did not help, pixels are not the problem: take it back and stop there
      if (before && average > before * 0.94) {
        scale /= 0.85;
        settled = true;
      } else {
        before = average;
        scale *= 0.85;
        settled = scale < 0.65;
      }
      resize();
    }
    // the floor's reflection is soft, so while scrolling every other frame is enough
    frame(++count % 2 === 0);
  };

  const resize = () => {
    const w = canvas.clientWidth || 1;
    const h = canvas.clientHeight || 1;
    // at most about 1.7 million pixels, so a large screen costs no more than a laptop
    const most = Math.sqrt((lite ? 0.8e6 : 1.7e6) / (w * h));
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, most) * (sharp ? 1 : scale));
    renderer.setSize(w, h, false);
    picture.setSize(canvas.width, canvas.height);
    if (!lite) mirrorTarget.setSize(Math.round(w * 0.42), Math.round(h * 0.42));
    camera.aspect = w / h;
    // keep about the same width of the scene in view on narrow screens
    camera.fov = camera.aspect >= 1.4 ? 42 : Math.min(72, (2 * Math.atan(Math.tan((42 * Math.PI) / 360) * Math.pow(1.4 / camera.aspect, 0.62)) * 180) / Math.PI);
    camera.updateProjectionMatrix();
    if (started) frame();
  };

  let started = false;
  window.addEventListener("pointermove", onPointer, { passive: true });
  resize();
  started = true;
  // Bake each room's surroundings into an environment map, with everything solid and lit. Metal and leather
  // then reflect the actual store, and shaded sides are filled by light from the walls and the sky.
  // This also draws the shadow maps.
  const reflect = (r: (typeof rooms)[number], env: THREE.Texture) =>
    r.mats.forEach((m) => {
      m.envMap = env;
      m.envMapIntensity = 0.92;
    });
  rooms.forEach((r) => {
    // the sky stands in at first: the same kind of map, so the shaders stay the same when it is swapped
    reflect(r, outside.texture);
    r.group.visible = r.solid.visible = true;
    r.wires.forEach((w) => (w.visible = true));
    r.rv.uR.value = 500;
    r.swap.forEach((m) => (m.mesh.material = m.cut));
  });
  held.forEach((t) => (t.rv.uR.value = 500));
  doors.forEach((d) => (d.hinge.rotation.y = -d.side * 1.9));
  // Compiles in the background, so the page stays smooth meanwhile.
  const compile = () => {
    renderer.setRenderTarget(picture);
    const job = renderer.compileAsync(scene, camera);
    renderer.setRenderTarget(null);
    return job;
  };
  await compile();
  rooms.forEach((r) => r.wires.forEach((w) => (w.visible = false)));
  // the baked light stays the same wherever the shoppers are
  people.forEach((p) => (p.root.visible = false));
  const probes = [new THREE.Vector3(0, 1.9, 2.6), new THREE.Vector3(0, 2.2, 14), new THREE.Vector3(0, 2.4, 32)];
  for (let i = 0; i < rooms.length; i++) {
    await nextFrame();
    if (cancelled()) {
      dispose();
      return null;
    }
    const env = pmrem.fromScene(scene, 0, 0.1, 100, { size, position: probes[i] });
    bin.push(env);
    reflect(rooms[i], env.texture);
  }
  people.forEach((p) => (p.root.visible = true));
  sky.mat.uniforms.uFill.value = 0;
  mirror.uMirrorOn.value = lite ? 0 : 1;
  frame();
  onReady();
  raf = requestAnimationFrame(loop);

  // The faster materials for finished rooms can follow once the scene is showing.
  const parts = [...rooms, ...held];
  const showing = parts.map((r) => r.swap.map((m) => m.mesh.material));
  parts.forEach((r) => r.swap.forEach((m) => (m.mesh.material = m.plain)));
  void compile().then(() => (plainReady = true));
  parts.forEach((r, i) => r.swap.forEach((m, j) => (m.mesh.material = showing[i][j])));

  return {
    setProgress: (p, s, at) => {
      progress = p;
      story = s;
      if (at !== undefined) clock = at;
    },
    setPaused: (v) => {
      if (v === paused) return;
      paused = v;
      cancelAnimationFrame(raf);
      ticked = 0;
      if (!v && !dead) raf = requestAnimationFrame(loop);
    },
    resize,
    dispose,
  };
}
