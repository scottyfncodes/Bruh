import type { Route } from '../game/types';
import { LAB_ROUTES } from './lab';
import { highballs } from './highball';
import { generatedRouteById } from './generator';
import {
  crimp, foot, gaston, jug, pinch, pocket, sidepull, sloper, undercling, volume,
  DOWN_RIGHT, OUT_LEFT,
} from './holdKit';

/**
 * The route book.
 *
 * Routes are plain data. Nothing in the sim knows any of these exist, and
 * adding a hundred more means adding a hundred more entries here — no game
 * code changes. Ids are stable because scores, projects and betas are stored
 * against them.
 */

const HAND_SET: Route[] = [
  {
    id: 'warmup',
    name: 'This Is A Warmup',
    grade: 'V0',
    setter: 'house',
    wall: 'main',
    tagline: 'It says warmup on the tag.',
    // A ladder that leans over and comes back.
    par: 16,
    start: { LH: 1, RH: 2, LF: 3, RF: 4 },
    finish: [20],
    holds: [
      jug(1, -0.8, 1.5), jug(2, -0.3, 1.5), foot(3, -0.82, 0.5), foot(4, -0.28, 0.5),
      foot(5, -0.52, 0.75), jug(6, -0.42, 1.95), foot(7, -0.04, 1.04), jug(8, 0.02, 2.1),
      foot(9, 0, 1.31), jug(10, 0.3, 2.48), foot(11, 0.67, 1.57), jug(12, 0.72, 2.62),
      foot(13, 0.45, 1.83), jug(14, 0.5, 3), foot(15, 0.46, 2.12), jug(16, 0.1, 3.2),
      foot(17, 0.09, 2.38), jug(18, 0.4, 3.52), foot(19, 0.37, 2.69),
      jug(20, 0.02, 3.82, { finish: true }),
    ],
  },
  {
    id: 'trust-feet',
    name: 'Trust Your Feet',
    grade: 'V0',
    setter: 'house',
    wall: 'main',
    tagline: 'The hands are a formality.',
    // A rising diagonal over a staircase of footholds. The pinches are single
    // and small, so the feet are the way across as well as the way up.
    par: 18,
    start: { LH: 1, RH: 2, LF: 3, RF: 4 },
    finish: [16],
    holds: [
      jug(1, -1.15, 1.5), jug(2, -0.6, 1.5), foot(3, -1.17, 0.5), foot(4, -0.58, 0.5),
      foot(5, -0.66, 0.76), pinch(6, -0.4, 1.98), foot(7, -0.09, 1.17), pinch(8, -0.1, 2.32),
      foot(9, -0.11, 1.52), pinch(10, 0.2, 2.68), foot(11, 0.47, 1.89), pinch(12, 0.42, 3.05),
      foot(13, 0.41, 2.24), pinch(14, 0.72, 3.4), foot(15, 1.02, 2.64),
      jug(16, 1, 3.84, { finish: true }),
    ],
  },
  {
    id: 'side-quest',
    name: 'Side Quest',
    grade: 'V0',
    setter: 'house',
    wall: 'main',
    tagline: 'The top is up. This goes along first.',
    // Two metres along a jug rail before it goes up at all.
    par: 24,
    start: { LH: 1, RH: 2, LF: 3, RF: 4 },
    finish: [24],
    holds: [
      jug(1, -1.35, 1.55), jug(2, -0.85, 1.6), foot(3, -1.37, 0.55), foot(4, -0.83, 0.6),
      foot(5, -0.49, 0.68), jug(6, -0.45, 1.72), foot(7, -0.08, 0.68), jug(8, -0.02, 1.6),
      foot(9, 0.35, 0.69), jug(10, 0.4, 1.74), foot(11, 0.77, 0.73), jug(12, 0.82, 1.68),
      foot(13, 1.17, 0.85), jug(14, 1.2, 1.98), foot(15, 1.18, 1.19), jug(16, 0.85, 2.35),
      foot(17, 1.17, 1.54), jug(18, 1.18, 2.68), foot(19, 0.68, 1.9), jug(20, 0.75, 2.98),
      foot(21, 1.06, 2.19), jug(22, 1.05, 3.35), foot(23, 0.71, 2.56),
      jug(24, 0.7, 3.72, { finish: true }),
    ],
  },
  {
    id: 'just-reach',
    name: 'Just Reach',
    grade: 'V1',
    setter: 'chad',
    wall: 'main',
    tagline: 'Chad is 6‑4.',
    // A lightning bolt: out left on big moves, then back right to the top. A
    // jug for each hand at every stop, so it is reachy but never makes you
    // cross your hands to follow it.
    par: 16,
    start: { LH: 1, RH: 2, LF: 3, RF: 4 },
    finish: [22],
    holds: [
      jug(1, 0.75, 1.55), jug(2, 1.25, 1.58), foot(3, 0.73, 0.55), foot(4, 1.27, 0.58),
      foot(5, 0.55, 0.95), foot(6, 0.15, 1.05), foot(7, 0.35, 1.4), foot(8, -0.25, 1.42),
      foot(9, -0.5, 1.75), foot(10, 0.1, 1.75), jug(11, 0.12, 1.98), jug(12, 0.6, 2.05),
      foot(13, -0.35, 2.15), foot(14, 0.25, 2.25), jug(15, -0.5, 2.4), jug(16, -0.02, 2.48),
      foot(17, 0.35, 2.7), jug(18, -0.72, 2.92), jug(19, -0.22, 3), jug(20, 0.32, 3.2),
      jug(21, 0.05, 3.42), jug(22, 0.55, 3.8, { finish: true }),
    ],
  },
  {
    id: 'accountant',
    name: 'The Accountant',
    grade: 'V1',
    setter: 'house',
    wall: 'main',
    tagline: 'Methodical. Joyless. Sends.',
    // Along, up, along, up. Filed in order.
    overhang: 3,
    par: 21,
    start: { LH: 1, RH: 2, LF: 3, RF: 4 },
    finish: [22],
    holds: [
      jug(1, -1.35, 1.5), jug(2, -0.9, 1.5), foot(3, -1.37, 0.5), foot(4, -0.88, 0.5),
      foot(5, -0.52, 0.56), crimp(6, -0.45, 1.56), foot(7, -0.08, 0.56), jug(8, -0.02, 1.5),
      foot(9, -0.12, 0.77), jug(10, 0.1, 1.98), foot(11, 0.22, 1.25), crimp(12, 0.02, 2.46),
      foot(13, 0.4, 1.55), jug(14, 0.45, 2.58), foot(15, 0.83, 1.58), crimp(16, 0.88, 2.52),
      foot(17, 1.2, 1.75), jug(18, 1.2, 2.92), foot(19, 1.26, 2.17), crimp(20, 1, 3.36),
      foot(21, 0.66, 2.58), jug(22, 0.65, 3.74, { finish: true }),
    ],
  },
  {
    id: 'mezzanine',
    name: 'Mezzanine',
    grade: 'V1',
    setter: 'house',
    wall: 'main',
    tagline: 'A small roof. Large holds. No excuses.',
    // The first roof on the board: one body length, all jugs, out to the left.
    profile: [{ y: 1.95, angle: 46 }, { y: 2.85, angle: 0 }],
    par: 16,
    start: { LH: 1, RH: 2, LF: 3, RF: 4 },
    finish: [18],
    holds: [
      jug(1, 0.35, 1.5), jug(2, 0.85, 1.5), foot(3, 0.33, 0.5), foot(4, 0.87, 0.5), foot(5, 0.54, 0.75),
      jug(6, 0.55, 1.95), foot(7, 0.51, 1.07), jug(8, 0.15, 2.15), foot(9, -0.18, 1.4),
      jug(10, -0.2, 2.45), foot(11, -0.25, 1.69), jug(12, -0.62, 2.6), foot(13, -0.67, 1.97),
      jug(14, -0.4, 3.02), foot(15, -0.46, 2.28), jug(16, -0.85, 3.22), foot(17, -0.86, 2.49),
      jug(18, -0.55, 3.72, { finish: true }),
    ],
  },
  {
    id: 'corporate-ladder',
    name: 'Corporate Ladder',
    grade: 'V2',
    setter: 'house',
    wall: 'main',
    tagline: 'Long moves between diminishing rewards.',
    // Every rung is a pair, and every pair is one step to the right.
    overhang: 22,
    par: 20,
    start: { LH: 1, RH: 2, LF: 3, RF: 4 },
    finish: [18],
    holds: [
      jug(1, -1.3, 1.5), jug(2, -0.85, 1.5), foot(3, -1.32, 0.5), foot(4, -0.83, 0.5),
      foot(5, -0.9, 0.84), jug(6, -0.62, 2), foot(7, -0.25, 1.12), jug(8, -0.2, 2.05),
      foot(9, -0.24, 1.38), pinch(10, 0.05, 2.52), foot(11, 0.41, 1.64), jug(12, 0.45, 2.58),
      foot(13, 0.39, 1.91), pocket(14, 0.65, 3.05), foot(15, 1.01, 2.18), pinch(16, 1.05, 3.12),
      foot(17, 0.82, 2.51), jug(18, 0.9, 3.72, { finish: true }),
    ],
  },
  {
    id: 'one-weird-foot',
    name: 'One Weird Foot',
    grade: 'V2',
    setter: 'melissa',
    wall: 'main',
    tagline: 'There is a foothold. You will not like where.',
    // A traverse left with one foothold for the middle of it, up where your knee
    // is, then a corner and back over your own start.
    overhang: 14,
    par: 26,
    start: { LH: 1, RH: 2, LF: 3, RF: 4 },
    finish: [22],
    holds: [
      jug(1, 0.8, 1.55), jug(2, 1.3, 1.58), foot(3, 0.78, 0.55), foot(4, 1.32, 0.58),
      foot(5, 0.68, 0.73), crimp(6, 0.38, 1.75), foot(7, -0.18, 1.12), jug(8, -0.05, 1.62),
      crimp(10, -0.48, 1.78), foot(11, -0.86, 0.9), jug(12, -0.92, 1.88),
      foot(13, -0.98, 1.21), sidepull(14, -0.72, 2.4), foot(15, -0.77, 1.62), jug(16, -1.15, 2.7),
      foot(17, -1.08, 2.02), crimp(18, -0.7, 3), foot(19, -0.31, 2.22), jug(20, -0.25, 3.3),
      foot(21, -0.56, 2.64), jug(22, -0.55, 3.84, { finish: true }),
    ],
  },
  {
    id: 'low-clearance',
    name: 'Low Clearance',
    grade: 'V2',
    setter: 'kevin',
    wall: 'main',
    tagline: 'Duck.',
    // Under a low roof and out across it to the right.
    profile: [{ y: 1.9, angle: 56 }, { y: 2.65, angle: 4 }],
    par: 19,
    start: { LH: 1, RH: 2, LF: 3, RF: 4 },
    finish: [20],
    holds: [
      jug(1, -1, 1.5), jug(2, -0.5, 1.5), foot(3, -1.02, 0.5), foot(4, -0.48, 0.5),
      foot(5, -0.77, 0.75), jug(6, -0.72, 1.96), foot(7, -0.34, 1.04), jug(8, -0.28, 2.08),
      foot(9, -0.25, 1.3), jug(10, 0.1, 2.36), foot(11, 0.46, 1.62), jug(12, 0.5, 2.52),
      foot(13, 0.49, 1.89), jug(14, 0.8, 2.88), foot(15, 0.77, 2.14), jug(16, 0.42, 3.14),
      foot(17, 0.48, 2.28), volume(18, 0.86, 3.36), foot(19, 0.84, 2.61),
      jug(20, 0.5, 3.8, { finish: true }),
    ],
  },
  {
    id: 'lower-back-pain',
    name: 'Lower Back Pain',
    grade: 'V3',
    setter: 'melissa',
    wall: 'main',
    tagline: 'Underclings. Get your hips up first.',
    // Along under the lip on underclings, then round it and back over the top.
    overhang: 10,
    profile: [{ y: 2.45, angle: 52 }, { y: 3.2, angle: 8 }],
    par: 17,
    start: { LH: 1, RH: 2, LF: 3, RF: 4 },
    finish: [22],
    holds: [
      jug(1, -1.2, 1.55), jug(2, -0.7, 1.55), foot(3, -1.22, 0.55), foot(4, -0.68, 0.55),
      foot(5, -0.96, 0.85), jug(6, -0.9, 2.05), foot(7, -0.52, 1.17), undercling(8, -0.45, 2.18),
      foot(9, -0.08, 1.19), jug(10, -0.02, 2.1), foot(11, 0.36, 1.21), undercling(12, 0.42, 2.22),
      foot(13, 0.8, 1.29), jug(14, 0.86, 2.25), foot(15, 0.96, 1.55), pinch(16, 0.74, 2.74),
      foot(17, 0.36, 2.02), jug(18, 0.3, 3), foot(19, 0.66, 2.35), jug(20, 0.7, 3.34),
      foot(21, 0.34, 2.64), jug(22, 0.3, 3.82, { finish: true }),
    ],
  },
  {
    id: 'definitely-not-beta',
    name: 'Definitely Not Beta',
    grade: 'V3',
    setter: 'kevin',
    wall: 'main',
    tagline: 'Kevin found the volumes again.',
    // An arc: up the left side, over, down a move, and up the right.
    overhang: 24,
    par: 19,
    start: { LH: 1, RH: 2, LF: 3, RF: 4 },
    finish: [22],
    holds: [
      jug(1, -1.2, 1.55), jug(2, -0.7, 1.55), foot(3, -1.22, 0.55), foot(4, -0.68, 0.55),
      foot(5, -1.01, 0.93), volume(6, -1, 2.1), foot(7, -0.61, 1.35), jug(8, -0.55, 2.4),
      foot(9, -0.81, 1.74), volume(10, -0.75, 2.88), foot(11, -0.34, 2.09), jug(12, -0.25, 3.1),
      foot(13, 0.15, 2.11), volume(14, 0.22, 2.92), foot(15, 0.61, 1.96), jug(16, 0.68, 2.8),
      foot(17, 1.05, 2.03), volume(18, 1.1, 3.05), foot(19, 1.08, 2.35), jug(20, 0.75, 3.45),
      foot(21, 1.06, 2.79), jug(22, 1.05, 3.92, { finish: true }),
    ],
  },
  {
    id: 'long-haul',
    name: 'The Long Haul',
    grade: 'V3',
    setter: 'house',
    wall: 'main',
    tagline: 'Six metres. Pace yourself, or do not, and find out.',
    // Right through a steep band, all the way back left along a slab, then steep
    // again to the top.
    profile: [{ y: 2.3, angle: 38 }, { y: 3.25, angle: 0 }, { y: 4.55, angle: 30 }],
    par: 37,
    start: { LH: 1, RH: 2, LF: 3, RF: 4 },
    finish: [36],
    holds: [
      jug(1, -1.1, 1.5), jug(2, -0.6, 1.5), foot(3, -1.12, 0.5), foot(4, -0.58, 0.5),
      foot(5, -0.86, 0.76), jug(6, -0.8, 1.98), foot(7, -0.39, 1.07), jug(8, -0.3, 2.12),
      foot(9, -0.23, 1.28), jug(10, 0.15, 2.4), foot(11, 0.54, 1.51), jug(12, 0.6, 2.58),
      foot(13, 0.65, 1.82), jug(14, 1.02, 2.84), foot(15, 1.09, 2.23), jug(16, 0.85, 3.34),
      foot(17, 0.8, 2.62), jug(18, 0.42, 3.62), foot(19, 0.37, 2.77), crimp(20, 0, 3.74),
      foot(21, -0.37, 2.83), jug(22, -0.42, 3.82), foot(23, -0.8, 2.9), jug(24, -0.86, 3.95),
      foot(25, -0.92, 3.21), jug(26, -0.66, 4.42), foot(27, -0.68, 3.57),
      sidepull(28, -1.02, 4.68, { dir: DOWN_RIGHT }), foot(29, -0.64, 3.85), jug(30, -0.58, 4.95),
      foot(31, -0.2, 4.16), jug(32, -0.15, 5.15), foot(33, -0.11, 4.38), jug(34, 0.25, 5.38),
      foot(35, 0.33, 4.77), jug(36, 0.1, 5.92, { finish: true }),
    ],
  },
  {
    id: 'full-send',
    name: 'Full Send',
    grade: 'V4',
    setter: 'dave',
    wall: 'main',
    tagline: 'Dave has one idea and it is this route.',
    // Few holds, far apart, straight across the steepest part of the wall.
    overhang: 26,
    profile: [{ y: 2, angle: 50 }, { y: 3.2, angle: 20 }],
    par: 20,
    start: { LH: 1, RH: 2, LF: 3, RF: 4 },
    finish: [16],
    holds: [
      jug(1, -1.25, 1.6), jug(2, -0.75, 1.55), foot(3, -1.27, 0.6), foot(4, -0.73, 0.55),
      foot(5, -0.94, 1.01), jug(6, -0.8, 2.25), foot(7, -0.3, 1.48), pinch(8, -0.12, 2.45),
      foot(9, 0.01, 1.82), jug(10, 0.45, 2.85), foot(11, 0.44, 2.27), sloper(12, 0.1, 3.35),
      foot(13, 0.27, 2.57), jug(14, 0.75, 3.45), foot(15, 0.73, 2.84),
      jug(16, 0.4, 4.05, { finish: true }),
    ],
  },
  {
    id: 'absolutely-not',
    name: 'Absolutely Not',
    grade: 'V4',
    setter: 'sadist',
    wall: 'main',
    tagline: 'Everything you need is on the wall.',
    // Left along the bottom of a steep wall, up the edge, and back right.
    overhang: 28,
    par: 23,
    start: { LH: 1, RH: 2, LF: 3, RF: 4 },
    finish: [22],
    holds: [
      crimp(1, 0.7, 1.55), jug(2, 1.2, 1.58), foot(3, 0.68, 0.55), foot(4, 1.22, 0.58),
      foot(5, 0.61, 0.89), crimp(6, 0.35, 1.98), foot(7, 0.28, 1.14),
      sidepull(8, -0.1, 2.08, { dir: DOWN_RIGHT }), foot(9, -0.48, 1.25), crimp(10, -0.55, 2.2),
      foot(11, -0.94, 1.37), jug(12, -1, 2.32), foot(13, -1.21, 1.69),
      sidepull(14, -1.1, 2.84, { dir: DOWN_RIGHT }), foot(15, -0.69, 2.04), crimp(16, -0.6, 3.02),
      foot(17, -0.36, 2.05), sloper(18, -0.12, 3.1), foot(19, 0.28, 2.26), crimp(20, 0.35, 3.2),
      foot(21, 0.06, 2.61), jug(22, 0.1, 3.8, { finish: true }),
    ],
  },
  {
    id: 'overhead-costs',
    name: 'Overhead Costs',
    grade: 'V4',
    setter: 'dave',
    wall: 'main',
    tagline: 'All jugs. All upside down.',
    // Over a metre of near-horizontal roof, climbed corner to corner.
    profile: [{ y: 1.75, angle: 42 }, { y: 2.2, angle: 76 }, { y: 3.45, angle: 10 }],
    par: 23,
    start: { LH: 1, RH: 2, LF: 3, RF: 4 },
    finish: [21],
    holds: [
      jug(1, 0.75, 1.5), jug(2, 1.25, 1.5), foot(3, 0.73, 0.5), foot(4, 1.27, 0.5), foot(5, 0.94, 0.77),
      jug(6, 0.95, 2), foot(7, 0.89, 1.16), jug(8, 0.5, 2.2), foot(9, 0.14, 1.5), jug(10, 0.1, 2.5),
      foot(11, 0.04, 1.73), jug(12, -0.35, 2.62), foot(13, -0.68, 2.01), jug(14, -0.7, 2.98),
      foot(15, -0.75, 2.3), jug(16, -1.12, 3.2), foot(17, -1.09, 2.6), jug(18, -0.75, 3.58),
      foot(19, -1.11, 2.9), jug(20, -1.15, 3.8), jug(21, -0.8, 4.2, { finish: true }),
    ],
  },
  {
    id: 'leftovers',
    name: 'Leftovers',
    grade: 'V5',
    setter: 'sadist',
    wall: 'main',
    tagline: 'Set with whatever was left in the bucket.',
    // Across the lip of the roof from one side of the wall to the other.
    overhang: 22,
    profile: [{ y: 2.2, angle: 62 }, { y: 3.2, angle: 18 }],
    par: 19,
    start: { LH: 1, RH: 2, LF: 3, RF: 4 },
    finish: [22],
    holds: [
      crimp(1, -1.3, 1.6), jug(2, -0.8, 1.56), foot(3, -1.32, 0.6), foot(4, -0.78, 0.56),
      foot(5, -1.07, 0.92), sidepull(6, -1.02, 2.1, { dir: DOWN_RIGHT }), foot(7, -0.63, 1.28),
      crimp(8, -0.55, 2.28), foot(9, -0.48, 1.48), jug(10, -0.1, 2.5), foot(11, 0.28, 1.64),
      pocket(12, 0.35, 2.58), foot(13, 0.73, 1.64), jug(14, 0.8, 2.52), foot(15, 1.14, 1.89),
      pinch(16, 1.16, 2.86), foot(17, 0.81, 2.22), jug(18, 0.78, 3.18), foot(19, 0.6, 2.42),
      crimp(20, 0.42, 3.5), foot(21, 0.45, 2.8), jug(22, 0.8, 3.94, { finish: true }),
    ],
  },
  {
    id: 'warmup-for-who',
    name: 'Warmup For Who?',
    grade: 'V5',
    setter: 'chad',
    wall: 'main',
    tagline: 'Chad put this next to the V0s.',
    // Steep the whole way, all of it going left.
    overhang: 36,
    par: 26,
    start: { LH: 1, RH: 2, LF: 3, RF: 4 },
    finish: [20],
    holds: [
      jug(1, 0.9, 1.6), jug(2, 1.38, 1.58), foot(3, 0.88, 0.6), foot(4, 1.4, 0.58), foot(5, 0.9, 0.98),
      jug(6, 0.75, 2.1), foot(7, 0.68, 1.31), crimp(8, 0.28, 2.25), foot(9, -0.09, 1.57),
      jug(10, -0.15, 2.62), foot(11, -0.55, 1.7), jug(12, -0.62, 2.5), foot(13, -1.01, 1.78),
      pinch(14, -1.08, 2.78), foot(15, -0.78, 2.17), jug(16, -0.8, 3.28), foot(17, -1.14, 2.55),
      crimp(18, -1.15, 3.55), foot(19, -0.76, 2.9), jug(20, -0.7, 3.98, { finish: true }),
    ],
  },
  {
    id: 'lateral-move',
    name: 'Lateral Move',
    grade: 'V5',
    setter: 'house',
    wall: 'main',
    tagline: 'Same level, different desk.',
    // The whole width of the wall at one height, then up the far edge.
    overhang: 20,
    par: 24,
    start: { LH: 1, RH: 2, LF: 3, RF: 4 },
    finish: [26],
    holds: [
      jug(1, -1.45, 1.55), crimp(2, -1, 1.6), foot(3, -1.47, 0.55), foot(4, -0.98, 0.6),
      foot(5, -0.63, 0.64), crimp(6, -0.58, 1.5), foot(7, -0.2, 0.67),
      sidepull(8, -0.15, 1.66, { dir: DOWN_RIGHT }), foot(9, 0.21, 0.69), sloper(10, 0.25, 1.54),
      foot(11, 0.61, 0.71), crimp(12, 0.65, 1.7), foot(13, 1.02, 0.75), sidepull(14, 1.08, 1.62),
      foot(15, 1.38, 0.92), crimp(16, 1.35, 2.05), foot(17, 0.99, 1.31),
      sidepull(18, 0.95, 2.4, { dir: DOWN_RIGHT }), foot(19, 1.28, 1.67), crimp(20, 1.3, 2.76),
      foot(21, 0.94, 2), sloper(22, 0.9, 3.06), foot(23, 0.54, 2.28), crimp(24, 0.5, 3.32),
      foot(25, 0.52, 2.63), jug(26, 0.85, 3.76, { finish: true }),
    ],
  },
  {
    id: 'hr-meeting',
    name: 'Mandatory HR Meeting',
    grade: 'V6',
    setter: 'sadist',
    wall: 'main',
    tagline: 'Attendance is not optional. Neither is the heel hook.',
    // Out left under the roof and pulled over the lip on an undercling.
    overhang: 24,
    profile: [{ y: 1.9, angle: 12 }, { y: 2.45, angle: 64 }, { y: 3.35, angle: 22 }],
    par: 18,
    start: { LH: 1, RH: 2, LF: 3, RF: 4 },
    finish: [22],
    holds: [
      crimp(1, 0.5, 1.62, { hard: 1.08 }), jug(2, 1, 1.58), foot(3, 0.48, 0.62), foot(4, 1.02, 0.58),
      foot(5, 0.89, 0.94), crimp(6, 1.1, 2.1, { hard: 1.08 }), foot(7, 1.01, 1.26),
      sidepull(8, 0.6, 2.22, { hard: 1.08 }), foot(9, 0.21, 1.41), jug(10, 0.15, 2.45),
      foot(11, -0.23, 1.56), gaston(12, -0.3, 2.55, { dir: OUT_LEFT, hard: 1.08 }),
      foot(13, -0.67, 1.71), crimp(14, -0.72, 2.75, { hard: 1.08 }), foot(15, -0.72, 2.09),
      undercling(16, -1.05, 3.05, { hard: 1.08 }), foot(17, -0.99, 2.41), jug(18, -0.62, 3.38),
      foot(19, -0.96, 2.73), sidepull(20, -0.98, 3.68, { dir: DOWN_RIGHT, hard: 1.08 }),
      foot(21, -0.58, 2.96), jug(22, -0.5, 4.05, { finish: true }),
    ],
  },
  {
    id: 'the-cave',
    name: 'Into The Cave',
    grade: 'V6',
    setter: 'dave',
    wall: 'main',
    tagline: 'In under it, out along it, and stand up on the far side. Or jump.',
    // Vertical, a steep wall, a proper roof out to the right, a slab over the lip
    // to recover on that goes all the way back left, then steep to the finish.
    profile: [{ y: 1.9, angle: 36 }, { y: 2.7, angle: 72 }, { y: 3.65, angle: 4 }, { y: 4.85, angle: 32 }],
    par: 32,
    start: { LH: 1, RH: 2, LF: 3, RF: 4 },
    finish: [38],
    holds: [
      jug(1, -1.1, 1.5), jug(2, -0.6, 1.5), foot(3, -1.12, 0.5), foot(4, -0.58, 0.5),
      foot(5, -0.89, 0.76), jug(6, -0.85, 1.98), foot(7, -0.46, 1.07), jug(8, -0.4, 2.12),
      foot(9, -0.37, 1.36), pinch(10, -0.02, 2.42, { hard: 1.08 }), foot(11, 0.36, 1.62),
      jug(12, 0.42, 2.55), foot(13, 0.45, 1.84), jug(14, 0.8, 2.86), foot(15, 1.12, 2.16),
      jug(16, 1.12, 3.14), foot(17, 0.76, 2.49), jug(18, 0.72, 3.42), foot(19, 1.03, 2.83),
      jug(20, 1.02, 3.82), foot(21, 0.64, 3.14), jug(22, 0.58, 4.08), foot(23, 0.2, 3.26),
      jug(24, 0.15, 4.02), foot(25, -0.23, 3.23), jug(26, -0.28, 4.12), foot(27, -0.66, 3.25),
      jug(28, -0.72, 4.24), foot(29, -0.76, 3.51), jug(30, -0.48, 4.72), foot(31, -0.53, 3.87),
      crimp(32, -0.9, 4.96, { hard: 1.08 }), foot(33, -0.52, 4.14),
      sidepull(34, -0.45, 5.24, { hard: 1.08 }), foot(35, -0.08, 4.49), jug(36, -0.02, 5.5),
      foot(37, -0.05, 4.88), jug(38, -0.4, 6, { finish: true }),
    ],
  },
  {
    id: 'exit-interview',
    name: 'Exit Interview',
    grade: 'V7',
    setter: 'melissa',
    wall: 'main',
    tagline: 'Every hold works. From exactly one position.',
    // Up into the roof, down a move to get across it, and out the far side.
    overhang: 22,
    profile: [{ y: 2.1, angle: 62 }, { y: 3.15, angle: 20 }],
    par: 22,
    start: { LH: 1, RH: 2, LF: 3, RF: 4 },
    finish: [24],
    holds: [
      crimp(1, 0.75, 1.6, { hard: 1.1 }), jug(2, 1.25, 1.58), foot(3, 0.73, 0.6), foot(4, 1.27, 0.58),
      foot(5, 0.94, 0.94), sidepull(6, 0.95, 2.12, { dir: DOWN_RIGHT, hard: 1.1 }), foot(7, 0.89, 1.31),
      crimp(8, 0.5, 2.32, { hard: 1.1 }), foot(9, 0.12, 1.58), sloper(10, 0.06, 2.56, { hard: 1.1 }),
      foot(11, -0.3, 1.55), jug(12, -0.35, 2.36), foot(13, -0.73, 1.4),
      pocket(14, -0.8, 2.26, { hard: 1.1 }), foot(15, -0.81, 1.6), jug(16, -1.15, 2.62),
      foot(17, -1.13, 1.97), undercling(18, -0.78, 2.92, { hard: 1.1 }), foot(19, -1.07, 2.32),
      pocket(20, -1.05, 3.32, { hard: 1.1 }), foot(21, -0.66, 2.62),
      crimp(22, -0.6, 3.56, { hard: 1.1 }), foot(23, -0.49, 2.93),
      jug(24, -0.95, 4.02, { finish: true }),
    ],
  },
  {
    id: 'glass-ceiling',
    name: 'Glass Ceiling',
    grade: 'V7',
    setter: 'chad',
    wall: 'main',
    tagline: 'You can see the top from here.',
    // Out along the roof, back a move in the middle of it, and out again.
    profile: [{ y: 1.7, angle: 50 }, { y: 2.1, angle: 80 }, { y: 3.75, angle: 14 }],
    par: 17,
    start: { LH: 1, RH: 2, LF: 3, RF: 4 },
    finish: [24],
    holds: [
      jug(1, -1.1, 1.5), jug(2, -0.6, 1.52), foot(3, -1.12, 0.5), foot(4, -0.58, 0.52),
      foot(5, -0.89, 0.78), pinch(6, -0.85, 2, { hard: 1.1 }), foot(7, -0.45, 1.15),
      pocket(8, -0.38, 2.15, { hard: 1.1 }), foot(9, -0.33, 1.46), jug(10, 0.05, 2.42),
      foot(11, 0.04, 1.83), sloper(12, -0.3, 2.8, { hard: 1.1 }), foot(13, 0.11, 2.12),
      pinch(14, 0.2, 3, { hard: 1.1 }), foot(15, 0.59, 2.16), jug(16, 0.65, 2.88), foot(17, 1.01, 2.25),
      crimp(18, 1.05, 3.18, { hard: 1.1 }), foot(19, 1.03, 2.57), jug(20, 0.7, 3.52),
      foot(21, 1.06, 2.9), crimp(22, 1.1, 3.85, { hard: 1.1 }), foot(23, 0.71, 3.22),
      jug(24, 0.65, 4.2, { finish: true }),
    ],
  },
  {
    id: 'wide-load',
    name: 'Wide Load',
    grade: 'V8',
    setter: 'kevin',
    wall: 'main',
    tagline: 'Kevin set it across the whole wall. On purpose.',
    // The whole wall left, round the end, and the whole wall back above it.
    overhang: 26,
    profile: [{ y: 2.35, angle: 52 }, { y: 3.2, angle: 26 }],
    par: 35,
    start: { LH: 1, RH: 2, LF: 3, RF: 4 },
    finish: [30],
    holds: [
      crimp(1, 0.9, 1.6, { hard: 1.12 }), jug(2, 1.38, 1.56), foot(3, 0.88, 0.6), foot(4, 1.4, 0.56),
      foot(5, 1.04, 0.92), volume(6, 1.02, 2.06), foot(7, 0.95, 1.2),
      crimp(8, 0.56, 2.12, { hard: 1.12 }), foot(9, 0.17, 1.19), pocket(10, 0.1, 2.05, { hard: 1.12 }),
      foot(11, -0.29, 1.22), jug(12, -0.36, 2.18), foot(13, -0.75, 1.26),
      crimp(14, -0.82, 2.12, { hard: 1.12 }), foot(15, -1.2, 1.37), jug(16, -1.26, 2.4),
      foot(17, -1.31, 1.82), jug(18, -1.05, 2.92), foot(19, -0.64, 2.23), volume(20, -0.55, 3.18),
      foot(21, -0.46, 2.4), pinch(22, -0.05, 3.26, { hard: 1.12 }), foot(23, 0.34, 2.52),
      sloper(24, 0.4, 3.42, { hard: 1.12 }), foot(25, 0.48, 2.67), jug(26, 0.88, 3.56),
      foot(27, 0.9, 2.9), pocket(28, 0.6, 4.02, { hard: 1.12 }), foot(29, 0.65, 3.34),
      jug(30, 1.02, 4.45, { finish: true }),
    ],
  },
  {
    id: 'ceiling',
    name: 'Mind The Ceiling',
    grade: 'V8',
    setter: 'sadist',
    wall: 'main',
    tagline: 'Two metres of roof. Your feet will be decorative.',
    // Across the roof one way, deeper into it, and across it the other.
    profile: [{ y: 1.8, angle: 40 }, { y: 2.3, angle: 82 }, { y: 4.1, angle: 12 }, { y: 4.9, angle: 35 }],
    par: 26,
    start: { LH: 1, RH: 2, LF: 3, RF: 4 },
    finish: [36],
    holds: [
      jug(1, 0.55, 1.52), crimp(2, 1.05, 1.54, { hard: 1.12 }), foot(3, 0.53, 0.52),
      foot(4, 1.07, 0.54), foot(5, 0.72, 0.8), pinch(6, 0.72, 2.02, { hard: 1.12 }),
      foot(7, 0.63, 1.11), jug(8, 0.22, 2.15), foot(9, -0.16, 1.43),
      pocket(10, -0.22, 2.42, { hard: 1.12 }), foot(11, -0.29, 1.62), jug(12, -0.68, 2.52),
      foot(13, -1.05, 1.84), jug(14, -1.1, 2.78), foot(15, -0.84, 2.25),
      pinch(16, -0.9, 3.28, { hard: 1.12 }), foot(17, -0.5, 2.62), jug(18, -0.42, 3.52),
      foot(19, -0.02, 2.79), pocket(20, 0.05, 3.62, { hard: 1.12 }), foot(21, 0.44, 2.92),
      jug(22, 0.5, 3.78), foot(23, 0.87, 3.11), pinch(24, 0.92, 4, { hard: 1.12 }),
      foot(25, 0.87, 3.43), jug(26, 1.15, 4.42), foot(27, 1.07, 3.65), jug(28, 0.68, 4.75),
      foot(29, 0.28, 3.86), jug(30, 0.2, 4.85), foot(31, 0.47, 4.15),
      crimp(32, 0.42, 5.3, { hard: 1.12 }), foot(33, 0.04, 4.54),
      sidepull(34, -0.02, 5.52, { dir: DOWN_RIGHT, hard: 1.12 }), foot(35, -0.07, 4.88),
      jug(36, 0.2, 5.98, { finish: true }),
    ],
  },
  {
    id: 'read-it-again',
    name: 'Read It Again',
    grade: 'V9',
    setter: 'melissa',
    wall: 'main',
    tagline: 'Two obvious sequences. Both of them are wrong.',
    // Right under the roof, round its end, and back left over it. The two holds
    // at the left edge look like a way straight up. They are not.
    overhang: 34,
    profile: [{ y: 2, angle: 66 }, { y: 3, angle: 30 }],
    par: 34,
    start: { LH: 1, RH: 2, LF: 3, RF: 4 },
    finish: [26],
    holds: [
      crimp(1, -0.7, 1.62, { hard: 1.14 }), jug(2, -0.2, 1.58), foot(3, -0.72, 0.62),
      foot(4, -0.18, 0.58), foot(5, -0.15, 0.88), crimp(6, 0.22, 1.92, { hard: 1.14 }),
      foot(7, 0.6, 1.12), pocket(8, 0.66, 2.05, { hard: 1.14 }), foot(9, 0.72, 1.33),
      jug(10, 1.1, 2.35), foot(11, 1.15, 1.79), pinch(12, 0.88, 2.82, { hard: 1.14 }),
      foot(13, 0.88, 2.21), jug(14, 1.2, 3.2), foot(15, 0.81, 2.5),
      crimp(16, 0.74, 3.42, { hard: 1.14 }), foot(17, 0.35, 2.63),
      sloper(18, 0.28, 3.5, { hard: 1.14 }), foot(19, -0.12, 2.65), jug(20, -0.2, 3.42),
      foot(21, -0.59, 2.64), crimp(22, -0.66, 3.55, { hard: 1.14 }), foot(23, -0.38, 2.9),
      pocket(24, -0.42, 4.02, { hard: 1.14 }), foot(25, -0.81, 3.3),
      jug(26, -0.88, 4.35, { finish: true }), crimp(27, -0.95, 2.3, { hard: 1.34 }),
      pocket(28, -1.25, 2.6, { hard: 1.34 }),
    ],
  },
  {
    id: 'downward-trend',
    name: 'Downward Trend',
    grade: 'V9',
    setter: 'dave',
    wall: 'main',
    tagline: 'Up, then down, then up again. Mostly down.',
    // Up the left edge, down across the roof, and up the right edge.
    overhang: 20,
    profile: [{ y: 2.3, angle: 60 }, { y: 3.35, angle: 26 }],
    par: 24,
    start: { LH: 1, RH: 2, LF: 3, RF: 4 },
    finish: [28],
    holds: [
      crimp(1, -1.35, 1.62, { hard: 1.14 }), jug(2, -0.85, 1.6), foot(3, -1.37, 0.62),
      foot(4, -0.83, 0.6), foot(5, -1.14, 0.96), crimp(6, -1.1, 2.15, { hard: 1.14 }),
      foot(7, -1.02, 1.47), sidepull(8, -1.25, 2.62, { dir: DOWN_RIGHT, hard: 1.14 }),
      foot(9, -1.18, 1.94), jug(10, -0.8, 2.9), foot(11, -0.41, 1.95),
      sloper(12, -0.35, 2.75, { hard: 1.14 }), foot(13, -0.33, 1.67),
      crimp(14, 0, 2.42, { hard: 1.14 }), foot(15, 0.36, 1.39), pocket(16, 0.4, 2.18, { hard: 1.14 }),
      foot(17, 0.46, 1.2), jug(18, 0.85, 2.05), foot(19, 1.21, 1.32),
      crimp(20, 1.25, 2.42, { hard: 1.14 }), foot(21, 0.92, 1.78),
      sloper(22, 0.92, 2.82, { hard: 1.14 }), foot(23, 1.24, 2.19),
      sidepull(24, 1.25, 3.18, { dir: DOWN_RIGHT, hard: 1.14 }), foot(25, 0.86, 2.53),
      crimp(26, 0.8, 3.5, { hard: 1.14 }), foot(27, 1.14, 2.86), jug(28, 1.15, 4, { finish: true }),
    ],
  },
  {
    id: 'grip-it',
    name: 'Grip It And Regret It',
    grade: 'V10',
    setter: 'sadist',
    wall: 'main',
    tagline: 'There is one rest. You will not find it in time.',
    // Right along the underside of the roof, then back left over the lip.
    overhang: 30,
    profile: [{ y: 1.9, angle: 20 }, { y: 2.45, angle: 68 }, { y: 3.35, angle: 28 }],
    par: 31,
    start: { LH: 1, RH: 2, LF: 3, RF: 4 },
    finish: [28],
    holds: [
      crimp(1, -1.25, 1.62, { hard: 1.16 }), jug(2, -0.75, 1.6), foot(3, -1.27, 0.62),
      foot(4, -0.73, 0.6), foot(5, -1.04, 0.97), pocket(6, -1.02, 2.1, { hard: 1.16 }),
      foot(7, -0.64, 1.31), crimp(8, -0.58, 2.28, { hard: 1.16 }), foot(9, -0.2, 1.47),
      sloper(10, -0.14, 2.46, { hard: 1.16 }), foot(11, 0.25, 1.6), jug(12, 0.32, 2.56),
      foot(13, 0.7, 1.61), pocket(14, 0.76, 2.48, { hard: 1.16 }), foot(15, 1.13, 1.68),
      jug(16, 1.18, 2.7), foot(17, 0.94, 2.13), pinch(18, 1.02, 3.14, { hard: 1.16 }),
      foot(19, 0.96, 2.5), crimp(20, 0.58, 3.44, { hard: 1.16 }), foot(21, 0.19, 2.72),
      jug(22, 0.12, 3.58), foot(23, -0.26, 2.85), pocket(24, -0.32, 3.72, { hard: 1.16 }),
      foot(25, -0.35, 3.05), crimp(26, -0.06, 4.16, { hard: 1.16 }), foot(27, -0.11, 3.44),
      jug(28, -0.48, 4.5, { finish: true }),
    ],
  },
  {
    id: 'hanging-indent',
    name: 'Hanging Indent',
    grade: 'V10',
    setter: 'sadist',
    wall: 'main',
    tagline: 'Two roofs. One of them is the easy one.',
    // Left under the first roof, one good hold between them, right through the
    // second.
    overhang: 18,
    profile: [{ y: 1.8, angle: 48 }, { y: 2.5, angle: 12 }, { y: 3.1, angle: 70 }, { y: 4.15, angle: 16 }],
    par: 28,
    start: { LH: 1, RH: 2, LF: 3, RF: 4 },
    finish: [32],
    holds: [
      crimp(1, 0.85, 1.6, { hard: 1.16 }), jug(2, 1.35, 1.58), foot(3, 0.83, 0.6), foot(4, 1.37, 0.58),
      foot(5, 1.07, 0.91), pocket(6, 1.1, 2.08, { hard: 1.16 }), foot(7, 1.03, 1.27),
      pinch(8, 0.65, 2.24, { hard: 1.16 }), foot(9, 0.27, 1.45), jug(10, 0.2, 2.36),
      foot(11, -0.18, 1.6), crimp(12, -0.25, 2.5, { hard: 1.16 }), foot(13, -0.64, 1.74),
      pocket(14, -0.7, 2.64, { hard: 1.16 }), foot(15, -0.74, 1.93), jug(16, -1.1, 2.92),
      foot(17, -1.07, 2.15), pocket(18, -0.72, 3.26, { hard: 1.16 }), foot(19, -0.66, 2.4),
      jug(20, -0.28, 3.42), foot(21, 0.09, 2.68), pinch(22, 0.15, 3.62, { hard: 1.16 }),
      foot(23, 0.51, 2.94), crimp(24, 0.55, 3.84, { hard: 1.16 }), foot(25, 0.6, 3.15),
      jug(26, 0.98, 4.05), foot(27, 1, 3.48), jug(28, 0.7, 4.5), foot(29, 0.98, 3.79),
      sidepull(30, 0.95, 4.92, { hard: 1.16 }), foot(31, 0.56, 4.16),
      jug(32, 0.5, 5.25, { finish: true }),
    ],
  },
];

