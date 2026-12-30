import * as THREE from "three";
import type { MatKey } from "./walk-models";
import type { PbrSet, Surfaces } from "./walk-textures";

/* Natural materials in daylight, and the reveal: each room has a sphere that grows from a
   point. Inside it the room is real, outside it is a pen drawing on pale paper, and the edge
   glows. Paper and pen read the same uniforms, so they always meet. */

export interface Reveal {
  uC: { value: THREE.Vector3 };
  uR: { value: number };
  /** Brightness of the wireframe, 0 to 1. */
  uW: { value: number };
  /** How far the setting up is, 0 to 1. */
  uB: { value: number };
}

export const makeReveal = (x: number, y: number, z: number): Reveal => ({ uC: { value: new THREE.Vector3(x, y, z) }, uR: { value: 0 }, uW: { value: 1 }, uB: { value: 1 } });

/** Everything is drawn in linear light and tone mapped once at the end. This undoes that step for colours
    that were picked as they should look on screen: the sky and the wireframe. */
export const EXPOSURE = 1.1;
export const UNTONE = /* glsl */ `
  vec3 untone(vec3 c) {
    vec3 y = min(pow(max(c, 0.0), vec3(2.2)), 0.96);
    vec3 a = 1.0 - 0.983729 * y;
    vec3 b = 0.0245786 - 0.432951 * y;
    return (sqrt(b * b + 4.0 * a * (0.000090537 + 0.238081 * y)) - b) / (2.0 * a) * ${(0.6 / EXPOSURE).toFixed(4)};
  }`;

export const EDGE = /* glsl */ `
  uniform vec3 uC; uniform float uR;
  varying vec3 vWp;
  // distance to the reveal's edge, a little ragged so it does not read as a perfect ball
  float edgeDist() {
    float n = sin(vWp.x * 3.1 + vWp.y * 2.3) * sin(vWp.y * 4.3 - vWp.z * 2.7) * 0.16 + sin(vWp.z * 9.0 + vWp.x * 7.0) * 0.04;
    return distance(vWp, uC) + n - uR;
  }`;

/** Things slide to their place while the shop is set up. Before its moment a thing is not drawn at all. */
const ARRIVE = /* glsl */ `
  attribute vec4 arrive; uniform float uB;
  float landed() { return arrive.w >= 1.0 ? 1.0 : clamp((uB - arrive.w) / 0.2, 0.0, 1.0); }
  vec3 onItsWay() { float k = 1.0 - landed(); return arrive.xyz * k * k * k; }
  bool absent() { return arrive.w < 1.0 && uB <= arrive.w; }`;
const ABSENT = "if (absent()) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);";

/** Outside the reveal a surface is plain paper with soft shading: it hides what is behind it, so the pen lines stay readable. */
const PAPER = /* glsl */ `
  float ed = edgeDist();
  if (ed > 0.0) {
    #if defined(USE_ALPHATEST) && defined(USE_MAP)
      if (texture2D(map, vMapUv).a < alphaTest) discard;
    #endif
    #ifdef USE_ALPHAMAP
      gl_FragColor = vec4(untone(vec3(0.27, 0.17, 0.11)), texture2D(alphaMap, vAlphaMapUv).g);
    #else
      vec3 pn = inverseTransformDirection(normalize(vNormal), viewMatrix) * (gl_FrontFacing ? 1.0 : -1.0);
      float lit = 0.5 + 0.5 * dot(pn, normalize(vec3(-0.45, 0.75, 0.5)));
      gl_FragColor = vec4(untone(mix(vec3(0.74, 0.67, 0.585), vec3(0.95, 0.915, 0.86), smoothstep(0.1, 0.95, lit))), 1.0);
    #endif
    return;
  }`;

/** Lets the reveal cut through a material. */
export function patch<M extends THREE.MeshStandardMaterial>(m: M, rv: Reveal | null): M {
  if (!rv) return m;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uC = rv.uC;
    sh.uniforms.uR = rv.uR;
    sh.uniforms.uB = rv.uB;
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vWp;" + ARRIVE)
      .replace("#include <begin_vertex>", "#include <begin_vertex>\ntransformed += onItsWay();\nvWp = (modelMatrix * vec4(position, 1.0)).xyz;")
      .replace("#include <project_vertex>", "#include <project_vertex>\n" + ABSENT);
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\n" + EDGE + UNTONE)
      .replace("#include <clipping_planes_fragment>", "#include <clipping_planes_fragment>\n" + PAPER)
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(1.0, 0.62, 0.3) * (exp(ed * 16.0) * 1.8 + exp(ed * 4.0) * 0.16);");
  };
  m.customProgramCacheKey = () => "walk-reveal";
  return m;
}

