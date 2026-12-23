import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { HoldType } from '../game/types';
import { HOLD_DEPTH } from './palette';
import { noise2, seeded } from './materials';

/**
 * The holds, sculpted.
 *
 * Each shape is readable before it is pretty: a jug has a deep bucket behind
 * its lip, a crimp is a chiselled edge, a sloper is a dome with nothing to
 * hold onto, a pinch has a waist, a pocket is a hole, a volume is a big
 * faceted box. You should be able to tell what a hold is from across the gym,
 * which on a phone means from about nine millimetres away.
 *
 * All of them are authored to a unit contact radius with the edge you pull on
 * along local +y; the scene rolls them so that edge faces away from the pull.
 * Every one has a bolt through it, and chalk on the part hands actually use.
 *
 * A few castings of each shape are built once and shared: setters own more
 * than one jug.
 */

export const HOLD_VARIANTS = 3;

const cache = new Map<string, THREE.BufferGeometry>();

type Cast = {
  /** Rim radius at angle a: the outline on the wall. */
  rim: (a: number) => number;
  /** Height out of the wall at (x, y), r being 0 at the middle and 1 at the rim. */
  height: (x: number, y: number, r: number) => number;
  /** 0..1 chalk at (x, y) given how much the surface faces the pull edge. */
  chalk?: (x: number, y: number, up: number) => number;
  rings?: number;
  sides?: number;
  /** Keep hard facets instead of smoothing across them. */
  faceted?: boolean;
  /** Where the bolt goes, or null for none. */
  bolt?: [number, number] | null;
};

const smooth = (a: number, b: number, t: number) => {
  const k = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return k * k * (3 - 2 * k);
};
const bump = (d: number, w: number) => Math.exp(-(d * d) / (w * w));
/** A superellipse outline: n = 2 is an oval, more is boxier. */
const oval = (rx: number, ry: number, n = 2) => (a: number) =>
  1 / (Math.abs(Math.cos(a) / rx) ** n + Math.abs(Math.sin(a) / ry) ** n) ** (1 / n);
/** The rounded cross-section of a cast: flat-ish on top, rolling off to the wall. */
const roll = (r: number, p = 2.6) => Math.max(0, 1 - r ** p) ** (1 / 2.2);

