import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

/* The teddy, about one unit tall and sitting on y = 0. Its plush is a stack of thin shells: each is a little larger
   than the last and keeps only the tips of the hairs. */

type P3 = [number, number, number];

const ball = (at: P3, r: P3, tint: number, turn: P3 = [0, 0, 0]) => {
  const g = new THREE.SphereGeometry(1, 26, 18);
  g.scale(...r).rotateX(turn[0]).rotateY(turn[1]).rotateZ(turn[2]).translate(...at);
  const n = g.attributes.position.count;
  const c = new THREE.Color(tint);
  g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(Array.from({ length: n }, () => [c.r, c.g, c.b]).flat()), 3));
  return g;
};
/** A soft limb between two points, thicker at the end. */
const limb = (a: P3, b: P3, ra: number, rb: number, tint: number) => {
  const [A, B] = [new THREE.Vector3(...a), new THREE.Vector3(...b)];
  return Array.from({ length: 5 }, (_, i) => {
    const t = i / 4;
    const r = ra + (rb - ra) * t;
    return ball(A.clone().lerp(B, t).toArray() as P3, [r, r, r], tint);
  });
};

function plush(parts: THREE.BufferGeometry[], shells: number, length: number) {
  const geo = mergeGeometries(parts);
  parts.forEach((p) => p.dispose());
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 });
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vHair; varying float vLayer;")
      .replace("#include <begin_vertex>", `vLayer = float(gl_InstanceID) / ${(shells - 1).toFixed(1)}; vHair = position;\nvec3 transformed = position + (normal + vec3(0.0, -0.35, 0.0) * vLayer * vLayer) * ${length.toFixed(4)} * vLayer;`);
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        varying vec3 vHair; varying float vLayer;
        float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
        float clump(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y), mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z); }`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        float hair = clump(vHair * 230.0) * 0.8 + clump(vHair * 60.0) * 0.32;
        if (vLayer > 0.02 && hair < 0.2 + vLayer * 0.62) discard;
        diffuseColor.rgb *= 0.5 + 0.56 * vLayer + 0.16 * clump(vHair * 24.0);`,
      );
  };
  const mesh = new THREE.InstancedMesh(geo, mat, shells);
  const one = new THREE.Matrix4();
  for (let i = 0; i < shells; i++) mesh.setMatrixAt(i, one);
  mesh.frustumCulled = false;
  mesh.receiveShadow = true;
  // one simple shape throws the shadow, instead of every layer of plush
  const shade = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
  shade.castShadow = true;
  const both = new THREE.Group();
  both.add(mesh, shade);
  return both;
}

export function makeTeddy(lite: boolean) {
  const shells = lite ? 10 : 20;
  const long = 0.03;
  const [fur, pale] = [0xd9a262, 0xf3d9ae];
  const root = new THREE.Group();
  const head = new THREE.Group();
  head.position.set(0, 0.6, 0.02);
  head.add(
    plush(
      [
        ball([0, 0.19, 0], [0.235, 0.215, 0.21], fur),
        ball([-0.085, 0.13, 0.1], [0.12, 0.11, 0.11], fur),
        ball([0.085, 0.13, 0.1], [0.12, 0.11, 0.11], fur),
        ball([0, 0.13, 0.18], [0.098, 0.074, 0.075], pale),
        ...[-1, 1].flatMap((s) => [ball([s * 0.175, 0.365, -0.01], [0.085, 0.085, 0.048], fur, [0, 0, -s * 0.4]), ball([s * 0.174, 0.36, 0.028], [0.052, 0.052, 0.026], pale, [0, 0, -s * 0.4])]),
      ],
      shells,
      long,
    ),
  );
  const dark = new THREE.MeshStandardMaterial({ color: 0x2a1712, roughness: 0.18 });
  const solid = (g: THREE.BufferGeometry, m: THREE.Material) => {
    const k = new THREE.Mesh(g, m);
    k.castShadow = true;
    return k;
  };
  [-1, 1].forEach((s) => head.add(solid(new THREE.SphereGeometry(0.026, 20, 16).translate(s * 0.088, 0.222, 0.2), dark)));
  head.add(solid(new THREE.SphereGeometry(1, 24, 16).scale(0.036, 0.025, 0.022).translate(0, 0.165, 0.27), dark));
  const smile = (s: number) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.142, 0.281), new THREE.Vector3(0, 0.112, 0.281), new THREE.Vector3(s * 0.028, 0.097, 0.276), new THREE.Vector3(s * 0.052, 0.11, 0.262)]), 14, 0.0052, 6);
  [-1, 1].forEach((s) => head.add(solid(smile(s), dark)));

  const body = plush(
    [
      ball([0, 0.33, 0], [0.265, 0.31, 0.235], fur),
      ball([0, 0.3, 0.075], [0.185, 0.215, 0.18], pale),
      ...[-1, 1].flatMap((s) => [...limb([s * 0.14, 0.13, 0.08], [s * 0.235, 0.115, 0.4], 0.115, 0.108, fur), ball([s * 0.25, 0.135, 0.475], [0.078, 0.09, 0.045], pale, [0, s * 0.25, 0])]),
    ],
    shells,
    long,
  );
  root.add(body, head);

  // a coral bow
  const cloth = new THREE.MeshStandardMaterial({ color: 0xe8553f, roughness: 0.7 });
  const bow = new THREE.Group();
  bow.position.set(0, 0.6, 0.225);
  [-1, 1].forEach((s) => {
    bow.add(solid(new THREE.SphereGeometry(1, 24, 16).scale(0.082, 0.048, 0.03).rotateZ(s * 0.24).translate(s * 0.078, 0.008, 0), cloth));
    bow.add(solid(new THREE.BoxGeometry(0.036, 0.12, 0.01).rotateZ(s * 0.32).translate(s * 0.035, -0.066, 0.002), cloth));
  });
  bow.add(solid(new THREE.SphereGeometry(0.03, 16, 12), cloth));
  const collar = solid(new THREE.TorusGeometry(0.172, 0.022, 12, 48).rotateX(Math.PI / 2).translate(0, 0.6, 0.02), cloth);
  root.add(bow, collar);

  const arms = [-1, 1].map((s) => {
    const arm = plush([...limb([0, 0, 0], [s * 0.17, -0.2, 0.1], 0.088, 0.08, fur), ball([s * 0.185, -0.23, 0.14], [0.055, 0.055, 0.04], pale)], shells, long);
    arm.position.set(s * 0.2, 0.5, 0.05);
    root.add(arm);
    return { arm, s };
  });

  return {
    root,
    /** `up` lifts the arms from 0 to 1, `tilt` leans the head. */
    pose(up: number, tilt: number) {
      arms.forEach(({ arm, s }) => arm.rotation.set(-0.25 * up, 0, s * 1.75 * up));
      head.rotation.set(-0.12 * up, tilt * 0.5, tilt * 0.35);
    },
  };
}
