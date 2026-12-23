import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { LimbId, Pose, Vec2 } from '../game/types';
import { BODY, anchorFor } from '../game/body';
import { contactRadius } from '../game/holds';
import { Climber, LIMB_LENGTH, type Mood } from './climber';
import { WallWarp, placeOn } from './fold';
import { buildCave, buildFloor, buildMotes } from './gym';
import { bolt, holdGeometry } from './holdGeometry';
import { gymEnvironment, noise2, resinMaterial } from './materials';
import { GYM } from './palette';
import { BRUH, CAP, WORD_WIDTH, glyphShape } from './wordmark';

/**
 * The front door: the name of the game, bolted to the wall as four enormous
 * holds, and Bernie hanging off one of them by a hand.
 *
 * It is the same room, the same resin and the same man as the climbing, so
 * what the title promises is what you get. Nothing here is simulated: he is
 * a pendulum with a lag in every joint.
 */

/** The letters' size on the wall, metres. */
const WORD = 2.3;
const LETTER_Y = 3.15;
const LETTER_Z = 0.12;
/** Resin red, a shade under the page's --resin: the lamps bring it up to it. */
const TITLE_RESIN = '#dd2f16';

/** Where each letter is bolted on, in the font's units. */
const BOLTS: [number, number][][] = [[[128, 616], [132, 240]], [[130, 616], [140, 116], [520, 112]], [[137, 628], [516, 628]], [[137, 626], [536, 626], [536, 108]]];

/** Fat, soft-edged castings of the letters, carrying the same `surf` as a hold. */
function letterGeometry(i: number): THREE.BufferGeometry {
  const k = WORD / WORD_WIDTH;
  const g = new THREE.ExtrudeGeometry(glyphShape(BRUH[i]), {
    depth: 40, curveSegments: 10, bevelEnabled: true, bevelThickness: 72, bevelSize: 26, bevelOffset: -20, bevelSegments: 9,
  });
  // Sunk to its widest, so it meets the wall with no light under it.
  g.translate(-BRUH[i].advance / 2, -CAP / 2, 4);
  g.scale(k, k, k);
  g.computeVertexNormals();
  const p = g.getAttribute('position');
  const n = g.getAttribute('normal');
  const surf = new Float32Array(p.count * 3);
  const uv = g.getAttribute('uv');
  let top = 0;
  for (let j = 0; j < p.count; j++) top = Math.max(top, p.getZ(j));
  for (let j = 0; j < p.count; j++) {
    const x = p.getX(j);
    const y = p.getY(j);
    surf[j * 3] = 0.42 + 0.58 * Math.min(1, (p.getZ(j) / top) * 1.3);
    // Chalked where you would hang on: the tops, in patches.
    const patch = Math.max(0, 0.45 + noise2(x * 9 + i * 7, y * 9, 4));
    surf[j * 3 + 1] = Math.min(0.62, Math.max(0, n.getY(j) - 0.1) * patch * (y > 0.12 ? 0.9 : 0.35));
    uv.setXY(j, x * 9, y * 9);
  }
  g.setAttribute('surf', new THREE.BufferAttribute(surf, 3));
  // The same bolts as a hold, at a hold's size.
  const size = 0.12;
  const parts = BOLTS[i].flatMap(([x, y]) => bolt(
    ((x - BRUH[i].advance / 2) * k) / size, ((y - CAP / 2) * k) / size, top / size,
  ).map((b) => b.scale(size, size, size)));
  return mergeGeometries([g, ...parts]);
}

export class TitleScene {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(30, 1, 0.1, 40);
  private renderer: THREE.WebGLRenderer;
  private climber = new Climber();
  private env: THREE.WebGLRenderTarget;
  private motes = buildMotes(60);
  private shared = new Set<THREE.BufferGeometry>();
  /** Where his hand is: the top of the U's right arm. */
  private grip: Vec2 = { x: 0, y: 0 };

