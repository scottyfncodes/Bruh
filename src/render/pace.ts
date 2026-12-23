/**
 * Whether the device is keeping up.
 *
 * Fed the time of every frame, it says "too slow" once a whole second and a
 * half of them has averaged under about 27 a second, then starts counting
 * again. The bar is under 30 on purpose: a phone in low power mode is held to
 * 30, and that is a choice, not a struggle. Long gaps (a tab in the
 * background, a stalled load) are not slow frames and start the count over.
 */
const WINDOW_MS = 1500;
const SLOW_MS = 37;
const GAP_MS = 250;

export class Pace {
  private last = 0;
  private total = 0;
  private frames = 0;

  tooSlow(now: number): boolean {
    const dt = now - this.last;
    this.last = now;
    if (dt > GAP_MS) { this.total = this.frames = 0; return false; }
    this.total += dt;
    this.frames++;
    if (this.total < WINDOW_MS) return false;
    const slow = this.total / this.frames > SLOW_MS;
    this.total = this.frames = 0;
    return slow;
  }
}
