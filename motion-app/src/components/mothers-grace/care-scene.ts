import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { smooth } from "@/components/metadrob/walk-timeline";
import { appAt, cameraAt, panelAt, toyAt, warmAt } from "./care-timeline";
import { COLS, makeFolders, makePages, makeSheets, rng, ROWS } from "./care-paper";
import { makeTeddy } from "./care-teddy";

/* The paper room. Everything is placed by two numbers: `p` is where the camera is, `s` how far the story has come.
   The app screen is cut into one tile per sheet of paper. When the last sheet has landed, they are the app. */

export interface CareScene {
  setProgress: (p: number, s: number) => void;
  setPaused: (v: boolean) => void;
  resize: () => void;
  dispose: () => void;
}

const APP = "/projects/mothers-grace/screen-room.webp";
/** The screen: size, middle and turn. */
const SCREEN = { w: 4.4, h: 2.54, at: new THREE.Vector3(1.15, 2.3, -1.1), turn: -0.1 };
const TEDDY = { x: -1.62, z: 0.75, h: 0.72 };

const COVERS = [0xe3bf83, 0xe3bf83, 0xd9ad6c, 0xf3e6cd, 0xf6efe2, 0xe88a68, 0x8fb3c4, 0xeac25e];
// x, z, height, and when the pile starts to grow. The first ones are there from the start.
const PILES: [number, number, number, number][] = [
  [TEDDY.x, TEDDY.z, TEDDY.h, 0], [-2.75, -0.5, 1.15, 0], [-0.55, -0.8, 0.62, 0], [-3.5, 0.9, 0.5, 0], [0.75, 0.35, 0.34, 0], [-1.7, -1.7, 1.5, 0],
  [1.0, -0.75, 1.5, 0.12], [2.05, -1.2, 2.0, 0.13], [-3.75, -1.2, 1.8, 0.14], [3.05, -0.4, 1.25, 0.16], [2.05, 0.65, 0.78, 0.17], [0.15, -1.9, 1.75, 0.18],
  [3.75, -1.7, 2.3, 0.19], [-0.3, 1.05, 0.46, 0.2], [3.6, 0.85, 0.62, 0.21], [-2.75, -2.1, 2.35, 0.185], [1.25, 1.45, 0.36, 0.23], [-4.6, 0.1, 1.2, 0.2],
];
// x, z, turn, and when it lands
const BOXES: [number, number, number, number][] = [[-2.75, 1.65, 0.35, 0], [2.85, 1.75, -0.4, 0.2], [0.55, -2.7, 0.2, 0.24], [4.5, -0.5, -0.9, 0.26]];

const nextFrame = () => new Promise<void>((r) => setTimeout(r));
const clamp = (v: number) => Math.min(1, Math.max(0, v));
/** Arrives a little too big, then settles. */
const pop = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2);

