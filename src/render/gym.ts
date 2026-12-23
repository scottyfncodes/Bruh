import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { HoldType } from '../game/types';
import { DECOR, WALL } from '../content/wall';
import { contactRadius } from '../game/holds';
import { type WallWarp, placeOn, surfaceStrip } from './fold';
import { HOLD_Z } from './depths';
import { holdGeometry } from './holdGeometry';
import { resinMaterial, seeded } from './materials';
import { GYM } from './palette';
import { BIRCH_LOOK, CAVE_LOOK, SIDE_LOOK, TOWER_LOOK, type WallLook, wallMaps } from './wallTexture';

/**
 * The building: walls, floor and what is lying about on it.
 *
 * Shared by the climbing scene and the title, so the front door opens onto
 * the same room. Pieces that never move are merged as they are made; the
 * whole of the gym you are not climbing on is a handful of draw calls.
 */

/** How the room's lamps fall on a wall, baked per vertex: free at any screen size. */
type Shade = (x: number, y: number) => number;

/** Pools of light down the climbing wall, a dim edge, and the dark near the floor. */
export const wallShade = (left: number, right: number): Shade => (x, y) => {
  const across = Math.min(x - left, right - x);
  const edge = 0.62 + 0.38 * Math.min(1, Math.max(0, across) / 0.55) ** 0.7;
  const pool = 0.88 + 0.12 * Math.cos((y - 2.9) * 1.5) * Math.cos(x * 0.75);
  const foot = 0.6 + 0.4 * Math.min(1, Math.max(0, y + 0.05) / 0.9) ** 0.6;
  return edge * pool * foot;
};

/** A strip of wall in a look, its own light baked in. `x0`/`x1` can change with height. */
export function wallPanel(
  warp: WallWarp, look: WallLook, x0: number | ((y: number) => number), x1: number | ((y: number) => number),
  y0: number, y1: number, o: { z?: number | ((x: number) => number); shade?: Shade; cols?: number; dy?: number } = {},
): THREE.Mesh {
  const maps = wallMaps(look);
  const g = surfaceStrip(warp, x0, x1, y0, y1, o.z ?? 0, o.dy ?? 0.05, o.cols ?? 12);
  const uv = g.getAttribute('uv');
  const col = new Float32Array(uv.count * 3).fill(1);
  if (o.shade) {
    for (let i = 0; i < uv.count; i++) col.fill(o.shade(uv.getX(i), uv.getY(i)), i * 3, i * 3 + 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  // Matt paint has no highlight to speak of, and this covers most of the
  // screen: the plain diffuse material is a good part of a phone's frame back.
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({
    color: maps ? '#ffffff' : look.base, map: maps?.map ?? null, normalMap: maps?.normalMap ?? null, vertexColors: true,
  }));
  m.receiveShadow = true;
  // Last, so nothing behind him or a hold is shaded just to be painted over.
  m.renderOrder = 2;
  return m;
}

/** Bakes a set of placed holds into one mesh per colour. */
function bakeHolds(
  warp: WallWarp, holds: { x: number; y: number; z?: number; turn?: number; type: HoldType; size: number; roll: number; cast: number }[],
  mat: THREE.Material, far = false,
): THREE.Mesh {
  const at = new THREE.Object3D();
  const parts = holds.map((h) => {
    placeOn(warp, at, h.x, h.y, h.z ?? HOLD_Z, h.roll, undefined);
    if (h.turn) at.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), h.turn));
    at.scale.setScalar(contactRadius(h.size, h.type));
    at.updateMatrix();
    return holdGeometry(h.type, h.cast, far).clone().applyMatrix4(at.matrix);
  });
  const g = mergeGeometries(parts);
  for (const p of parts) p.dispose();
  const m = new THREE.Mesh(g, mat);
  m.castShadow = true;
  return m;
}

/** How far the neighbouring walls swing back from the climbing wall's edge. */
const WING = 0.42;
const wingZ = (edge: number, sign: 1 | -1) => (x: number) => -0.004 - Math.max(0, (x - edge) * sign) * WING;

