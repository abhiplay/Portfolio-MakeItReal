import * as THREE from "three";
import { makeFinish, type Finish } from "./finish";
import type { StoryScene } from "./scroll-story";

/* What every 3D story needs around its scene: drawing only when something moved, a softer picture on computers that
   cannot keep up, full sharpness at rest, and a small lean towards the mouse. */

interface Stage {
  canvas: HTMLCanvasElement;
  lite: boolean;
  scene: THREE.Scene;
  cameraAt: (p: number, aspect: number) => { pos: [number, number, number]; look: [number, number, number] };
  /** Puts everything where it belongs at a moment. */
  place: (s: number) => void;
  /** A moment with everything in view, to make it all ready before the story starts. */
  busy: number;
  cancelled: () => boolean;
  onReady: () => void;
  /** Things made outside the scene that need to be let go of too. */
  extras: { dispose: () => void }[];
  /** Sets up light that needs the renderer. */
  light: (renderer: THREE.WebGLRenderer) => { dispose: () => void }[];
  /** A crisper, richer picture. */
  finish?: Finish;
}

export async function runStage({ canvas, lite, scene, cameraAt, place, busy, cancelled, onReady, extras, light, finish }: Stage): Promise<StoryScene | null> {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.debug.checkShaderErrors = import.meta.env.DEV;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  // the light does not move, so shadows are only drawn again when things do
  renderer.shadowMap.autoUpdate = false;
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 80);
  const lights = light(renderer);
  const finisher = finish ? makeFinish(finish) : null;

  let dead = false;
  let raf = 0;
  let progress = 0;
  let story = 0;
  let placed = -1;
  let paused = false;
  let started = false;
  let drawn = "";
  let moved = "";
  let quality = 1;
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
    [...extras, ...lights, ...(finisher ? [finisher] : []), renderer].forEach((d) => d.dispose());
  };
  const draw = () => {
    const { pos, look } = cameraAt(progress, camera.aspect);
    camera.position.set(pos[0] + lean.x * 0.3, pos[1] - lean.y * 0.16, pos[2]);
    camera.lookAt(look[0], look[1], look[2]);
    if (placed !== story) {
      placed = story;
      place(story);
      renderer.shadowMap.needsUpdate = true;
    }
    renderer.render(scene, camera);
    finisher?.apply(renderer);
  };
  const resize = () => {
    const w = canvas.clientWidth || 1;
    const h = canvas.clientHeight || 1;
    // a limit on the number of pixels, so a large screen costs no more than a laptop
    const most = Math.sqrt((sharp ? (lite ? 2e6 : 4.2e6) : lite ? 0.9e6 : 1.9e6) / (w * h));
    renderer.setPixelRatio(Math.min(Math.max(window.devicePixelRatio || 1, finish && sharp && !lite ? 1.5 : 1), most) * (sharp ? 1 : quality));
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
    // following the mouse is not worth a blurred picture on a slower computer
    if (!sharp || quality === 1) {
      lean.x += (aim.x - lean.x) * 0.06;
      lean.y += (aim.y - lean.y) * 0.06;
    }
    const where = [progress.toFixed(5), story.toFixed(5)].join();
    const key = [where, lean.x.toFixed(3), lean.y.toFixed(3)].join();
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
    const dt = last ? now - last : 0;
    last = now;
    slow = dt > 24 && dt < 400 ? slow + 1 : Math.max(0, slow - 0.5);
    if (sharp && (quality < 1 || moved !== where)) {
      sharp = false;
      resize();
    } else if (slow > 14 && quality > 0.62) {
      slow = 0;
      quality *= 0.85;
      resize();
    } else draw();
    moved = where;
  };

  window.addEventListener("pointermove", onPointer, { passive: true });
  resize();
  place(busy);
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
