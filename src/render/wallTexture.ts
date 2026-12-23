import * as THREE from 'three';
import { normalFromHeight, seeded } from './materials';

/**
 * The wall's surface, painted once on a canvas.
 *
 * A climbing wall is plywood with a grid of T-nuts in it — the bolt holes
 * every hold is screwed into — and the grid is what makes it read as a
 * climbing wall at a glance, even with no holds on it. It is also a ruler:
 * the holes are 20 cm apart, which is what you judge a move against.
 *
 * Every look is painted twice: once as colour, once as height, which becomes
 * a normal map. That is what lets the light rake across a panel seam and
 * catch the rim of a T-nut instead of showing you a drawing of one.
 *
 * Nothing is fetched: the textures are drawn here from a seeded generator, so
 * every wall looks the same on every device. One pair per look, shared and
 * cached for the life of the app, and mipmapped.
 */

export type WallLook = {
  /** Base paint. */
  base: string;
  /** How strong the plywood grain shows, 0..1. */
  grain: number;
  /** Chalk: the pale scuffs a used wall collects. 0..1. */
  chalk: number;
  /** Rubber: the dark streaks shoes leave. 0..1. */
  rubber: number;
  /** Metres of wall the texture covers, square. */
  metres: number;
  /** Hole spacing, metres. */
  pitch: number;
  /** Texture size, pixels. A power of two. */
  px: number;
  /** Joints between boards: how often, how wide, which way. */
  seam: { every: number; width: number; rows?: boolean; cols?: boolean };
};

/** The bouldering cave: warm off-white paint over plywood, used. */
export const CAVE_LOOK: WallLook = {
  base: '#e2d9c8', grain: 0.32, chalk: 0.55, rubber: 0.6, metres: 2.44, pitch: 0.2, px: 1024,
  seam: { every: 1.22, width: 0.007, rows: true, cols: true },
};

/** The same boards where the paint stops: bare birch, for the cave's big diagonal. */
export const BIRCH_LOOK: WallLook = {
  base: '#d3b48a', grain: 0.85, chalk: 0.9, rubber: 0.35, metres: 2.44, pitch: 0.2, px: 1024,
  seam: { every: 1.22, width: 0.007, rows: true, cols: true },
};

/**
 * The highball tower: the same plywood, painted a cool pale grey — a
 * different wall, two storeys of it, at a glance.
 */
export const TOWER_LOOK: WallLook = {
  base: '#c6ccd2', grain: 0.25, chalk: 0.7, rubber: 0.5, metres: 2.44, pitch: 0.2, px: 1024,
  seam: { every: 1.22, width: 0.008, rows: true, cols: true },
};

/** The walls either side of the climbing area: painted dark, out of the way. */
export const SIDE_LOOK: WallLook = {
  base: '#393d49', grain: 0.25, chalk: 0.3, rubber: 0, metres: 1.22, pitch: 0.2, px: 512,
  seam: { every: 1.22, width: 0.008, rows: true, cols: true },
};

/** A treadwall's belt: narrow slats with a gap between each, in a lighter birch. */
export const SLAT_LOOK: WallLook = {
  base: '#d9c39b', grain: 0.8, chalk: 0.35, rubber: 0.3, metres: 0.25, pitch: 0.125, px: 256,
  seam: { every: 0.25, width: 0.014, rows: true },
};

export type WallMaps = { map: THREE.Texture; normalMap: THREE.Texture | null };
const cache = new Map<WallLook, WallMaps>();

