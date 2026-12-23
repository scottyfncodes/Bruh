import * as THREE from 'three';
import type { LimbId, Pose, Vec2 } from '../game/types';
import { isHand } from '../game/types';
import { anchorFor } from '../game/body';
import { SLING_LIMITS } from '../game/sling';
import { BERNIE } from './palette';
import {
  browGeometry, chalkBagGeometry, forearmGeometry, hairGeometry, handGeometry, headGeometry, hipsGeometry,
  jacketGeometry, jacketTexture, shadesGeometry, shinGeometry, shirtTailGeometry, shoeGeometry, sleeveGeometry,
  tashGeometry, thighGeometry,
} from './bernieParts';
import { ARM_Z, FOOT_Z, HAND_Z, HEAD_Z, HIP_Z, LEG_Z, TORSO_Z } from './depths';
import { WallWarp, placeOn } from './fold';

/**
 * The climber.
 *
 * A jointed puppet rather than a person: a big readable head, a jacket with
 * the sleeves shoved up, loafers, and no pretence that it is enjoying this.
 * The shapes are cut in bernieParts.ts; this is the rig that wears them. Everything is driven from the two
 * points the sim actually solves — hip and shoulder — plus wherever the four
 * limbs currently are. The renderer never invents body positions the sim did
 * not produce, which is what keeps a failure legible: if the climber looks
 * stretched, it is because it is stretched.
 */

/**
 * What the face is doing.
 *
 * The face is the strain readout — there are no coloured lines on the wall
 * telling you a limb is loaded, because a climber reads that off another
 * climber's face, not off a diagram.
 *
 * There is no anger here and no misery. This climber does not scowl and does
 * not sulk; the worse things get, the more delighted and astonished he is that
 * any of it is happening to him. Effort reads as escalating surprise rather
 * than as a grimace, which is both funnier and the only register the character
 * has. Brows therefore never drive down — they only ever go up.
 */
export type Mood =
  | 'calm' | 'keen' | 'impressed' | 'surprised' | 'astonished'
  | 'shocked' | 'whooping' | 'delighted' | 'dazed';

/**
 * How far the head is turned back toward the camera, radians.
 *
 * Zero would put the face flat to the camera, which on a body facing the wall
 * reads as a head mounted backwards. A little under a quarter turn keeps the
 * whole face visible while still showing some of the side and back of the
 * skull, so it reads as a climber looking round rather than as a mistake.
 */
const HEAD_TURN = -0.62;

/** How far round he snaps when something actually happens. */
const HEAD_TURN_ALERT = -0.24;

/** How hard the neck pulls the head back upright. Low, because it is Bernie. */
const LOLL_SPRING = 0.055;
/** How much of the swing survives each frame. High, so it keeps going. */
const LOLL_DAMPING = 0.93;
/** Furthest the head lolls, radians. */
const LOLL_LIMIT = 0.55;

function clamp(n: number, lo: number, hi: number): number {
  return n < lo ? lo : n > hi ? hi : n;
}

/**
 * A limb is drawn as long as it can reach: the reach is the limb, straight.
 * Anything nearer than that and the elbow or knee bends; nothing is ever
 * further, so a limb never stretches.
 */
const UPPER_ARM = SLING_LIMITS.ARM_MAX * 0.5;
const LOWER_ARM = SLING_LIMITS.ARM_MAX * 0.5;
const UPPER_LEG = SLING_LIMITS.LEG_MAX * 0.5;
const LOWER_LEG = SLING_LIMITS.LEG_MAX * 0.5;
/** Full length of a drawn limb, straight: the same as its reach. */
export const LIMB_LENGTH = { arm: UPPER_ARM + LOWER_ARM, leg: UPPER_LEG + LOWER_LEG } as const;

/**
 * Places the elbow or knee for a two-bone limb.
 *
 * There are always two valid solutions — the joint can pop out either side of
 * the line from shoulder to hand. Picking a fixed side looks fine when the limb
 * is extended and grotesque when it is folded up, so instead both are solved
 * and the one that looks like a body is chosen: elbows hang toward the floor,
 * knees splay away from the midline.
 */
