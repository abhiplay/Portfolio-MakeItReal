import * as THREE from "three";

/* Brings a rigged avatar (.glb from an avatar maker, Mixamo-style bone names)
   to life without an animation clip: the arms come down out of the T/A-pose,
   the chest breathes, the weight shifts, and the head turns toward the cursor.
   Bones are found by the end of their name, so "mixamorig:Head" works too. */

const find = (root: THREE.Object3D, re: RegExp) => {
  let hit: THREE.Bone | null = null;
  root.traverse((o) => {
    if (!hit && (o as THREE.Bone).isBone && re.test(o.name)) hit = o as THREE.Bone;
  });
  return hit as THREE.Bone | null;
};

const _q = new THREE.Quaternion();
const _p = new THREE.Quaternion();
const _a = new THREE.Vector3();
const _b = new THREE.Vector3();

/** Turn a bone so the direction to its child points along `dir` (world space). */
function aim(bone: THREE.Bone, child: THREE.Object3D, dir: THREE.Vector3) {
  bone.updateWorldMatrix(true, true);
  bone.getWorldPosition(_a);
  child.getWorldPosition(_b);
  const from = _b.sub(_a).normalize();
  const delta = new THREE.Quaternion().setFromUnitVectors(from, dir.clone().normalize());
  bone.getWorldQuaternion(_q);
  const world = delta.multiply(_q);
  bone.parent!.getWorldQuaternion(_p);
  bone.quaternion.copy(_p.invert().multiply(world));
}

/** Rotate a bone by a world-space rotation on top of its rest pose. */
function turnWorld(bone: THREE.Bone, rest: THREE.Quaternion, world: THREE.Quaternion) {
  bone.quaternion.copy(rest);
  bone.updateWorldMatrix(true, false);
  bone.parent!.getWorldQuaternion(_p);
  bone.getWorldQuaternion(_q);
  const target = world.clone().multiply(_q);
  bone.quaternion.copy(_p.invert().multiply(target));
}

export type AvatarRig = { update: (t: number, dt: number, look: { x: number; y: number }) => void };

/** animated: the model plays its own idle clip, so only the head-follow is layered on top. */
export function rigAvatar(model: THREE.Object3D, reduced: boolean, animated = false): AvatarRig {
  const head = find(model, /(^|:)Head$/);
  const neck = find(model, /(^|:)Neck$/);
  const chest = animated ? null : (find(model, /(^|:)Spine2$/) ?? find(model, /(^|:)Spine1$/));
  const hips = animated ? null : find(model, /(^|:)Hips$/);

  // arms down, a little away from the body, elbows softly bent
  if (!animated) for (const side of ["Left", "Right"] as const) {
    const s = side === "Left" ? 1 : -1; // Mixamo "Left" sits on +x when the model faces +z
    const arm = find(model, new RegExp(`(^|:)${side}Arm$`));
    const fore = find(model, new RegExp(`(^|:)${side}ForeArm$`));
    const hand = find(model, new RegExp(`(^|:)${side}Hand$`));
    if (arm && fore) aim(arm, fore, new THREE.Vector3(s * 0.16, -1, 0.02));
    if (fore && hand) aim(fore, hand, new THREE.Vector3(s * 0.08, -1, 0.22));
  }

  model.updateMatrixWorld(true);
  const headRest = head?.quaternion.clone();
  const neckRest = neck?.quaternion.clone();
  const chestRest = chest?.quaternion.clone();
  const hipsRest = hips?.quaternion.clone();
  const yaw = { v: 0 };
  const pitch = { v: 0 };
  const Y = new THREE.Vector3(0, 1, 0);
  const X = new THREE.Vector3(1, 0, 0);
  const Z = new THREE.Vector3(0, 0, 1);

  // bones whose left-right line shows which way the body faces
  const pairs = [
    [find(model, /(^|:)LeftShoulder$/), find(model, /(^|:)RightShoulder$/)],
    [find(model, /(^|:)LeftUpLeg$/), find(model, /(^|:)RightUpLeg$/)],
  ].filter((p): p is [THREE.Bone, THREE.Bone] => !!p[0] && !!p[1]);
  const _l = new THREE.Vector3();
  const _r = new THREE.Vector3();
  const _inv = new THREE.Quaternion();
  /* The idle clip stands the body at an angle. Measure how far the shoulders and
     hips are turned from facing straight ahead (+z in the model's parent) and
     turn the whole model back by that much, so the avatar faces forward. */
  const squareUp = () => {
    if (!pairs.length || !model.parent) return;
    model.updateMatrixWorld(true);
    model.parent.getWorldQuaternion(_inv).invert();
    let sx = 0;
    let sz = 0;
    for (const [lb, rb] of pairs) {
      lb.getWorldPosition(_l);
      rb.getWorldPosition(_r);
      _l.sub(_r).applyQuaternion(_inv); // left minus right, in the parent's frame: +x when facing +z
      sx += _l.x;
      sz += _l.z;
    }
    const off = Math.atan2(-sz, sx); // how far the body is turned about y
    model.rotation.y -= off;
  };

  return {
    update(t, dt, look) {
      if (reduced) return;
      if (animated) squareUp();
      // breathing: the chest lifts and opens a touch
      if (chest && chestRest) turnWorld(chest, chestRest, new THREE.Quaternion().setFromAxisAngle(X, -Math.sin(t * 1.6) * 0.015));
      // weight shifting slowly from foot to foot
      if (hips && hipsRest) turnWorld(hips, hipsRest, new THREE.Quaternion().setFromAxisAngle(Z, Math.sin(t * 0.45) * 0.012));
      // the head (and a little of the neck) turn toward the cursor, eased
      const ty = THREE.MathUtils.clamp(look.x, -1, 1) * 0.55 + Math.sin(t * 0.37) * 0.04;
      const tp = -THREE.MathUtils.clamp(look.y, -1, 1) * 0.22;
      const k = Math.min(1, dt * 4);
      yaw.v += (ty - yaw.v) * k;
      pitch.v += (tp - pitch.v) * k;
      const turn = (f: number) =>
        new THREE.Quaternion().setFromAxisAngle(Y, yaw.v * f).multiply(new THREE.Quaternion().setFromAxisAngle(X, pitch.v * f));
      // with a clip playing, the clip's pose this frame is the base (unless the clip
      // left the bone alone, in which case our own last turn is still on it)
      const base = (b: THREE.Bone, rest: THREE.Quaternion) => {
        if (!animated) return rest;
        const st = (b.userData.look ??= { applied: new THREE.Quaternion(), base: rest.clone() });
        if (!b.quaternion.equals(st.applied)) st.base.copy(b.quaternion);
        return st.base;
      };
      const apply = (b: THREE.Bone, rest: THREE.Quaternion, f: number) => {
        turnWorld(b, base(b, rest).clone(), turn(f));
        if (animated) b.userData.look.applied.copy(b.quaternion);
      };
      if (neck && neckRest) apply(neck, neckRest, 0.35);
      if (head && headRest) apply(head, headRest, 0.65);
    },
  };
}
