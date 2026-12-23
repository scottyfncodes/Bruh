import * as THREE from 'three';

/**
 * What things are made of.
 *
 * Three materials do most of the work: cast resin (the holds, the letters on
 * the title wall), and cloth and skin (Bernie). Resin takes a `surf`
 * attribute per vertex so one shared shape can carry its own shading: how
 * tucked-in the point is, how much chalk is on it, and whether it is really
 * the steel of the bolt through the middle. One draw call, no extra textures.
 */

/** A small repeatable generator: every wall and hold is the same on every device. */
export function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; };
}

/** Smooth value noise on a line round a circle, or any 2D point. About -1..1. */
export function noise2(x: number, y: number, seed = 0): number {
  const h = (i: number, j: number) => {
    let n = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(seed, 1274126177);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 2 ** 31 - 1;
  };
  const i = Math.floor(x);
  const j = Math.floor(y);
  const f = (t: number) => t * t * (3 - 2 * t);
  const u = f(x - i);
  const v = f(y - j);
  const a = h(i, j) + (h(i + 1, j) - h(i, j)) * u;
  const b = h(i, j + 1) + (h(i + 1, j + 1) - h(i, j + 1)) * u;
  return a + (b - a) * v;
}

/** Turns a greyscale height canvas into a tangent-space normal map that tiles. */
export function normalFromHeight(src: HTMLCanvasElement, strength: number): THREE.CanvasTexture | null {
  const w = src.width;
  const from = src.getContext('2d');
  const out = document.createElement('canvas');
  out.width = out.height = w;
  const to = out.getContext('2d');
  if (!from || !to) return null;
  const h = from.getImageData(0, 0, w, w).data;
  const img = to.createImageData(w, w);
  const mask = w - 1; // sizes are powers of two
  const k = strength / 255;
  for (let y = 0; y < w; y++) {
    const up = ((y - 1) & mask) * w;
    const down = ((y + 1) & mask) * w;
    for (let x = 0; x < w; x++) {
      const dx = (h[(y * w + ((x + 1) & mask)) * 4] - h[(y * w + ((x - 1) & mask)) * 4]) * k;
      // Canvas y runs down, texture v runs up.
      const dy = (h[(up + x) * 4] - h[(down + x) * 4]) * k;
      const l = 127.5 / Math.sqrt(dx * dx + dy * dy + 1);
      const o = (y * w + x) * 4;
      img.data[o] = 127.5 - dx * l;
      img.data[o + 1] = 127.5 - dy * l;
      img.data[o + 2] = 127.5 + l;
      img.data[o + 3] = 255;
    }
  }
  to.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(out);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

let grit: THREE.CanvasTexture | null = null;
/** The sandy bite of a cast hold. Shared, app-lifetime. */
function gritTexture(): THREE.Texture | null {
  if (typeof document === 'undefined') return null;
  if (grit) return grit;
  const px = 128;
  const c = document.createElement('canvas');
  c.width = c.height = px;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rnd = seeded(0x51f15e);
  const img = ctx.createImageData(px, px);
  for (let i = 0; i < img.data.length; i += 4) {
    img.data[i] = img.data[i + 1] = img.data[i + 2] = 96 + rnd() * 64;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  grit = normalFromHeight(c, 1.5);
  return grit;
}

/**
 * The room as the holds see it: a dark gym with strip lights overhead and one
 * big soft window of light. Only the glossy things sample it, so the wall,
 * most of the screen, costs nothing extra. One per renderer.
 */
export function gymEnvironment(renderer: THREE.WebGLRenderer): THREE.WebGLRenderTarget {
  const room = new THREE.Scene();
  const box = new THREE.BoxGeometry(1, 1, 1);
  const lit: THREE.Material[] = [];
  const add = (color: string, power: number, p: [number, number, number], s: [number, number, number], side: THREE.Side = THREE.FrontSide) => {
    const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side });
    lit.push(m);
    const mesh = new THREE.Mesh(box, m);
    mesh.position.set(...p);
    mesh.scale.set(...s);
    room.add(mesh);
  };
  add('#3a3f4e', 0.55, [0, 0, 0], [20, 12, 20], THREE.BackSide);
  add('#e8d9bd', 0.5, [0, 0, -9.5], [18, 11, 0.4]); // the lit wall behind
  add('#26304a', 0.8, [0, -5.8, 0], [19, 0.4, 19]); // the mats
  for (const x of [-4.4, 0, 4.4]) add('#fff1d6', 16, [x, 5.4, 3.5], [0.9, 0.12, 8]); // strips
  add('#ffe3b8', 7, [6.5, 2.4, 6.5], [2.6, 3.2, 0.3]); // the big lamp, up right
  add('#a9c4ff', 3, [-9, 1, 4], [0.3, 4, 5]); // the cool window, left
  const pmrem = new THREE.PMREMGenerator(renderer);
  const rt = pmrem.fromScene(room, 0.025);
  pmrem.dispose();
  box.dispose();
  for (const m of lit) m.dispose();
  return rt;
}

/** Cast resin: the holds. Reads the `surf` attribute (tuck, chalk, steel). */
export function resinMaterial(color: string, env: THREE.Texture | null, roughness = 0.46): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({
    color, roughness, metalness: 0, envMap: env, envMapIntensity: 0.75, emissive: color, emissiveIntensity: 0,
  });
  // Cast from the front: from the back, light leaks in where a hold meets the wall.
  m.shadowSide = THREE.FrontSide;
  const map = gritTexture();
  if (map) { m.normalMap = map; m.normalScale.set(0.32, 0.32); }
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 surf;\nvarying vec3 vSurf;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSurf = surf;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vSurf;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        diffuseColor.rgb *= vSurf.x;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.85, 0.82), vSurf.y);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.30, 0.31, 0.34) * vSurf.x, vSurf.z);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = mix(mix(roughnessFactor, 0.95, vSurf.y), 0.32, vSurf.z);`)
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = vSurf.z * 0.85;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= vSurf.x * (1.0 - vSurf.z);');
  };
  m.customProgramCacheKey = () => 'resin';
  return m;
}