export function twoBoneJoint(
  a: Vec2, b: Vec2, l1: number, l2: number, prefer: 'down' | 'out', midX: number,
): Vec2 {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const d = Math.max(Math.hypot(dx, dy), 1e-5);
  const reach = Math.min(d, (l1 + l2) * 0.999);
  // Distance along the a→b axis to the joint's projection.
  const t = (reach * reach + l1 * l1 - l2 * l2) / (2 * reach);
  const h = Math.sqrt(Math.max(l1 * l1 - t * t, 0));
  const ux = dx / d;
  const uy = dy / d;
  const baseX = a.x + ux * t;
  const baseY = a.y + uy * t;

  const one = { x: baseX - uy * h, y: baseY + ux * h };
  const two = { x: baseX + uy * h, y: baseY - ux * h };

  if (prefer === 'down') return one.y <= two.y ? one : two;
  return Math.abs(one.x - midX) >= Math.abs(two.x - midX) ? one : two;
}

const tmpB = new THREE.Vector3();
const tmpD = new THREE.Vector3();
const tmpN = new THREE.Vector3();
const tmpX = new THREE.Vector3();
const tmpQ = new THREE.Quaternion();
const tmpM = new THREE.Matrix4();

/** A limb segment that is re-aimed between two points each frame. */
class Bone {
  mesh: THREE.Mesh;
  /** The geometry runs along +y from its base, drawn at `length` metres. */
  constructor(g: THREE.BufferGeometry, mat: THREE.Material, private length: number) {
    this.mesh = new THREE.Mesh(g, mat);
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
  }
  /** From a to b on the wall, z out of it — through the warp, so a limb over a lip bends with it. */
  aim(warp: WallWarp, a: Vec2, b: Vec2, z: number): void {
    const A = warp.point(a.x, a.y, z, this.mesh.position);
    warp.point(b.x, b.y, z, tmpB);
    const dir = tmpD.subVectors(tmpB, A);
    const len = Math.max(dir.length(), 1e-4);
    dir.divideScalar(len);
    // Its length along the limb, and its face out of the wall, as it was flat.
    const out = tmpN.set(0, 0, 1).applyQuaternion(warp.frame((a.y + b.y) / 2, tmpQ));
    out.addScaledVector(dir, -out.dot(dir));
    if (out.lengthSq() < 1e-8) out.set(0, 0, 1);
    out.normalize();
    const side = tmpX.crossVectors(dir, out);
    this.mesh.quaternion.setFromRotationMatrix(tmpM.makeBasis(side, dir, out));
    this.mesh.scale.set(1, len / this.length, 1);
  }
}

export class Climber {
  readonly group = new THREE.Group();
  /** The wall's shape: every part of him is placed through it. */
  private warp = new WallWarp();
  /** Carries the head onto the wall; the head itself only turns and lolls inside it. */
  private headMount = new THREE.Group();

  private torso: THREE.Mesh;
  private neck: Bone;
  private head: THREE.Group;
  private brows: THREE.Mesh[] = [];
  /** Where the head is lolling, and how fast. Lags the body on purpose. */
  private loll = 0;
  private lollVel = 0;
  private lastHip: Vec2 | null = null;
  private mouth: THREE.Mesh;
  private smile: THREE.Mesh;
  private hips: THREE.Mesh;
  /** The chalk bag swings off the belt, a beat behind the hips. */
  private bag: THREE.Mesh;
  private swing = 0;
  private swingVel = 0;
  private bones: Record<LimbId, { upper: Bone; lower: Bone; end: THREE.Mesh; open?: THREE.Mesh }>;
  /** Everything he wears that catches a highlight, so the room can be hung on it. */
  private shiny: { mat: THREE.MeshStandardMaterial; amount: number }[] = [];
  private jacketMap: THREE.Texture | null;

