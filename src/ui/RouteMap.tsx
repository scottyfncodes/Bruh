import type { HoldType, Route } from '../game/types';
import { WALL } from '../content/wall';
import { angleAt, profileOf, routeTop } from '../game/profile';
import { GRADE_COLOR } from '../render/palette';

/** Each hold's outline, half width and half height: enough to tell a crimp from a jug. */
const SHAPE: Partial<Record<HoldType, [number, number]>> = {
  crimp: [0.15, 0.062], jug: [0.15, 0.115], sloper: [0.16, 0.11], pinch: [0.075, 0.15],
  sidepull: [0.075, 0.15], gaston: [0.075, 0.15], pocket: [0.11, 0.11], foothold: [0.055, 0.045],
};

/**
 * A route as it hangs on the wall: every hold in its tape colour, the start
 * outlined and the finish white. No line drawn between them: working out the
 * line is the game.
 */
export function RouteMap({ route, className, color }: { route: Route; className?: string; color?: string }) {
  // Framed on the holds, but never tighter than a body needs.
  const xs = route.holds.map((h) => h.pos.x);
  const mid = (Math.min(...xs) + Math.max(...xs)) / 2;
  const w = Math.max(1.7, Math.max(...xs) - Math.min(...xs) + 0.6);
  const top = routeTop(route);
  const h = top - WALL.minY;
  // Steep bands shaded darker, so a roof reads on the map before you are under it.
  const profile = profileOf(route);
  const bands: { y0: number; y1: number; shade: number }[] = [];
  for (let y = WALL.minY; y < top; y += 0.1) {
    const shade = Math.min(1, Math.sin(angleAt(profile, y + 0.05)) / Math.sin(Math.PI / 2.4));
    if (shade > 0.35) bands.push({ y0: y, y1: y + 0.1, shade });
  }
  const starts = new Set(Object.values(route.start));
  const accent = color ?? GRADE_COLOR[route.grade];
  // SVG y runs down; the wall's runs up.
  const sx = (x: number) => x - mid + w / 2;
  const sy = (y: number) => top - y;
  return (
    <svg
      className={className}
      viewBox={`0 0 ${w} ${h}`}
      role="img"
      aria-label={`Map of ${route.name}`}
    >
      {bands.map((b) => (
        // Wider than the wall, so a wide frame has no edges showing.
        <rect key={b.y0} x={-w} y={sy(b.y1)} width={w * 3} height={b.y1 - b.y0 + 0.004} fill="#4a3018" opacity={0.42 * b.shade} />
      ))}
      {route.holds.map((hold) => {
        const [rx, ry] = SHAPE[hold.type] ?? [0.11, 0.11];
        const start = starts.has(hold.id) && hold.type !== 'foothold';
        const look = {
          fill: hold.finish ? '#fff' : accent,
          stroke: '#23201b',
          strokeWidth: hold.finish || start ? 0.055 : 0.02,
        };
        const x = sx(hold.pos.x);
        const y = sy(hold.pos.y);
        // A shape lies across the way it is pulled: straight down is flat.
        const tilt = hold.type === 'crimp' || hold.type === 'jug' ? 270 - (hold.dir * 180) / Math.PI : 0;
        return hold.type === 'volume'
          ? <path key={hold.id} d={`M${x - 0.21} ${y + 0.13}L${x + 0.03} ${y - 0.2}L${x + 0.22} ${y + 0.12}Z`} strokeLinejoin="round" {...look} />
          : <ellipse key={hold.id} cx={x} cy={y} rx={rx} ry={ry} transform={`rotate(${tilt} ${x} ${y})`} {...look} />;
      })}
    </svg>
  );
}
