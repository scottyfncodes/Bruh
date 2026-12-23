import type { Grade, HoldType } from '../game/types';

/** Route colours, the way a gym tapes grades. */
export const GRADE_COLOR: Record<Grade, string> = {
  V0: '#5fd1a0',
  V1: '#57b6e8',
  V2: '#f2c249',
  V3: '#f08a3c',
  V4: '#e8564f',
  V5: '#c05ce0',
  V6: '#8f6ce8',
  V7: '#3f7de0',
  V8: '#20c7c7',
  V9: '#7ee06a',
  // Past V9 the tape runs out and the gym starts doubling up, which is why
  // these repeat hues at higher contrast rather than inventing new ones.
  V10: '#ffd75e',
  V11: '#ff9f43',
  V12: '#ff5e5e',
  V13: '#d96bff',
  V14: '#6b8cff',
  V15: '#2fe0c0',
  V16: '#f2f3f6',
  V17: '#b8862b',
};

/**
 * Bernie.
 *
 * A man in a loud shirt who is technically present. The look does the same job
 * the original brief wanted from the Weekend at Bernie's reference: a body
 * being puppeteered up a wall that it is not especially invested in. He is not
 * dead — he is just extremely relaxed about the whole thing.
 */
export const BERNIE = {
  /** The striped shirt under the jacket. */
  shirt: '#f2efe6',
  stripe: '#2b3f6b',
  /** The teal jacket over it. */
  jacket: '#2fa9a5',
  slacks: '#e9dfca',
  shades: '#0d0f14',
  hair: '#3a2a20',
  tash: '#2a1d17',
  skin: '#dba27a',
  shoe: '#9a5a30',
  shoeDark: '#6d3b1e',
  sole: '#1f1b1c',
  belt: '#4a2f1f',
  gold: '#e2b04a',
  chalkBag: '#d9503f',
} as const;

export const GYM = {
  mat: '#3a4a6c',
  matSeam: '#212a42',
  matEdge: '#c9503c',
  back: '#12151e',
  /** Off-route holds on the climbing wall: lighter and greyer than any tape. */
  decor: '#b3a995',
  /** The raised edge round the climbing wall. */
  trim: '#a87a48',
  /** Treadwall: brushed frame, the dark machine housings, and its colour. */
  steel: '#9aa3b4',
  machine: '#2f3546',
  treadAccent: '#9b8cff',
} as const;

/** Rough visual weight per hold type, used to size the meshes. */
export const HOLD_DEPTH: Record<HoldType, number> = {
  jug: 0.1,
  crimp: 0.05,
  sloper: 0.12,
  pinch: 0.09,
  pocket: 0.07,
  sidepull: 0.09,
  undercling: 0.1,
  gaston: 0.09,
  foothold: 0.06,
  volume: 0.22,
  smear: 0.01,
};
