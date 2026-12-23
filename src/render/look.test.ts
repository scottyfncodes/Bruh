import { describe, expect, it } from 'vitest';
import type { HoldType } from '../game/types';
import { HOLD_VARIANTS, holdGeometry } from './holdGeometry';
import { Pace } from './pace';
import { BRUH, glyphShape } from './wordmark';

const TYPES: HoldType[] = ['jug', 'crimp', 'sloper', 'pinch', 'pocket', 'sidepull', 'gaston', 'undercling', 'foothold', 'smear', 'volume'];

describe('hold castings', () => {
  // The sim's catch circle is the unit radius the shapes are drawn to: one
  // that spills out of it promises a hold where there is only wall.
  it.each(TYPES)('%s stays about inside its contact circle and off the wall', (type) => {
    for (let v = 0; v < HOLD_VARIANTS; v++) {
      for (const far of [false, true]) {
        const g = holdGeometry(type, v, far);
        const p = g.getAttribute('position');
        for (let i = 0; i < p.count; i++) {
          const at = [p.getX(i), p.getY(i), p.getZ(i)];
          expect(at.every(Number.isFinite)).toBe(true);
          expect(Math.hypot(at[0], at[1])).toBeLessThan(type === 'volume' ? 1.35 : 1.2);
          expect(at[2]).toBeGreaterThan(-0.05);
        }
        // The resin shader reads this off every vertex.
        expect(g.getAttribute('surf').count).toBe(p.count);
      }
    }
  });

  it('gives a hold the same casting every time, and is lighter from afar', () => {
    expect(holdGeometry('jug', 4)).toBe(holdGeometry('jug', 1));
    expect(holdGeometry('jug', -1)).toBe(holdGeometry('jug', 2));
    expect(holdGeometry('jug', 0, true).getAttribute('position').count)
      .toBeLessThan(holdGeometry('jug').getAttribute('position').count / 5);
  });
});

describe('pace', () => {
  const run = (pace: Pace, ms: number, frames: number, from = 1000) => {
    let slow = 0;
    for (let i = 0; i < frames; i++) if (pace.tooSlow(from + i * ms)) slow++;
    return slow;
  };
  it('leaves 60 and low power 30 alone, and catches a struggling phone', () => {
    expect(run(new Pace(), 16.7, 400)).toBe(0);
    expect(run(new Pace(), 33.4, 400)).toBe(0);
    expect(run(new Pace(), 60, 100)).toBeGreaterThan(0);
  });
  it('does not mistake a hidden tab for a slow one', () => {
    const pace = new Pace();
    run(pace, 16.7, 60);
    expect(pace.tooSlow(60_000)).toBe(false);
    expect(run(pace, 16.7, 60, 60_016)).toBe(0);
  });
});

it('spells the name of the game', () => {
  expect(BRUH).toHaveLength(4);
  for (const g of BRUH) expect(glyphShape(g)).toBeTruthy();
});
