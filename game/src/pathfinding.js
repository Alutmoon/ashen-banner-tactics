// Grid movement (Dijkstra over terrain costs), line of sight (Bresenham),
// and range queries. Pure functions: the Node playtest imports these directly.
import { COLS, ROWS, terrainAt, inBounds } from './config.js';

const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
export const key = (x, y) => x + ',' + y;

// All tiles `unit` can reach with `points` movement, with cheapest cost and
// a parent pointer for path reconstruction. Occupied tiles block movement
// (allies may be passed through, never stopped on; foes block entirely).
export function reachableTiles(map, units, unit, points) {
  const occ = new Map(units.filter((u) => u.hp > 0).map((u) => [key(u.x, u.y), u]));
  const cost = new Map([[key(unit.x, unit.y), 0]]);
  const parent = new Map();
  const open = [[0, unit.x, unit.y]];
  while (open.length) {
    open.sort((a, b) => a[0] - b[0]);
    const [c, x, y] = open.shift();
    if (c > cost.get(key(x, y))) continue;
    for (const [dx, dy] of DIRS) {
      const nx = x + dx, ny = y + dy;
      if (!inBounds(nx, ny)) continue;
      const t = terrainAt(map, nx, ny);
      if (t.blocks) continue;
      const other = occ.get(key(nx, ny));
      if (other && other.side !== unit.side) continue;
      const nc = c + t.move;
      if (nc > points) continue;
      if (nc < (cost.get(key(nx, ny)) ?? Infinity)) {
        cost.set(key(nx, ny), nc);
        parent.set(key(nx, ny), key(x, y));
        open.push([nc, nx, ny]);
      }
    }
  }
  // Cannot end on an occupied tile (other than own start).
  for (const k of [...cost.keys()]) {
    const o = occ.get(k);
    if (o && o !== unit) cost.delete(k);
  }
  return { cost, parent };
}

export function pathTo(reach, unit, tx, ty) {
  if (!reach.cost.has(key(tx, ty))) return null;
  const path = [];
  let k = key(tx, ty);
  while (k) {
    const [x, y] = k.split(',').map(Number);
    path.unshift({ x, y });
    if (x === unit.x && y === unit.y) break;
    k = reach.parent.get(k);
  }
  return path;
}

// Bresenham line; walls block sight. Endpoints never block their own shot.
export function hasLineOfSight(map, a, b) {
  let x = a.x, y = a.y;
  const dx = Math.abs(b.x - a.x), dy = Math.abs(b.y - a.y);
  const sx = a.x < b.x ? 1 : -1, sy = a.y < b.y ? 1 : -1;
  let err = dx - dy;
  for (let guard = 0; guard < 64; guard++) {
    if (x === b.x && y === b.y) return true;
    if (!(x === a.x && y === a.y) && terrainAt(map, x, y).sight) return false;
    const e2 = 2 * err;
    if (e2 > -dy) { err -= dy; x += sx; }
    if (e2 < dx) { err += dx; y += sy; }
  }
  return true;
}

// Tiles a unit could attack from its current position (range ring + LOS).
export function attackTiles(map, unit, maxR) {
  const out = [];
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const d = Math.abs(x - unit.x) + Math.abs(y - unit.y);
    if (d >= unit.minR && d <= maxR && hasLineOfSight(map, unit, { x, y })) out.push({ x, y });
  }
  return out;
}
