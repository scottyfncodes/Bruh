import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { BODY } from '../game/body';
import { BERNIE } from './palette';
import { noise2 } from './materials';
import { drawWordmark } from './wordmark';

/**
 * Bernie's parts, tailored.
 *
 * Everything on him is lofted: a stack of ovals up an axis, skinned over.
 * It is how you would cut a sleeve, and it gives a jacket that hangs, legs
 * with knees in them and a head with a jaw for a few hundred triangles each.
 * Colour is per vertex, so a whole shoe is one draw call.
 *
 * climber.ts owns the rig and what moves; this file only makes shapes.
 */

/** One oval in a loft: height up the axis, half-widths, offset, colour. */
export type Oval = { y: number; x: number; z: number; ox?: number; oz?: number; c?: string; tuck?: number };

export type LoftOptions = {
  sides?: number;
  /** Cloth: how much the surface buckles, and a seed for how. */
  wrinkle?: number;
  seed?: number;
  /** Default colour. */
  color?: string;
};

export function loft(ovals: Oval[], o: LoftOptions = {}): THREE.BufferGeometry {
  const sides = o.sides ?? 14;
  const pos: number[] = [];
  const col: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const c = new THREE.Color();
  const y0 = ovals[0].y;
  const span = ovals[ovals.length - 1].y - y0 || 1;
  ovals.forEach((s, r) => {
    c.set(s.c ?? o.color ?? '#ffffff').multiplyScalar(s.tuck ?? 1);
    for (let i = 0; i <= sides; i++) {
      // Starts and ends at the side facing the wall, where the join is never seen.
      const a = -Math.PI / 2 + (i / sides) * Math.PI * 2;
      const k = 1 + (o.wrinkle ?? 0) * noise2(Math.cos(a) * 1.6 + 7, s.y * 26 + Math.sin(a) * 1.6, o.seed ?? 3);
      pos.push(Math.cos(a) * s.x * k + (s.ox ?? 0), s.y, Math.sin(a) * s.z * k + (s.oz ?? 0));
      col.push(c.r, c.g, c.b);
      uv.push(1 - i / sides, (s.y - y0) / span);
    }
    if (r === 0) return;
    for (let i = 0; i < sides; i++) {
      const b = r * (sides + 1) + i;
      const a = b - sides - 1;
      idx.push(a, b, a + 1, a + 1, b, b + 1);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  // Close the join, so it shades as one surface.
  const n = g.getAttribute('normal');
  const v = new THREE.Vector3();
  for (let r = 0; r < ovals.length; r++) {
    const a = r * (sides + 1);
    const b = a + sides;
    v.set(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize();
    n.setXYZ(a, v.x, v.y, v.z);
    n.setXYZ(b, v.x, v.y, v.z);
  }
  return g;
}

/** Rounded ends for a loft: a few shrinking ovals below y or above it. */
function cap(y: number, x: number, z: number, h: number, end: 'bottom' | 'top', c?: string, tuck = 1): Oval[] {
  const at = [0.02, 0.45, 0.78, 0.95];
  const list = at.map((k) => ({ y: y + (end === 'top' ? 1 : -1) * h * Math.sqrt(1 - k * k), x: x * k, z: z * k, c, tuck }));
  return end === 'top' ? list.reverse() : list;
}

export const merge = (parts: THREE.BufferGeometry[]): THREE.BufferGeometry => {
  const g = mergeGeometries(parts);
  for (const p of parts) p.dispose();
  return g;
};

/** Paints a whole geometry one colour, so it can merge with lofts. */
function painted(g: THREE.BufferGeometry, color: string): THREE.BufferGeometry {
  const c = new THREE.Color(color);
  const n = g.getAttribute('position').count;
  const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

const UP = new THREE.Vector3(0, 1, 0);
/** A tapered, round-ended stick from a to b. Fingers, mostly. */
function stick(a: THREE.Vector3Like, b: THREE.Vector3Like, r0: number, r1: number, color: string, sides = 7): THREE.BufferGeometry {
  const from = new THREE.Vector3().copy(a);
  const dir = new THREE.Vector3().copy(b).sub(from);
  const len = dir.length();
  const g = loft([...cap(0, r0, r0, r0, 'bottom'), { y: 0, x: r0, z: r0 }, { y: len, x: r1, z: r1 }, ...cap(len, r1, r1, r1, 'top')], { sides, color });
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, dir.normalize()));
  g.translate(from.x, from.y, from.z);
  return g;
}

function ball(x: number, y: number, z: number, at: [number, number, number], color: string, w = 12, h = 9): THREE.BufferGeometry {
  return painted(new THREE.SphereGeometry(1, w, h).scale(x, y, z).translate(...at), color);
}

// --- body ------------------------------------------------------------------

const T = BODY.torso / 2; // hip at -T, shoulders at +T

/** The jacket: boxy, eighties, hanging off the shoulders and flaring at the hem. */
export function jacketGeometry(): THREE.BufferGeometry {
  return loft([
    { y: -T - 0.03, x: 0.128, z: 0.098 },
    { y: -T - 0.045, x: 0.145, z: 0.112 },
    { y: -T - 0.01, x: 0.146, z: 0.114 },
    { y: -T + 0.07, x: 0.138, z: 0.108 },
    { y: -T + 0.16, x: 0.136, z: 0.106, oz: 0.004 },
    { y: -0.02, x: 0.148, z: 0.112, oz: 0.008 },
    { y: 0.08, x: 0.166, z: 0.12, oz: 0.012 },
    { y: 0.16, x: 0.184, z: 0.121, oz: 0.012 },
    { y: 0.215, x: 0.196, z: 0.112, oz: 0.008 },
    { y: 0.258, x: 0.186, z: 0.096, oz: 0.004 },
    { y: 0.288, x: 0.146, z: 0.082 },
    { y: 0.306, x: 0.1, z: 0.074 },
    // The collar, turned up. Of course it is.
    { y: 0.318, x: 0.08, z: 0.07 },
    { y: 0.352, x: 0.092, z: 0.084, oz: 0.006 },
    { y: 0.362, x: 0.086, z: 0.078, oz: 0.004 },
    { y: 0.335, x: 0.066, z: 0.058, oz: 0.002 },
  ], { sides: 26, wrinkle: 0.022, seed: 11 });
}

/** The striped shirt: a tail out below the hem. */
export function shirtTailGeometry(): THREE.BufferGeometry {
  const ovals: Oval[] = [];
  const rows = 6;
  const top = -T - 0.022;
  const h = 0.024;
  for (let i = rows; i >= 0; i--) {
    const y = top - i * h;
    const x = 0.133 - i * 0.0004;
    const c = i % 2 ? BERNIE.stripe : BERNIE.shirt;
    ovals.push({ y, x, z: x * 0.77, c }, { y: y + h * 0.98, x: x + 0.001, z: (x + 0.001) * 0.77, c });
  }
  return loft(ovals, { sides: 22, wrinkle: 0.03, seed: 5 });
}

/**
 * The jacket's cloth, drawn: seams, a yoke, a vent up the back, and the name
 * stitched across the shoulders, since his back is what you see of him.
 */
export function jacketTexture(): THREE.Texture | null {
  if (typeof document === 'undefined') return null;
  const w = 1024;
  const h = 512;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  // v up the jacket to canvas y down it.
  const Y = (metres: number) => h * (1 - (metres + T + 0.03) / (0.335 + T + 0.03));
  ctx.fillStyle = BERNIE.jacket;
  ctx.fillRect(0, 0, w, h);
  const shade = ctx.createLinearGradient(0, 0, 0, h);
  shade.addColorStop(0, 'rgba(255,255,255,0.10)');
  shade.addColorStop(0.5, 'rgba(255,255,255,0)');
  shade.addColorStop(1, 'rgba(6,30,40,0.28)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, w, h);
  // Drag lines: cloth pulling from the shoulders into the waist.
  ctx.lineCap = 'round';
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const x = w / 2 + s * (70 + i * 34);
      ctx.strokeStyle = i % 2 ? 'rgba(255,255,255,0.09)' : 'rgba(6,34,44,0.16)';
      ctx.lineWidth = 9 - i;
      ctx.beginPath();
      ctx.moveTo(x + s * 26, Y(0.12 - i * 0.03));
      ctx.quadraticCurveTo(x - s * 6, Y(0), x - s * 30, Y(-0.14 - i * 0.012));
      ctx.stroke();
    }
  }
  const seam = (path: () => void) => {
    ctx.strokeStyle = 'rgba(4,32,40,0.55)'; ctx.lineWidth = 4; ctx.setLineDash([]);
    ctx.beginPath(); path(); ctx.stroke();
    ctx.save(); ctx.translate(0, 6);
    ctx.strokeStyle = 'rgba(190,240,232,0.42)'; ctx.lineWidth = 1.8; ctx.setLineDash([7, 5]);
    ctx.beginPath(); path(); ctx.stroke();
    ctx.restore();
  };
  seam(() => { ctx.moveTo(200, Y(0.205)); ctx.quadraticCurveTo(w / 2, Y(0.168), w - 200, Y(0.205)); });
  seam(() => { ctx.moveTo(0, Y(-T + 0.012)); ctx.lineTo(w, Y(-T + 0.012)); });
  // The vent.
  ctx.setLineDash([]);
  ctx.strokeStyle = 'rgba(4,32,40,0.5)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(w / 2, Y(-0.06)); ctx.lineTo(w / 2, Y(-0.18)); ctx.stroke();
  ctx.fillStyle = 'rgba(3,22,30,0.85)';
  ctx.beginPath(); ctx.moveTo(w / 2 - 1, Y(-0.17)); ctx.lineTo(w / 2 + 15, h); ctx.lineTo(w / 2 - 15, h); ctx.fill();
  // The name, chain-stitched.
  ctx.fillStyle = 'rgba(4,40,46,0.5)';
  drawWordmark(ctx, w / 2 + 2, Y(0.098) + 5, 268);
  ctx.fillStyle = '#fff1d2';
  drawWordmark(ctx, w / 2, Y(0.098), 268);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** Seat of the trousers, and the belt. */
export function hipsGeometry(): THREE.BufferGeometry {
  const s = BERNIE.slacks;
  return merge([
    loft([
      ...cap(-0.075, 0.1, 0.085, 0.045, 'bottom', s, 0.72),
      { y: -0.075, x: 0.112, z: 0.096, c: s, tuck: 0.82 },
      { y: -0.02, x: 0.122, z: 0.098, c: s },
      { y: 0.03, x: 0.112, z: 0.086, c: s },
    ], { sides: 18, wrinkle: 0.03, seed: 21 }),
    loft([
      { y: -0.004, x: 0.118, z: 0.092, c: BERNIE.belt }, { y: 0, x: 0.125, z: 0.101, c: BERNIE.belt },
      { y: 0.026, x: 0.123, z: 0.099, c: BERNIE.belt }, { y: 0.03, x: 0.114, z: 0.09, c: BERNIE.belt },
    ], { sides: 20 }),
  ]);
}

/** The chalk bag, hung from its top so it can swing. */
export function chalkBagGeometry(): THREE.BufferGeometry {
  const b = BERNIE.chalkBag;
  const fleece = '#efe6d3';
  return merge([
    loft([
      ...cap(-0.13, 0.058, 0.054, 0.018, 'bottom', b, 0.7),
      { y: -0.13, x: 0.062, z: 0.058, c: b, tuck: 0.75 },
      { y: -0.09, x: 0.074, z: 0.068, c: b },
      { y: -0.075, x: 0.075, z: 0.069, c: BERNIE.jacket }, { y: -0.055, x: 0.076, z: 0.07, c: BERNIE.jacket },
      { y: -0.054, x: 0.076, z: 0.07, c: b }, { y: -0.015, x: 0.076, z: 0.07, c: b },
    ], { sides: 16, wrinkle: 0.05, seed: 8 }),
    painted(new THREE.TorusGeometry(0.069, 0.018, 7, 18).rotateX(Math.PI / 2).scale(1, 1.1, 0.94), fleece),
    painted(new THREE.CircleGeometry(0.064, 14).rotateX(-Math.PI / 2).translate(0, -0.004, 0), '#ffffff'),
    stick({ x: -0.03, y: -0.02, z: 0.07 }, { x: -0.052, y: -0.085, z: 0.08 }, 0.006, 0.005, fleece, 5),
    stick({ x: 0.03, y: -0.02, z: 0.07 }, { x: 0.044, y: -0.1, z: 0.08 }, 0.006, 0.005, fleece, 5),
    ball(0.011, 0.011, 0.011, [0.044, -0.1, 0.08], '#d9503f', 7, 5),
  ]);
}

// --- limbs -----------------------------------------------------------------
// Authored along +y from the joint nearer the body, at the bone's real length.

/** Upper arm: jacket, pushed up to the elbow, its lining turned back. */
export function sleeveGeometry(L: number): THREE.BufferGeometry {
  const j = BERNIE.jacket;
  return merge([
    loft([
      ...cap(0.005, 0.076, 0.074, 0.07, 'bottom', j),
      { y: 0.005, x: 0.078, z: 0.076, c: j },
      { y: L * 0.2, x: 0.074, z: 0.071, c: j }, { y: L * 0.36, x: 0.066, z: 0.064, c: j },
      { y: L * 0.5, x: 0.067, z: 0.064, c: j }, { y: L * 0.6, x: 0.06, z: 0.058, c: j, tuck: 0.88 },
      { y: L * 0.68, x: 0.066, z: 0.063, c: j }, { y: L * 0.75, x: 0.061, z: 0.059, c: j, tuck: 0.88 },
      { y: L * 0.8, x: 0.066, z: 0.064, c: j },
      { y: L * 0.81, x: 0.07, z: 0.068, c: BERNIE.shirt }, { y: L * 0.9, x: 0.071, z: 0.069, c: BERNIE.shirt },
      { y: L * 0.915, x: 0.064, z: 0.062, c: BERNIE.shirt, tuck: 0.7 }, { y: L * 0.9, x: 0.045, z: 0.045, c: BERNIE.skin, tuck: 0.5 },
    ], { sides: 14, wrinkle: 0.045, seed: 31 }),
    loft([{ y: L * 0.86, x: 0.047, z: 0.046 }, { y: L, x: 0.047, z: 0.047 }, ...cap(L, 0.047, 0.047, 0.047, 'top')], { sides: 12, color: BERNIE.skin }),
  ]);
}

/** Forearm: bare, meat near the elbow, down to a wrist. The left one has the watch. */
export function forearmGeometry(L: number, watch: boolean): THREE.BufferGeometry {
  const parts = [loft([
    ...cap(0, 0.046, 0.046, 0.046, 'bottom'),
    { y: 0, x: 0.047, z: 0.047 }, { y: L * 0.2, x: 0.054, z: 0.05 }, { y: L * 0.45, x: 0.047, z: 0.044 },
    { y: L * 0.75, x: 0.035, z: 0.033 }, { y: L * 0.94, x: 0.032, z: 0.028 }, { y: L * 1.02, x: 0.033, z: 0.026 },
  ], { sides: 12, color: BERNIE.skin })];
  if (watch) {
    parts.push(painted(new THREE.TorusGeometry(0.034, 0.008, 6, 16).rotateX(Math.PI / 2).translate(0, L * 0.86, 0), BERNIE.gold));
    parts.push(painted(new THREE.CylinderGeometry(0.02, 0.021, 0.012, 14).rotateX(Math.PI / 2).translate(0, L * 0.86, 0.037), BERNIE.gold));
    parts.push(painted(new THREE.CircleGeometry(0.0155, 14).translate(0, L * 0.86, 0.0435), '#fbf6e6'));
  }
  return merge(parts);
}

/** Thigh: pleated cream slacks. */
export function thighGeometry(L: number): THREE.BufferGeometry {
  const s = BERNIE.slacks;
  return loft([
    ...cap(0, 0.088, 0.086, 0.07, 'bottom', s, 0.86),
    { y: 0, x: 0.09, z: 0.088, c: s, tuck: 0.9 }, { y: L * 0.18, x: 0.092, z: 0.088, c: s },
    { y: L * 0.45, x: 0.081, z: 0.08, c: s }, { y: L * 0.7, x: 0.072, z: 0.072, c: s },
    { y: L * 0.82, x: 0.069, z: 0.07, c: s, tuck: 0.92 }, { y: L * 0.92, x: 0.071, z: 0.073, c: s },
    { y: L, x: 0.068, z: 0.071, c: s }, ...cap(L, 0.068, 0.071, 0.066, 'top', s),
  ], { sides: 16, wrinkle: 0.04, seed: 41 });
}

/** Shin: a loose trouser leg, stopping short of a bare ankle. No socks. */
export function shinGeometry(L: number): THREE.BufferGeometry {
  const s = BERNIE.slacks;
  return merge([
    loft([
      ...cap(0, 0.061, 0.064, 0.058, 'bottom', s),
      { y: 0, x: 0.062, z: 0.065, c: s }, { y: L * 0.12, x: 0.066, z: 0.068, c: s, tuck: 0.96 },
      { y: L * 0.28, x: 0.068, z: 0.072, c: s }, { y: L * 0.5, x: 0.06, z: 0.063, c: s },
      { y: L * 0.66, x: 0.057, z: 0.058, c: s, tuck: 0.93 }, { y: L * 0.76, x: 0.06, z: 0.06, c: s },
      { y: L * 0.775, x: 0.063, z: 0.063, c: s, tuck: 0.8 }, { y: L * 0.85, x: 0.064, z: 0.064, c: s },
      { y: L * 0.86, x: 0.057, z: 0.057, c: s, tuck: 0.6 }, { y: L * 0.84, x: 0.034, z: 0.034, c: s, tuck: 0.35 },
    ], { sides: 16, wrinkle: 0.045, seed: 47 }),
    loft([{ y: L * 0.8, x: 0.035, z: 0.036 }, { y: L * 0.95, x: 0.033, z: 0.034 }, { y: L * 1.02, x: 0.037, z: 0.038 }], { sides: 10, color: BERNIE.skin }),
  ]);
}

/**
 * A hand, back to the camera, forearm coming in from -x. Closed, the fingers
 * go over the top of whatever it is and in behind; open, they are all he has
 * to say about the situation. `side` is where the thumb goes: +1 or -1 in y.
 */
export function handGeometry(side: 1 | -1, closed: boolean): THREE.BufferGeometry {
  const c = BERNIE.skin;
  const parts = [ball(0.05, 0.043, 0.024, [0.01, 0, 0.004], c, 12, 8), stick({ x: -0.055, y: 0, z: 0 }, { x: -0.01, y: 0, z: 0.002 }, 0.029, 0.034, c, 10)];
  for (let i = 0; i < 4; i++) {
    const y = side * (0.031 - i * 0.0207);
    const long = [0.92, 1.08, 1, 0.8][i];
    const spread = side * (1.5 - i) * 0.012;
    const knuckle = { x: 0.042, y, z: 0.012 };
    if (closed) {
      const mid = { x: 0.042 + 0.042 * long, y: y + spread * 0.25, z: 0.016 };
      parts.push(stick(knuckle, mid, 0.0135, 0.0125, c), stick(mid, { x: mid.x + 0.008, y: mid.y, z: -0.03 }, 0.0125, 0.0105, c));
    } else {
      const mid = { x: 0.042 + 0.036 * long, y: y + spread, z: 0.016 };
      parts.push(stick(knuckle, mid, 0.013, 0.012, c), stick(mid, { x: mid.x + 0.034 * long, y: mid.y + spread * 0.9, z: 0.006 }, 0.012, 0.0095, c));
    }
  }
  const base = { x: -0.012, y: side * 0.032, z: 0.004 };
  const joint = { x: 0.018, y: side * 0.064, z: 0.008 };
  parts.push(stick(base, joint, 0.018, 0.0145, c), stick(joint, closed ? { x: 0.048, y: side * 0.06, z: -0.012 } : { x: 0.046, y: side * 0.086, z: 0.012 }, 0.0145, 0.011, c));
  return merge(parts).scale(1.16, 1.16, 1.16);
}

/**
 * A loafer. He was not told there would be climbing. Shin comes in along +x,
 * toes turned out to `side` (y) and in to the wall, the way a foot stands on
 * a hold.
 */
export function shoeGeometry(side: 1 | -1): THREE.BufferGeometry {
  const u = BERNIE.shoe;
  const k = BERNIE.sole;
  // Lofted heel to toe up +y, sole toward -z, then turned into place.
  const upper = loft([
    { y: -0.075, x: 0.001, z: 0.001, oz: 0.004, c: u },
    { y: -0.074, x: 0.012, z: 0.014, oz: 0.004, c: u },
    { y: -0.07, x: 0.028, z: 0.032, oz: 0.004, c: u },
    { y: -0.05, x: 0.039, z: 0.043, oz: 0.01, c: u },
    { y: -0.01, x: 0.04, z: 0.041, oz: 0.008, c: u },
    { y: 0.03, x: 0.043, z: 0.036, oz: 0.002, c: u },
    { y: 0.07, x: 0.048, z: 0.03, oz: -0.005, c: u },
    { y: 0.105, x: 0.046, z: 0.025, oz: -0.01, c: u },
    { y: 0.13, x: 0.034, z: 0.019, oz: -0.014, c: u },
    { y: 0.143, x: 0.014, z: 0.01, oz: -0.017, c: u },
    { y: 0.145, x: 0.001, z: 0.001, oz: -0.018, c: u },
  ], { sides: 14 });
  const sole = loft([
    { y: -0.081, x: 0.001, z: 0.001, c: k }, { y: -0.08, x: 0.014, z: 0.009, c: k }, { y: -0.075, x: 0.034, z: 0.012, c: k },
    { y: -0.03, x: 0.043, z: 0.013, c: k }, { y: 0.02, x: 0.044, z: 0.011, c: k },
    { y: 0.075, x: 0.053, z: 0.011, c: k }, { y: 0.115, x: 0.049, z: 0.011, c: k },
    { y: 0.142, x: 0.033, z: 0.01, c: k }, { y: 0.152, x: 0.012, z: 0.007, c: k }, { y: 0.154, x: 0.001, z: 0.001, c: k },
  ], { sides: 14 }).translate(0, 0, -0.027);
  // The saddle across the top, with its slot.
  const strap = loft([
    { y: 0.04, x: 0.045, z: 0.036, oz: 0.002, c: BERNIE.shoeDark }, { y: 0.043, x: 0.048, z: 0.039, oz: 0.002, c: BERNIE.shoeDark },
    { y: 0.066, x: 0.05, z: 0.035, oz: -0.002, c: BERNIE.shoeDark }, { y: 0.069, x: 0.047, z: 0.031, oz: -0.003, c: BERNIE.shoeDark },
  ], { sides: 14 });
  const collar = painted(new THREE.TorusGeometry(0.034, 0.008, 6, 14).translate(0, -0.03, 0.05), BERNIE.shoeDark);
  const shoe = merge([upper, sole, strap, collar]).scale(1.12, 1.12, 1.12);
  const toe = new THREE.Vector3(0.12, side * 0.78, -0.55).normalize();
  const top = new THREE.Vector3(-1, 0, 0).addScaledVector(toe, toe.x).normalize();
  const across = new THREE.Vector3().crossVectors(toe, top);
  shoe.applyMatrix4(new THREE.Matrix4().makeBasis(across, toe, top));
  return shoe.translate(0.045, 0, 0.012);
}

// --- head ------------------------------------------------------------------

/** Skull, jaw, ears and nose, face to +z. */
export function headGeometry(): THREE.BufferGeometry {
  const c = BERNIE.skin;
  return merge([
    loft([
      { y: -0.142, x: 0.01, z: 0.01, oz: 0.03 },
      { y: -0.138, x: 0.044, z: 0.044, oz: 0.03 },
      { y: -0.12, x: 0.074, z: 0.078, oz: 0.02 },
      { y: -0.09, x: 0.096, z: 0.099, oz: 0.008 },
      { y: -0.05, x: 0.111, z: 0.111, oz: 0 },
      { y: 0, x: 0.121, z: 0.12, oz: -0.003 },
      { y: 0.05, x: 0.124, z: 0.123, oz: -0.005 },
      { y: 0.09, x: 0.112, z: 0.112, oz: -0.008 },
      { y: 0.12, x: 0.084, z: 0.086, oz: -0.01 },
      { y: 0.136, x: 0.044, z: 0.046, oz: -0.01 },
      { y: 0.141, x: 0.006, z: 0.006, oz: -0.01 },
    ], { sides: 22, color: c }),
    // A nose worth the name.
    stick({ x: 0, y: 0.03, z: 0.116 }, { x: 0, y: -0.012, z: 0.142 }, 0.013, 0.02, c, 10),
    ball(0.013, 0.011, 0.012, [-0.016, -0.014, 0.128], c, 8, 6),
    ball(0.013, 0.011, 0.012, [0.016, -0.014, 0.128], c, 8, 6),
    ball(0.016, 0.034, 0.024, [-0.124, -0.004, -0.012], c, 10, 8),
    ball(0.016, 0.034, 0.024, [0.124, -0.004, -0.012], c, 10, 8),
  ]);
}

/** Hair: swept back off the forehead in one wave, and long at the neck. */
export function hairGeometry(): THREE.BufferGeometry {
  const c = BERNIE.hair;
  const g = new THREE.SphereGeometry(1, 30, 16);
  const p = g.getAttribute('position');
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    // Hairline: high over the face, down past the ears at the back.
    const face = Math.max(0, v.z);
    const line = -0.62 + 1.12 * Math.min(1, face * 1.5) + 0.4 * Math.min(1, Math.max(0, v.z + 0.45) * 1.2) * (1 - Math.min(1, face * 1.5));
    const under = v.y < line;
    const strand = 1 + 0.022 * Math.sin(v.x * 26 + v.z * 5);
    const quiff = Math.max(0, v.y - 0.25) * Math.max(0, v.z + 0.15) * 0.3;
    const y = Math.max(v.y, line - 0.05);
    const r = under ? 0.112 : 0.134 * strand + quiff * 0.2;
    p.setXYZ(i, v.x * r, y * (under ? 0.126 : 0.14 * strand) + quiff * 0.24 + 0.012, v.z * r - 0.014);
  }
  g.computeVertexNormals();
  return merge([
    painted(g, c),
    // Sideburns, because it is that kind of decade.
    ball(0.012, 0.042, 0.02, [-0.116, -0.012, 0.028], c, 8, 6),
    ball(0.012, 0.042, 0.02, [0.116, -0.012, 0.028], c, 8, 6),
  ]);
}

/** The moustache: two swept wings meeting under the nose. */
export function tashGeometry(): THREE.BufferGeometry {
  const c = BERNIE.tash;
  const wing = (s: number) => [
    stick({ x: s * 0.006, y: -0.034, z: 0.124 }, { x: s * 0.036, y: -0.042, z: 0.115 }, 0.0165, 0.0145, c, 9),
    stick({ x: s * 0.036, y: -0.042, z: 0.115 }, { x: s * 0.062, y: -0.06, z: 0.097 }, 0.0145, 0.006, c, 9),
  ];
  return merge([...wing(-1), ...wing(1)]);
}

/** Wayfarers: two fat frames, a bridge, and arms back over the ears. */
export function shadesGeometry(): THREE.BufferGeometry {
  const lens = new THREE.Shape();
  lens.moveTo(-0.044, 0.032);
  lens.quadraticCurveTo(0, 0.037, 0.05, 0.036);
  lens.quadraticCurveTo(0.057, 0.034, 0.053, 0.02);
  lens.quadraticCurveTo(0.044, -0.036, 0.006, -0.038);
  lens.quadraticCurveTo(-0.038, -0.037, -0.046, 0.01);
  lens.quadraticCurveTo(-0.05, 0.03, -0.044, 0.032);
  const parts: THREE.BufferGeometry[] = [];
  for (const s of [-1, 1]) {
    const g = new THREE.ExtrudeGeometry(lens, { depth: 0.006, bevelEnabled: true, bevelSize: 0.005, bevelThickness: 0.005, bevelSegments: 3, curveSegments: 6 });
    // Mirror the left one by turning it over, so the faces still point out.
    if (s < 0) g.rotateY(Math.PI).translate(0, 0, 0.006);
    g.rotateY(s * 0.16).translate(s * 0.056, 0.026, 0.126);
    parts.push(painted(g, BERNIE.shades));
    const arm = new THREE.BoxGeometry(0.009, 0.014, 0.13).toNonIndexed();
    arm.rotateY(-s * 0.09).translate(s * 0.117, 0.042, 0.066);
    parts.push(painted(arm, BERNIE.shades));
  }
  parts.push(painted(new THREE.BoxGeometry(0.03, 0.012, 0.012).toNonIndexed().translate(0, 0.044, 0.134), BERNIE.shades));
  return merge(parts);
}

/** A brow: thick in the middle, tapering out. */
export function browGeometry(): THREE.BufferGeometry {
  return loft([...cap(-0.03, 0.009, 0.009, 0.012, 'bottom'), { y: -0.03, x: 0.01, z: 0.01 }, { y: 0.004, x: 0.0135, z: 0.012 }, { y: 0.034, x: 0.008, z: 0.008 }, ...cap(0.034, 0.008, 0.008, 0.012, 'top')], { sides: 9, color: BERNIE.tash }).rotateZ(Math.PI / 2);
}
