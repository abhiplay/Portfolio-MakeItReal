import * as THREE from "three";

/* Everything made of paper: the sheets, what is on them, and the folders. */

export const COLS = 17;
export const ROWS = 7;
/** Pages on the atlas: 0 to 3 are forms and notes, 4 to 7 are children's drawings. */
const PAGES = [4, 2] as const;

export function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** One picture with all pages. Text is only suggested by lines, so nobody's record can be read. */
export function makePages(scale: number) {
  const [w, h] = [256 * scale, 358 * scale];
  const c = document.createElement("canvas");
  c.width = w * PAGES[0];
  c.height = h * PAGES[1];
  const g = c.getContext("2d")!;
  const r = rng(7);
  const page = (i: number, tint: string, draw: () => void) => {
    g.save();
    g.translate((i % 4) * w, Math.floor(i / 4) * h);
    g.scale(scale, scale);
    g.beginPath();
    g.rect(0, 0, 256, 358);
    g.clip();
    g.fillStyle = tint;
    g.fillRect(0, 0, 256, 358);
    draw();
    g.restore();
  };
  const bar = (x: number, y: number, len: number, t = 5, c = "#8d8791") => {
    g.fillStyle = c;
    g.fillRect(x, y, len, t);
  };
  const lines = (y: number, n: number, gap = 15) => {
    for (let i = 0; i < n; i++) bar(26, y + i * gap, 140 + r() * 64, 4, "#b9b3ba");
  };
  // a wobbly wax crayon
  const crayon = (color: string, pts: [number, number][], width = 7) => {
    g.strokeStyle = color;
    g.lineCap = g.lineJoin = "round";
    for (let k = 0; k < 3; k++) {
      g.globalAlpha = 0.55;
      g.lineWidth = width * (0.55 + r() * 0.45);
      g.beginPath();
      pts.forEach(([x, y], i) => g[i ? "lineTo" : "moveTo"](x + (r() - 0.5) * 4, y + (r() - 0.5) * 4));
      g.stroke();
    }
    g.globalAlpha = 1;
  };
  const arc = (x: number, y: number, rad: number, a: number, b: number) => Array.from({ length: 22 }, (_, i): [number, number] => [x + Math.cos(a + ((b - a) * i) / 21) * rad, y + Math.sin(a + ((b - a) * i) / 21) * rad]);
  const scribble = (color: string, x: number, y: number, bw: number, bh: number) => crayon(color, Array.from({ length: 18 }, (_, i): [number, number] => [x + (i / 17) * bw, y + (i % 2 ? bh : 0)]), 8);

  page(0, "#fffdf8", () => {
    bar(26, 28, 96, 11, "#5b5560");
    lines(58, 17);
  });
  page(1, "#fffefb", () => {
    bar(26, 28, 120, 11, "#5b5560");
    g.strokeStyle = "#a9a2ab";
    g.lineWidth = 2;
    for (let y = 0; y < 9; y++) g.strokeRect(26, 60 + y * 28, 204, 28);
    g.strokeRect(26, 60, 70, 252);
    for (let y = 0; y < 9; y++) bar(106, 72 + y * 28, 50 + r() * 60, 4, "#7a88b8");
  });
  page(2, "#fff6dc", () => {
    for (let y = 40; y < 340; y += 20) bar(0, y, 256, 1.2, "#e2cfa4");
    for (let y = 52; y < 300; y += 20) {
      g.strokeStyle = "#5a6aa0";
      g.lineWidth = 2;
      g.beginPath();
      const end = 130 + r() * 90;
      for (let x = 24; x < end; x += 4) g.lineTo(x, y + Math.sin(x * 0.7) * 3 * r());
      g.stroke();
    }
  });
  page(3, "#ffffff", () => {
    bar(26, 28, 80, 11, "#e2654c");
    for (let i = 0; i < 8; i++) {
      g.strokeStyle = "#8d8791";
      g.lineWidth = 2.4;
      g.strokeRect(26, 64 + i * 33, 15, 15);
      if (i % 3) crayon("#3f9b6c", [[28, 71 + i * 33], [33, 77 + i * 33], [43, 62 + i * 33]], 3);
      bar(54, 69 + i * 33, 90 + r() * 80, 5, "#b9b3ba");
    }
  });
  page(4, "#fffdf6", () => {
    scribble("#f7b731", 92, 92, 74, 62);
    crayon("#f2a11d", arc(128, 124, 54, 0, 6.4));
    for (let i = 0; i < 11; i++) crayon("#f2a11d", [[128 + Math.cos(i * 0.571) * 66, 124 + Math.sin(i * 0.571) * 66], [128 + Math.cos(i * 0.571) * 94, 124 + Math.sin(i * 0.571) * 94]]);
    scribble("#69b36b", 16, 292, 224, 30);
  });
  page(5, "#fffdf6", () => {
    crayon("#4c8fd0", [[70, 180], [70, 282], [188, 282], [188, 180], [70, 180]]);
    crayon("#e2543f", [[54, 184], [129, 104], [204, 184], [54, 184]]);
    scribble("#e2543f", 84, 146, 90, 30);
    crayon("#8a5a37", [[114, 282], [114, 228], [146, 228], [146, 282]]);
    scribble("#69b36b", 14, 292, 228, 28);
  });
  page(6, "#fffdf6", () => ["#e2543f", "#f2932e", "#f5c93b", "#69b36b", "#4c8fd0", "#8a63c7"].forEach((c, i) => crayon(c, arc(128, 236, 104 - i * 13, Math.PI, Math.PI * 2), 11)));
  page(7, "#fffdf6", () => {
    [[70, "#e2543f", 1], [130, "#4c8fd0", 0.8], [188, "#8a63c7", 1.05]].forEach(([x, c, k]) => {
      const [X, K] = [x as number, k as number];
      crayon("#8a5a37", arc(X, 142, 20 * K, 0, 6.4), 5);
      crayon(c as string, [[X, 164], [X, 232], [X - 18, 280]], 7);
      crayon(c as string, [[X, 232], [X + 18, 280]], 7);
      crayon(c as string, [[X - 30, 198], [X, 182], [X + 30, 198]], 7);
    });
    scribble("#69b36b", 14, 296, 228, 24);
  });

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Sheets with a page on the front. On the back is either plain paper or one tile of the app. */
export function makeSheets(count: number, w: number, h: number, pages: THREE.Texture, app: THREE.Texture) {
  const geo = new THREE.PlaneGeometry(w, h, 6, 6);
  const front = new THREE.InstancedBufferAttribute(new Float32Array(count), 1);
  const back = new THREE.InstancedBufferAttribute(new Float32Array(count * 2).fill(-1), 2);
  const bend = new THREE.InstancedBufferAttribute(new Float32Array(count), 1).setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute("aFront", front);
  geo.setAttribute("aBack", back);
  geo.setAttribute("aBend", bend);
  const mat = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.85 });
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { tPages: { value: pages }, tApp: { value: app } });
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nattribute float aFront; attribute vec2 aBack; attribute float aBend; varying vec2 vPage; varying vec3 vTile;")
      .replace("#include <beginnormal_vertex>", `vec2 k = position.xy / vec2(${w.toFixed(4)}, ${h.toFixed(4)});\nvec3 objectNormal = normalize(vec3(-aBend * 2.2 * k.x, -aBend * 0.9 * cos(k.y * 5.0), 1.0));`)
      .replace("#include <begin_vertex>", `vec3 transformed = position; transformed.z += aBend * ${w.toFixed(4)} * (k.x * k.x * 1.1 + sin(k.y * 5.0) * 0.16);
        vPage = (vec2(mod(aFront, 4.0), 1.0 - floor(aFront / 4.0)) + uv) / vec2(4.0, 2.0);
        vTile = vec3((aBack.x + 1.0 - uv.x) / ${COLS}.0, 1.0 - (aBack.y + 1.0 - uv.y) / ${ROWS}.0, step(-0.5, aBack.x));`);
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform sampler2D tPages; uniform sampler2D tApp; varying vec2 vPage; varying vec3 vTile;")
      .replace("#include <map_fragment>", "vec3 app = texture2D(tApp, vTile.xy).rgb; vec3 page = texture2D(tPages, vPage).rgb; float lit = gl_FrontFacing ? 0.0 : vTile.z; diffuseColor.rgb = gl_FrontFacing ? page : mix(vec3(0.93, 0.9, 0.85), app * 0.12, vTile.z);")
      .replace("#include <emissivemap_fragment>", "totalEmissiveRadiance += app * lit * 0.86;");
  };
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  mesh.castShadow = mesh.receiveShadow = true;
  return { mesh, front, back, bend };
}

/** Folders full of paper: the colour is the cover, the sides show the pages. */
export function makeFolders(count: number) {
  const geo = new THREE.BoxGeometry(1, 1, 1);
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.8 });
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vBox; varying float vSide; varying float vThick;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvBox = position; vSide = 1.0 - abs(normal.y); vThick = length(instanceMatrix[1].xyz);");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vBox; varying float vSide; varying float vThick;")
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        float up = (vBox.y + 0.5) * vThick;
        float inside = step(0.007, up) * step(up, vThick - 0.007) * vSide * step(-0.495, vBox.x);
        float leaf = floor(up * 420.0);
        vec3 pages = vec3(0.93, 0.89, 0.81) * (0.74 + 0.26 * fract(sin(leaf * 12.9898) * 43758.5453));
        diffuseColor.rgb = mix(diffuseColor.rgb, pages, inside);`,
      );
  };
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}