/** The same cut for a person, whose body bends. As a drawing they keep a hint of light and dark, so the face stays readable. */
export function patchPerson(m: THREE.MeshStandardMaterial, rv: Reveal) {
  patch(m, rv);
  const base = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    base.call(m, sh, r);
    sh.vertexShader = sh.vertexShader
      .replace("vWp = (modelMatrix * vec4(position, 1.0)).xyz;", "")
      .replace("#include <skinning_vertex>", "#include <skinning_vertex>\nvWp = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    sh.fragmentShader = sh.fragmentShader.replace("smoothstep(0.1, 0.95, lit))), 1.0);", "smoothstep(0.1, 0.95, lit)) * mix(0.42, 1.0, smoothstep(0.0, 0.32, dot(vColor.rgb, vec3(0.333))))), 1.0);");
  };
  m.customProgramCacheKey = () => "walk-person";
  return m;
}

/** The mirror image of the scene in the floor, rendered by walk-scene.ts. */
export interface Mirror {
  uMirror: { value: THREE.Texture | null };
  uMirrorMatrix: { value: THREE.Matrix4 };
  uMirrorOn: { value: number };
}

// Adds the mirror to the floor's reflected light: stronger at low angles, broken up by the normal map and
// softened with roughness, like polished stone.
function patchFloor(m: THREE.MeshStandardMaterial, mirror: Mirror) {
  const base = m.onBeforeCompile;
  const cut = m.customProgramCacheKey() === "walk-reveal";
  m.onBeforeCompile = (sh, r) => {
    base.call(m, sh, r);
    if (!cut) {
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWp;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvWp = (modelMatrix * vec4(position, 1.0)).xyz;");
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vWp;");
    }
    Object.assign(sh.uniforms, mirror);
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform sampler2D uMirror; uniform mat4 uMirrorMatrix; uniform float uMirrorOn;")
      .replace(
        "#include <lights_fragment_end>",
        `#include <lights_fragment_end>
        if (uMirrorOn > 0.5) {
          vec4 mp = uMirrorMatrix * vec4(vWp, 1.0);
          vec3 wn = inverseTransformDirection(normal, viewMatrix);
          vec2 muv = mp.xy / mp.w + wn.xz * 0.05;
          float soft = 0.002 + 0.016 * roughnessFactor;
          float turn = fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(0.0671, 0.00584)))) * 6.283;
          vec3 mir = vec3(0.0);
          for (int i = 0; i < 6; i++) {
            float an = float(i) * 2.399 + turn;
            mir += min(texture2D(uMirror, muv + vec2(cos(an), sin(an)) * soft * sqrt(float(i) + 0.5)).rgb, vec3(1.6));
          }
          float fres = 0.05 + 0.95 * pow(1.0 - clamp(dot(normalize(cameraPosition - vWp), wn), 0.0, 1.0), 4.0);
          reflectedLight.indirectSpecular = mir / 6.0 * fres * 0.7 * (1.0 - roughnessFactor * 0.6);
        }`,
      );
  };
  m.customProgramCacheKey = () => (cut ? "walk-floor-cut" : "walk-floor");
  return m;
}

/** The walls before the shop has its own colour, and after. The front has that colour too. */
export const PLAIN_WALLS = 0xf8efe1;
export const BRAND_WALLS = 0xcfd3ba;

/** The three rooms. The front has the colour picked in the first. */
export const PALETTES = [
  { walls: BRAND_WALLS, floor: "tiles", tint: 0xf3e6d4 },
  { walls: BRAND_WALLS, floor: "tiles", tint: 0xe9cfae },
  { walls: 0xe4bd9c, floor: "boards", tint: 0xf0dfc8 },
] as const;

/** With `rv` the materials are cut by the reveal. Without it they are the same surfaces with no cut, which
    draw faster because the GPU can skip hidden pixels early. */
