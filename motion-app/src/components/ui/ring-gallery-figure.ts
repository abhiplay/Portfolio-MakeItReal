import * as THREE from "three";

/* The figure at the centre of the ring gallery, built from simple shapes:
   messy dark-brown hair, a taupe hoodie with drawstrings and a pocket, dark
   joggers with cuffs and white sneakers. It faces +z (toward the camera's end
   position), stands 2.1 units tall, breathes, and turns its head toward the
   cursor. Stylised on purpose, like a designer toy. */

export const FIGURE_UNITS = 2.1;

const C = {
  skin: 0xe2ae86,
  hair: 0x3a2417,
  hoodie: 0x6f6259,
  hoodieDark: 0x5d524a,
  tee: 0x2b2726,
  string: 0xe9e2d6,
  pants: 0x2a2726,
  shoe: 0xf1f0ec,
  sole: 0xdedbd4,
  eye: 0x1d1512,
};

export type Figure = {
  group: THREE.Group;
  /** t: seconds; look: pointer in -1..1 on both axes (y up) */
  update: (t: number, dt: number, look: { x: number; y: number }) => void;
  dispose: () => void;
};

export function createFigure(reduced: boolean): Figure {
  const group = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const mats = new Map<string, THREE.MeshStandardMaterial>();
  const mat = (color: number, rough = 0.85, flat = false) => {
    const k = color + ":" + rough + ":" + flat;
    let m = mats.get(k);
    if (!m) {
      m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0, flatShading: flat });
      mats.set(k, m);
    }
    return m;
  };
  const mesh = (geo: THREE.BufferGeometry, m: THREE.Material, parent: THREE.Object3D, x = 0, y = 0, z = 0) => {
    geos.push(geo);
    const o = new THREE.Mesh(geo, m);
    o.position.set(x, y, z);
    parent.add(o);
    return o;
  };

  /* ---- legs and shoes ---- */
  for (const side of [-1, 1]) {
    const x = side * 0.1;
    // sneaker: a rounded block, toe forward, with a slightly darker sole
    const shoe = mesh(new THREE.CapsuleGeometry(0.06, 0.13, 4, 10), mat(C.shoe, 0.6), group, x, 0.06, 0.04);
    shoe.rotation.x = Math.PI / 2;
    shoe.scale.set(1.15, 1, 0.85);
    const sole = mesh(new THREE.BoxGeometry(0.115, 0.022, 0.235), mat(C.sole, 0.7), group, x, 0.014, 0.04);
    sole.scale.set(1, 1, 1);
    // jogger cuff, gathered at the ankle
    mesh(new THREE.CylinderGeometry(0.068, 0.064, 0.08, 16), mat(C.pants), group, x, 0.15, 0);
    // loose leg, a little wider at the knee
    const leg = new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.07, 0),
        new THREE.Vector2(0.088, 0.12),
        new THREE.Vector2(0.095, 0.38),
        new THREE.Vector2(0.105, 0.62),
        new THREE.Vector2(0.11, 0.8),
        new THREE.Vector2(0.001, 0.8),
      ],
      18,
    );
    mesh(leg, mat(C.pants), group, x, 0.18, 0);
  }
  // seat of the pants, joining the legs
  const seat = mesh(new THREE.SphereGeometry(0.2, 20, 12), mat(C.pants), group, 0, 0.99, 0);
  seat.scale.set(1.0, 0.45, 0.72);

  /* ---- torso: the hoodie, breathing ---- */
  const torso = new THREE.Group();
  torso.position.y = 0.97;
  group.add(torso);
  // hoodie body turned on a lathe, then flattened front to back
  const body = mesh(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.001, 0),
        new THREE.Vector2(0.215, 0),
        new THREE.Vector2(0.228, 0.06),
        new THREE.Vector2(0.235, 0.25),
        new THREE.Vector2(0.232, 0.42),
        new THREE.Vector2(0.215, 0.52),
        new THREE.Vector2(0.17, 0.58),
        new THREE.Vector2(0.09, 0.62),
        new THREE.Vector2(0.001, 0.62),
      ],
      28,
    ),
    mat(C.hoodie),
    torso,
  );
  body.scale.z = 0.68;
  // ribbed hem band
  const hem = mesh(new THREE.CylinderGeometry(0.218, 0.214, 0.07, 28, 1, true), mat(C.hoodieDark), torso, 0, 0.035, 0);
  hem.scale.z = 0.69;
  // kangaroo pocket
  const pocket = mesh(new THREE.BoxGeometry(0.24, 0.12, 0.02), mat(C.hoodieDark), torso, 0, 0.15, 0.158);
  pocket.rotation.x = -0.05;
  // the dark tee showing at the neck
  mesh(new THREE.CylinderGeometry(0.075, 0.08, 0.05, 16), mat(C.tee), torso, 0, 0.61, 0.01);
  // hood bunched around the back of the neck
  const hood = mesh(new THREE.TorusGeometry(0.105, 0.045, 10, 24), mat(C.hoodie), torso, 0, 0.615, -0.015);
  hood.rotation.x = Math.PI / 2 - 0.25;
  hood.scale.set(1.12, 1, 0.6);
  const hoodBack = mesh(new THREE.SphereGeometry(0.11, 16, 10), mat(C.hoodie), torso, 0, 0.6, -0.11);
  hoodBack.scale.set(1.3, 0.75, 0.6);
  // drawstrings with metal tips
  for (const side of [-1, 1]) {
    const s = mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.17, 6), mat(C.string, 0.6), torso, side * 0.045, 0.5, 0.15);
    s.rotation.x = 0.12;
    mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.025, 6), mat(0xbdb7ab, 0.4), torso, side * 0.045, 0.405, 0.16);
  }

  /* ---- arms, hanging relaxed (the reference is a T-pose, so they come down) ---- */
  const arms: THREE.Group[] = [];
  for (const side of [-1, 1]) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.215, 0.52, 0);
    shoulder.rotation.z = side * 0.1;
    torso.add(shoulder);
    arms.push(shoulder);
    // dropped-shoulder sleeve
    mesh(new THREE.SphereGeometry(0.07, 14, 10), mat(C.hoodie), shoulder, 0, 0, 0);
    const upper = mesh(new THREE.CylinderGeometry(0.068, 0.058, 0.34, 14), mat(C.hoodie), shoulder, 0, -0.17, 0);
    void upper;
    const elbow = new THREE.Group();
    elbow.position.y = -0.34;
    elbow.rotation.x = -0.18; // a slight bend, forearm forward
    shoulder.add(elbow);
    mesh(new THREE.SphereGeometry(0.058, 12, 8), mat(C.hoodie), elbow, 0, 0, 0);
    mesh(new THREE.CylinderGeometry(0.058, 0.054, 0.26, 14), mat(C.hoodie), elbow, 0, -0.13, 0);
    mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.05, 14), mat(C.hoodieDark), elbow, 0, -0.27, 0);
    const hand = mesh(new THREE.SphereGeometry(0.045, 12, 10), mat(C.skin, 0.7), elbow, 0, -0.33, 0.005);
    hand.scale.set(0.8, 1.25, 0.95);
  }

  /* ---- neck and head ---- */
  mesh(new THREE.CylinderGeometry(0.056, 0.06, 0.1, 14), mat(C.skin, 0.7), torso, 0, 0.67, 0);
  const head = new THREE.Group();
  head.position.set(0, 0.725, 0.005); // pivot at the base of the skull
  torso.add(head);
  const skull = mesh(new THREE.SphereGeometry(0.145, 28, 20), mat(C.skin, 0.7), head, 0, 0.13, 0);
  skull.scale.set(0.9, 1.1, 0.97);
  for (const side of [-1, 1]) {
    const ear = mesh(new THREE.SphereGeometry(0.03, 10, 8), mat(C.skin, 0.7), head, side * 0.135, 0.12, -0.005);
    ear.scale.set(0.5, 1, 0.8);
    // eyes: dark, slightly tall ovals with a small catchlight
    const eye = mesh(new THREE.SphereGeometry(0.019, 12, 10), mat(C.eye, 0.3), head, side * 0.05, 0.13, 0.128);
    eye.scale.set(0.9, 1.25, 0.5);
    mesh(new THREE.SphereGeometry(0.006, 6, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }), head, side * 0.05 + 0.006, 0.142, 0.137);
    // brows
    const brow = mesh(new THREE.BoxGeometry(0.045, 0.009, 0.01), mat(C.hair), head, side * 0.052, 0.168, 0.13);
    brow.rotation.z = side * -0.12;
  }
  // a small closed smile
  const mouth = mesh(new THREE.TorusGeometry(0.018, 0.0035, 4, 12, Math.PI * 0.8), mat(0x9a5a48, 0.6), head, 0, 0.072, 0.128);
  mouth.rotation.z = Math.PI + Math.PI * 0.1;

  // hair: a low-poly cap over the top and back, then tufts and a fringe, flat shaded so the facets catch the light
  const hairMat = mat(C.hair, 0.75, true);
  const cap = mesh(new THREE.SphereGeometry(0.162, 12, 9, 0, Math.PI * 2, 0, Math.PI * 0.55), hairMat, head, 0, 0.14, -0.01);
  cap.scale.set(0.98, 1.08, 1.02);
  cap.rotation.x = -0.32; // tipped back, so it sits high on the forehead and low at the nape
  const tufts: [number, number, number, number, number, number][] = [
    // x, y, z, size, tilt x, tilt z
    [0, 0.31, 0.0, 0.07, 0.2, 0.0],
    [-0.08, 0.29, 0.03, 0.06, 0.5, 0.6],
    [0.08, 0.29, 0.02, 0.065, 0.4, -0.6],
    [-0.05, 0.29, -0.08, 0.06, -0.5, 0.4],
    [0.06, 0.28, -0.09, 0.06, -0.6, -0.4],
    [0.0, 0.26, -0.13, 0.065, -1.1, 0.0],
    [-0.13, 0.2, -0.04, 0.055, 0.0, 1.3],
    [0.13, 0.2, -0.05, 0.055, 0.0, -1.3],
    [-0.11, 0.24, 0.07, 0.05, 0.7, 0.9],
    [0.12, 0.23, 0.07, 0.05, 0.7, -0.9],
  ];
  for (const [x, y, z, s, rx, rz] of tufts) {
    const tuft = mesh(new THREE.IcosahedronGeometry(s, 0), hairMat, head, x, y, z);
    tuft.rotation.set(rx, x * 9, rz);
    tuft.scale.set(1.2, 0.85, 1.1);
  }
  // fringe: a few strands falling over the forehead
  const fringe: [number, number, number][] = [
    [-0.075, -0.35, 0.05],
    [-0.025, 0.15, 0.06],
    [0.03, -0.1, 0.055],
    [0.08, 0.4, 0.045],
  ];
  for (const [x, tilt, len] of fringe) {
    const strand = mesh(new THREE.ConeGeometry(0.038, len * 2, 5), hairMat, head, x, 0.205, 0.118);
    strand.rotation.set(Math.PI - 0.5, 0, tilt);
  }

  /* ---- motion ---- */
  const yaw = { v: 0 };
  const pitch = { v: 0 };
  const update = (t: number, dt: number, look: { x: number; y: number }) => {
    if (reduced) return;
    // breathing: the chest swells a touch and the shoulders rise with it
    const b = Math.sin(t * 1.6);
    torso.scale.set(1 + b * 0.008, 1 + b * 0.012, 1 + b * 0.014);
    arms.forEach((a, i) => {
      const side = i === 0 ? -1 : 1;
      a.rotation.z = side * (0.1 + b * 0.012);
      a.rotation.x = Math.sin(t * 0.7 + i) * 0.025;
    });
    // weight shifting slowly from foot to foot
    group.rotation.z = Math.sin(t * 0.45) * 0.008;
    // the head turns toward the cursor, eased, with a little idle drift
    const ty = THREE.MathUtils.clamp(look.x, -1, 1) * 0.55 + Math.sin(t * 0.37) * 0.04;
    const tp = -THREE.MathUtils.clamp(look.y, -1, 1) * 0.22;
    const k = Math.min(1, dt * 4);
    yaw.v += (ty - yaw.v) * k;
    pitch.v += (tp - pitch.v) * k;
    head.rotation.set(pitch.v, yaw.v, 0);
  };

  return {
    group,
    update,
    dispose: () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}
