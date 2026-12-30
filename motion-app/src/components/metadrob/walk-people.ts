import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { EDGE, UNTONE, patchPerson, type Reveal } from "./walk-materials";
import { weld } from "./walk-models";

/* The shoppers: low-poly customers who stroll through the third room, stop, and look at the products.
   Where a person is depends only on the time, so nothing can drift out of step. */

type PersonName = "ava" | "ruby" | "leo" | "maya" | "sam" | "omar";
/** A point on a route. With `stop` the person waits there, for that many seconds, looking at `see`. */
type Point = { x: number; z: number; stop?: number; see?: [number, number, number] };
type Plan = { name: PersonName; height: number; offset: number; lite: boolean; route: Point[] };

const DIR = "/projects/metadrob/walk/people/";

// All in the third room. Routes stay clear of the plinths, and out of the middle, where the camera passes.
const PEOPLE: Plan[] = [
  {
    name: "ava", height: 1.7, offset: 0, lite: true,
    route: [
      { x: 2.85, z: 34.2, stop: 6, see: [1.95, 1, 33.2] },
      { x: 3.7, z: 33.4 },
      { x: 4.7, z: 31.7 },
      { x: 5, z: 30.2, stop: 5, see: [3.6, 1.3, 30.2] },
      { x: 4.5, z: 31.9 },
      { x: 3.6, z: 32.6 },
    ],
  },
  {
    name: "ruby", height: 1.68, offset: 9, lite: false,
    route: [
      { x: -2.85, z: 34.2, stop: 6, see: [-1.95, 1, 33.2] },
      { x: -3.7, z: 33.4 },
      { x: -4.7, z: 31.7 },
      { x: -5, z: 30.2, stop: 5, see: [-3.6, 1.3, 30.2] },
      { x: -4.5, z: 31.9 },
      { x: -3.6, z: 32.6 },
    ],
  },
  {
    name: "leo", height: 1.8, offset: 3, lite: false,
    route: [
      { x: 3.2, z: 24.6, stop: 5, see: [3.2, 1, 26.2] },
      { x: 4.4, z: 24.3 },
      { x: 5.4, z: 24.2, stop: 6, see: [5.4, 1.5, 22.7] },
      { x: 6.7, z: 25.6 },
      { x: 6.8, z: 27.2 },
      { x: 5.4, z: 27.4, stop: 5, see: [5.4, 0.9, 28.6] },
      { x: 4.3, z: 27.3 },
      { x: 2.1, z: 27.4 },
      { x: 1.8, z: 25.6 },
      { x: 2.3, z: 24.8 },
    ],
  },
  {
    name: "sam", height: 1.78, offset: 14, lite: true,
    route: [
      { x: -3.2, z: 24.6, stop: 5, see: [-3.2, 1, 26.2] },
      { x: -4.4, z: 24.3 },
      { x: -5.4, z: 24.2, stop: 6, see: [-5.4, 1.5, 22.7] },
      { x: -6.7, z: 25.6 },
      { x: -6.8, z: 27.2 },
      { x: -5.4, z: 27.4, stop: 5, see: [-5.4, 0.9, 28.6] },
      { x: -4.3, z: 27.3 },
      { x: -2.1, z: 27.4 },
      { x: -1.8, z: 25.6 },
      { x: -2.3, z: 24.8 },
    ],
  },
  {
    name: "maya", height: 1.66, offset: 0, lite: true,
    route: [
      { x: -2.2, z: 30.9, stop: 6, see: [-3.6, 1.3, 30.2] },
      { x: -1.7, z: 29.8 },
      { x: -2.2, z: 28.3, stop: 5, see: [-3.2, 1, 26.2] },
      { x: -2.6, z: 29.1 },
    ],
  },
  {
    name: "omar", height: 1.8, offset: 8, lite: false,
    route: [
      { x: 2.2, z: 30.9, stop: 6, see: [3.6, 1.3, 30.2] },
      { x: 1.7, z: 29.8 },
      { x: 2.2, z: 28.3, stop: 5, see: [3.2, 1, 26.2] },
      { x: 2.6, z: 29.1 },
    ],
  },
];

const TURN = 0.9;
const EASE = 0.55;
const ease = (t: number) => t * t * (3 - 2 * t);
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

type Leg = { at: number; len: number; time: number; curve: THREE.CurvePath<THREE.Vector3> | THREE.CatmullRomCurve3; from: number; to: number; wait: number; face: number; see: THREE.Vector3; end: THREE.Vector3; walked: number };