/** The textures for a look. Wall UVs are in metres; these repeat every `look.metres`. */
export function wallMaps(look: WallLook): WallMaps | null {
  if (typeof document === 'undefined') return null;
  const hit = cache.get(look);
  if (hit) return hit;
  const { px } = look;
  const canvas = () => {
    const c = document.createElement('canvas');
    c.width = c.height = px;
    return { c, ctx: c.getContext('2d', { willReadFrequently: true }) };
  };
  const colour = canvas();
  const height = canvas();
  const ctx = colour.ctx;
  const hgt = height.ctx;
  if (!ctx || !hgt) return null;
  const m = px / look.metres; // pixels per metre
  const rnd = seeded(0x9e3779b9);
  /** Paints something in every copy of the tile it hangs into, so nothing is cut off at an edge. */
  const tiled = (x: number, y: number, r: number, paint: (x: number, y: number) => void) => {
    for (const ox of x < r ? [0, px] : x > px - r ? [0, -px] : [0]) {
      for (const oy of y < r ? [0, px] : y > px - r ? [0, -px] : [0]) paint(x + ox, y + oy);
    }
  };

  ctx.fillStyle = look.base;
  ctx.fillRect(0, 0, px, px);
  hgt.fillStyle = 'rgb(160,160,160)';
  hgt.fillRect(0, 0, px, px);

  // Boards are cut from different sheets: each a shade off its neighbours.
  const board = look.seam.every * m;
  for (let y = 0; y < px - 1; y += board) {
    for (let x = 0; x < px - 1; x += look.seam.cols ? board : px) {
      ctx.fillStyle = rnd() > 0.5 ? `rgba(255,248,232,${rnd() * 0.12})` : `rgba(70,48,26,${rnd() * 0.09})`;
      ctx.fillRect(x, y, look.seam.cols ? board : px, board);
    }
  }

  // Plywood grain: long, soft, slightly wavy lines running across, some of
  // them raised enough to feel.
  const lines = Math.round(130 * look.grain * Math.min(1, look.metres / 1.2) + 14);
  for (let i = 0; i < lines; i++) {
    const y = rnd() * px;
    const h = (0.002 + rnd() ** 2 * 0.02) * m;
    const a = (0.025 + rnd() * 0.07) * look.grain;
    const amp = rnd() * 0.012 * m;
    const f1 = 1 + Math.floor(rnd() * 2);
    const band = (c2: CanvasRenderingContext2D, style: string) => {
      c2.fillStyle = style;
      c2.beginPath();
      c2.moveTo(0, y);
      for (let x = 0; x <= px; x += px / 32) c2.lineTo(x, y + Math.sin((x / px) * Math.PI * 2 * f1 + i) * amp);
      for (let x = px; x >= 0; x -= px / 32) c2.lineTo(x, y + h + Math.sin((x / px) * Math.PI * 2 * f1 + i * 1.1) * amp);
      c2.closePath();
      c2.fill();
    };
    band(ctx, rnd() > 0.42 ? `rgba(104,70,34,${a})` : `rgba(255,248,232,${a * 1.2})`);
    if (h > 0.004 * m) band(hgt, `rgba(0,0,0,${a * 0.9})`);
  }

  // Rubber: short dark streaks, mostly downward, where feet have skated.
  ctx.lineCap = 'round';
  for (let i = 0; i < 60 * look.rubber * (look.metres / 2.44); i++) {
    const len = (0.03 + rnd() * 0.12) * m;
    const lean = (rnd() - 0.5) * 0.7;
    const w = (0.004 + rnd() * 0.012) * m;
    const a = 0.03 + rnd() * 0.07;
    tiled(rnd() * px, rnd() * px, len, (x, y) => {
      ctx.strokeStyle = `rgba(34,30,32,${a})`;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + lean * len * 0.2, y + len * 0.5, x + lean * len, y + len);
      ctx.stroke();
    });
  }

  // Chalk: pale scuffs and the odd slapped smear.
  for (let i = 0; i < 90 * look.chalk; i++) {
    const r = (0.02 + rnd() ** 2 * 0.13) * m;
    const a = 0.05 + rnd() * 0.12;
    const squash = 0.5 + rnd() * 0.5;
    const turn = rnd() * Math.PI;
    tiled(rnd() * px, rnd() * px, r, (x, y) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(turn);
      ctx.scale(1, squash);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
      g.addColorStop(0, `rgba(255,255,255,${a})`);
      g.addColorStop(0.6, `rgba(255,255,255,${a * 0.5})`);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(-r, -r, r * 2, r * 2);
      ctx.restore();
    });
  }

  // Fine speckle: the sand in the paint, in the colour and in the relief.
  for (const [c2, amp] of [[ctx, 9], [hgt, 12]] as const) {
    const img = c2.getImageData(0, 0, px, px);
    for (let i = 0; i < img.data.length; i += 4) {
      const n = (rnd() - 0.5) * amp;
      img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n;
    }
    c2.putImageData(img, 0, 0);
  }

  // The T-nut grid: a steel barrel set back in a drilled hole, chalk dust
  // caught in the bottom of the rim.
  const n = Math.round(look.metres / look.pitch);
  const step = px / n;
  const r = Math.max(1.8, 0.0085 * m);
  const dot = (c2: CanvasRenderingContext2D, x: number, y: number, rr: number, style: string) => {
    c2.fillStyle = style;
    c2.beginPath(); c2.arc(x, y, rr, 0, Math.PI * 2); c2.fill();
  };
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const x = (i + 0.5) * step;
      const y = (j + 0.5) * step;
      dot(ctx, x, y, r * 2.1, 'rgba(60,44,28,0.10)');
      dot(ctx, x, y + r * 0.35, r * 1.25, 'rgba(255,255,255,0.4)');
      dot(ctx, x, y, r * 1.12, 'rgb(96,92,90)');
      dot(ctx, x, y - r * 0.12, r * 0.72, 'rgb(24,22,24)');
      dot(hgt, x, y, r * 1.5, 'rgb(130,130,130)');
      dot(hgt, x, y, r * 1.05, 'rgb(20,20,20)');
    }
  }

  // The joints: a dark gap, its lower board's edge catching the light.
  const w = Math.max(1.5, look.seam.width * m);
  for (let at = 0; at < px - 1; at += board) {
    for (const rows of [true, false]) {
      if (!(rows ? look.seam.rows : look.seam.cols)) continue;
      const line = (c2: CanvasRenderingContext2D, off: number, thick: number, style: string) => {
        c2.fillStyle = style;
        for (const o of [at, at + px]) {
          if (rows) c2.fillRect(0, o + off, px, thick);
          else c2.fillRect(o + off, 0, thick, px);
        }
      };
      line(ctx, -w * 2.6, w * 5.2, 'rgba(60,42,24,0.10)');
      line(ctx, w * 0.4, w * 0.9, 'rgba(255,255,255,0.35)');
      line(ctx, -w * 0.5, w, 'rgba(38,28,20,0.86)');
      line(hgt, -w * 1.4, w * 2.8, 'rgb(128,128,128)');
      line(hgt, -w * 0.5, w, 'rgb(30,30,30)');
    }
  }

  const map = new THREE.CanvasTexture(colour.c);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const normalMap = normalFromHeight(height.c, 3.2);
  for (const t of [map, normalMap]) t?.repeat.set(1 / look.metres, 1 / look.metres);
  const maps = { map, normalMap };
  cache.set(look, maps);
  return maps;
}

