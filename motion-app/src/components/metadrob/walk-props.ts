import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { loadPicture, patch, type Reveal } from "./walk-materials";
import { creases, setArrive, type Arrive } from "./walk-models";

/* The realistic goods: bags, sneakers and furniture made or scanned by others, shrunk for the web.
   Sources and licences are in public/projects/metadrob/walk/models/CREDITS.md.
   Each file holds every part twice: hi_0, hi_1... for close up and lo_0, lo_1... for far away.
   Phones get the files in small/: half-size pictures, and close-up shapes only for the bag. */

const DIR = "/projects/metadrob/walk/models/";

/** One material of a model. `maps` names its texture files; without it the surface is a plain colour. */
type Slot = {
  maps?: string;
  /** Its colour texture comes in several versions, picked by the skin. */
  skins?: boolean;
  /** The skin is a plain colour instead. */
  tinted?: boolean;
  /** Files that hold a real metalness map. */
  metal?: boolean;
  leaves?: boolean;
  /** Adds a fine leather grain, for bags seen from very close. */
  grain?: boolean;
  look?: THREE.MeshPhysicalMaterialParameters;
};

const GOODS = {
  bag: [{ maps: "bag-0", skins: true, metal: true, grain: true }],
  messenger: [{ maps: "messenger-0", metal: true }],
  duffel: [{ maps: "duffel-0", metal: true }],
  sneaker: [{ maps: "sneaker-0", tinted: true, metal: true }],
  runner: [{ maps: "runner-0", skins: true, metal: true }],
  sofa: [{ look: { color: 0x2a1d14, roughness: 0.4 } }, { maps: "sofa-1", tinted: true }, { look: { color: 0xe2bd84, roughness: 0.35, metalness: 1 } }],
  armchair: [{ maps: "armchair-0" }, { maps: "armchair-1", skins: true }],
  lounge: [{ maps: "lounge-0", metal: true }],
  coffee: [{ maps: "coffee-0" }],
  side: [{ maps: "side-0" }],
  cabinet: [{ maps: "cabinet-0" }],
  lamp: [{ look: { color: 0xfff3df, roughness: 0.35, emissive: 0xffdcae, emissiveIntensity: 0.5 } }, { maps: "lamp-0", metal: true }, { look: { color: 0xfff3df, emissive: 0xffdcae, emissiveIntensity: 1 } }],
  vaseTall: [{ maps: "vaseTall-0", tinted: true }],
  vaseWide: [{ maps: "vaseWide-0", tinted: true }],
  plant: [{ maps: "plant-0" }, { maps: "plant-1", leaves: true }],
} satisfies Record<string, Slot[]>;

export type GoodName = keyof typeof GOODS;
/** A colour version of the texture, or a plain colour, depending on the model. */
export type Skin = string | number;
export type Placed = { name: GoodName; skin?: Skin; near?: boolean; x: number; y: number; z: number; ry: number; k: number; arrive?: Arrive };

type Lods = { hi: THREE.BufferGeometry[]; lo: THREE.BufferGeometry[] };
export type Goods = { shapes: Record<GoodName, Lods>; texture: (file: string) => THREE.Texture | null; textures: THREE.Texture[]; dispose: () => void };

/** Files are packed as small whole numbers. This turns them back into plain metres. */
function unpack(mesh: THREE.Mesh) {
  const src = mesh.geometry;
  const out = new THREE.BufferGeometry();
  for (const [name, size] of [["position", 3], ["normal", 3], ["uv", 2]] as const) {
    const a = src.attributes[name];
    const data = new Float32Array(a.count * size);
    for (let i = 0; i < a.count; i++) for (let c = 0; c < size; c++) data[i * size + c] = a.getComponent(i, c);
    out.setAttribute(name, new THREE.BufferAttribute(data, size));
  }
  out.setIndex(src.index);
  mesh.updateWorldMatrix(true, false);
  return out.applyMatrix4(mesh.matrixWorld);
}

const colourFile = (slot: Slot, skin?: Skin) => `${slot.maps}-colour${slot.skins && skin ? `-${skin}` : ""}.webp`;

/** Loads every model and texture that `placed` needs. Rejects if any of them is missing. */
export async function loadGoods(placed: Placed[], lite: boolean): Promise<Goods> {
  const dir = lite ? `${DIR}small/` : DIR;
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const textures = new Map<string, THREE.Texture>();
  const shapes = {} as Record<GoodName, Lods>;
  const files = new Set<string>();
  for (const p of placed) {
    for (const slot of GOODS[p.name] as Slot[]) {
      if (!slot.maps) continue;
      // the sofa's fabric is a weave over a plain colour
      if (p.name !== "sofa") files.add(colourFile(slot, p.skin)).add(`${slot.maps}-orm.webp`);
      files.add(`${slot.maps}-normal.webp`);
    }
  }
  const dispose = () => {
    textures.forEach((t) => t.dispose());
    Object.values(shapes).forEach((s) => [...s.hi, ...s.lo].forEach((g) => g.dispose()));
  };
  const jobs = [
    ...[...new Set(placed.map((p) => p.name))].map(async (name) => {
      const { scene } = await loader.loadAsync(`${dir}${name}.glb`);
      const lods: Lods = { hi: [], lo: [] };
      scene.updateMatrixWorld(true);
      scene.traverse((o) => {
        const [, lod, i] = /^(hi|lo)_(\d+)/.exec(o.name) ?? [];
        if (lod && o instanceof THREE.Mesh) lods[lod as "hi" | "lo"][Number(i)] = unpack(o);
      });
      shapes[name] = lods;
    }),
    ...[...files].map(async (file) => {
      const t = await loadPicture(dir + file);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = 4;
      if (file.includes("-colour")) t.colorSpace = THREE.SRGBColorSpace;
      if (file.startsWith("sofa")) t.repeat.set(5, 5);
      textures.set(file, t);
    }),
  ];
  // wait for every one, so nothing arrives after a clean-up
  const failed = (await Promise.allSettled(jobs)).find((r) => r.status === "rejected");
  if (failed) {
    dispose();
    throw failed.reason;
  }
  return { shapes, texture: (file) => textures.get(file) ?? null, textures: [...textures.values()], dispose };
}