/**
 * The climbing wall and its neighbours, the shape the route says. Generously
 * oversized: at a wide desktop aspect the camera sees far more wall than the
 * climbable area, and running out of gym looks like a bug — so past the
 * climbing wall there is more gym, turned away, painted dark and set with
 * other people's problems, quiet.
 */
export function buildCave(warp: WallWarp, tower: boolean, env: THREE.Texture | null): THREE.Object3D[] {
  const out: THREE.Object3D[] = [];
  const w = (WALL.maxX - WALL.minX) * 4;
  const y0 = -0.6;
  const y1 = WALL.maxY * 2.6 - 0.6;
  const left = WALL.minX - 0.08;
  const right = WALL.maxX + 0.08;
  const shade = wallShade(left, right);

  out.push(wallPanel(warp, tower ? TOWER_LOOK : CAVE_LOOK, left, right, y0, y1, { shade }));

  // The cave's one piece of decoration: the paint stops on a long diagonal
  // and the bare birch carries on, twice up the wall. No hue of its own, so
  // it can never be mistaken for a problem.
  if (!tower) {
    const clampX = (x: number) => Math.min(right, Math.max(left, x));
    for (const [base, width] of [[-0.4, 1.5], [5.4, 1.1], [10.6, 1.6]]) {
      const lo = Math.max(y0, base);
      const span = (right - left) / 1.05;
      const birch = wallPanel(
        warp, BIRCH_LOOK,
        (y) => clampX(left + (y - base - width) * 1.05), (y) => clampX(left + (y - base) * 1.05),
        lo, Math.min(y1, base + width + span), { shade, z: 0.0015, cols: 6 },
      );
      birch.renderOrder = 1; // in front of the paint, so before it
      out.push(birch);
    }
  }

  const far = (x: number) => 0.9 - 0.55 * Math.min(1, (Math.abs(x) - right) / 4);
  const wing: Shade = (x, y) => far(x) * (0.55 + 0.45 * Math.min(1, Math.max(0, y + 0.1) / 1.4)) * (0.8 + 0.2 * Math.cos((y - 2.6) * 1.4));
  out.push(wallPanel(warp, SIDE_LOOK, -w / 2, left, y0, y1, { z: wingZ(left, -1), shade: wing, dy: 0.12, cols: 8 }));
  out.push(wallPanel(warp, SIDE_LOOK, right, w / 2, y0, y1, { z: wingZ(right, 1), shade: wing, dy: 0.12, cols: 8 }));

  // The climbing wall's edges: a proud timber arête each side, so it reads as
  // something built rather than paint on a flat board.
  const trim = new THREE.MeshLambertMaterial({ color: tower ? '#4a5466' : GYM.trim });
  for (const x of [left, right]) {
    const front = surfaceStrip(warp, x - 0.03, x + 0.03, y0, y1, 0.05, 0.1);
    const inner = sideStrip(warp, x - 0.03, y0, y1);
    const outer = sideStrip(warp, x + 0.03, y0, y1);
    const m = new THREE.Mesh(mergeGeometries([front, inner, outer]), trim);
    for (const g of [front, inner, outer]) g.dispose();
    m.material.side = THREE.DoubleSide;
    m.castShadow = true;
    out.push(m);
  }

  // Off-route holds: dressing, and the reason reading a line is a skill.
  // Quiet: greyer than any route colour, so the line pops.
  const decor = resinMaterial(tower ? '#99a0a8' : GYM.decor, env, 0.8);
  decor.envMapIntensity = 0.25;
  out.push(bakeHolds(warp, DECOR.map((d, i) => ({ ...d, cast: i })), decor));

  // The neighbouring walls' problems, in their own colours but sunk into
  // the dark paint: the gym is busy, it is just not your route.
  const rnd = seeded(0x2545f491);
  const types: HoldType[] = ['jug', 'crimp', 'sloper', 'pinch', 'pocket', 'foothold', 'volume'];
  const tones = ['#5b7a66', '#6a628c', '#8a6350', '#547795', '#857a4c'];
  const sets: Parameters<typeof bakeHolds>[1][] = tones.map(() => []);
  for (let i = 0; i < 54; i++) {
    const sgn = rnd() < 0.5 ? -1 : 1;
    const x = sgn * (WALL.maxX + 0.45 + rnd() * 4.5);
    const y = 0.3 + rnd() * (WALL.maxY + 2);
    const type = types[Math.floor(rnd() * types.length)];
    const tone = Math.floor(rnd() * tones.length);
    const roll = rnd() * Math.PI * 2;
    const size = type === 'volume' ? 0.12 : 0.06 + rnd() * 0.05;
    sets[tone].push({
      x, y, type, size, roll, cast: i, turn: sgn * Math.atan(WING),
      z: wingZ(sgn < 0 ? left : right, sgn as 1 | -1)(x),
    });
  }
  sets.forEach((set, i) => {
    if (!set.length) return;
    const m = resinMaterial(tones[i], env, 0.7);
    m.envMapIntensity = 0.3;
    const mesh = bakeHolds(warp, set, m, true);
    mesh.castShadow = false;
    out.push(mesh);
  });
  return out;
}

