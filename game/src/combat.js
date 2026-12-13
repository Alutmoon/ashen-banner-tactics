// Combat forecast: every modifier is named, so the preview panel (and the
// battle log after a miss) can tell the player exactly why a shot landed
// or whiffed. Pure functions, imported by the Node playtest.
import { CLASSES, terrainAt } from './config.js';
import { clamp, manhattan } from './random.js';
import { hasLineOfSight } from './pathfinding.js';

let nextId = 1;
export function makeUnit(cls, name, side, x, y, mods = {}) {
  const c = CLASSES[cls];
  return {
    id: nextId++, cls, name, side, x, y,
    maxHp: c.hp + (mods.hp || 0), hp: c.hp + (mods.hp || 0),
    move: c.move + (mods.move || 0), minR: c.minR, maxR: c.maxR,
    dmg: c.dmg + (mods.dmg || 0), armor: c.armor + (mods.armor || 0),
    crit: c.crit + (mods.crit || 0),
    ap: 2, cd: 0, stunned: false, ignited: 0, smoke: false, guarding: false,
    acted: false, px: x, py: y, flash: 0, lunge: 0, face: side === 'hero' ? 1 : -1,
  };
}

export function effectiveMaxRange(map, unit) {
  // Ranger passive: high ground extends range.
  if (unit.cls === 'ranger' && terrainAt(map, unit.x, unit.y).elev > 0) return unit.maxR + 1;
  return unit.maxR;
}

export function canAttack(map, atk, def) {
  const d = manhattan(atk, def);
  return d >= atk.minR && d <= effectiveMaxRange(map, atk) && hasLineOfSight(map, atk, def);
}

// Flanking: an ally of the attacker stands on the opposite side of the
// defender (or any two allies adjacent to the defender on different sides).
export function isFlanked(units, atk, def) {
  const dx = Math.sign(def.x - atk.x), dy = Math.sign(def.y - atk.y);
  return units.some((u) => u.hp > 0 && u.side === atk.side && u !== atk &&
    manhattan(u, def) === 1 && (u.x === def.x + dx && u.y === def.y + dy ||
      (dx !== 0 && u.x === def.x + dx) || (dy !== 0 && u.y === def.y + dy)));
}

export function armorOf(units, unit) {
  let a = unit.armor + (unit.guarding ? 2 : 0);
  // Vanguard Bulwark passive.
  if (units.some((u) => u.hp > 0 && u.cls === 'vanguard' && u.side === unit.side && u !== unit && manhattan(u, unit) === 1)) a += 1;
  return a;
}

// opts: {pierce} ignores cover+armor and adds hit; {flat} fixed damage.
export function forecast(map, units, atk, def, opts = {}) {
  const reasons = [];
  let hit = 85;
  const atkT = terrainAt(map, atk.x, atk.y), defT = terrainAt(map, def.x, def.y);
  if (opts.pierce) { hit += 20; reasons.push(['Piercing Shot', +20]); }
  if (!opts.pierce && defT.cover) { hit -= defT.cover; reasons.push([defT.name + ' cover', -defT.cover]); }
  const elevDiff = atkT.elev - defT.elev;
  if (elevDiff > 0) { hit += 10; reasons.push(['High ground', +10]); }
  if (elevDiff < 0) { hit -= 10; reasons.push(['Shooting uphill', -10]); }
  const flank = manhattan(atk, def) === 1 && isFlanked(units, atk, def);
  if (flank) { hit += 15; reasons.push(['Flanking', +15]); }
  if (units.some((u) => u.hp > 0 && u.cls === 'cleric' && u.side === atk.side && manhattan(u, atk) === 1)) {
    hit += 10; reasons.push(['Dawn Blessing', +10]);
  }
  if (def.smoke) { hit -= 40; reasons.push(['Smoke Veil', -40]); }
  if (def.guarding) { hit -= 10; reasons.push(['Guarding', -10]); }
  const dist = manhattan(atk, def);
  if (dist >= 4) { hit -= 5 * (dist - 3); reasons.push(['Long range', -5 * (dist - 3)]); }
  hit = clamp(hit, 5, 100);

  let dmg = opts.flat ?? atk.dmg;
  if (atk.cls === 'warlord' && atk.hp <= atk.maxHp / 2) dmg += 3;
  if (flank && atk.cls === 'rogue') dmg += 5;
  const armor = opts.pierce ? 0 : armorOf(units, def);
  const dealt = Math.max(1, dmg - armor);
  const crit = flank && atk.cls === 'rogue' ? 100 : atk.crit;
  return { hit, dmg: dealt, crit, critDmg: Math.max(1, Math.round(dealt * 1.6)), flank, reasons, kills: dealt >= def.hp };
}

// Resolve one attack with the battle RNG. Returns an event for log/animation.
export function resolveAttack(map, units, atk, def, rng, opts = {}) {
  const f = forecast(map, units, atk, def, opts);
  const roll = rng.range(1, 100);
  const ev = { atk, def, forecast: f, roll, hit: roll <= f.hit, crit: false, dmg: 0, killed: false };
  if (ev.hit) {
    ev.crit = rng.range(1, 100) <= f.crit;
    ev.dmg = ev.crit ? f.critDmg : f.dmg;
    def.hp = Math.max(0, def.hp - ev.dmg);
    ev.killed = def.hp === 0;
    if (atk.cls === 'pyre' && !ev.killed) def.ignited = Math.max(def.ignited, 1);
  }
  return ev;
}

export function describeMiss(ev) {
  const worst = ev.forecast.reasons.filter((r) => r[1] < 0).sort((a, b) => a[1] - b[1])[0];
  return `rolled ${ev.roll} vs ${ev.forecast.hit}%` + (worst ? ` — ${worst[0]} ${worst[1]}` : '');
}
