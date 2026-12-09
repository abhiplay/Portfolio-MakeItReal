import * as THREE from "three";
import { GLTFLoader, type GLTF } from "three/addons/loaders/GLTFLoader.js";
import { fetchOnce } from "@/lib/preload";
import { createFigure, FIGURE_UNITS } from "@/components/ui/ring-gallery-figure";
import { rigAvatar, type AvatarRig } from "@/components/ui/ring-gallery-avatar";
import { RING_COUNTS, RING_SLOTS, placeholderColors, type RingCard } from "@/components/ui/ring-gallery-data";

/* Ring gallery scene. Four rings of cards form a bowl around a figure. The
   camera starts straight above and, as `progress` goes from 0 to 1, curves
   down to a low side view inside the rings. Cards respond to the pointer:
   hover slows the rings and dims the other cards, drag spins one ring with
   inertia, and a tap reports the card that was hit. Written from scratch for
   this site. */

export interface HoverInfo {
  index: number;
  x: number;
  y: number;
}

export interface SceneOptions {
  canvas: HTMLCanvasElement;
  cards: RingCard[];
  reduced: boolean;
  onHover: (info: HoverInfo | null) => void;
  onOpen: (index: number) => void;
  modelUrl: string;
}

export interface SceneController {
  setProgress: (p: number) => void;
  setPaused: (paused: boolean) => void;
  /** Rings rise in one by one, inner first. Plays once. */
  playIntro: () => void;
  resize: () => void;
  dispose: () => void;
}

const BASE_SPEED = [0.1, -0.085, 0.075, -0.065];
const BG = 0xfafafa;
const CAM_H = 20; // camera height above the floor in the top view
// start tilt from flat: tiles lean back like a bowl, then stand upright as you scroll
const T0 = (70 * Math.PI) / 180;
const FIGURE_H = 1.85;
// world gap between tiles in a ring
const TILE_GAP = 0.22;

/* Plan of the rings, taken from the Figma circle: three bands of nine curved
   tiles, equal band widths and even gaps, centre about half the outer size.
   Values are fractions of the outer radius as seen from the top camera. */
const BANDS: [number, number][] = [
  [0.52, 0.66],
  [0.685, 0.825],
  [0.85, 1.0],
];
const VIEW = 0.4; // tan of the outer edge seen from the top camera

/* Each tile is a piece of a cone: bottom edge on a circle of radius r, sides
   running along the slope towards the centre line. From straight above that
   outline is exactly an annular sector, the curved tile of the plan. Standing
   the slope up to 90 degrees turns the same tile into a cylinder wall. */
const SIZES: { r: number; h: number; dphi: number; y: number }[] = [];
RING_COUNTS.forEach((_n, i) => {
  const n = RING_SLOTS; // card width comes from the slot count, not how many cards there are
  const [a, b] = BANDS[i];
  const pin = a * VIEW;
  const pout = b * VIEW;
  const r = pin * CAM_H;
  const h = (pout * CAM_H - r) / (Math.cos(T0) + pout * Math.sin(T0));
  const dphi = (2 * Math.PI) / n - TILE_GAP / (r + (h * Math.cos(T0)) / 2);
  SIZES.push({ r, h, dphi, y: 0 });
});
const LAST = SIZES[SIZES.length - 1];
// how far out the top edge of the outer wall appears, per unit of distance
const OUTER_SLOPE = VIEW;
void LAST;

/* Eye-level view at the end of the scroll: the rings rise into stacked rows,
   each ring lifted so, seen from eye height in the middle, its bottom edge
   sits just above the top edge of the ring in front of it. */
const EYE = 0.85;
const END_CAM = new THREE.Vector3(0, EYE, 3.4);
const END_TARGET = new THREE.Vector3(0, 2.7, -5);
const LIFT: number[] = [];
SIZES.forEach((sz, i) => {
  if (i === 0) {
    LIFT.push(0.4);
    return;
  }
  const prev = SIZES[i - 1];
  const prevTop = LIFT[i - 1] + prev.h;
  LIFT.push(EYE + ((prevTop - EYE) * sz.r) / prev.r + 0.08);
});