export function makeMaterials(rv: Reveal | null, t: Surfaces, mirror: Mirror, palette: (typeof PALETTES)[number]): Record<MatKey, THREE.MeshStandardMaterial> {
  const maps = (set?: PbrSet) => (set ? { map: set.map, normalMap: set.normalMap, roughnessMap: set.orm, aoMap: set.orm, roughness: 1 } : {});
  const std = (o: THREE.MeshStandardMaterialParameters, set?: PbrSet) => patch(new THREE.MeshStandardMaterial({ ...o, ...maps(set) }), rv);
  // leather has a clear coat and cloth a sheen, which only the fuller model has
  const rich = (o: THREE.MeshPhysicalMaterialParameters, set?: PbrSet) => patch(new THREE.MeshPhysicalMaterial({ ...o, ...maps(set) }), rv);
  const leather = (color: number) => rich({ color, clearcoat: 0.28, clearcoatRoughness: 0.35 }, t.leather);
  const cloth = (color: number) => rich({ color, sheen: 0.5, sheenColor: new THREE.Color(color).lerp(new THREE.Color(0xffffff), 0.5), sheenRoughness: 0.5, side: THREE.DoubleSide }, t.cloth);
  return {
    stone: std({ color: 0xf6ecdd }, t.stone),
    clay: std({ color: 0xc9774f }, t.stone),
    plaster: std({ color: palette.walls, side: THREE.DoubleSide }, t.plaster),
    floor: patchFloor(std({ color: palette.tint }, t[palette.floor]), mirror),
    leather: leather(0xc07a3e),
    leatherCream: leather(0xf5ecdd),
    leatherOlive: leather(0x7d8053),
    leatherEspresso: leather(0x5a3a28),
    leatherClay: leather(0xc4623f),
    metal: std({ color: 0xe2bd84, roughness: 0.26, metalness: 1 }),
    cloth: cloth(0xdcc9aa),
    clothSage: cloth(0x97a37f),
    clothRust: cloth(0xc06a41),
    clothCream: cloth(0xf3eadb),
    leaf: std({ color: 0x6c9650, roughness: 0.6, side: THREE.DoubleSide }),
    wood: std({ color: 0xdcb88e }, t.wood),
    rubber: std({ color: 0xf7f0e2, roughness: 0.62 }),
    shade: std({ color: 0xf6e8cf, roughness: 0.9, emissive: 0xffd79c, emissiveIntensity: 0.55, side: THREE.DoubleSide }),
    glow: std({ color: 0x000000, emissive: 0xffd9a0, emissiveIntensity: 1.8 }),
  };
}

/** The pen lines of a room. Darker close to the reveal's edge, lighter far away. */
export function makeWireMaterial(rv: Reveal) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uC: rv.uC, uR: rv.uR, uW: rv.uW, uB: rv.uB },
    vertexShader: /* glsl */ `
      attribute float weight; varying vec3 vWp; varying float vD; varying float vWt; varying float vNew;
      ${ARRIVE}
      void main() {
        vWt = weight;
        vNew = 1.0 - landed();
        vWp = (modelMatrix * vec4(position, 1.0)).xyz;
        vec4 w = modelMatrix * vec4(position + onItsWay(), 1.0);
        vec4 v = viewMatrix * w;
        vD = -v.z;
        v.xyz *= 1.0 - 0.004; // a touch closer, so a line is not lost in its own surface
        gl_Position = projectionMatrix * v;
        ${ABSENT}
      }`,
    fragmentShader: /* glsl */ `
      uniform float uW; varying float vD; varying float vWt; varying float vNew;
      ${EDGE}
      ${UNTONE}
      void main() {
        float ed = edgeDist();
        if (ed < 0.0) discard;
        float a = (exp(-vD * 0.006) + exp(-ed * 1.8) * 0.2) * vWt;
        // what is being placed right now is drawn in the accent colour
        gl_FragColor = vec4(untone(mix(vec3(0.27, 0.17, 0.11), vec3(0.80, 0.30, 0.12), smoothstep(0.0, 0.25, vNew))), min(a * uW, 1.0));
      }`,
  });
}

/** Loads a picture and unpacks it away from the page's own thread, so nothing stutters. */
export async function loadPicture(url: string, flip = false) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  const image = await createImageBitmap(await res.blob(), { imageOrientation: flip ? "flipY" : "none", premultiplyAlpha: "none", colorSpaceConversion: "none" });
  const t = new THREE.Texture(image);
  t.flipY = false;
  t.needsUpdate = true;
  t.addEventListener("dispose", () => image.close());
  return t;
}

/** A picture on a wall. "sign:Name" is a shop name in raised letters; anything else is an image file. */
export function makePoster(src: string, base: string, rv: Reveal, aspect: number, onLoad: () => void) {
  let map: THREE.Texture;
  const sign = src.startsWith("sign:");
  if (sign) {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = Math.round(1024 / aspect);
    const g = c.getContext("2d")!;
    g.fillStyle = "#000";
    g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = "#fff";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = `600 ${Math.round(c.height * 0.72)}px Archivo, Arial, sans-serif`;
    g.fillText(src.slice(5), c.width / 2, c.height * 0.52);
    map = new THREE.CanvasTexture(c);
  } else {
    map = new THREE.Texture();
  }
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const material = patch(
    new THREE.MeshStandardMaterial(
      sign
        ? { color: 0x4a2f1f, alphaMap: map, transparent: true, depthWrite: false, roughness: 0.5 }
        : { map, roughness: 0.6 },
    ),
    rv,
  );
  let gone = false;
  if (!sign) {
    void loadPicture(base + src, true).then((t) => {
      if (gone) return t.dispose();
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
      map.dispose();
      material.map = map = t;
      onLoad();
    }, () => {});
  }
  return { material, dispose: () => { gone = true; material.dispose(); map.dispose(); } };
}