/** The return of the arête: a strip standing straight out of the wall at x. */
function sideStrip(warp: WallWarp, x: number, y0: number, y1: number): THREE.BufferGeometry {
  const back = surfaceStrip(warp, x, x, y0, y1, 0, 0.1);
  const p = back.getAttribute('position');
  const n = back.getAttribute('normal');
  const v = new THREE.Vector3();
  const uv = back.getAttribute('uv');
  const mid = Math.sign(x) * Math.abs(x);
  for (let i = 0; i < p.count; i++) {
    warp.point(x, uv.getY(i), i % 2 ? 0.05 : -0.01, v);
    p.setXYZ(i, v.x, v.y, v.z);
    n.setXYZ(i, Math.abs(mid) > 1.75 ? Math.sign(mid) : -Math.sign(mid), 0, 0);
  }
  return back;
}

let vinyl: THREE.Texture | null = null;
/** Mat covers: big stitched vinyl squares, scuffed white where people land. */
function vinylTexture(): THREE.Texture | null {
  if (typeof document === 'undefined') return null;
  if (vinyl) return vinyl;
  const px = 512;
  const c = document.createElement('canvas');
  c.width = c.height = px;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rnd = seeded(0x77aa);
  ctx.fillStyle = GYM.mat;
  ctx.fillRect(0, 0, px, px);
  for (let i = 0; i < 120; i++) {
    const x = rnd() * px;
    const y = rnd() * px;
    const r = 6 + rnd() * 50;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${rnd() > 0.35 ? '236,232,224' : '10,14,30'},${0.03 + rnd() * 0.09})`);
    g.addColorStop(1, 'rgba(120,120,120,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  ctx.strokeStyle = GYM.matSeam;
  ctx.lineWidth = 7;
  ctx.strokeRect(0, 0, px, px);
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 1.6;
  ctx.setLineDash([9, 6]);
  ctx.strokeRect(12, 12, px - 24, px - 24);
  vinyl = new THREE.CanvasTexture(c);
  vinyl.wrapS = vinyl.wrapT = THREE.RepeatWrapping;
  vinyl.colorSpace = THREE.SRGBColorSpace;
  vinyl.anisotropy = 4;
  return vinyl;
}

/** The matting under everything, and the kit people have left along the foot of the wall. */
export function buildFloor(): THREE.Object3D[] {
  const w = (WALL.maxX - WALL.minX) * 4 + 2;
  const deep = 3.1;
  const top = new THREE.PlaneGeometry(w, deep, 24, 8);
  const p = top.getAttribute('position');
  const uv = top.getAttribute('uv');
  const col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const z = -p.getY(i) + deep / 2; // out from the wall
    uv.setXY(i, x / 1.7 + 0.5, z / 1.35);
    // Dark in the corner under the wall, dark again off to the sides.
    const k = (0.45 + 0.55 * Math.min(1, z / 1.1)) * (1 - 0.6 * Math.min(1, Math.abs(x) / 7));
    col.fill(k, i * 3, i * 3 + 3);
  }
  top.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const map = vinylTexture();
  const mat = new THREE.Mesh(top, new THREE.MeshLambertMaterial({
    color: map ? '#ffffff' : GYM.mat, map, vertexColors: true,
  }));
  mat.rotation.x = -Math.PI / 2;
  mat.position.set(0, 0, deep / 2 - 0.35);
  mat.receiveShadow = true;
  const lip = new THREE.Mesh(
    new THREE.CylinderGeometry(0.028, 0.028, w, 10).rotateZ(Math.PI / 2),
    new THREE.MeshLambertMaterial({ color: GYM.matEdge }),
  );
  lip.position.set(0, -0.02, deep - 0.35);
  // The front of the matting, going down into the dark.
  const front = new THREE.Mesh(new THREE.PlaneGeometry(w, 3), new THREE.MeshLambertMaterial({ color: '#1c2438' }));
  front.position.set(0, -1.5, deep - 0.35);

  // A chalk bucket and a brush, out of the way of where anyone lands.
  const cloth = new THREE.MeshLambertMaterial({ color: '#c6503d' });
  const pale = new THREE.MeshLambertMaterial({ color: '#efe9dc' });
  const wood = new THREE.MeshLambertMaterial({ color: '#b98a55' });
  const bucket = new THREE.Group();
  const tub = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.115, 0.2, 20, 1, true), cloth);
  tub.material.side = THREE.DoubleSide;
  tub.position.y = 0.1;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.018, 8, 24).rotateX(Math.PI / 2), pale);
  rim.position.y = 0.2;
  const chalk = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.3, 1), pale);
  chalk.position.y = 0.145;
  const brush = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.26, 0.018), wood);
  brush.position.set(0.05, 0.24, 0.03);
  brush.rotation.set(0.25, 0.3, -0.42);
  bucket.add(tub, rim, chalk, brush);
  bucket.position.set(-1.36, 0, 0.42);
  bucket.traverse((o) => { o.castShadow = true; });
  return [mat, front, lip, bucket];
}

/**
 * Chalk hanging in the air where the lamps catch it. A few dozen soft points
 * on the GPU, drifting; nothing on the CPU but a clock.
 */
export function buildMotes(count = 46): { points: THREE.Points; tick: (seconds: number) => void } {
  const rnd = seeded(0xc4a1c);
  const pos = new Float32Array(count * 3);
  const kind = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    pos.set([(rnd() - 0.5) * 5, (rnd() - 0.5) * 7, 0.5 + rnd() * 2.6], i * 3);
    kind[i] = rnd();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('kind', new THREE.BufferAttribute(kind, 1));
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { t: { value: 0 }, px: { value: 1 } },
    vertexShader: `attribute float kind; uniform float t; uniform float px; varying float a;
      void main() {
        vec3 p = position;
        p.y = mod(p.y - t * (0.03 + kind * 0.05) + 3.5, 7.0) - 3.5;
        p.x += sin(t * 0.21 + kind * 40.0) * 0.28;
        p.z += cos(t * 0.17 + kind * 23.0) * 0.18;
        a = (0.10 + 0.26 * kind) * (0.55 + 0.45 * sin(t * (0.4 + kind) + kind * 60.0)) * smoothstep(3.5, 2.4, abs(p.y));
        vec4 v = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * v;
        gl_PointSize = px * (6.0 + 12.0 * kind) / max(1.0, -v.z);
      }`,
    fragmentShader: `varying float a;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        gl_FragColor = vec4(1.0, 0.95, 0.85, a * smoothstep(1.0, 0.1, d));
      }`,
  });
  const points = new THREE.Points(g, m);
  points.frustumCulled = false;
  return {
    points,
    tick: (s) => { m.uniforms.t.value = s; },
  };
}