function placeholderTexture(card: RingCard, i: number, aspect: number) {
  const c = document.createElement("canvas");
  c.width = 640;
  c.height = Math.round(640 / Math.max(1, Math.min(aspect, 4)));
  const g = c.getContext("2d")!;
  const [a, b] = placeholderColors(i);
  const H = c.height;
  const grad = g.createLinearGradient(0, 0, 640, H);
  grad.addColorStop(0, a);
  grad.addColorStop(1, b);
  g.fillStyle = grad;
  g.fillRect(0, 0, 640, H);
  g.strokeStyle = "rgba(255,255,255,0.18)";
  g.lineWidth = 2;
  g.strokeRect(14, 14, 612, H - 28);
  // a name card: the title, as large as fits, with its tag and a small note
  g.fillStyle = "rgba(255,255,255,0.95)";
  g.textBaseline = "alphabetic";
  let big = Math.round(H * 0.26);
  g.font = `700 ${big}px Archivo, Arial, sans-serif`;
  while (g.measureText(card.title).width > 560 && big > 20) {
    big -= 2;
    g.font = `700 ${big}px Archivo, Arial, sans-serif`;
  }
  g.fillText(card.title, 40, H * 0.52);
  g.font = `500 ${Math.round(H * 0.085)}px Archivo, Arial, sans-serif`;
  g.fillStyle = "rgba(255,255,255,0.7)";
  g.fillText(card.line, 40, H * 0.68);
  g.fillStyle = "rgba(255,255,255,0.45)";
  g.fillText(card.note ?? "Case study coming soon", 40, H * 0.84);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/* Writes one tile, centred on angle 0 (the +z axis), into a shared geometry.
   u runs along the ring, v up the slope; t is the slope from the floor. */
function writeTile(geo: THREE.BufferGeometry, r: number, h: number, dphi: number, t: number) {
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  const c = Math.cos(t);
  const sn = Math.sin(t);
  for (let k = 0; k < pos.count; k++) {
    const u = uv.getX(k);
    const v = uv.getY(k);
    const phi = (u - 0.5) * dphi;
    const rad = r + v * h * c;
    // seen from the centre, u runs left to right
    pos.setXYZ(k, -Math.sin(phi) * rad, v * h * sn, Math.cos(phi) * rad);
  }
  pos.needsUpdate = true;
  geo.computeBoundingSphere();
}

export function createRingScene(opts: SceneOptions): SceneController {
  const { canvas, cards, reduced } = opts;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.setClearColor(BG, 1);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(BG, 0.012);
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 80);

  // lights: a cool rim from behind, a soft key, and some fill
  // (the cards are unlit, so these only shape the figure)
  scene.add(new THREE.HemisphereLight(0xf4f1ec, 0x8c8478, 1.4));
  const rim = new THREE.DirectionalLight(0x6d86ff, 1.6);
  rim.position.set(-3, 4, -5);
  scene.add(rim);
  const key = new THREE.DirectionalLight(0xfff1e2, 1.9);
  key.position.set(2.5, 5, 5);
  scene.add(key);

  // floor ripples: rings travelling outwards, fading to nothing so there is no horizon
  const rippleMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uTime: { value: 0 } },
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader:
      "varying vec2 vUv; uniform float uTime; void main(){ float d = length(vUv-0.5)*2.0; float w = sin(d*22.0 - uTime*1.5)*0.5+0.5; float a = pow(w,9.0)*smoothstep(1.0,0.05,d)*0.22; gl_FragColor = vec4(0.45,0.5,0.65,a); }",
  });
  const ripple = new THREE.Mesh(new THREE.PlaneGeometry(26, 26), rippleMat);
  ripple.rotation.x = -Math.PI / 2;
  ripple.position.y = 0.01;
  scene.add(ripple);

  // dust
  const dustCount = 360;
  const dustPos = new Float32Array(dustCount * 3);
  for (let k = 0; k < dustCount; k++) {
    const a = Math.random() * Math.PI * 2;
    const rr = 1.5 + Math.random() * 10;
    dustPos[k * 3] = Math.cos(a) * rr;
    dustPos[k * 3 + 1] = Math.random() * 8;
    dustPos[k * 3 + 2] = Math.sin(a) * rr;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
  const dust = new THREE.Points(
    dustGeo,
    new THREE.PointsMaterial({ color: 0x8a93b5, size: 0.03, transparent: true, opacity: 0.35, depthWrite: false }),
  );
  scene.add(dust);

  // rings of cards
  type Ring = { group: THREE.Group; speed: number; vel: number; meshes: THREE.Mesh[] };
  const rings: Ring[] = [];
  const meshes: THREE.Mesh[] = [];
  const meshIndex = new Map<THREE.Object3D, number>();
  const meshRing = new Map<THREE.Object3D, number>();
  const textures: THREE.Texture[] = [];
  const loader = new THREE.TextureLoader();
  const ringGeos: THREE.BufferGeometry[] = [];
  let lastTilt = -1;
  const setTilt = (t: number) => {
    if (Math.abs(t - lastTilt) < 1e-4) return;
    lastTilt = t;
    ringGeos.forEach((g, ri) => writeTile(g, SIZES[ri].r, SIZES[ri].h, SIZES[ri].dphi, t));
  };
  let cardIdx = 0;
  RING_COUNTS.forEach((count, ri) => {
    const { r, h, dphi } = SIZES[ri];
    const group = new THREE.Group();
    // seams staggered from ring to ring, as in the plan
    group.rotation.y = ri * 0.23;
    const ringMeshes: THREE.Mesh[] = [];
    const geo = new THREE.PlaneGeometry(1, 1, 28, 1);
    ringGeos.push(geo);
    const aspect = (r * dphi) / h;
    for (let k = 0; k < count; k++) {
      const i = cardIdx++;
      const card = cards[i];
      const tex = placeholderTexture(card, i, aspect);
      textures.push(tex);
      const mat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide, toneMapped: false, transparent: true });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.rotation.y = (k / count) * Math.PI * 2;
      group.add(mesh);
      ringMeshes.push(mesh);
      meshes.push(mesh);
      meshIndex.set(mesh, i);
      meshRing.set(mesh, ri);
      if (card.img) {
        loader.load(card.img, (t) => {
          // crop like object-fit: cover
          const img = t.image as { width: number; height: number };
          const ia = img.width / img.height;
          if (ia > aspect) {
            t.repeat.set(aspect / ia, 1);
            t.offset.set((1 - aspect / ia) / 2, 0);
          } else {
            t.repeat.set(1, ia / aspect);
            t.offset.set(0, (1 - ia / aspect) / 2);
          }
          t.colorSpace = THREE.SRGBColorSpace;
          t.anisotropy = 4;
          textures.push(t);
          mat.map = t;
          mat.needsUpdate = true;
        });
      }
    }
    scene.add(group);
    rings.push({ group, speed: reduced ? 0 : BASE_SPEED[ri], vel: 0, meshes: ringMeshes });
  });

  setTilt(T0);

  // the figure in the middle: the supplied model, or a stand-in until it exists
  const figure = new THREE.Group();
  scene.add(figure);
  let mixer: THREE.AnimationMixer | null = null;
  // the built figure: hoodie, joggers, sneakers; replaced if a real model is supplied
  const built = createFigure(reduced);
  const standIn = built.group;
  standIn.scale.setScalar(FIGURE_H / FIGURE_UNITS);
  figure.add(standIn);
  // the head follows the cursor anywhere on the page
  const look = { x: 0, y: 0 };
  const onLook = (e: PointerEvent) => {
    look.x = (e.clientX / window.innerWidth) * 2 - 1;
    look.y = -((e.clientY / window.innerHeight) * 2 - 1);
  };
  window.addEventListener("pointermove", onLook);
  let modelLoaded = false;
  let rig: AvatarRig | null = null;
  const onModel = (gltf: GLTF) => {
      modelLoaded = true;
      const model = gltf.scene;
      const box = new THREE.Box3().setFromObject(model);
      const size = new THREE.Vector3();
      box.getSize(size);
      const s = FIGURE_H / Math.max(size.y, 0.001);
      model.scale.setScalar(s);
      const box2 = new THREE.Box3().setFromObject(model);
      const c = new THREE.Vector3();
      box2.getCenter(c);
      model.position.set(-c.x, -box2.min.y, -c.z);
      figure.remove(standIn);
      built.dispose();
      figure.add(model);
      const animated = gltf.animations.length > 0 && !reduced;
      if (animated) {
        mixer = new THREE.AnimationMixer(model);
        mixer.clipAction(gltf.animations[0]).play();
        mixer.update(0); // the clip's first pose, before the rig reads it
      }
      // a clip plays the idle; the rig adds the head following the cursor (or poses a still avatar)
      rig = rigAvatar(model, reduced, animated);
  };
  const noModel = () => {
    /* no model yet: the stand-in stays */
  };
  // the loading screen has usually downloaded the model already: reuse those bytes
  const gltfLoader = new GLTFLoader();
  fetchOnce(opts.modelUrl).then((buf) => {
    if (buf) gltfLoader.parse(buf, opts.modelUrl.replace(/[^/]*$/, ""), onModel, noModel);
    else gltfLoader.load(opts.modelUrl, onModel, undefined, noModel);
  });

  // camera path: from straight above to a low side view inside the rings
  let progress = 0;
  const target = new THREE.Vector3();
  const place = (p: number, aspect: number) => {
    const e = p * p * (3 - 2 * p);
    // top view: field of view chosen so the outer ring fills the frame with a margin
    const fitHalf = Math.atan((OUTER_SLOPE * 1.24) / Math.min(1, aspect));
    const fov0 = (fitHalf * 360) / Math.PI;
    const fov = fov0 + (64 - fov0) * e;
    if (Math.abs(camera.fov - fov) > 0.01) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    // the rings rise into rows during the middle of the scroll
    const lift = Math.min(1, Math.max(0, (p - 0.2) / 0.6));
    const le = lift * lift * (3 - 2 * lift);
    setTilt(T0 + (Math.PI / 2 - T0) * le);
    rings.forEach((ring, ri) => {
      // scroll lift, plus the entrance: a ring not yet revealed sits lower and rises into place
      const rv = reveal[ri];
      ring.group.position.y = LIFT[ri] * le - (1 - rv) * 1.6;
      ring.group.scale.setScalar(0.92 + 0.08 * rv);
      ring.group.visible = rv > 0.001;
    });
    // camera swings down from straight above to eye height, just in front of the figure
    // the camera stays inside the inner ring the whole way down, so it never cuts through a tile
    const endD = Math.hypot(END_CAM.x, END_CAM.z);
    const hd = endD * e;
    const az = Math.sin(e * Math.PI) * 0.45;
    camera.position.set(Math.sin(az) * hd, CAM_H + (END_CAM.y - CAM_H) * e, Math.cos(az) * hd + 0.001);
    target.set(0, 0, 0).lerp(END_TARGET, e);
    if (scene.fog instanceof THREE.FogExp2) scene.fog.density = 0.012 + e * 0.035;
    camera.lookAt(target);
    // the figure turns to face the camera as it swings around
    figure.rotation.y = Math.atan2(camera.position.x, camera.position.z);
  };

  // pointer: hover, drag a ring, tap a card
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let hovered = -1;
  let dragRing = -1;
  let downX = 0;
  let downY = 0;
  let lastX = 0;
  let moved = 0;
  let lastT = 0;
  let paused = false;

  const hit = (cx: number, cy: number) => {
    const r = canvas.getBoundingClientRect();
    ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const found = ray.intersectObjects(meshes, false)[0];
    return found ? found.object : null;
  };
  const onMove = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    if (dragRing >= 0) {
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      moved += Math.abs(dx);
      const dt = Math.max(1, e.timeStamp - lastT);
      lastT = e.timeStamp;
      const rot = dx * 0.006;
      rings[dragRing].group.rotation.y += rot;
      rings[dragRing].vel = (rot / dt) * 16;
    }
    const obj = hit(e.clientX, e.clientY);
    if (obj) {
      hovered = meshIndex.get(obj)!;
      canvas.style.cursor = dragRing >= 0 ? "grabbing" : "grab";
      opts.onHover({ index: hovered, x: e.clientX - r.left, y: e.clientY - r.top });
    } else if (dragRing < 0) {
      hovered = -1;
      canvas.style.cursor = "";
      opts.onHover(null);
    }
  };
  const onDown = (e: PointerEvent) => {
    const obj = hit(e.clientX, e.clientY);
    if (!obj) return;
    dragRing = meshRing.get(obj)!;
    rings[dragRing].vel = 0;
    downX = e.clientX;
    downY = e.clientY;
    lastX = e.clientX;
    lastT = e.timeStamp;
    moved = 0;
    canvas.setPointerCapture(e.pointerId);
  };
  const onUp = (e: PointerEvent) => {
    if (dragRing < 0) return;
    const wasTap = moved < 5 && Math.abs(e.clientY - downY) < 8 && Math.abs(e.clientX - downX) < 8;
    const obj = hit(e.clientX, e.clientY);
    dragRing = -1;
    if (wasTap && obj) opts.onOpen(meshIndex.get(obj)!);
  };
  const onLeave = () => {
    if (dragRing >= 0) return;
    hovered = -1;
    canvas.style.cursor = "";
    opts.onHover(null);
  };
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointercancel", onUp);
  canvas.addEventListener("pointerleave", onLeave);

  const resize = () => {
    const w = canvas.clientWidth || 1;
    const h = canvas.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    place(progress, camera.aspect);
  };

  // entrance: each ring has a reveal from 0 (hidden, low) to 1 (in place)
  const reveal: number[] = RING_COUNTS.map(() => (reduced ? 1 : 0));
  let introStart: number | null = reduced ? -1 : null;
  const INTRO_STAGGER = 0.28;
  const INTRO_DUR = 0.9;

  const clock = new THREE.Clock();
  let slow = 1;
  const dimTarget = new THREE.Color();
  renderer.setAnimationLoop(() => {
    const dt = Math.min(clock.getDelta(), 0.05);
    if (paused) return;
    const t = clock.elapsedTime;
    if (introStart !== null && introStart >= 0) {
      for (let ri = 0; ri < reveal.length; ri++) {
        const k = Math.min(1, Math.max(0, (t - introStart - ri * INTRO_STAGGER) / INTRO_DUR));
        reveal[ri] = 1 - Math.pow(1 - k, 3);
      }
    }
    rippleMat.uniforms.uTime.value = t;
    dust.rotation.y = t * 0.02;
    dust.position.y = Math.sin(t * 0.3) * 0.15;
    slow += ((hovered >= 0 || dragRing >= 0 ? 0.06 : 1) - slow) * Math.min(1, dt * 4);
    rings.forEach((ring, ri) => {
      if (ri !== dragRing) {
        ring.group.rotation.y += (ring.speed * slow + ring.vel) * dt * 1;
        ring.vel *= Math.pow(0.04, dt);
        if (Math.abs(ring.vel) < 0.0001) ring.vel = 0;
      }
    });
    meshes.forEach((m, k) => {
      const mat = m.material as THREE.MeshBasicMaterial;
      const on = hovered < 0 || hovered === k;
      const target = on ? 1 : 0.3;
      const rv = reveal[meshRing.get(m) ?? 0];
      if (rv < 1) mat.opacity = rv * target;
      else mat.opacity += (target - mat.opacity) * Math.min(1, dt * 8);
      void dimTarget;
    });
    if (mixer) mixer.update(dt);
    if (!modelLoaded && progress > 0.2) built.update(t, dt, look);
    if (rig && progress > 0.2) rig.update(t, dt, look);
    // the figure stays out of the top view, so it never sits behind the headline
    figure.visible = progress > 0.2;
    place(progress, camera.aspect);
    renderer.render(scene, camera);
  });

  resize();

  return {
    setProgress: (p: number) => {
      progress = Math.min(1, Math.max(0, p));
    },
    setPaused: (v: boolean) => {
      paused = v;
      if (!v) clock.getDelta();
    },
    playIntro: () => {
      if (introStart !== null) return;
      introStart = clock.getElapsedTime();
    },
    resize,
    dispose: () => {
      renderer.setAnimationLoop(null);
      window.removeEventListener("pointermove", onLook);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      canvas.removeEventListener("pointerleave", onLeave);
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
        const mat = m.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
        else if (mat) mat.dispose();
      });
      textures.forEach((x) => x.dispose());
      renderer.dispose();
    },
  };
}
