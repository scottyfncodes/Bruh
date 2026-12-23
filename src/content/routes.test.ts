import { describe, expect, it } from 'vitest';
import { BOARD_SOURCES, ROUTES } from './routes';
import { profileOf, steepestBetween } from '../game/profile';
import { GRADES, gradeIndex } from '../game/types';
import { SETTERS } from './setters';
import { assessmentOf } from './routeGrades';
import { initialState } from '../game/move';
import { WALL } from './wall';

// The slow checks, climbing every route, are in routes-climb-*.test.ts and
// routes-board.test.ts, so they run alongside each other instead of in a line.
describe('route data', () => {
  it('has unique ids', () => {
    const ids = ROUTES.map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  for (const route of ROUTES) {
    describe(`${route.grade} ${route.name}`, () => {
      it('has unique hold ids and a real setter', () => {
        const ids = route.holds.map((h) => h.id);
        expect(new Set(ids).size).toBe(ids.length);
        expect(SETTERS[route.setter]).toBeDefined();
      });

      it('starts every limb on a hold that exists', () => {
        for (const id of Object.values(route.start)) {
          expect(route.holds.some((h) => h.id === id)).toBe(true);
        }
        const s = initialState(route.holds, route.start);
        expect(s.contacts).toHaveLength(Object.keys(route.start).length);
        expect(s.pose.stability).toBeGreaterThan(0.4);
      });

      it('finishes on holds that exist and are near the top', () => {
        for (const id of route.finish) {
          const h = route.holds.find((x) => x.id === id);
          expect(h).toBeDefined();
          expect(h!.pos.y).toBeGreaterThan(3.4);
        }
      });

      it('keeps every hold inside the wall', () => {
        for (const h of route.holds) {
          expect(h.pos.x).toBeGreaterThanOrEqual(WALL.minX);
          expect(h.pos.x).toBeLessThanOrEqual(WALL.maxX);
          expect(h.pos.y).toBeGreaterThanOrEqual(WALL.minY);
          expect(h.pos.y).toBeLessThanOrEqual(WALL.maxY);
        }
      });
    });
  }

  it('has routes at every grade from V0 to V17', () => {
    for (const g of GRADES) expect(ROUTES.some((r) => r.grade === g)).toBe(true);
  });

  it('has V0s and V1s that climb like it, whatever the setter says', () => {
    for (const r of ROUTES.filter((x) => gradeIndex(x.grade) <= 1)) {
      expect(gradeIndex(assessmentOf(r.id)!.grade), r.id).toBeLessThanOrEqual(2);
    }
  });

  // The board was once twenty ladders: two columns of holds, straight up.
  describe('variety', () => {
    const set = ROUTES.filter((r) => !BOARD_SOURCES.has(r.id));
    const steepest = (r: typeof set[number]) => (steepestBetween(profileOf(r), 0.5, Math.max(...r.holds.map((h) => h.pos.y))) * 180) / Math.PI;

    it('every hand-set route goes somewhere sideways', () => {
      for (const r of set) {
        const xs = r.holds.filter((h) => h.type !== 'foothold').map((h) => h.pos.x);
        expect(Math.max(...xs) - Math.min(...xs), r.id).toBeGreaterThan(1.4);
      }
    });

    it('is mostly steep, with a roof or a steep wall at every grade from V1 up', () => {
      expect(set.filter((r) => steepest(r) >= 20).length).toBeGreaterThan(set.length * 0.7);
      expect(set.filter((r) => steepest(r) >= 45).length).toBeGreaterThan(set.length * 0.5);
      for (const g of new Set(set.map((r) => r.grade))) {
        if (g !== 'V0') expect(set.some((r) => r.grade === g && steepest(r) >= 45), g).toBe(true);
      }
    });
  });
});
