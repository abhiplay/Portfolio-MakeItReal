import * as THREE from "three";

/* The last step of a picture: brings back fine detail and makes quiet colours a little richer.
   It works on the finished picture, so the scene itself is drawn exactly as before. */

export interface Finish {
  sharpen: number;
  /** How much richer quiet colours get. Colours that are already strong are left almost as they are. */
  colour: number;
}

export function makeFinish({ sharpen, colour }: Finish) {
  let picture = new THREE.FramebufferTexture(1, 1);
  const mat = new THREE.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: { map: { value: picture }, px: { value: new THREE.Vector2() }, sharpen: { value: sharpen }, colour: { value: colour } },
    vertexShader: "varying vec2 at; void main() { at = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader: `
      uniform sampler2D map; uniform vec2 px; uniform float sharpen; uniform float colour;
      varying vec2 at;
      vec3 see(float x, float y) { return texture2D(map, at + vec2(x, y) * px).rgb; }
      void main() {
        vec3 c = see(0.0, 0.0), n = see(0.0, 1.0), s = see(0.0, -1.0), e = see(1.0, 0.0), w = see(-1.0, 0.0);
        vec3 low = min(c, min(min(n, s), min(e, w))), high = max(c, max(max(n, s), max(e, w)));
        // never far past what is next to it, so edges get no glowing outline
        vec3 o = clamp(c + (c * 4.0 - n - s - e - w) * sharpen, low - 0.02, high + 0.02);
        float most = max(o.r, max(o.g, o.b)), least = min(o.r, min(o.g, o.b));
        float strong = (most - least) / max(most, 0.001);
        o = mix(vec3(dot(o, vec3(0.299, 0.587, 0.114))), o, 1.0 + colour * (1.0 - smoothstep(0.3, 0.75, strong)));
        gl_FragColor = vec4(clamp(o, 0.0, 1.0), 1.0);
      }`,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  quad.frustumCulled = false;
  const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const size = new THREE.Vector2();
  return {
    /** Call right after the scene is drawn. */
    apply(renderer: THREE.WebGLRenderer) {
      renderer.getDrawingBufferSize(size);
      if (picture.image.width !== size.x || picture.image.height !== size.y) {
        picture.dispose();
        picture = new THREE.FramebufferTexture(size.x, size.y);
        mat.uniforms.map.value = picture;
        mat.uniforms.px.value.set(1 / size.x, 1 / size.y);
      }
      renderer.copyFramebufferToTexture(picture);
      renderer.render(quad, flat);
    },
    dispose() {
      picture.dispose();
      mat.dispose();
      quad.geometry.dispose();
    },
  };
}
