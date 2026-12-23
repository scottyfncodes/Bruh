import type { Route } from './types';

/** Longest hop between two hand holds that counts as part of the line, metres. */
const LINE_HOP = 0.95;

/**
 * How far each hand hold is from the finish, going hold to hold: the line, as
 * a climber on the mat reads it. A traverse or a drop is progress here even
 * though it gains no height. Holds the line cannot be climbed from are left out.
 */
export function lineOf(route: Pick<Route, 'holds' | 'finish'>): Map<number, number> {
  const hands = route.holds.filter((h) => h.type !== 'foothold');
  const far = new Map<number, number>(route.finish.map((id) => [id, 0]));
  const open = new Set(hands.map((h) => h.id));
  for (;;) {
    const at = hands.filter((h) => open.has(h.id) && far.has(h.id)).sort((a, b) => far.get(a.id)! - far.get(b.id)!)[0];
    if (!at) return far;
    open.delete(at.id);
    for (const h of hands) {
      const hop = Math.hypot(h.pos.x - at.pos.x, h.pos.y - at.pos.y);
      const d = far.get(at.id)! + hop;
      if (hop <= LINE_HOP && d < (far.get(h.id) ?? Infinity)) far.set(h.id, d);
    }
  }
}
