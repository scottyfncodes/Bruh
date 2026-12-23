import { expect, it } from 'vitest';
import type { Route } from '../game/types';
import { GRADES, gradeIndex, isHand } from '../game/types';
import { BOARD_SOURCES, ROUTES } from './routes';
import { solveRoute } from '../game/autoplay';
import { climb } from '../game/climbBot';
import { fitnessFor } from '../game/pump';

/**
 * The slow half of the route checks: a headless climber sends each route,
 * and par is held against a perfect-aim solve. Split across test files so
 * they run in parallel. The long routes at the top of the board are checked
 * against the setter that made them instead, in routes-board.test.ts.
 */
export const climbed = ROUTES.filter((r) => !BOARD_SOURCES.has(r.id));

export function climbChecks(route: Route): void {
  it('can be climbed, at a par a clean climb could actually hit', () => {
    // Par is measured against a perfect-aim solver, then given a little
    // room, so a good human climb lands near it rather than miles over.
    const sol = solveRoute(route, { beam: 40, depth: 48, follow: true });
    expect(sol.sent).toBe(true);
    expect(sol.moves.length).toBeGreaterThan(5);
    expect(route.par).toBeGreaterThanOrEqual(sol.moves.length);
    expect(route.par).toBeLessThanOrEqual(sol.moves.length + 5);
  });

  it('goes in the real physics, and goes the way it was set', () => {
    // Someone who has just sent the grade below, with a few routes behind them.
    const below = GRADES[Math.max(0, gradeIndex(route.grade) - 1)];
    const opts = { follow: true, fitness: fitnessFor(below, 10) };
    const x = (id: number) => route.holds.find((h) => h.id === id)!.pos.x;
    const width = (ids: number[]) => Math.max(...ids.map(x)) - Math.min(...ids.map(x));
    const line = width(route.holds.filter((h) => h.type !== 'foothold').map((h) => h.id));
    // One climber getting up it by the line is enough; the other may be the
    // wrong person for it. Going straight up past a traverse does not count.
    const goes = (['efficient', 'reckless'] as const).some((style) => {
      const r = climb(route, style, opts);
      const hands = r.sequence.filter((m) => m.limb !== 'body' && isHand(m.limb) && m.holdId !== null).map((m) => m.holdId!);
      return r.outcome === 'sent' && width([route.start.LH!, route.start.RH!, ...hands]) >= line * 0.6;
    });
    expect(goes).toBe(true);
  }, 60000);
}