/** Splits a route into walks that each end in a stop, on a clock that starts over when the loop is done. */
function schedule(route: Point[], speed: number) {
  const legs: Leg[] = [];
  let at = 0;
  let walked = 0;
  for (let i = 0; i < route.length; ) {
    const pts = [route[i]];
    let j = i + 1;
    while (route[j % route.length].stop === undefined) pts.push(route[j++ % route.length]);
    const goal = route[j % route.length];
    pts.push(goal);
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p.x, 0, p.z)), false, "centripetal");
    const len = curve.getLength();
    // speeding up and slowing down each cost half their time
    const time = len / speed + EASE;
    const dir = (u: number) => {
      const t = curve.getTangentAt(u);
      return Math.atan2(t.x, t.z);
    };
    const see = new THREE.Vector3(...goal.see!);
    legs.push({ at, len, time, curve, from: dir(0), to: dir(1), wait: goal.stop!, face: Math.atan2(see.x - goal.x, see.z - goal.z), see, end: new THREE.Vector3(goal.x, 0, goal.z), walked });
    at += time + goal.stop!;
    walked += len;
    i = j;
  }
  return { legs, total: at };
}

/** Distance covered after `t` seconds of a walk that starts and stops gently. */
function covered(t: number, time: number, speed: number) {
  if (t <= 0) return 0;
  if (t < EASE) return (speed * t * t) / (2 * EASE);
  if (t < time - EASE) return speed * (t - EASE / 2);
  const left = Math.max(0, time - t);
  return speed * (time - EASE) - (speed * left * left) / (2 * EASE);
}

export interface Person {
  /** Everything that belongs to the person. */
  root: THREE.Group;
  /** Drawn only while part of the room is still a drawing. */
  outline: THREE.SkinnedMesh;
  /** Not part of the floor's mirror image. */
  shade: THREE.Object3D[];
  material: THREE.MeshStandardMaterial;
  move: (time: number) => void;
}

/** Normals shared by touching faces, so the outline has no gaps at the folds. */
function roundNormals(geo: THREE.BufferGeometry) {
  const p = geo.getAttribute("position");
  const index = geo.index!;
  const id = weld(geo, 1e6);
  const sum = new Float32Array(p.count * 3);
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  for (let i = 0; i < index.count; i += 3) {
    a.fromBufferAttribute(p, index.getX(i));
    b.fromBufferAttribute(p, index.getX(i + 1)).sub(a);
    c.fromBufferAttribute(p, index.getX(i + 2)).sub(a);
    b.cross(c);
    for (let k = 0; k < 3; k++) {
      const at = id[index.getX(i + k)] * 3;
      sum[at] += b.x;
      sum[at + 1] += b.y;
      sum[at + 2] += b.z;
    }
  }
  const out = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) a.fromArray(sum, id[i] * 3).normalize().toArray(out, i * 3);
  return new THREE.BufferAttribute(out, 3);
}

const SKIN = /* glsl */ `
  #include <common>
  #include <skinning_pars_vertex>
  vec3 worldSpot() {
    #include <skinbase_vertex>
    vec3 transformed = position;
    #include <skinning_vertex>
    return (modelMatrix * vec4(transformed, 1.0)).xyz;
  }`;

/** The pen line round a person: the same shape, a little bigger and seen from the inside. */
const outlineMaterial = (rv: Reveal) =>
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: { uC: rv.uC, uR: rv.uR },
    vertexShader: /* glsl */ `
      attribute vec3 roundNormal; varying vec3 vWp;
      ${SKIN}
      void main() {
        #include <skinbase_vertex>
        vWp = worldSpot();
        vec3 objectNormal = roundNormal;
        #include <skinnormal_vertex>
        vec4 v = viewMatrix * vec4(vWp, 1.0);
        vec3 n = normalize(mat3(viewMatrix) * mat3(modelMatrix) * objectNormal);
        // about the same width on the page at any distance
        v.xyz += n * (0.0035 + 0.0011 * -v.z);
        gl_Position = projectionMatrix * v;
      }`,
    fragmentShader: /* glsl */ `
      ${EDGE}
      ${UNTONE}
      void main() {
        if (edgeDist() < 0.0) discard;
        gl_FragColor = vec4(untone(vec3(0.27, 0.17, 0.11)), 1.0);
      }`,
  });

/** The person's own shadow: the body laid flat on the floor, away from the sun. The shop's shadows are drawn
    only once, so moving people bring their own. The stencil keeps overlapping limbs from adding up. */