type BoardSet = { id: string; from: string; name: string; setter: string };

/**
 * The top of the board, V11 to V17. Nobody hand-sets a route seven metres
 * up the cave hold by hold; these were set by the route setter, climbed
 * by the same headless climber, and pinned here by their generator ids, so
 * they rebuild exactly from the id and never need climbing again at load.
 * Unlike the setter's corner, they are board routes: they count toward your
 * grade.
 */
const BOARD_SET: BoardSet[] = [
  { id: 'hostile-takeover', from: 'gen-elite-qwvgis-0-32', name: 'Hostile Takeover', setter: 'dave' },
  { id: 'quarterly-review', from: 'gen-elite-7xp5m7-0-50', name: 'Quarterly Review', setter: 'kevin' },
  { id: 'scope-creep', from: 'gen-elite-aci4j9-0-31', name: 'Scope Creep', setter: 'melissa' },
  { id: 'golden-handcuffs', from: 'gen-elite-1jd3het-0-42', name: 'Golden Handcuffs', setter: 'chad' },
  { id: 'synergy', from: 'gen-elite-1abtb2r-0-33', name: 'Synergy', setter: 'kevin' },
  { id: 'restructuring', from: 'gen-elite-1pvazaw-0-46', name: 'Restructuring', setter: 'sadist' },
  { id: 'out-of-office', from: 'gen-mythic-32ps9i-0-42', name: 'Out Of Office', setter: 'dave' },
  { id: 'the-long-game', from: 'gen-mythic-1a1tpds-0-50', name: 'The Long Game', setter: 'melissa' },
  { id: 'reply-all', from: 'gen-mythic-1qfa6ou-0-50', name: 'Reply All', setter: 'kevin' },
  { id: 'business-class', from: 'gen-mythic-7xp5m7-0-78', name: 'Business Class', setter: 'chad' },
  { id: 'hard-pivot', from: 'gen-mythic-1it4a0v-0-56', name: 'Hard Pivot', setter: 'dave' },
  { id: 'burnout', from: 'gen-mythic-9ijbgc-0-57', name: 'Burnout', setter: 'sadist' },
  { id: 'unpaid-overtime', from: 'gen-mythic-2m3zwu-0-38', name: 'Unpaid Overtime', setter: 'melissa' },
  { id: 'bruh', from: 'gen-mythic-v6ci05-0-93', name: 'Bruh', setter: 'sadist' },
];

/** Where each board route came from, for the tests that check it still goes. */
export const BOARD_SOURCES: ReadonlyMap<string, string> = new Map(BOARD_SET.map((b) => [b.id, b.from]));

function boardRoute(b: BoardSet): Route {
  const gen = generatedRouteById(b.from);
  if (!gen) throw new Error(`board route ${b.id} has a bad generator id`);
  // A plain board route from here on: no blueprint, so a send counts.
  const { blueprint: _blueprint, seed: _seed, ...rest } = gen;
  void _blueprint; void _seed;
  return { ...rest, id: b.id, name: b.name, setter: b.setter };
}

export const ROUTES: Route[] = [...HAND_SET, ...BOARD_SET.map(boardRoute)];

export const ROUTES_BY_ID: Map<string, Route> = new Map(ROUTES.map((r) => [r.id, r]));

export function routeById(id: string): Route | undefined {
  return ROUTES_BY_ID.get(id) ?? LAB_ROUTES.find((r) => r.id === id) ?? highballs().find((r) => r.id === id) ?? generatedRouteById(id);
}