/** A soft dark disc, for the contact shadow under each hold. Shared. */
let blob: THREE.Texture | null = null;
export function contactShadowTexture(): THREE.Texture | null {
  if (typeof document === 'undefined') return null;
  if (blob) return blob;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(24,14,8,0.8)');
  g.addColorStop(0.5, 'rgba(24,14,8,0.42)');
  g.addColorStop(0.75, 'rgba(24,14,8,0.12)');
  g.addColorStop(1, 'rgba(24,14,8,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  blob = new THREE.CanvasTexture(c);
  return blob;
}

const tags = new Map<string, THREE.Texture>();
/** A torn strip of tape with a word on it, white so the route's colour can tint it. Shared. */
export function tagTexture(word: string): THREE.Texture | null {
  if (typeof document === 'undefined') return null;
  const hit = tags.get(word);
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = 192;
  c.height = 64;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rnd = seeded(word.length * 977);
  ctx.beginPath();
  ctx.moveTo(10, 5);
  ctx.lineTo(182, 5);
  for (let y = 5; y <= 59; y += 6) ctx.lineTo(180 + rnd() * 9, y);
  ctx.lineTo(10, 59);
  for (let y = 59; y >= 5; y -= 6) ctx.lineTo(3 + rnd() * 9, y);
  ctx.closePath();
  ctx.fillStyle = '#f4f1ea';
  ctx.fill();
  ctx.save();
  ctx.clip();
  // The crepe in it.
  for (let x = 0; x < 192; x += 2 + rnd() * 4) {
    ctx.fillStyle = `rgba(0,0,0,${rnd() * 0.09})`;
    ctx.fillRect(x, 0, 1.4, 64);
  }
  ctx.restore();
  ctx.fillStyle = 'rgba(20,18,24,0.9)';
  ctx.font = '800 38px Rubik, ui-sans-serif, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(word, 96, 35);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tags.set(word, tex);
  return tex;
}

/** For tests and screen teardown: the cache is app-lifetime, so this is only for completeness. */
export function disposeWallTextures(): void {
  for (const t of cache.values()) { t.map.dispose(); t.normalMap?.dispose(); }
  cache.clear();
  for (const t of tags.values()) t.dispose();
  tags.clear();
  blob?.dispose();
  blob = null;
}