  constructor() {
    // One material each for cloth, skin and leather; colour is in the vertices.
    const cloth = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86 });
    const skin = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.58 });
    const leather = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.34 });
    const lacquer = new THREE.MeshStandardMaterial({ color: BERNIE.shades, roughness: 0.1 });
    this.jacketMap = jacketTexture();
    const jacket = new THREE.MeshStandardMaterial({
      color: this.jacketMap ? '#ffffff' : BERNIE.jacket, map: this.jacketMap, roughness: 0.62, side: THREE.DoubleSide,
    });
    this.shiny.push(
      { mat: skin, amount: 0.35 }, { mat: leather, amount: 0.8 }, { mat: lacquer, amount: 1.0 },
      { mat: jacket, amount: 0.4 }, { mat: cloth, amount: 0.2 },
    );
    const solid = (g: THREE.BufferGeometry, m: THREE.Material) => {
      const mesh = new THREE.Mesh(g, m);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      return mesh;
    };

    this.torso = solid(jacketGeometry(), jacket);
    this.torso.add(solid(shirtTailGeometry(), cloth));
    this.group.add(this.torso);

    this.hips = solid(hipsGeometry(), cloth);
    this.bag = solid(chalkBagGeometry(), cloth);
    this.bag.position.set(0.045, -0.03, 0.188);
    this.hips.add(this.bag);
    this.group.add(this.hips);

    this.neck = new Bone(new THREE.CylinderGeometry(0.052, 0.06, 0.2, 12).translate(0, 0.1, 0), new THREE.MeshStandardMaterial({ color: BERNIE.skin, roughness: 0.58 }), 0.2);
    this.group.add(this.neck.mesh);

    // The head. The face is the readout, so the features are cartoon-sized:
    // small tidy ones read as nothing at all once it is forty pixels tall on
    // a phone; these are big enough to act with.
    this.head = new THREE.Group();
    this.head.add(solid(headGeometry(), skin), solid(hairGeometry(), cloth), solid(tashGeometry(), cloth));
    // Fully opaque, on purpose. You cannot see his eyes at all, which is the
    // point of the character, and why the brows and the mouth have to do
    // every bit of the expression on their own.
    this.head.add(solid(shadesGeometry(), lacquer));

    // Two mouths, because one shape cannot both gape and grin. The capsule is
    // every open-mouthed expression; the arc is every closed-mouthed smile.
    const ink = new THREE.MeshBasicMaterial({ color: '#2b1517' });
    const mouthGeo = new THREE.CapsuleGeometry(0.03, 0.028, 4, 12);
    mouthGeo.rotateZ(Math.PI / 2);
    this.mouth = new THREE.Mesh(mouthGeo, ink);
    this.mouth.position.set(0, -0.056, 0.092);
    // Teeth, along the top of the gape.
    const teeth = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.011, 0.008), new THREE.MeshBasicMaterial({ color: '#f4ecdc' }));
    teeth.position.set(0, 0.016, 0.027);
    this.mouth.add(teeth);
    this.head.add(this.mouth);

    // A half torus turned upside down, which is a smile.
    const smileGeo = new THREE.TorusGeometry(0.05, 0.0085, 6, 16, Math.PI);
    smileGeo.rotateZ(Math.PI);
    // Bent round the face, so a wide one does not leave it.
    const sp = smileGeo.getAttribute('position');
    for (let i = 0; i < sp.count; i++) sp.setZ(i, sp.getZ(i) - sp.getX(i) ** 2 * 7);
    this.smile = new THREE.Mesh(smileGeo, ink);
    this.smile.position.set(0, -0.038, 0.108);
    this.smile.visible = false;
    this.head.add(this.smile);

    // Two brows, so they can go up independently.
    for (const sx of [-1, 1]) {
      const brow = new THREE.Mesh(browGeometry(), cloth);
      brow.position.set(sx * 0.058, 0.078, 0.112);
      if (sx > 0) brow.scale.x = -1;
      this.brows.push(brow);
      this.head.add(brow);
    }

    // The climber faces the wall, so what the camera sees is his back. The head
    // is turned to look back over his shoulder, which is the only reason any of
    // the face is visible at all. A quarter turn reads as "looking round";
    // pointing it straight out would read as a head on backwards.
    this.head.rotation.y = HEAD_TURN;
    this.headMount.add(this.head);
    this.group.add(this.headMount);

    const mk = (limb: LimbId) => {
      const hand = isHand(limb);
      const left = limb === 'LH' || limb === 'LF';
      const upper = hand ? new Bone(sleeveGeometry(UPPER_ARM), cloth, UPPER_ARM) : new Bone(thighGeometry(UPPER_LEG), cloth, UPPER_LEG);
      const lower = hand ? new Bone(forearmGeometry(LOWER_ARM, left), skin, LOWER_ARM) : new Bone(shinGeometry(LOWER_LEG), cloth, LOWER_LEG);
      const end = hand ? solid(handGeometry(left ? -1 : 1, true), skin) : solid(shoeGeometry(left ? -1 : 1), leather);
      const open = hand ? solid(handGeometry(left ? -1 : 1, false), skin) : undefined;
      this.group.add(upper.mesh, lower.mesh, end);
      if (open) this.group.add(open);
      return { upper, lower, end, open };
    };
    this.bones = { LH: mk('LH'), RH: mk('RH'), LF: mk('LF'), RF: mk('RF') };
  }

  /** The room's light, for the things on him that shine. */
  setEnvironment(env: THREE.Texture | null): void {
    for (const s of this.shiny) { s.mat.envMap = env; s.mat.envMapIntensity = s.amount; s.mat.needsUpdate = true; }
  }

  setWarp(warp: WallWarp): void {
    this.warp = warp;
  }

  /**
   * Drives the whole rig from a pose plus wherever the four limbs are. Limbs
   * that are not on a hold get passed their dangling position by the caller,
   * so flails and swings come from one place rather than being faked here.
   * `holding` closes a hand on what it has; an empty one splays its fingers.
   */
  setPose(pose: Pose, limbs: Record<LimbId, Vec2>, mood: Mood = 'calm', holding?: Record<LimbId, boolean>): void {
    const { hip, shoulder, head } = pose;

    const warp = this.warp;
    const mid = { x: (hip.x + shoulder.x) / 2, y: (hip.y + shoulder.y) / 2 };
    placeOn(warp, this.torso, mid.x, mid.y, TORSO_Z, -pose.lean);
    placeOn(warp, this.hips, hip.x, hip.y, HIP_Z);
    placeOn(warp, this.headMount, head.x, head.y, HEAD_Z);

    // The head is along for the ride. It swings when the body moves, keeps
    // swinging after the body stops, and settles slowly — a neck that is not
    // being held. This is most of what makes him read as cargo rather than as
    // a climber.
    const dx = this.lastHip ? hip.x - this.lastHip.x : 0;
    const dy = this.lastHip ? hip.y - this.lastHip.y : 0;
    this.lastHip = { x: hip.x, y: hip.y };
    this.lollVel += -dx * 2.6 - Math.abs(dy) * 0.5 - this.loll * LOLL_SPRING;
    this.lollVel *= LOLL_DAMPING;
    this.loll = clamp(this.loll + this.lollVel, -LOLL_LIMIT, LOLL_LIMIT);
    this.head.rotation.z = -pose.lean * 0.7 + this.loll;
    this.swingVel = (this.swingVel - dx * 3.4 - this.swing * 0.09) * 0.94;
    this.swing = clamp(this.swing + this.swingVel, -0.7, 0.7);
    this.bag.rotation.z = this.swing;
    // He does breathe.
    const breath = 1 + Math.sin(performance.now() / 620) * 0.012;
    this.torso.scale.set(breath, 1, breath);
    this.neck.aim(warp, { x: shoulder.x, y: shoulder.y }, { x: head.x, y: head.y - 0.04 }, TORSO_Z);

    for (const limb of ['LH', 'RH', 'LF', 'RF'] as LimbId[]) {
      const rig = this.bones[limb];
      const anchor = anchorFor(limb, hip, shoulder);
      const hand = isHand(limb);
      const l1 = hand ? UPPER_ARM : UPPER_LEG;
      const l2 = hand ? LOWER_ARM : LOWER_LEG;
      // The sim keeps every limb inside its reach; this only stops a frame's
      // rounding from showing as a stretch.
      const raw = limbs[limb];
      const d = Math.hypot(raw.x - anchor.x, raw.y - anchor.y);
      const target = d > l1 + l2
        ? { x: anchor.x + ((raw.x - anchor.x) * (l1 + l2)) / d, y: anchor.y + ((raw.y - anchor.y) * (l1 + l2)) / d }
        : raw;
      const joint = twoBoneJoint(anchor, target, l1, l2, hand ? 'down' : 'out', hip.x);
      const z = hand ? ARM_Z : LEG_Z;
      rig.upper.aim(warp, anchor, joint, z);
      rig.lower.aim(warp, joint, target, z);
      const shut = !holding || holding[limb];
      const end = rig.open && !shut ? rig.open : rig.end;
      if (rig.open) { rig.open.visible = !shut; rig.end.visible = shut; }
      placeOn(warp, end, target.x, target.y, hand ? HAND_Z : FOOT_Z, Math.atan2(target.y - joint.y, target.x - joint.x));
    }

    this.setMood(mood);
  }

  /**
   * The whole emotional range, played broadly.
   *
   * This is the strain readout — there are no coloured lines on the wall
   * telling you a limb is loaded, because you read that off a climber's face,
   * not off a diagram. So the face has to carry it from across the room, on
   * brows and mouth alone. Subtle would be useless here.
   */
  private setMood(mood: Mood): void {
    type Face = {
      /**
       * Brow angle, radians. Never positive: a positive angle drives the inner
       * ends down into a scowl, and this character does not scowl.
       */
      brow: number;
      /**
       * Brow height. Higher is more amazed, but it has to stay between the top
       * of the lenses and the hairline — above that the brow disappears into
       * the hair and the face loses its only working half.
       */
      browY: number;
      /**
       * Difference between the two brows. One up and one down is worth more
       * than both together — it is the whole quizzical register, and with the
       * eyes behind opaque lenses it is most of what is left.
       */
      browSkew: number;
      /** True for a closed-mouth grin, false for an open mouth. */
      grin: boolean;
      /** Width and height multipliers for whichever mouth is showing. */
      mouth: [number, number];
      /** Mouth vertical offset, metres. */
      mouthY: number;
      /** Whole-head squash. */
      head: [number, number];
    };

    // Every bit of this is brows and mouth. There are no eyes to help — the
    // lenses are opaque — so the ranges are wider than they would otherwise be
    // and the asymmetry is doing real work.
    const F: Record<Mood, Face> = {
      calm:       { brow: 0,     browY: 0.072, browSkew: 0,     grin: true,  mouth: [1, 1],       mouthY: -0.038, head: [1, 1] },
      keen:       { brow: -0.12, browY: 0.079, browSkew: 0.012, grin: true,  mouth: [1.3, 1.2],   mouthY: -0.04,  head: [1, 1] },
      impressed:  { brow: -0.28, browY: 0.086, browSkew: 0.022, grin: true,  mouth: [1.4, 1.35],  mouthY: -0.042, head: [1.01, 1.01] },
      surprised:  { brow: -0.42, browY: 0.092, browSkew: 0.03,  grin: false, mouth: [1.25, 1.7],  mouthY: -0.064, head: [1.01, 1.03] },
      astonished: { brow: -0.56, browY: 0.098, browSkew: 0.036, grin: false, mouth: [1.5, 2.15],  mouthY: -0.072, head: [1.02, 1.05] },
      shocked:    { brow: -0.68, browY: 0.104, browSkew: 0.014, grin: false, mouth: [1.6, 2.05],  mouthY: -0.078, head: [0.99, 1.06] },
      whooping:   { brow: -0.62, browY: 0.101, browSkew: 0,     grin: false, mouth: [2.0, 2.25],  mouthY: -0.082, head: [1.03, 1.07] },
      delighted:  { brow: -0.2,  browY: 0.088, browSkew: 0.04,  grin: true,  mouth: [1.45, 1.4],  mouthY: -0.04, head: [1, 1] },
      dazed:      { brow: -0.04, browY: 0.076, browSkew: 0.05,  grin: true,  mouth: [1.35, 0.85], mouthY: -0.036, head: [1.04, 0.98] },
    };
    const f = F[mood];

    // Brows mirror. Negative angles lift the inner ends, which is the only
    // direction this face goes.
    this.brows.forEach((brow, i) => {
      const side = i === 0 ? -1 : 1;
      brow.rotation.z = side * f.brow;
      brow.position.y = f.browY + side * f.browSkew;
      brow.position.x = side * 0.058;
    });

    this.mouth.visible = !f.grin;
    this.smile.visible = f.grin;
    const active = f.grin ? this.smile : this.mouth;
    active.scale.set(f.mouth[0], f.mouth[1], 1);
    active.position.y = f.mouthY;

    this.head.scale.set(f.head[0], f.head[1], 1);

    const alert = mood === 'shocked' || mood === 'whooping' || mood === 'astonished';
    this.head.rotation.y = alert ? HEAD_TURN_ALERT : HEAD_TURN;
  }

  dispose(): void {
    this.group.traverse((o) => {
      if (o instanceof THREE.Mesh) {
        o.geometry.dispose();
        const m = o.material;
        if (Array.isArray(m)) m.forEach((x) => x.dispose());
        else m.dispose();
      }
    });
    this.jacketMap?.dispose();
  }
}
