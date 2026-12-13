// Enemy AI: scores every reachable tile + target pair by expected damage,
// kill value, cover and exposure, then picks the best plan. Ranged units
// keep their distance, hounds hunt the wounded, cultists look for clusters.
import { terrainAt } from './config.js';
import { manhattan } from './random.js';
import { reachableTiles, pathTo, key } from './pathfinding.js';
import { forecast, canAttack } from './combat.js';

// Returns {path, target|null, abilityTile|null} for one enemy activation
// (move + one attack), or a pure move toward the nearest hero.
export function planEnemyTurn(map, units, foe) {
  const heroes = units.filter((u) => u.side === 'hero' && u.hp > 0);
  if (!heroes.length) return { path: [{ x: foe.x, y: foe.y }], target: null };
  const movePts = foe.move + (foe.cls === 'warlord' && foe.hp <= foe.maxHp / 2 ? 1 : 0);
  const reach = reachableTiles(map, units, foe, movePts);
  let best = null;

  const consider = (score, x, y, target, abilityTile) => {
    if (!best || score > best.score) best = { score, x, y, target, abilityTile };
  };

  for (const k of reach.cost.keys()) {
    const [x, y] = k.split(',').map(Number);
    const ghost = { ...foe, x, y };
    const tile = terrainAt(map, x, y);
    // Standing in cover / on high ground is worth a little; ending adjacent
    // to several heroes is dangerous for fragile units.
    let base = tile.cover * 0.06 + tile.elev * 1.2;
    const adjacentHeroes = heroes.filter((h) => manhattan(h, ghost) === 1).length;
    if (foe.maxR > 1) base -= adjacentHeroes * 3;
    if (foe.hp <= foe.maxHp * 0.35) base += tile.cover * 0.08;

    for (const hero of heroes) {
      if (!canAttack(map, ghost, hero)) continue;
      const f = forecast(map, units, ghost, hero);
      let score = base + (f.hit / 100) * f.dmg * 2 + (f.crit / 100) * 3;
      if (f.kills) score += 30 + hero.maxHp * 0.2;
      score += (1 - hero.hp / hero.maxHp) * (foe.cls === 'hound' ? 14 : 6); // finish the wounded
      if (hero.cls === 'cleric' || hero.cls === 'pyre') score += 2.5; // priority targets
      consider(score, x, y, hero, null);
    }
    // Cultist / warlord area ability: value clusters of heroes.
    if (foe.cd === 0 && (foe.cls === 'cultist')) {
      for (const hero of heroes) {
        if (manhattan(ghost, hero) > 3 || manhattan(ghost, hero) < 1) continue;
        const caught = heroes.filter((h) => Math.abs(h.x - hero.x) <= 1 && Math.abs(h.y - hero.y) <= 1);
        const alliesCaught = units.filter((u) => u.side === 'foe' && u.hp > 0 && Math.abs(u.x - hero.x) <= 1 && Math.abs(u.y - hero.y) <= 1);
        if (caught.length >= 2 && alliesCaught.length === 0) {
          consider(base + caught.length * 11, x, y, null, { x: hero.x, y: hero.y });
        }
      }
    }
  }
  if (best) {
    return { path: pathTo(reach, foe, best.x, best.y), target: best.target, abilityTile: best.abilityTile };
  }
  // No attack in reach: advance toward the nearest hero, preferring cover.
  let bestTile = { x: foe.x, y: foe.y }, bestScore = -Infinity;
  for (const k of reach.cost.keys()) {
    const [x, y] = k.split(',').map(Number);
    const d = Math.min(...heroes.map((h) => manhattan(h, { x, y })));
    const score = -d * 4 + terrainAt(map, x, y).cover * 0.05 - reach.cost.get(k) * 0.1;
    if (score > bestScore) { bestScore = score; bestTile = { x, y }; }
  }
  return { path: pathTo(reach, foe, bestTile.x, bestTile.y), target: null, abilityTile: null };
}

export { key };