function sculpt(c: Cast, seed: number, far: boolean): THREE.BufferGeometry {
  const rings = far ? 5 : c.rings ?? 11;
  const sides = far ? 14 : c.sides ?? 30;
  const pos: number[] = [0, 0, c.height(0, 0, 0)];
  const rs: number[] = [0];
  const idx: number[] = [];
  for (let i = 1; i <= rings; i++) {
    // Rings bunch up toward the rim, where the shape turns fastest.
    const r = Math.sin((i / rings) * (Math.PI / 2)) ** 0.9;
    for (let s = 0; s < sides; s++) {
      const a = (s / sides) * Math.PI * 2;
      const lump = c.faceted ? 0 : noise2(Math.cos(a) * 1.4 + 5, Math.sin(a) * 1.4 + 5, seed) * 0.05;
      const R = c.rim(a) * (1 + lump) * r;
      const x = Math.cos(a) * R;
      const y = Math.sin(a) * R;
      pos.push(x, y, i === rings ? -0.02 : Math.max(0.01, c.height(x, y, r)));
      rs.push(r);
      const at = 1 + (i - 1) * sides + s;
      const next = 1 + (i - 1) * sides + ((s + 1) % sides);
      if (i === 1) idx.push(0, at, next);
      else idx.push(at - sides, at, next - sides, next - sides, at, next);
    }
  }
  let g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  if (c.faceted) g = g.toNonIndexed();
  g.computeVertexNormals();

  const p = g.getAttribute('position');
  const n = g.getAttribute('normal');
  let top = 0;
  for (let i = 0; i < p.count; i++) top = Math.max(top, p.getZ(i));
  const surf = new Float32Array(p.count * 3);
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const patch = 0.55 + 0.45 * noise2(x * 3.1 + 9, y * 3.1 + 9, seed + 1);
    // Darker where it meets the wall, and down in anything dug out of it.
    surf[i * 3] = 0.46 + 0.54 * smooth(0, 0.62, p.getZ(i) / top);
    surf[i * 3 + 1] = Math.min(0.8, Math.max(0, (c.chalk?.(x, y, n.getY(i)) ?? 0) * patch));
    uv[i * 2] = x * 2.2;
    uv[i * 2 + 1] = y * 2.2;
  }
  g.setAttribute('surf', new THREE.BufferAttribute(surf, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  if (c.bolt === null) return g;
  if (far) return c.faceted ? g : g.toNonIndexed();

  const [bx, by] = c.bolt ?? [0, -0.12];
  const bz = c.height(bx, by, Math.hypot(bx, by) / Math.max(0.2, c.rim(Math.atan2(by, bx))));
  const whole = mergeGeometries([c.faceted ? g : g.toNonIndexed(), ...bolt(bx, by, bz)]);
  return whole;
}

/** The bolt: a dark countersink, and a steel cap with a hex key hole in it. */
export function bolt(x: number, y: number, z: number): THREE.BufferGeometry[] {
  const part = (g: THREE.BufferGeometry, tuck: number, steel: number, dz: number) => {
    const m = g.toNonIndexed();
    m.translate(x, y, z + dz);
    const n = m.getAttribute('position').count;
    const surf = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { surf[i * 3] = tuck; surf[i * 3 + 2] = steel; }
    m.setAttribute('surf', new THREE.BufferAttribute(surf, 3));
    g.dispose();
    return m;
  };
  return [
    part(new THREE.RingGeometry(0.1, 0.17, 14), 0.42, 0, 0.012),
    part(new THREE.CylinderGeometry(0.105, 0.12, 0.05, 12).rotateX(Math.PI / 2), 1, 1, 0.014),
    part(new THREE.CircleGeometry(0.052, 6), 0.08, 1, 0.042),
  ];
}

/** Chalk on whatever faces the pull, more of it near the middle. */
const lipChalk = (k: number) => (x: number, _y: number, up: number) => k * smooth(0.25, 0.85, up) * bump(x, 0.75);

function build(type: HoldType, variant: number, far: boolean): THREE.BufferGeometry {
  const cast = (c: Cast, s: number) => sculpt(c, s, far);
  // Deep enough to read, and the same depths the hands and overlay were tuned to.
  const d = HOLD_DEPTH[type] * 9;
  const rnd = seeded(0x9d5c + type.length * 7919 + variant * 104729);
  const seed = Math.floor(rnd() * 1e6);
  const v = (a: number, b: number) => a + (b - a) * rnd();

  switch (type) {
    case 'jug': {
      // A fat lip with a bucket dug behind it.
      const w = v(0.96, 1.02);
      const dig = v(0.56, 0.64);
      const skew = v(-0.22, 0.22);
      const at = v(0.34, 0.42);
      return cast({
        rim: (a) => oval(w, 0.82, 2.7)(a) * (1 + 0.07 * Math.cos(2 * a + skew * 4) - 0.08 * Math.max(0, -Math.sin(a)) * Math.abs(Math.cos(a))),
        height: (x, y, r) => {
          const yy = y - skew * x - at + 0.18 * x * x;
          const lip = 0.34 * bump(yy + 0.36, 0.15) * bump(x, 0.75);
          return d * (roll(r, 3) * (0.84 + lip) - dig * bump(yy, 0.21) * bump(x, 0.6));
        },
        chalk: (x, y) => {
          const yy = y - skew * x - at + 0.18 * x * x;
          return 1.1 * bump(x, 0.55) * Math.max(bump(yy + 0.3, 0.13), 0.55 * bump(yy, 0.2));
        },
        rings: 14, sides: 34,
        bolt: [0, -0.34],
      }, seed);
    }
    case 'crimp': {
      // A chiselled edge: flat shelf on top, a long bevel falling away under it.
      const n = 2 + variant;
      const tilt = v(-0.12, 0.12);
      return cast({
        rim: oval(0.98, 0.4, 3.4),
        height: (x, y) => {
          const edge = 0.16 + tilt * x * 0.4;
          const face = Math.min(1, 1 - (edge - y) * 0.95);
          const shelf = y > edge ? 1 - (y - edge) * 3.4 : face;
          return d * Math.max(0.05, shelf * (1 - 0.35 * Math.abs(x) ** 3) + Math.sin(x * n * 2.4) * 0.05);
        },
        chalk: (x, y, up) => 0.8 * smooth(0.15, 0.6, up) * bump(x, 0.8) + 0.45 * bump(y - 0.12, 0.12) * bump(x, 0.6),
        sides: 26, rings: 8, faceted: true,
        bolt: [0, -0.08],
      }, seed);
    }
    case 'sloper': {
      const lean = v(-0.15, 0.15);
      return cast({
        rim: oval(1, 0.92, 2.1),
        height: (x, y, r) => d * 0.68 * roll(r, 2.05) * (1 + 0.14 * y + lean * x),
        chalk: (x, y) => 0.6 * bump(Math.hypot(x, y - 0.4), 0.42),
        bolt: [0, -0.1],
      }, seed);
    }
    case 'pinch': {
      // Two thumbs' worth of waist down the middle of an upright block.
      const waist = v(0.24, 0.34);
      return cast({
        rim: (a) => oval(0.62, 0.98, 2.6)(a) * (1 - waist * Math.cos(a) ** 6),
        height: (x, y, r) => d * 1.25 * roll(r, 3.2) * (0.86 + 0.14 * y * y) * (1 - 0.1 * bump(x, 0.1)),
        chalk: (x, y) => 0.7 * smooth(0.16, 0.4, Math.abs(x)) * bump(y, 0.45),
        bolt: [0, -0.5],
      }, seed);
    }
    case 'pocket': {
      // A pebble with a hole worn into it, two fingers wide.
      const ox = v(-0.1, 0.1);
      return cast({
        rim: oval(1, 0.9, 2.2),
        height: (x, y, r) => {
          const hole = Math.hypot((x - ox) / 0.42, (y - 0.08) / 0.3);
          return d * 0.95 * (roll(r, 2.6) * (1 + 0.14 * bump(hole - 1.35, 0.4)) - 0.86 * (1 - smooth(0.72, 1.12, hole)));
        },
        chalk: (x, y) => 0.75 * bump(Math.hypot((x - ox) / 0.42, (y - 0.08) / 0.3) - 1.15, 0.3) * smooth(-0.3, 0.2, y),
        rings: 15,
        bolt: [0, -0.62],
      }, seed);
    }
    case 'sidepull':
    case 'gaston': {
      // A long rail with its lip along the pull edge, so once it is rolled the
      // lip faces the side you load it from.
      const bend = v(0.1, 0.22) * (variant % 2 ? 1 : -1);
      return cast({
        rim: oval(1, 0.46, 2.8),
        height: (x, y, r) => {
          const yy = y - bend * x * x * 0.5;
          return d * (roll(r, 3) * (0.8 + 0.3 * bump(yy - 0.12, 0.2)) - 0.42 * bump(yy - 0.34, 0.1) * bump(x, 0.7));
        },
        chalk: lipChalk(0.75),
        bolt: [v(-0.12, 0.12), -0.16],
      }, seed);
    }
    case 'undercling': {
      // A hood: thick over the wall, scooped right out under the lip.
      return cast({
        rim: (a) => oval(0.95, 0.72, 2.4)(a) * (1 + 0.1 * Math.max(0, Math.sin(a))),
        height: (x, y, r) => d * 0.92 * (roll(r, 3.2) * (0.75 + 0.4 * smooth(-0.6, 0.3, y)) - 0.66 * bump(y - 0.55, 0.2) * bump(x, 0.6)),
        chalk: (x, y) => 0.7 * bump(y - 0.42, 0.2) * bump(x, 0.6),
        bolt: [0, -0.2],
      }, seed);
    }
    case 'foothold': {
      // A chip: small, chiselled, scuffed black by everyone's rubber.
      const sides = 6 + variant;
      const g = cast({
        rim: (a) => {
          const seg = (Math.PI * 2) / sides;
          const t = (((a + 0.3) % seg) + seg) % seg - seg / 2;
          return (0.92 * Math.cos(seg / 2)) / Math.cos(t);
        },
        height: (_x, y, r) => d * 0.86 * Math.min(1, (1 - r) * 3.2 + 0.05) * (1 + 0.22 * y),
        sides: sides * 3, rings: 6, faceted: true,
        bolt: [0, 0],
      }, seed);
      return g;
    }
    case 'smear': {
      const g = new THREE.CircleGeometry(0.6, 10).toNonIndexed();
      const n = g.getAttribute('position').count;
      g.setAttribute('surf', new THREE.BufferAttribute(new Float32Array(n * 3).fill(0).map((_, i) => (i % 3 === 0 ? 1 : 0)), 3));
      return g;
    }
    case 'volume': return buildVolume(d, variant);
  }
}

/**
 * A plywood volume: a box somebody built, with a flat face to stand on and
 * bevels down to the wall, screwed on round its foot. Kevin's favourite.
 */
function buildVolume(d: number, variant: number): THREE.BufferGeometry {
  // Shallow enough that a leg lies over it, and no two quite level.
  const h = d * (0.2 + variant * 0.016);
  const foot: [number, number][] = [[1.02, -0.7], [0.72, 0.88], [-0.98, 0.66], [-0.72, -0.92]];
  const face: [number, number][] = [
    [[0.6, -0.34], [0.4, 0.5], [-0.5, 0.36], [-0.4, -0.5]],
    [[0.62, -0.42], [0.24, 0.52], [-0.42, 0.42], [-0.52, -0.36]],
    [[0.46, -0.46], [0.46, 0.42], [-0.6, 0.44], [-0.28, -0.5]],
  ][variant % 3] as [number, number][];
  const pos: number[] = [];
  const surf: number[] = [];
  const v = (p: [number, number], z: number, tuck: number, chalk = 0) => { pos.push(p[0], p[1], z); surf.push(tuck, chalk, 0); };
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    v(foot[i], 0, 0.62); v(foot[j], 0, 0.62); v(face[j], h, 1);
    v(foot[i], 0, 0.62); v(face[j], h, 1); v(face[i], h, 1);
  }
  v(face[0], h, 1); v(face[1], h, 1, 0.25); v(face[2], h, 1, 0.25);
  v(face[0], h, 1); v(face[2], h, 1, 0.25); v(face[3], h, 1);
  const box = new THREE.BufferGeometry();
  box.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  box.setAttribute('surf', new THREE.Float32BufferAttribute(surf, 3));
  box.setAttribute('uv', new THREE.Float32BufferAttribute(pos.filter((_, i) => i % 3 !== 2).map((n) => n * 2.2), 2));
  box.computeVertexNormals();
  // T-nuts in the face, like the wall's own.
  const parts = [box];
  for (const [fx, fy] of [[0, 0.06], ...face.map(([x, y]) => [x * 0.58, y * 0.58])]) {
    const nut = new THREE.CircleGeometry(0.042, 8).toNonIndexed();
    nut.translate(fx, fy, h + 0.008);
    const n = nut.getAttribute('position').count;
    nut.setAttribute('surf', new THREE.BufferAttribute(new Float32Array(n * 3).map((_, i) => (i % 3 === 0 ? 0.16 : 0)), 3));
    parts.push(nut);
  }
  return mergeGeometries(parts);
}

/**
 * A casting of a hold shape. Any whole number picks one, so a hold's id will
 * do. `far` is the same shape with an eighth of the triangles and no bolt,
 * for walls nobody is climbing on.
 */
export function holdGeometry(type: HoldType, casting = 0, far = false): THREE.BufferGeometry {
  const variant = ((casting % HOLD_VARIANTS) + HOLD_VARIANTS) % HOLD_VARIANTS;
  const key = `${type}:${variant}:${far}`;
  let g = cache.get(key);
  if (!g) { g = build(type, variant, far); cache.set(key, g); }
  return g;
}

export function disposeHoldGeometry(): void {
  for (const g of cache.values()) g.dispose();
  cache.clear();
}