  constructor(private canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setClearColor(GYM.back);
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.env = gymEnvironment(this.renderer);
    this.scene.fog = new THREE.Fog(GYM.back, 8, 20);
    const warp = new WallWarp();
    this.scene.add(...buildCave(warp, false, this.env.texture), ...buildFloor());
    this.climber.setEnvironment(this.env.texture);
    this.climber.group.position.z = LETTER_Z;
    this.scene.add(this.climber.group, this.motes.points);
    this.motes.points.position.set(0, 1.9, 0.6);

    const resin = resinMaterial(TITLE_RESIN, this.env.texture, 0.34);
    resin.envMapIntensity = 0.9;
    const k = WORD / WORD_WIDTH;
    let pen = -WORD / 2;
    BRUH.forEach((glyph, i) => {
      const m = new THREE.Mesh(letterGeometry(i), resin);
      // Set by someone with opinions, not a spirit level.
      m.position.set(pen + (glyph.advance * k) / 2, LETTER_Y + [0.02, -0.03, 0.035, -0.01][i], 0);
      m.rotation.z = [0.05, -0.035, 0.03, -0.055][i];
      m.castShadow = true;
      m.receiveShadow = true;
      this.scene.add(m);
      if (i === 2) this.grip = { x: m.position.x - 0.19, y: LETTER_Y - 0.2 };
      pen += glyph.advance * k;
    });

    // A route going up past it, quietly, in the tape colours of the first grades.
    for (const [x, y, type, size, color, roll] of [
      [-1.18, 1.62, 'jug', 0.115, '#5fd1a0', 0.1], [-0.86, 0.96, 'sloper', 0.1, '#5fd1a0', 0], [-1.28, 0.5, 'foothold', 0.1, '#5fd1a0', 0.4],
      [1.0, 1.5, 'pinch', 0.12, '#57b6e8', 0.3], [1.3, 0.92, 'volume', 0.13, '#57b6e8', 0.5], [0.95, 0.42, 'crimp', 0.12, '#57b6e8', -0.2],
      [-0.9, 4.0, 'pocket', 0.13, '#5fd1a0', 0], [1.05, 4.1, 'jug', 0.115, '#57b6e8', -0.2], [0.05, 4.5, 'volume', 0.13, '#5fd1a0', 0.9],
    ] as const) {
      const g = holdGeometry(type, Math.round(x * 10));
      this.shared.add(g);
      const m = new THREE.Mesh(g, resinMaterial(color, this.env.texture));
      placeOn(warp, m, x, y, 0, roll);
      m.scale.setScalar(contactRadius(size, type));
      m.castShadow = true;
      m.receiveShadow = true;
      this.scene.add(m);
    }

    const key = new THREE.DirectionalLight('#ffe4bd', 3.5);
    key.position.set(3.2, 6.4, 4.6);
    key.target.position.set(0, 2.3, 0);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.radius = 2;
    const c = key.shadow.camera;
    c.left = -2.8; c.right = 2.8; c.top = 2.8; c.bottom = -2.8; c.near = 1; c.far = 14;
    key.shadow.bias = -0.0005;
    key.shadow.normalBias = 0.004;
    const rim = new THREE.DirectionalLight('#86a9ff', 1.05);
    rim.position.set(-4.4, 1.2, 1.6);
    this.scene.add(key, key.target, rim, new THREE.HemisphereLight('#cdd8f5', '#55506a', 0.85));
  }

  private pokedAt = -1e3;
  private pokedFrom = 1;
  /** Gives him a shove. `from` is which side it came from: -1 or 1. */
  poke(t: number, from: number): void {
    this.pokedAt = t;
    this.pokedFrom = from;
  }