const shadowMaterial = (slope: THREE.Vector2) =>
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    stencilWrite: true,
    stencilRef: 1,
    stencilFunc: THREE.NotEqualStencilFunc,
    stencilZPass: THREE.ReplaceStencilOp,
    uniforms: { uSlope: { value: slope } },
    vertexShader: /* glsl */ `
      uniform vec2 uSlope; varying float vH;
      ${SKIN}
      void main() {
        vec3 w = worldSpot();
        vH = max(w.y, 0.0);
        gl_Position = projectionMatrix * viewMatrix * vec4(w.x + uSlope.x * vH, 0.012, w.z + uSlope.y * vH, 1.0);
      }`,
    fragmentShader: /* glsl */ `varying float vH; void main() { gl_FragColor = vec4(0.10, 0.055, 0.03, 0.42 * (1.0 - vH * 0.28)); }`,
  });

/** A soft dark patch where the feet meet the floor. */
const contactMaterial = () =>
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: "varying vec2 vUv; void main() { vUv = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: "varying vec2 vUv; void main() { float d = 1.0 - min(length(vUv), 1.0); gl_FragColor = vec4(0.10, 0.055, 0.03, d * d * 0.5); }",
  });

const UP = new THREE.Vector3(0, 1, 0);

/** Loads the shoppers. Anyone who fails to load just stays at home: the shops work without them. */
export async function loadPeople(lite: boolean, rv: Reveal, sun: THREE.Vector3) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const bin: { dispose: () => void }[] = [];
  const slope = new THREE.Vector2(-sun.x / sun.y, -sun.z / sun.y);
  const made = await Promise.allSettled(
    PEOPLE.filter((p) => p.lite || !lite).map(async (plan): Promise<Person> => {
      const gltf = await loader.loadAsync(`${DIR}${plan.name}.glb`);
      const body = gltf.scene.getObjectByProperty("isSkinnedMesh", true) as THREE.SkinnedMesh;
      const root = new THREE.Group();
      const figure = gltf.scene;
      root.add(figure);

      const geo = body.geometry;
      geo.setAttribute("roundNormal", roundNormals(geo));
      const material = patchPerson(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 }), rv);
      (body.material as THREE.Material).dispose();
      body.material = material;
      body.receiveShadow = true;
      const twin = (m: THREE.Material) => {
        const t = new THREE.SkinnedMesh(geo, m);
        t.bind(body.skeleton, body.bindMatrix);
        body.parent!.add(t);
        t.position.copy(body.position);
        t.quaternion.copy(body.quaternion);
        t.scale.copy(body.scale);
        bin.push(m);
        return t;
      };
      const outline = twin(outlineMaterial(rv));
      const shadow = twin(shadowMaterial(slope));
      const contactGeo = new THREE.PlaneGeometry(0.75, 0.75).rotateX(-Math.PI / 2);
      const contact = new THREE.Mesh(contactGeo, contactMaterial());
      contact.position.y = 0.008;
      root.add(contact);
      bin.push(geo, contactGeo, contact.material, material, body.skeleton);
      for (const m of [body, outline, shadow]) m.frustumCulled = false;
      body.renderOrder = outline.renderOrder = -6;
      // after the floor, before the sky
      contact.renderOrder = shadow.renderOrder = 0.5;

      const mixer = new THREE.AnimationMixer(figure);
      const clip = (n: string) => mixer.clipAction(gltf.animations.find((a) => a.name === n)!).play();
      const walk = clip("Walk");
      const idle = clip("Idle");
      bin.push({ dispose: () => mixer.stopAllAction() });
      const bone = (n: string) => figure.getObjectByName(n)!;
      const head = bone("Head");
      const feet = [bone("FootL"), bone("FootR")];

      // the simpler models have mittens for hands: a little smaller looks more natural
      for (const n of ["PalmL", "PalmR"]) figure.getObjectByName(n)?.scale.setScalar(0.76);

      // stand 1:1 first, to measure the body and the length of a step
      const headPose = head.quaternion.clone();
      const pose = (w: number, tWalk: number, tIdle: number) => {
        // the mixer only writes what changed, so the extra turn of the head is taken back first
        head.quaternion.copy(headPose);
        walk.setEffectiveWeight(w);
        idle.setEffectiveWeight(1 - w);
        walk.time = tWalk % walk.getClip().duration;
        idle.time = tIdle % idle.getClip().duration;
        mixer.update(0);
        headPose.copy(head.quaternion);
      };
      pose(0, 0, 0);
      root.updateMatrixWorld(true);
      body.computeBoundingBox();
      const box = body.boundingBox!.clone().applyMatrix4(body.matrixWorld);
      const scale = plan.height / (box.max.y - box.min.y);
      figure.scale.multiplyScalar(scale);
      figure.position.y = -box.min.y * scale;
      const spot = new THREE.Vector3();
      // The foot on the floor must stay where it is, so the body travels exactly as far as that foot slides back.
      const STEPS = 48;
      const track = Array.from({ length: STEPS + 1 }, (_, i) => {
        pose(1, ((i % STEPS) / STEPS) * walk.getClip().duration, 0);
        root.updateMatrixWorld(true);
        return feet.map((f) => f.getWorldPosition(spot).clone());
      });
      let stride = 0;
      for (let i = 0; i < STEPS; i++) {
        const down = track[i][0].y + track[i + 1][0].y < track[i][1].y + track[i + 1][1].y ? 0 : 1;
        stride += track[i][down].z - track[i + 1][down].z;
      }
      // shoppers stroll: a little slower than the animation was made for
      const speed = Math.min(0.95, (stride / walk.getClip().duration) * 0.85);
      const { legs, total } = schedule(plan.route, speed);

      const turnBy = new THREE.Quaternion();
      const side = new THREE.Quaternion();
      const rootTurn = new THREE.Quaternion();
      const parent = new THREE.Quaternion();
      let yawNow = 0;
      const move = (time: number) => {
        const t = (time + plan.offset) % total;
        const leg = legs.findLast((l) => l.at <= t) ?? legs[0];
        const next = legs[(legs.indexOf(leg) + 1) % legs.length];
        const since = t - leg.at;
        const gone = Math.min(leg.len, covered(since, leg.time, speed));
        const waiting = since - leg.time;
        let look = 0;
        if (waiting < 0) {
          const u = gone / leg.len;
          leg.curve.getPointAt(u, root.position);
          const d = leg.curve.getTangentAt(u);
          yawNow = Math.atan2(d.x, d.z);
        } else {
          root.position.copy(leg.end);
          const into = ease(Math.min(1, waiting / TURN));
          const out = ease(Math.max(0, Math.min(1, (waiting - leg.wait + TURN) / TURN)));
          yawNow = leg.to + wrap(leg.face - leg.to) * into;
          yawNow += wrap(next.from - yawNow) * out;
          look = into * (1 - out);
        }
        root.rotation.y = yawNow;
        // walking fades in and out with the speed, and a turn on the spot takes small steps
        const pace = waiting < 0 ? Math.min(1, since / EASE, (leg.time - since) / EASE) : 0;
        const turning = waiting < 0 ? 0 : Math.max(0, Math.sin(Math.PI * Math.min(1, waiting / TURN)), Math.sin(Math.PI * Math.max(0, Math.min(1, (waiting - leg.wait + TURN) / TURN)))) * 0.35;
        const steps = (leg.walked + gone) / stride;
        pose(Math.max(ease(Math.max(0, pace)), turning), steps * walk.getClip().duration + (waiting > 0 ? waiting * 0.6 : 0), time);
        root.updateMatrixWorld(true);
        if (look > 0) {
          // the head follows the eyes: down to the product, and slowly along it
          head.getWorldPosition(spot);
          const dx = leg.see.x - spot.x;
          const dz = leg.see.z - spot.z;
          const pan = Math.sin(time * 0.7 + plan.offset) * 0.22;
          const yaw = THREE.MathUtils.clamp(wrap(Math.atan2(dx, dz) - yawNow) + pan, -0.9, 0.9) * look;
          const pitch = THREE.MathUtils.clamp(Math.atan2(spot.y - leg.see.y, Math.hypot(dx, dz)) * 0.75, -0.3, 0.5) * look;
          root.getWorldQuaternion(rootTurn);
          head.parent!.getWorldQuaternion(parent);
          side.setFromAxisAngle(new THREE.Vector3(1, 0, 0), pitch);
          turnBy.setFromAxisAngle(UP, yaw).multiply(side);
          // turn in the person's own space, then back into the neck's
          turnBy.premultiply(rootTurn).multiply(rootTurn.invert());
          head.quaternion.premultiply(parent.clone().invert().multiply(turnBy).multiply(parent));
          head.updateMatrixWorld(true);
        }
      };
      move(0);
      return { root, outline, shade: [shadow, contact], material, move };
    }),
  );
  return { people: made.flatMap((m) => (m.status === "fulfilled" ? [m.value] : [])), dispose: () => bin.forEach((b) => b.dispose()) };
}