function addGrain(m: THREE.MeshStandardMaterial, grain: THREE.Texture) {
  const base = m.onBeforeCompile;
  const key = m.customProgramCacheKey();
  m.onBeforeCompile = (sh, r) => {
    base.call(m, sh, r);
    sh.uniforms.uGrain = { value: grain };
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform sampler2D uGrain;")
      .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\nnormal = normalize(normal + tbn * vec3((texture2D(uGrain, vNormalMapUv * 7.0).xy * 2.0 - 1.0) * 0.55, 0.0));");
  };
  m.customProgramCacheKey = () => key + "-grain";
  return m;
}

function material(name: GoodName, slot: Slot, skin: Skin | undefined, goods: Goods, rv: Reveal | null, grain: THREE.Texture) {
  const maps = slot.maps && {
    map: goods.texture(colourFile(slot, skin)),
    normalMap: goods.texture(`${slot.maps}-normal.webp`),
    roughnessMap: goods.texture(`${slot.maps}-orm.webp`),
    metalnessMap: slot.metal ? goods.texture(`${slot.maps}-orm.webp`) : null,
    aoMap: goods.texture(`${slot.maps}-orm.webp`),
    roughness: 1,
    metalness: slot.metal ? 1 : 0,
  };
  const tint = slot.tinted && typeof skin === "number" ? { color: skin } : {};
  if (name === "sofa" && slot.tinted) {
    const color = new THREE.Color(skin as number);
    return patch(new THREE.MeshPhysicalMaterial({ normalMap: maps ? maps.normalMap : null, normalScale: new THREE.Vector2(0.6, 0.6), color, roughness: 0.85, sheen: 0.45, sheenRoughness: 0.5, sheenColor: color.clone().lerp(new THREE.Color(0xffffff), 0.35) }), rv);
  }
  const leaves = slot.leaves ? { alphaTest: 0.45, side: THREE.DoubleSide } : {};
  const made = patch(new THREE.MeshStandardMaterial({ ...maps, ...slot.look, ...tint, ...leaves }), rv);
  return slot.grain ? addGrain(made, grain) : made;
}

const spot = (p: Placed) => new THREE.Matrix4().compose(new THREE.Vector3(p.x, p.y, p.z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), p.ry), new THREE.Vector3(p.k, p.k, p.k));

export type GoodsMesh = { geo: THREE.BufferGeometry; cut: THREE.MeshStandardMaterial; plain: THREE.MeshStandardMaterial };

/** Joins everything in a room that shares a material into one mesh. */
export function buildGoods(placed: Placed[], goods: Goods, rv: Reveal, lite: boolean, grain: THREE.Texture): GoodsMesh[] {
  const groups = new Map<string, { slot: Slot; p: Placed; list: THREE.BufferGeometry[] }>();
  for (const p of placed) {
    (GOODS[p.name] as Slot[]).forEach((slot, i) => {
      const key = [p.name, i, slot.skins || slot.tinted ? p.skin : ""].join();
      if (!groups.has(key)) groups.set(key, { slot, p, list: [] });
      groups.get(key)!.list.push(setArrive(goods.shapes[p.name][p.near && (!lite || p.name === "bag") ? "hi" : "lo"][i].clone().applyMatrix4(spot(p)), p.arrive));
    });
  }
  return [...groups.values()].map(({ slot, p, list }) => ({
    geo: mergeGeometries(list)!,
    cut: material(p.name, slot, p.skin, goods, rv, grain),
    plain: material(p.name, slot, p.skin, goods, null, grain),
  }));
}

/** The goods as outlines for the pen drawing. Only edges where the surface turns are kept: the models
    have too many faces to draw them all. */
export function goodsOutlines(placed: Placed[], goods: Goods) {
  const made = new Map<GoodName, THREE.BufferGeometry[]>();
  return placed.flatMap((p) => {
    if (!made.has(p.name)) made.set(p.name, goods.shapes[p.name].lo.filter((_, i) => !(GOODS[p.name] as Slot[])[i].leaves).map((g) => creases(g, p.name === "plant" ? 70 : 38)));
    return made.get(p.name)!.map((g) => ({ geo: g.clone().applyMatrix4(spot(p)), arrive: p.arrive }));
  });
}
