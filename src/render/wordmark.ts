import * as THREE from 'three';

/**
 * The wordmark as outlines.
 *
 * BRUH is four letters fat enough to climb on, so the title wall bolts them up
 * as holds and Bernie wears them across his back. The outlines are Bagel Fat
 * One's (SIL OFL, see src/fonts), kept here as paths so neither needs the
 * font file to have arrived. Units are the font's: 1000 to the em, y up.
 */

export type Glyph = { char: string; advance: number; outer: string; holes: string[] };

export const CAP = 728;

export const BRUH: Glyph[] = [
  {
    char: 'B', advance: 644,
    outer: 'M248 1Q202 3 162 14Q123 25 93 52Q63 78 46 125Q30 172 30 245Q30 316 50 368Q69 420 96 451Q123 482 145 489L140 508H123Q77 508 50 538Q24 567 23 617Q22 667 50 698Q77 728 123 728H398Q506 728 554 676Q602 625 602 543Q602 477 572 433Q541 389 480 380V365Q546 362 588 320Q629 277 629 194Q629 104 577 52Q525 -1 406 0Z',
    holes: [
      'M221 450Q221 428 229 421Q237 414 259 414H351Q389 414 409 426Q429 437 429 471Q429 506 409 517Q389 528 351 528H259Q237 528 229 522Q221 516 221 493Z',
      'M221 249Q221 227 230 219Q238 211 261 211H364Q403 211 424 225Q445 239 445 275Q445 311 424 324Q403 338 364 338H261Q238 338 230 331Q221 324 221 302Z',
    ],
  },
  {
    char: 'R', advance: 643,
    outer: 'M519 0Q469 0 440 30Q411 61 409 110Q405 195 366 230Q328 266 264 266H244V106Q244 54 216 27Q188 0 142 0Q93 0 65 27Q37 54 37 106V247Q37 353 68 408Q100 463 149 487L144 506H128Q82 506 56 536Q29 565 27 616Q26 666 54 697Q82 728 128 728H383Q490 728 556 676Q622 624 622 510Q622 451 602 412Q582 372 551 351Q520 330 486 326V313Q548 298 588 247Q629 196 629 110Q629 55 600 28Q570 0 519 0Z',
    holes: ['M239 419Q239 397 247 390Q255 383 277 383H371Q413 383 432 402Q451 421 451 455Q451 490 432 509Q413 528 371 528H277Q255 528 247 522Q239 516 239 493Z'],
  },
  {
    char: 'U', advance: 664,
    outer: 'M336 -3Q276 -2 222 13Q167 28 124 62Q81 96 56 153Q32 210 32 294V633Q32 681 64 704Q95 728 137 728Q178 728 210 704Q242 681 242 633V341Q242 270 276 237Q309 204 362 207Q418 211 442 250Q467 289 456 354Q449 398 440 428Q432 458 424 482Q415 505 409 528Q403 552 400 584Q394 651 428 690Q461 728 516 728Q571 728 602 691Q633 654 633 579V294Q633 210 610 152Q586 95 544 60Q503 26 450 12Q396 -3 336 -3Z',
    holes: [],
  },
  {
    char: 'H', advance: 672,
    outer: 'M138 3Q92 3 62 31Q32 59 32 102V631Q32 675 61 704Q90 734 137 734Q187 734 215 704Q243 675 243 633V448H429V631Q429 675 458 704Q487 734 536 734Q585 734 613 704Q641 675 641 633V102Q641 59 612 31Q582 3 538 3Q490 3 460 31Q429 59 429 102V301H243V102Q243 59 214 31Q184 3 138 3Z',
    holes: [],
  },
];

/** The whole word's width, font units. */
export const WORD_WIDTH = BRUH.reduce((w, g) => w + g.advance, 0);

/** Walks one contour (M, L, H, V, Q, Z, absolute) onto a path. */
function trace<T extends THREE.Path>(d: string, path: T): T {
  let x = 0;
  let y = 0;
  for (const [, cmd, args] of d.matchAll(/([MLHVQZ])([^MLHVQZ]*)/g)) {
    const n = args.trim().split(/\s+/).map(Number);
    if (cmd === 'M') { [x, y] = n; path.moveTo(x, y); }
    else if (cmd === 'L') { [x, y] = n; path.lineTo(x, y); }
    else if (cmd === 'H') { [x] = n; path.lineTo(x, y); }
    else if (cmd === 'V') { [y] = n; path.lineTo(x, y); }
    else if (cmd === 'Q') { path.quadraticCurveTo(n[0], n[1], n[2], n[3]); [, , x, y] = n; }
  }
  return path;
}

export function glyphShape(g: Glyph): THREE.Shape {
  const s = trace(g.outer, new THREE.Shape());
  s.holes = g.holes.map((h) => trace(h, new THREE.Path()));
  return s;
}

/** Draws the word on a canvas, centred on (cx, cy), `width` wide. */
export function drawWordmark(ctx: CanvasRenderingContext2D, cx: number, cy: number, width: number): void {
  const k = width / WORD_WIDTH;
  ctx.save();
  ctx.translate(cx - width / 2, cy + (CAP * k) / 2);
  ctx.scale(k, -k);
  for (const g of BRUH) {
    ctx.fill(new Path2D([g.outer, ...g.holes].join('')), 'evenodd');
    ctx.translate(g.advance, 0);
  }
  ctx.restore();
}