  /**
   * One frame. `t` is seconds; `lookX`/`lookY` lean the camera, -1..1.
   * Every joint follows the one above it a little late, which is all it takes
   * for a man to look like he is hanging rather than posed.
   */
  render(t: number, lookX = 0, lookY = 0): void {
    const poked = (at: number) => { const s = at - this.pokedAt; return s > 0 && s < 5 ? Math.exp(-s * 0.95) * Math.min(1, s * 5) : 0; };
    const swing = (lag: number, size: number) => size * (Math.sin((t - lag) * 1.55) + 0.28 * Math.sin((t - lag) * 0.83 + 1)
      + 4.2 * this.pokedFrom * poked(t - lag) * Math.sin((t - lag - this.pokedAt) * 4.1));
    const mood: Mood = poked(t) > 0.35 ? 'whooping' : poked(t) > 0.12 ? 'impressed' : 'delighted';
    const down = (p: Vec2, len: number, a: number): Vec2 => ({ x: p.x + Math.sin(a) * len, y: p.y - Math.cos(a) * len });
    const g = this.grip;
    // Hand to shoulder to hip.
    const shoulderJoint = down(g, LIMB_LENGTH.arm * 0.965, 0.2 + swing(0, 0.055));
    const lean = 0.17 + swing(0.22, 0.075);
    const axis = { x: -Math.sin(lean), y: Math.cos(lean) };
    // The left hand is the one holding on: step in from that shoulder to the middle.
    const shoulder = { x: shoulderJoint.x + axis.y * BODY.shoulderHalf, y: shoulderJoint.y - axis.x * BODY.shoulderHalf };
    const hip = { x: shoulder.x - axis.x * BODY.torso, y: shoulder.y - axis.y * BODY.torso };
    const head = { x: shoulder.x + axis.x * 0.27, y: shoulder.y + axis.y * 0.27 };
    const pose = { hip, shoulder, head, com: hip, lean: -lean } as unknown as Pose;
    const at = (l: LimbId) => anchorFor(l, hip, shoulder);
    const limbs: Record<LimbId, Vec2> = {
      LH: g,
      RH: down(at('RH'), LIMB_LENGTH.arm * 0.9, 0.62 + swing(0.5, 0.16)),
      LF: down(at('LF'), LIMB_LENGTH.leg * 0.93, -0.16 + swing(0.62, 0.13)),
      RF: down(at('RF'), LIMB_LENGTH.leg * 0.86, 0.36 + swing(0.74, 0.15)),
    };
    this.climber.setPose(pose, limbs, mood, { LH: true, RH: false, LF: false, RF: false });
    this.motes.tick(t);
    this.frame(lookX, lookY);
    this.renderer.render(this.scene, this.camera);
  }

  /**
   * Low and a little left, looking up: the letters have sides that way. A
   * phone gets the word across the top and Bernie down the middle; a wide
   * window puts the wall to the right and leaves the left for the menu.
   */
  private frame(lookX: number, lookY: number): void {
    const { aspect } = this.camera;
    const wide = aspect > 1;
    // Far enough back to fit the word across the screen, or the drop down it.
    const half = Math.tan((this.camera.fov * Math.PI) / 360);
    const dist = wide ? 1.62 / half : Math.max((WORD * 0.56) / (half * aspect), 1.75 / half);
    const focus = new THREE.Vector3(wide ? -0.62 * Math.min(1.5, aspect) : 0.02, wide ? 2.42 : LETTER_Y - dist * half * 0.52, 0);
    const yaw = -0.2 + lookX * 0.09;
    const pitch = -0.17 + lookY * 0.05;
    this.camera.position.set(
      focus.x + Math.sin(yaw) * Math.cos(pitch) * dist,
      Math.max(0.35, focus.y + Math.sin(pitch) * dist),
      Math.cos(yaw) * Math.cos(pitch) * dist,
    );
    this.camera.lookAt(focus);
  }

  resize(): void {
    const r = this.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(Math.max(1, r.width), Math.max(1, r.height), false);
    this.camera.aspect = Math.max(1, r.width) / Math.max(1, r.height);
    this.camera.updateProjectionMatrix();
    (this.motes.points.material as THREE.ShaderMaterial).uniforms.px.value = (dpr * r.height) / 844;
  }

  /** Gives everything back, the WebGL context with it: the climb opens its own. */
  dispose(): void {
    this.climber.dispose();
    this.scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh || o instanceof THREE.Points)) return;
      if (!this.shared.has(o.geometry)) o.geometry.dispose();
      (o.material as THREE.Material).dispose();
    });
    this.env.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}