export async function createCareScene({ canvas, lite, cancelled, onReady }: { canvas: HTMLCanvasElement; lite: boolean; cancelled: () => boolean; onReady: () => void }): Promise<CareScene | null> {
  const app = await new THREE.TextureLoader().loadAsync(APP);
  app.colorSpace = THREE.SRGBColorSpace;
  app.anisotropy = 16;
  const pages = makePages(lite ? 1 : 2);
  if (cancelled()) {
    app.dispose();
    pages.dispose();
    return null;
  }

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.debug.checkShaderErrors = import.meta.env.DEV;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  // the sun does not move, so shadows are only drawn again when things do
  renderer.shadowMap.autoUpdate = false;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 80);
  const pmrem = new THREE.PMREMGenerator(renderer);

  let dead = false;
  let raf = 0;
  const dispose = () => {
    if (dead) return;
    dead = true;
    cancelAnimationFrame(raf);
    window.removeEventListener("pointermove", onPointer);
    scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      o.geometry.dispose();
      (o.material as THREE.Material).dispose();
      if (o instanceof THREE.InstancedMesh) o.dispose();
    });
    [app, pages, env, pmrem, sun, renderer].forEach((d) => d.dispose());
  };

  const sun = new THREE.DirectionalLight(0xfff0da, 2.6);
  sun.position.set(-7, 11, 9);
  sun.target.position.set(0, 0.6, -0.4);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(lite ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 7.5, bottom: -6, near: 1, far: 32 });
  sun.shadow.normalBias = 0.03;
  sun.shadow.bias = -0.0004;
  sun.shadow.radius = 5;
  scene.add(sun, sun.target);

  // light from all around: a bright ceiling, a warm floor and one large window
  const around = new THREE.Scene();
  const lamp = (c: number, k: number, w: number, h: number, at: [number, number, number]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(...at);
    m.lookAt(0, 0, 0);
    around.add(m);
  };
  around.background = new THREE.Color(0xf6d9bd);
  lamp(0xffffff, 2.2, 14, 14, [0, 9, 0]);
  lamp(0xfff4e2, 5, 6, 6, [-9, 5, 5]);
  lamp(0xf2b48c, 0.8, 16, 16, [0, -7, 0]);
  const env = pmrem.fromScene(around, 0.05);
  around.traverse((o) => o instanceof THREE.Mesh && (o.geometry.dispose(), (o.material as THREE.Material).dispose()));
  scene.environment = env.texture;
  scene.environmentIntensity = 0.78;

  // floor and wall in one sweep, painted from dusty to sunny
  const uWarm = { value: 0 };
  const room = (() => {
    const pts: [number, number][] = [[14, 0], [-1.6, 0]];
    for (let i = 1; i <= 14; i++) pts.push([-1.6 - 2.4 * Math.sin((i / 14) * Math.PI * 0.5), 2.4 - 2.4 * Math.cos((i / 14) * Math.PI * 0.5)]);
    pts.push([-4, 16]);
    const pos: number[] = [];
    const idx: number[] = [];
    pts.forEach(([z, y], i) => {
      pos.push(-24, y, z, 24, y, z);
      if (i) idx.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1);
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial({ roughness: 0.92 });
    mat.onBeforeCompile = (s) => {
      s.uniforms.uWarm = uWarm;
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vAt;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvAt = position;");
      s.fragmentShader = s.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vAt; uniform float uWarm;\nfloat pane(vec2 q, vec2 a, vec2 b, float e) { vec2 k = smoothstep(a - e, a + e, q) * (1.0 - smoothstep(b - e, b + e, q)); return k.x * k.y; }")
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
          float up = clamp(vAt.y / 5.5, 0.0, 1.0);
          float across = smoothstep(-6.5, 6.5, vAt.x + vAt.y * 0.7);
          vec3 dusty = mix(vec3(0.42, 0.30, 0.25), vec3(0.50, 0.36, 0.29), up);
          vec3 sunny = mix(vec3(0.90, 0.26, 0.19), vec3(1.0, 0.60, 0.18), across);
          vec3 board = mix(vec3(0.56, 0.42, 0.34), vec3(0.95, 0.62, 0.36), uWarm);
          diffuseColor.rgb = mix(board, mix(dusty, sunny, uWarm), smoothstep(-1.4, -3.4, vAt.z));`,
        )
        .replace(
          "#include <emissivemap_fragment>",
          `// the window, falling on the wall and the floor
          vec2 q = vec2(vAt.x + vAt.y * 0.42, vAt.y) - vec2(0.2, 1.7);
          float win = 0.0;
          for (int i = 0; i < 2; i++) for (int j = 0; j < 2; j++) { vec2 a = vec2(float(i) * 1.75 + 1.5, float(j) * 1.75 + 0.1); win += pane(q, a, a + 1.58, 0.07); win += pane(q + vec2(7.2, 0.0), a, a + 1.58, 0.1) * 0.7; }
          totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.86, 0.62) * win * (0.16 + 0.4 * uWarm) * smoothstep(-2.4, -3.8, vAt.z);`,
        );
    };
    const m = new THREE.Mesh(geo, mat);
    m.receiveShadow = true;
    return m;
  })();
  scene.add(room);

  const r = rng(21);
  const between = (a: number, b: number) => a + (b - a) * r();
  const [UP, AXIS] = [new THREE.Vector3(0, 1, 0), new THREE.Vector3()];
  const solid = (geo: THREE.BufferGeometry, color: number, at: [number, number, number] = [0, 0, 0], roughness = 0.62) => {
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness }));
    m.position.set(...at);
    m.castShadow = m.receiveShadow = true;
    return m;
  };

  /* Folders: in piles, and upright in the boxes. */
  type Folder = { at: THREE.Vector3; q: THREE.Quaternion; size: THREE.Vector3; cover: number; lands: number; goes: number; turn: number };
  const folders: Folder[] = [];
  const tops: THREE.Vector3[] = [];
  PILES.forEach(([x, z, height, from], k) => {
    let y = 0;
    const lean = between(-0.05, 0.05);
    for (let i = 0; y < height - 0.02; i++) {
      const last = height - y < 0.13;
      const t = last ? height - y : between(0.045, 0.11);
      const slip = k === 0 ? 0.025 : 0.055;
      folders.push({
        at: new THREE.Vector3(x + lean * y + between(-slip, slip), y + t / 2, z + between(-slip, slip)),
        q: new THREE.Quaternion().setFromAxisAngle(UP, between(-0.22, 0.22) + (k % 3) * 0.3),
        size: new THREE.Vector3(between(0.5, 0.56) * (k ? 1 : 1.32), t, between(0.66, 0.74) * (k ? 1 : 1.12)),
        cover: COVERS[Math.floor(r() * COVERS.length)],
        lands: from ? from + i * 0.0042 : -1,
        // from the top of each pile down
        goes: 0.475 + (1 - y / height) * 0.11 + r() * 0.05,
        turn: r() * 6.28,
      });
      y += t;
    }
    if (k) tops.push(new THREE.Vector3(x + lean * y, y, z));
  });
  const boxes = BOXES.map(([x, z, turn, lands]) => {
    const wall = (w: number, h: number, d: number, px: number, py: number, pz: number, rx = 0, rz = 0) => new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0).rotateX(rx).rotateZ(rz).translate(px, py, pz);
    const [W, H, D] = [0.92, 0.56, 0.64];
    const geo = mergeGeometries([
      wall(W, 0.02, D, 0, 0, 0), wall(W, H, 0.018, 0, 0, D / 2), wall(W, H, 0.018, 0, 0, -D / 2), wall(0.018, H, D, W / 2, 0, 0), wall(0.018, H, D, -W / 2, 0, 0),
      wall(W, 0.24, 0.016, 0, H, D / 2, 2.1), wall(W, 0.24, 0.016, 0, H, -D / 2, -1.9), wall(0.016, 0.24, D, W / 2, H, 0, 0, -2.0), wall(0.016, 0.24, D, -W / 2, H, 0, 0, 2.2),
    ]);
    const m = solid(geo, 0xb98350, [x, 0, z], 0.9);
    m.rotation.y = turn;
    scene.add(m);
    const q = new THREE.Quaternion().setFromAxisAngle(UP, turn);
    for (let i = 0; i < 8; i++) {
      const at = new THREE.Vector3(between(-0.03, 0.03), 0.36 + between(0, 0.09), -0.25 + i * 0.07).applyQuaternion(q).add(new THREE.Vector3(x, 0, z));
      const stand = q.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2 - 0.12, 0, 0)));
      folders.push({ at, q: stand, size: new THREE.Vector3(0.8, between(0.03, 0.055), 0.58), cover: COVERS[Math.floor(r() * COVERS.length)], lands: lands ? lands + 0.002 : -1, goes: 0.5 + r() * 0.12, turn: r() * 6.28 });
    }
    return { m, lands };
  });
  const folderMesh = makeFolders(folders.length);
  const paint = new THREE.Color();
  folders.forEach((f, i) => folderMesh.setColorAt(i, paint.set(f.cover)));
  scene.add(folderMesh);

  /* The screen they all fly to. */
  const screen = new THREE.Group();
  screen.position.copy(SCREEN.at);
  screen.rotation.y = SCREEN.turn;
  const frame = solid(new RoundedBoxGeometry(SCREEN.w + 0.16, SCREEN.h + 0.16, 0.1, 5, 0.05), 0xfffaf2, [0, 0, -0.065], 0.4);
  const picture = new THREE.Mesh(new THREE.PlaneGeometry(SCREEN.w, SCREEN.h), new THREE.MeshBasicMaterial({ map: app, transparent: true, opacity: 0, toneMapped: false }));
  picture.position.z = 0.012;
  screen.add(frame, picture);
  scene.add(screen);
  screen.updateMatrixWorld();
  const facing = new THREE.Quaternion().setFromAxisAngle(UP, SCREEN.turn);

  /* Loose sheets: one for every tile of the screen, and some more. */
  const tiles = COLS * ROWS;
  const loose = tiles + (lite ? 60 : 120);
  const [tw, th] = [SCREEN.w / COLS, SCREEN.h / ROWS];
  const sheets = makeSheets(loose, tw, th, pages, app);
  scene.add(sheets.mesh);
  type Sheet = { rest: THREE.Vector3; q: THREE.Quaternion; big: number; curl: number; lands: number; goes: number; spin: number; swing: number; cell: THREE.Vector3 | null };
  const order = Array.from({ length: tiles }, (_, i) => i).sort(() => r() - 0.5);
  const paper: Sheet[] = Array.from({ length: loose }, (_, i) => {
    const onPile = r() < 0.2;
    const top = tops[Math.floor(r() * tops.length)];
    const rest = onPile ? new THREE.Vector3(top.x + between(-0.15, 0.15), top.y + 0.012 + r() * 0.02, top.z + between(-0.15, 0.15)) : new THREE.Vector3(between(-4.6, 4.8), 0.012 + i * 0.00035, between(-1.9, 3.1));
    const pile = onPile ? PILES.find((k) => k[1] === top.z)! : null;
    const early = pile ? !pile[3] : r() < 0.34;
    const row = i < tiles ? Math.floor(i / COLS) : 0;
    const col = i % COLS;
    sheets.front.setX(i, r() < 0.36 ? 4 + Math.floor(r() * 4) : Math.floor(r() * 4));
    if (i < tiles) sheets.back.setXY(i, col, row);
    return {
      rest,
      q: new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, between(-3.1, 3.1))),
      big: 1.3,
      curl: between(-0.2, 0.5),
      lands: early ? -1 : between(0.13, 0.315),
      // the app fills in from all over at once, never row by row
      goes: i < tiles ? 0.5 + (order[i] / tiles) * 0.125 : 0.49 + r() * 0.13,
      spin: between(-1, 1),
      swing: r() * 6.28,
      cell: i < tiles ? new THREE.Vector3((col + 0.5) * tw - SCREEN.w / 2, SCREEN.h / 2 - (row + 0.5) * th, 0.004).applyMatrix4(screen.matrixWorld) : null,
    };
  });
  await nextFrame();

  /* What stays: the teddy on its stool, toys, and the drawings on the wall. */
  const teddy = makeTeddy(lite);
  teddy.root.scale.setScalar(1.06);
  teddy.root.rotation.y = 0.2;
  scene.add(teddy.root);
  const stool = new THREE.Group();
  stool.position.set(TEDDY.x, 0, TEDDY.z);
  stool.add(solid(new RoundedBoxGeometry(0.86, 0.12, 0.86, 5, 0.05), 0xf7e7cb, [0, TEDDY.h - 0.06, 0]));
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([x, z]) => stool.add(solid(new THREE.CylinderGeometry(0.045, 0.035, TEDDY.h - 0.1, 20), 0xd9a268, [x * 0.32, (TEDDY.h - 0.1) / 2, z * 0.32])));
  scene.add(stool);

  const toys: THREE.Object3D[] = [];
  const toy = (at: [number, number, number], turn: number, ...parts: THREE.Object3D[]) => {
    const g = new THREE.Group();
    g.position.set(...at);
    g.rotation.y = turn;
    g.add(...parts);
    toys.push(g);
    scene.add(g);
  };
  const disc = (rad: number, h: number, c: number) => solid(new THREE.CylinderGeometry(rad, rad, 0.02, 96), c, [0, h, 0], 0.98);
  toy([-0.35, 0, 0.95], 0, disc(2.25, 0.0, 0xfff3df), disc(1.9, 0.006, 0xf6b65c), disc(1.55, 0.012, 0xfff3df), disc(0.85, 0.018, 0xec7f63));
  const bow = (i: number, c: number) => {
    const [o, n] = [0.66 - i * 0.12, 0.66 - i * 0.12 - 0.112];
    const s = new THREE.Shape().absarc(0, 0, o, 0, Math.PI, false).absarc(0, 0, n, Math.PI, 0, true);
    return solid(new THREE.ExtrudeGeometry(s, { depth: 0.2, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 3, curveSegments: 48 }).translate(0, 0.012, -0.1), c);
  };
  toy([2.75, 0.01, 0.75], -0.35, ...[0xe5604a, 0xf4a340, 0xf7cf5a, 0x7fb08a, 0x5c9ac4].map((c, i) => bow(i, c)));
  const cube = (n: number, c: number, x: number, y: number, z: number, turn: number) => {
    const m = solid(new RoundedBoxGeometry(n, n, n, 4, 0.025), c, [x, y + n / 2, z]);
    m.rotation.y = turn;
    return m;
  };
  toy([1.05, 0.02, 1.2], 0.3, cube(0.3, 0x5c9ac4, 0, 0, 0, 0.1), cube(0.3, 0xf7cf5a, 0.36, 0, 0.05, -0.3), cube(0.27, 0xe5604a, 0.17, 0.3, 0.02, 0.45));
  toy([3.85, 0, 0.1], 0, solid(new THREE.SphereGeometry(0.34, 48, 32), 0x7fb08a, [0, 0.34, 0], 0.45));
  // a plant in a clay pot
  const leaf = (() => {
    const s = new THREE.Shape().moveTo(0, 0).bezierCurveTo(0.13, 0.16, 0.12, 0.5, 0, 0.72).bezierCurveTo(-0.12, 0.5, -0.13, 0.16, 0, 0);
    const g = new THREE.ShapeGeometry(s, 14);
    const at = g.attributes.position;
    for (let i = 0; i < at.count; i++) at.setZ(i, -((at.getY(i) * 0.9) ** 2) * 0.55 + Math.abs(at.getX(i)) * 0.5);
    g.computeVertexNormals();
    return g;
  })();
  const plant = Array.from({ length: 13 }, (_, i) => {
    const m = solid(leaf.clone().scale(1.25, 1 + (i % 4) * 0.22, 1), i % 3 ? 0x5f9a68 : 0x7bb07a, [0, 0.5, 0], 0.6);
    (m.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
    m.rotation.set(0.25 + (i % 3) * 0.24, i * 2.4, 0, "YXZ");
    return m;
  });
  leaf.dispose();
  toy([4.35, 0, -1.35], 0, solid(new THREE.CylinderGeometry(0.36, 0.25, 0.55, 48), 0xe07a5a, [0, 0.275, 0], 0.85), ...plant);
  // children's drawings on a string along the wall
  const gallery = makeSheets(11, 0.62, 0.86, pages, app);
  const hang = (i: number) => new THREE.Vector3(-6.4 + i * 1.28, 4.75 + Math.cos(((i - 5) / 5) * 1.5) * -0.32, -3.85);
  scene.add(gallery.mesh);
  gallery.mesh.castShadow = false;
  const string = solid(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 13 }, (_, i) => hang(i - 1).add(new THREE.Vector3(0, 0.42, 0)))), 80, 0.011, 6), 0xfff3df);
  string.castShadow = false;
  scene.add(string);
  for (let i = 0; i < 11; i++) gallery.front.setX(i, 4 + ((i * 3) % 4));

  /* Puts everything where it belongs at moment `s`. */
  const [m4, pos, rot, size, tumble, swirl] = [new THREE.Matrix4(), new THREE.Vector3(), new THREE.Quaternion(), new THREE.Vector3(), new THREE.Quaternion(), new THREE.Vector3()];
  const half = new THREE.Quaternion().setFromAxisAngle(UP, Math.PI);
  /** The way up: round the middle of the room, narrower and higher, towards the screen. */
  const spiral = (t: number, turn: number, wide: number) => {
    const a = turn + t * 7.2;
    const rad = (3.5 - 0.9 * t) * wide;
    return swirl.set(0.5 + 0.65 * t + Math.cos(a) * rad, 0.75 + 3.2 * t + Math.sin(a) * 0.5, -0.5 - 0.6 * t + Math.sin(a) * rad * 0.5);
  };
  const place = (s: number) => {
    folders.forEach((f, i) => {
      const fall = f.lands < 0 ? 1 : clamp((s - f.lands) / 0.022);
      const t = clamp((s - f.goes) / 0.095);
      if (fall <= 0 || t >= 1) return folderMesh.setMatrixAt(i, m4.makeScale(0, 0, 0));
      pos.copy(f.at);
      pos.y += (1 - fall * fall) * 2.6;
      rot.copy(f.q);
      let k = Math.min(1, fall * 4);
      if (t > 0) {
        pos.lerp(spiral(t, f.turn, 1.05), smooth(0, 0.45, t));
        // behind the screen at the end
        AXIS.set(SCREEN.at.x, SCREEN.at.y, SCREEN.at.z - 0.35);
        pos.lerp(AXIS, smooth(0.62, 1, t));
        rot.multiply(tumble.setFromAxisAngle(AXIS.set(Math.cos(f.turn), 0.4, Math.sin(f.turn)).normalize(), smooth(0, 1, t) * 5));
        k = 1 - 0.45 * smooth(0, 0.3, t) - 0.52 * smooth(0.55, 1, t);
      }
      folderMesh.setMatrixAt(i, m4.compose(pos, rot, size.copy(f.size).multiplyScalar(k)));
    });
    folderMesh.instanceMatrix.needsUpdate = true;

    const app = appAt(s);
    paper.forEach((f, i) => {
      const fall = f.lands < 0 ? 1 : clamp((s - f.lands) / 0.05);
      const t = clamp((s - f.goes) / 0.1);
      if (fall <= 0 || (t >= 1 && (!f.cell || app >= 1))) {
        sheets.mesh.setMatrixAt(i, m4.makeScale(0, 0, 0));
        return;
      }
      pos.copy(f.rest);
      rot.copy(f.q);
      let bend = f.curl;
      let k = f.big;
      if (fall < 1) {
        const left = 1 - fall;
        pos.x += Math.sin(fall * 9 + f.swing) * 0.45 * left;
        pos.y += left * 3.4;
        rot.premultiply(tumble.setFromEuler(new THREE.Euler(Math.sin(fall * 9 + f.swing) * 0.7 * left, 0, Math.cos(fall * 7) * 0.5 * left)));
        k *= Math.min(1, fall * 5);
      }
      if (t > 0) {
        const land = smooth(0.6, 1, t);
        pos.lerp(spiral(t, f.swing, 1), smooth(0, 0.4, t));
        rot.slerp(tumble.setFromEuler(new THREE.Euler(f.spin * 1.4 + t * 5, f.swing + t * 6, f.spin)), smooth(0, 0.3, t));
        bend = f.curl + Math.sin(t * 16 + f.swing) * 0.75 * (1 - land);
        if (f.cell) {
          pos.lerp(f.cell, land);
          pos.addScaledVector(AXIS.set(Math.sin(SCREEN.turn), 0, Math.cos(SCREEN.turn)), Math.sin(land * Math.PI) * 0.5);
          // turns over as it lands: paper in front, the app behind
          rot.slerp(tumble.copy(facing).multiply(half), smooth(0.58, 0.96, t));
          bend *= 1 - land;
          k += (1 - k) * land;
        } else {
          pos.lerp(AXIS.set(SCREEN.at.x, SCREEN.at.y, SCREEN.at.z - 0.3), land);
          k *= 1 - land;
        }
      }
      sheets.bend.setX(i, bend);
      sheets.mesh.setMatrixAt(i, m4.compose(pos, rot, size.setScalar(k)));
    });
    sheets.mesh.instanceMatrix.needsUpdate = sheets.bend.needsUpdate = true;

    boxes.forEach(({ m, lands }) => {
      const fall = lands ? clamp((s - lands) / 0.022) : 1;
      const go = smooth(0.6, 0.68, s);
      m.visible = fall > 0 && go < 1;
      m.position.y = (1 - fall * fall) * 2.6 + Math.sin(go * Math.PI) * 0.3;
      m.scale.set(1 - go, (1 - go) * (1 - 0.1 * Math.sin(clamp((s - lands - 0.022) / 0.02) * Math.PI) * (lands ? 1 : 0)), 1 - go);
    });

    const open = panelAt(s);
    screen.visible = open > 0;
    screen.scale.setScalar(0.7 + 0.3 * open);
    const sf = frame.material as THREE.MeshStandardMaterial;
    sf.transparent = open < 1;
    sf.opacity = open;
    frame.castShadow = open > 0.5;
    picture.visible = app > 0;
    picture.material.opacity = app;

    // the teddy hops from the files onto its stool, waving at the papers as they pass
    const hop = smooth(0.5, 0.56, s) * (1 - smooth(0.66, 0.7, s));
    teddy.root.position.set(TEDDY.x, TEDDY.h + 0.42 * hop + 0.05 * hop * Math.sin(s * 190), TEDDY.z);
    teddy.pose(Math.max(hop * (0.82 + 0.18 * Math.sin(s * 260)), 0.5 * toyAt(3, s)), hop * 0.25 + 0.16 * smooth(0.1, 0.3, s) * (1 - smooth(0.5, 0.6, s)) - 0.18 * toyAt(3, s));
    const seat = pop(smooth(0.6, 0.665, s));
    stool.visible = seat > 0;
    stool.scale.setScalar(Math.max(seat, 0.001));

    toys.forEach((g, i) => {
      const v = pop(toyAt(i, s));
      g.visible = v > 0;
      g.scale.setScalar(Math.max(v, 0.001));
    });
    const line = toyAt(1, s);
    string.visible = gallery.mesh.visible = line > 0;
    for (let i = 0; i < 11; i++) {
      const v = pop(clamp(line * 2 - i / 11));
      gallery.mesh.setMatrixAt(i, m4.compose(hang(i), rot.setFromEuler(new THREE.Euler(0.04, 0, Math.sin(i * 2.3) * 0.06)), size.setScalar(v)));
      gallery.bend.setX(i, 0.12);
    }
    gallery.mesh.instanceMatrix.needsUpdate = gallery.bend.needsUpdate = true;
    string.scale.x = Math.max(line, 0.001);

    const warm = (uWarm.value = warmAt(s));
    sun.intensity = 2.5 + 0.7 * warm;
    scene.environmentIntensity = 0.42 + 0.2 * warm;
  };

  let progress = 0;
  let story = 0;
  let placed = -1;
  let paused = false;
  let started = false;
  let drawn = "";
  let moved = "";
  let quality = 1;
  // at rest the picture is drawn once in full sharpness, whatever the computer can keep up with in motion
  let sharp = false;
  let still = 0;
  let slow = 0;
  let last = 0;
  const aim = { x: 0, y: 0 };
  const lean = { x: 0, y: 0 };
  const onPointer = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    aim.x = e.clientX / window.innerWidth - 0.5;
    aim.y = e.clientY / window.innerHeight - 0.5;
  };
  const draw = () => {
    const { pos: at, look } = cameraAt(progress, camera.aspect);
    camera.position.set(at[0] + lean.x * 0.3, at[1] - lean.y * 0.16, at[2]);
    camera.lookAt(look[0], look[1], look[2]);
    if (placed !== story) {
      placed = story;
      place(story);
      renderer.shadowMap.needsUpdate = true;
    }
    renderer.render(scene, camera);
  };
  const resize = () => {
    const w = canvas.clientWidth || 1;
    const h = canvas.clientHeight || 1;
    // at most about 1.9 million pixels, so a large screen costs no more than a laptop
    const most = Math.sqrt((sharp ? (lite ? 2e6 : 4.2e6) : lite ? 0.9e6 : 1.9e6) / (w * h));
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, most) * (sharp ? 1 : quality));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // keep about the same width of the room in view on narrow screens
    camera.fov = camera.aspect >= 1.4 ? 42 : Math.min(72, (2 * Math.atan(Math.tan((42 * Math.PI) / 360) * Math.pow(1.4 / camera.aspect, 0.62)) * 180) / Math.PI);
    camera.updateProjectionMatrix();
    if (started) draw();
  };
  const loop = (now: number) => {
    if (dead || paused) return;
    raf = requestAnimationFrame(loop);
    // following the mouse is not worth a blurred screen on a slower computer
    if (!sharp || quality === 1) {
      lean.x += (aim.x - lean.x) * 0.06;
      lean.y += (aim.y - lean.y) * 0.06;
    }
    const key = [progress.toFixed(5), story.toFixed(5), lean.x.toFixed(3), lean.y.toFixed(3)].join();
    if (key === drawn) {
      last = 0;
      if (++still === 8 && !sharp) {
        sharp = true;
        resize();
      }
      return;
    }
    drawn = key;
    still = 0;
    // a computer that cannot keep up gets a slightly softer picture
    const dt = last ? now - last : 0;
    last = now;
    slow = dt > 24 && dt < 400 ? slow + 1 : Math.max(0, slow - 0.5);
    if (sharp && (quality < 1 || moved !== [progress, story].join())) {
      sharp = false;
      resize();
    } else if (slow > 14 && quality > 0.62) {
      slow = 0;
      quality *= 0.85;
      resize();
    } else draw();
    moved = [progress, story].join();
  };

  window.addEventListener("pointermove", onPointer, { passive: true });
  resize();
  // everything is made ready once, with all of it in view, so nothing stalls later
  place(0.7);
  scene.traverse((o) => (o.visible = true));
  await renderer.compileAsync(scene, camera);
  if (cancelled()) {
    dispose();
    return null;
  }
  started = true;
  placed = -1;
  draw();
  onReady();
  raf = requestAnimationFrame(loop);

  return {
    setProgress: (p, s) => {
      progress = p;
      story = s;
    },
    setPaused: (v) => {
      if (v === paused) return;
      paused = v;
      cancelAnimationFrame(raf);
      if (!v && !dead) raf = requestAnimationFrame(loop);
    },
    resize,
    dispose,
  };
}
