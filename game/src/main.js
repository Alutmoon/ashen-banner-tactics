// Ashen Banner — game state, turn flow, input, animation and campaign.
// Rules live in combat.js / pathfinding.js / ai.js; drawing in render.js.
import { COLS, ROWS, TILE, BOARD_X, BOARD_Y, CLASSES, HEROES, UPGRADES, terrainAt, inBounds } from './config.js';
import { MAPS } from './maps.js';
import { makeRng, clamp, manhattan } from './random.js';
import { reachableTiles, pathTo, attackTiles, key } from './pathfinding.js';
import { makeUnit, forecast, resolveAttack, canAttack, describeMiss } from './combat.js';
import { planEnemyTurn } from './ai.js';
import { draw } from './render.js';
import { initAudio, toggleMute, sfx } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 20261213);

const G = {
  screen: 'title', map: MAPS[0], mapIndex: 0, units: [], selected: null,
  hover: null, hoverBtn: null, buttons: [], mode: 'move', reach: null,
  targetTiles: [], aoeTiles: null, hoverPath: null, attackable: [],
  forecast: null, forecastTarget: null, lockedTarget: null,
  log: [], turn: 1, totalTurns: 0, phase: 'player', busy: false,
  particles: [], floaters: [], projectiles: [], banner: null, shake: 0,
  score: 0, kills: 0, mapsWon: 0, grade: '', hint: '', upgradeChoices: [],
  mods: { hp: 0, dmg: 0, move: 0, armor: 0, crit: 0, cd: 0 },
  heroState: null, rng: makeRng(seed), gen: 0, frozen: false, time: 0,
};
const sleep = (ms) => new Promise((r) => setTimeout(r, G.frozen ? 0 : ms));
const heroes = () => G.units.filter((u) => u.side === 'hero' && u.hp > 0);
const foes = () => G.units.filter((u) => u.side === 'foe' && u.hp > 0);
const unitAt = (x, y) => G.units.find((u) => u.hp > 0 && u.x === x && u.y === y);
const tileCenter = (x, y) => [BOARD_X + x * TILE + TILE / 2, BOARD_Y + y * TILE + TILE / 2];

function log(s) { G.log.push(s); if (G.log.length > 40) G.log.shift(); }
function banner(text, sub = '', color = '#f3e9d2', dur = 1700) {
  G.banner = { text, sub, color, dur, until: G.time + dur };
}
function floater(x, y, text, color, size = 20) {
  const [px, py] = tileCenter(x, y);
  G.floaters.push({ x: px, y: py - 26, text, color, size, life: 1300 });
}
function burst(x, y, color, n = 16, speed = 130) {
  const [px, py] = tileCenter(x, y);
  for (let i = 0; i < n; i++) {
    const a = G.rng() * Math.PI * 2, v = speed * (0.3 + G.rng() * 0.9);
    G.particles.push({ x: px, y: py - 8, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60,
      r: 2 + G.rng() * 3.4, color, life: 550 + G.rng() * 450, maxLife: 1000 });
  }
}

// ---------- campaign / map setup ----------
function startCampaign() {
  G.gen++;
  G.mods = { hp: 0, dmg: 0, move: 0, armor: 0, crit: 0, cd: 0 };
  G.score = 0; G.kills = 0; G.mapsWon = 0; G.totalTurns = 0; G.heroState = null;
  G.rng = makeRng(seed);
  loadMap(0);
}
function loadMap(index) {
  G.mapIndex = index; G.map = MAPS[index]; G.turn = 1; G.phase = 'player';
  G.units = []; G.log = []; G.particles = []; G.floaters = []; G.projectiles = [];
  HEROES.forEach((h, i) => {
    const [x, y] = G.map.heroes[i];
    const u = makeUnit(h.cls, h.name, 'hero', x, y, G.mods);
    if (G.heroState && G.heroState[i]) {
      const prev = G.heroState[i];
      u.hp = prev.hp <= 0 ? Math.ceil(u.maxHp * 0.4) : Math.min(u.maxHp, prev.hp + Math.ceil(u.maxHp * 0.5));
      if (prev.hp <= 0) log(`${h.name} rises, scarred but standing (${u.hp} HP).`);
    }
    G.units.push(u);
  });
  for (const [cls, x, y] of G.map.foes) G.units.push(makeUnit(cls, CLASSES[cls].name, 'foe', x, y));
  G.screen = 'battle';
  log(`⚑ ${G.map.name} — ${G.map.objective}`);
  log('Click a hero, then a blue tile to move. Red-ringed foes can be attacked.');
  banner(G.map.name, G.map.objective, '#e8b34b', 2100);
  selectUnit(heroes()[0]);
  updateHint();
}
function saveHeroes() {
  G.heroState = HEROES.map((h) => {
    const u = G.units.find((x) => x.side === 'hero' && x.name === h.name);
    return { hp: u ? u.hp : 0 };
  });
}

// ---------- selection & modes ----------
function selectUnit(u) {
  G.selected = u; G.lockedTarget = null; G.forecast = null; G.forecastTarget = null;
  setMode(u && u.side === 'hero' && u.ap > 0 ? 'move' : null);
  if (u) sfx.select();
  updateHint();
}
function setMode(mode) {
  G.mode = mode; G.aoeTiles = null; G.hoverPath = null;
  const u = G.selected;
  G.reach = null; G.targetTiles = []; G.attackable = [];
  if (!u || u.side !== 'hero' || G.phase !== 'player') return;
  if (mode === 'move' && u.ap > 0) {
    G.reach = reachableTiles(G.map, G.units, u, u.move);
    G.attackable = foes().filter((f) => canAttack(G.map, u, f));
  } else if (mode === 'attack') {
    G.targetTiles = attackTiles(G.map, u, u.maxR + (u.cls === 'ranger' ? 1 : 0));
  } else if (mode === 'ability') {
    const ab = CLASSES[u.cls].ability;
    const r = ab ? ab.range : 0;
    G.targetTiles = [];
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      const d = Math.abs(x - u.x) + Math.abs(y - u.y);
      if (d <= r && (ab.id === 'heal' || d >= 1)) G.targetTiles.push({ x, y });
    }
  }
  updateHint();
}
function updateHint() {
  const u = G.selected;
  if (G.phase !== 'player') { G.hint = 'The enemy moves… watch their ranges and cover.'; return; }
  if (!u) { G.hint = 'Click a hero to command them. Each hero has 2 AP: move, attack, ability, guard — in any order.'; return; }
  if (u.side === 'foe') { G.hint = `${u.name}: ${CLASSES[u.cls].passive || 'Study its range before you step in.'} Click a hero to command.`; return; }
  if (u.ap <= 0) { G.hint = `${u.name} is spent this turn. Tab selects the next hero; Space ends the turn.`; return; }
  if (G.mode === 'attack') G.hint = `Click a foe in the red tiles to see the forecast, click again to strike.`;
  else if (G.mode === 'ability') G.hint = abilityHint(u);
  else G.hint = `${u.name} has ${u.ap} AP. Blue tiles = move (number = terrain cost). Click a red-ringed foe to attack, or press A / Q / G.`;
}
function abilityHint(u) {
  const ab = CLASSES[u.cls].ability;
  if (!ab) return '';
  if (ab.id === 'fireball') return 'Fireball: hover to preview the 3×3 blast (friendly fire!), click to unleash.';
  if (ab.id === 'heal') return 'Mend: click a wounded ally within 3 tiles.';
  if (ab.id === 'smoke') return 'Smoke Veil: click Finn himself to vanish (+40 evasion).';
  return `${ab.name}: click a foe in range to see the forecast, click again to strike.`;
}

// ---------- actions ----------
async function animatePath(unit, path) {
  if (!path || path.length < 2) return;
  sfx.move();
  for (let i = 1; i < path.length; i++) {
    const from = path[i - 1], to = path[i];
    unit.face = to.x > from.x ? 1 : to.x < from.x ? -1 : unit.face;
    const steps = G.frozen ? 1 : 7;
    for (let s = 1; s <= steps; s++) {
      unit.px = from.x + (to.x - from.x) * (s / steps);
      unit.py = from.y + (to.y - from.y) * (s / steps);
      await sleep(26);
    }
    unit.x = to.x; unit.y = to.y; unit.px = to.x; unit.py = to.y;
  }
}
async function projectile(from, to, color, r = 4) {
  const [x1, y1] = tileCenter(from.x, from.y), [x2, y2] = tileCenter(to.x, to.y);
  const p = { x: x1, y: y1 - 18, vx: 0, vy: 0, color, r };
  G.projectiles.push(p);
  const steps = G.frozen ? 1 : 11;
  for (let s = 1; s <= steps; s++) {
    const t = s / steps;
    p.x = x1 + (x2 - x1) * t;
    p.y = (y1 - 18) + (y2 - 18 - (y1 - 18)) * t - Math.sin(t * Math.PI) * 34;
    p.vx = (x2 - x1) * 3; p.vy = (y2 - y1) * 3;
    await sleep(24);
  }
  G.projectiles = G.projectiles.filter((q) => q !== p);
}
function applyDeath(unit, by) {
  burst(unit.x, unit.y, unit.side === 'hero' ? '#e8b34b' : '#ff7a45', 26, 170);
  floater(unit.x, unit.y, unit.side === 'hero' ? `${unit.name} FALLS!` : 'SLAIN', unit.side === 'hero' ? '#ff8a6a' : '#ffd23e', 21);
  log(unit.side === 'hero' ? `✝ ${unit.name} has fallen!` : `☠ ${unit.name} is slain${by ? ' by ' + by.name : ''}.`);
  sfx.death();
  if (unit.side === 'foe') { G.kills++; G.score += unit.cls === 'warlord' ? 500 : unit.cls === 'brute' ? 180 : 100; }
}

async function performAttack(atk, def, opts = {}) {
  atk.face = def.x >= atk.x ? 1 : -1;
  const ranged = manhattan(atk, def) > 1;
  if (ranged) { sfx.bow(); await projectile(atk, def, atk.cls === 'pyre' || atk.cls === 'cultist' ? '#ff7a45' : '#ffe9b8'); }
  else { atk.lunge = 0.01; sfx.sword(); await sleep(240); atk.lunge = 0; }
  const ev = resolveAttack(G.map, G.units, atk, def, G.rng, opts);
  if (ev.hit) {
    def.flash = 1; G.shake = ev.crit ? 9 : 5;
    burst(def.x, def.y, ev.crit ? '#ffd23e' : '#ff5a3c', ev.crit ? 24 : 15);
    floater(def.x, def.y, ev.crit ? `CRIT ${ev.dmg}!` : `-${ev.dmg}`, ev.crit ? '#ffd23e' : '#fff', ev.crit ? 26 : 21);
    log(`${atk.name} hits ${def.name} for ${ev.dmg}${ev.crit ? ' (CRITICAL)' : ''}${ev.forecast.flank ? ' — flanking!' : ''} [${ev.roll} ≤ ${ev.forecast.hit}%]`);
    if (atk.side === 'hero') G.score += ev.dmg * 2;
    ev.crit ? sfx.crit() : sfx.hit();
    if (opts.stun && !ev.killed) { def.stunned = true; floater(def.x, def.y, 'STUNNED', '#ffe27a', 17); log(`✶ ${def.name} is stunned and loses its next turn!`); sfx.stun(); }
    if (atk.cls === 'pyre' && !ev.killed) log(`♨ ${def.name} is ignited (3 dmg next turn).`);
    if (ev.killed) applyDeath(def, atk);
  } else {
    floater(def.x, def.y, 'MISS', '#a8d8ff', 20);
    log(`${atk.name} misses ${def.name} (${describeMiss(ev)}).`);
    sfx.miss();
  }
  await sleep(330);
  return ev;
}

async function performFireball(caster, tx, ty) {
  sfx.fire();
  await projectile(caster, { x: tx, y: ty }, '#ff7a45', 7);
  G.shake = 11;
  burst(tx, ty, '#ff7a45', 42, 230); burst(tx, ty, '#ffd23e', 26, 160);
  const caught = G.units.filter((u) => u.hp > 0 && Math.abs(u.x - tx) <= 1 && Math.abs(u.y - ty) <= 1);
  log(`☄ ${caster.name}'s fireball engulfs ${caught.length} unit${caught.length === 1 ? '' : 's'}!`);
  for (const u of caught) {
    const dmg = Math.max(1, 7 - (u.armor || 0));
    u.hp = Math.max(0, u.hp - dmg); u.flash = 1; u.ignited = Math.max(u.ignited, 1);
    floater(u.x, u.y, `-${dmg}`, '#ffb03a', 20);
    if (u.hp === 0) applyDeath(u, caster);
  }
  await sleep(420);
}

async function performHeal(cleric, target) {
  sfx.heal();
  const healed = Math.min(12, target.maxHp - target.hp);
  target.hp += healed;
  burst(target.x, target.y, '#7fe08f', 20, 90);
  floater(target.x, target.y, `+${healed} HP`, '#7fe08f', 21);
  log(`✚ ${cleric.name} mends ${target.name} for ${healed} HP.`);
  await sleep(360);
}

function checkBattleEnd() {
  if (G.screen !== 'battle') return true;
  if (!foes().length) {
    G.mapsWon++; G.score += 300 + heroes().length * 50 - G.turn * 10;
    saveHeroes();
    if (G.mapIndex >= MAPS.length - 1) {
      G.screen = 'victory';
      G.grade = G.score >= 2600 ? 'S — Legend of the Vale' : G.score >= 2000 ? 'A — Banner Champion'
        : G.score >= 1500 ? 'B — Vale Warden' : 'C — Ash Survivor';
      sfx.victory();
    } else {
      const pool = [...UPGRADES];
      G.upgradeChoices = [];
      for (let i = 0; i < 3; i++) G.upgradeChoices.push(pool.splice(G.rng.int(pool.length), 1)[0]);
      G.screen = 'upgrade';
      sfx.victory();
    }
    return true;
  }
  if (!heroes().length) { G.screen = 'defeat'; sfx.defeat(); return true; }
  return false;
}

function afterHeroAction() {
  G.lockedTarget = null; G.forecast = null; G.forecastTarget = null;
  if (checkBattleEnd()) return;
  const u = G.selected;
  if (u && u.hp > 0 && u.ap > 0) setMode('move');
  else {
    const next = heroes().find((h) => h.ap > 0);
    if (next) selectUnit(next); else { G.selected = u; setMode(null); }
  }
  updateHint();
}

async function heroMove(u, tx, ty) {
  const path = pathTo(G.reach, u, tx, ty);
  if (!path) return;
  G.busy = true;
  await animatePath(u, path);
  u.ap--;
  log(`${u.name} moves to ${terrainAt(G.map, tx, ty).name}${terrainAt(G.map, tx, ty).cover ? ` (cover −${terrainAt(G.map, tx, ty).cover})` : ''}.`);
  G.busy = false;
  afterHeroAction();
}

async function heroStrike(u, target, ability) {
  G.busy = true;
  const opts = {};
  if (ability) {
    u.cd = Math.max(1, CLASSES[u.cls].ability.cd - G.mods.cd);
    if (ability.id === 'pierce') opts.pierce = true;
    if (ability.id === 'slam') { opts.flat = 5; opts.stun = true; }
  }
  await performAttack(u, target, opts);
  u.ap--;
  G.busy = false;
  afterHeroAction();
}

// ---------- enemy phase ----------
async function endTurn() {
  if (G.phase !== 'player' || G.busy || G.screen !== 'battle') return;
  G.phase = 'enemy'; G.selected = null; setMode(null); G.forecast = null; G.forecastTarget = null;
  banner('ENEMY PHASE', 'Hold the line!', '#ff8a6a', 1200);
  sfx.enemyTurn(); updateHint();
  G.busy = true;
  const gen = G.gen;
  await sleep(650);
  for (const foe of foes()) {
    if (gen !== G.gen || G.screen !== 'battle') { G.busy = false; return; }
    if (foe.hp <= 0) continue;
    if (foe.ignited) {
      foe.ignited = 0; foe.hp = Math.max(0, foe.hp - 3); foe.flash = 1;
      floater(foe.x, foe.y, '♨ -3', '#ff7a45', 18);
      log(`♨ ${foe.name} burns for 3.`);
      if (foe.hp === 0) { applyDeath(foe, null); if (checkBattleEnd()) { G.busy = false; return; } continue; }
      await sleep(300);
    }
    if (foe.stunned) { foe.stunned = false; log(`✶ ${foe.name} is stunned and cannot act.`); floater(foe.x, foe.y, 'STUNNED', '#ffe27a', 16); await sleep(380); continue; }
    foe.guarding = false;
    const plan = planEnemyTurn(G.map, G.units, foe);
    G.selected = foe;
    await animatePath(foe, plan.path);
    if (plan.abilityTile) {
      foe.cd = CLASSES[foe.cls].ability.cd;
      await performFireball(foe, plan.abilityTile.x, plan.abilityTile.y);
    } else if (plan.target && plan.target.hp > 0) {
      const useSlam = foe.cls === 'warlord' && foe.cd === 0 && manhattan(foe, plan.target) === 1 && G.rng.chance(0.6);
      if (useSlam) foe.cd = CLASSES.warlord.ability.cd;
      await performAttack(foe, plan.target, useSlam ? { flat: 5, stun: true } : {});
    } else {
      foe.guarding = true;
      log(`${foe.name} advances and guards.`);
      await sleep(220);
    }
    if (foe.cd > 0) foe.cd--;
    if (checkBattleEnd()) { G.busy = false; return; }
    await sleep(140);
  }
  // new player turn
  G.turn++; G.totalTurns++;
  G.phase = 'player'; G.busy = false;
  banner(`TURN ${G.turn}`, 'Your move, commander.', '#7fc46a', 1100);
  sfx.turn();
  for (const h of heroes()) {
    h.ap = 2; h.smoke = false; h.guarding = false;
    if (h.cd > 0) h.cd--;
    if (h.ignited) {
      h.ignited = 0; h.hp = Math.max(0, h.hp - 3); h.flash = 1;
      floater(h.x, h.y, '♨ -3', '#ff7a45', 18);
      log(`♨ ${h.name} burns for 3.`);
      if (h.hp === 0) applyDeath(h, null);
    }
    if (h.stunned && h.hp > 0) { h.stunned = false; h.ap = 0; log(`✶ ${h.name} is stunned and loses this turn.`); }
  }
  if (checkBattleEnd()) return;
  log(`— Turn ${G.turn}: your move. —`);
  const first = heroes().find((h) => h.ap > 0) || heroes()[0];
  selectUnit(first);
}

// ---------- buttons ----------
function layoutButtons() {
  const B = [];
  if (G.screen === 'title') {
    B.push({ id: 'start', x: 462, y: 522, w: 356, h: 74, label: '⚑  BEGIN THE CAMPAIGN', sub: 'Enter, or click — 3 battles await' });
  } else if (G.screen === 'victory' || G.screen === 'defeat') {
    B.push({ id: 'restart', x: 490, y: 566, w: 300, h: 62, label: '↻  PLAY AGAIN' });
  } else if (G.screen === 'upgrade') {
    G.upgradeChoices.forEach((up, i) => B.push({ id: 'up' + i, x: 190 + i * 310, y: 250, w: 280, h: 210, label: '' }));
  } else if (G.screen === 'battle') {
    const u = G.selected;
    const heroTurn = G.phase === 'player' && !G.busy && u && u.side === 'hero' && u.ap > 0;
    const ab = u && u.side === 'hero' ? CLASSES[u.cls].ability : null;
    const x = 732, w = 124, gap = 8, y = 500;
    B.push({ id: 'attack', x, y, w, h: 44, label: '⚔ Attack', sub: 'A', disabled: !heroTurn, active: G.mode === 'attack' });
    B.push({ id: 'ability', x: x + (w + gap), y, w, h: 44, label: ab ? '✦ ' + ab.name.split(' ')[0] : '✦ Ability',
      sub: ab ? (u.cd > 0 ? `Q · cd ${u.cd}` : 'Q · ready') : 'Q', disabled: !heroTurn || !ab || u.cd > 0, active: G.mode === 'ability' });
    B.push({ id: 'guard', x: x + 2 * (w + gap), y, w, h: 44, label: '⛨ Guard', sub: 'G · +armor', disabled: !heroTurn });
    B.push({ id: 'wait', x: x + 3 * (w + gap), y, w, h: 44, label: '◷ Wait', sub: 'end unit', disabled: !heroTurn });
    B.push({ id: 'endturn', x, y: 552, w: 4 * w + 3 * gap, h: 38, label: 'END TURN  ⏎', sub: '',
      disabled: G.phase !== 'player' || G.busy });
  }
  G.buttons = B;
}

async function pressButton(id) {
  initAudio();
  if (id === 'start' || id === 'restart') { sfx.turn(); startCampaign(); return; }
  if (id.startsWith('up')) {
    const up = G.upgradeChoices[Number(id.slice(2))];
    if (!up) return;
    if (up.id === 'cd') G.mods.cd++; else G.mods[up.id] = (G.mods[up.id] || 0) + (up.id === 'hp' ? 6 : up.id === 'crit' ? 10 : up.id === 'dmg' ? 2 : 1);
    log(`✦ Boon chosen: ${up.name}.`);
    loadMap(G.mapIndex + 1);
    return;
  }
  const u = G.selected;
  if (id === 'endturn') { endTurn(); return; }
  if (!u || u.side !== 'hero' || u.ap <= 0 || G.busy) return;
  if (id === 'attack') { setMode(G.mode === 'attack' ? 'move' : 'attack'); sfx.select(); }
  else if (id === 'ability') {
    if (u.cd > 0) { sfx.error(); return; }
    if (CLASSES[u.cls].ability.id === 'smoke') {
      u.smoke = true; u.cd = Math.max(1, 3 - G.mods.cd); u.ap--;
      burst(u.x, u.y, '#b8b8d0', 22, 80);
      floater(u.x, u.y, 'VANISHED', '#cfcfe8', 17);
      log(`◌ ${u.name} vanishes in smoke (+40 evasion).`);
      sfx.miss(); afterHeroAction(); return;
    }
    setMode(G.mode === 'ability' ? 'move' : 'ability'); sfx.select();
  }
  else if (id === 'guard') {
    u.guarding = true; u.ap = 0;
    floater(u.x, u.y, 'GUARDING', '#a8d8ff', 16);
    log(`⛨ ${u.name} guards (+2 armor, −10 to be hit).`);
    sfx.select(); afterHeroAction();
  }
  else if (id === 'wait') { u.ap = 0; log(`${u.name} waits.`); afterHeroAction(); }
}

// ---------- pointer & keys ----------
function canvasPos(ev) {
  const r = canvas.getBoundingClientRect();
  return [(ev.clientX - r.left) * (1280 / r.width), (ev.clientY - r.top) * (720 / r.height)];
}
function tileAt(px, py) {
  const x = Math.floor((px - BOARD_X) / TILE), y = Math.floor((py - BOARD_Y) / TILE);
  return inBounds(x, y) ? { x, y } : null;
}
canvas.addEventListener('mousemove', (ev) => {
  const [px, py] = canvasPos(ev);
  layoutButtons();
  G.hoverBtn = (G.buttons.find((b) => px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h) || {}).id || null;
  G.hover = G.screen === 'battle' ? tileAt(px, py) : null;
  refreshHover();
});
function refreshHover() {
  G.hoverPath = null;
  const u = G.selected;
  if (!G.hover || !u || u.side !== 'hero' || G.phase !== 'player' || G.busy) { if (!G.lockedTarget) { G.forecast = null; G.forecastTarget = null; } return; }
  if (G.mode === 'move' && G.reach && G.reach.cost.has(key(G.hover.x, G.hover.y))) {
    G.hoverPath = pathTo(G.reach, u, G.hover.x, G.hover.y);
  }
  if (G.mode === 'ability' && CLASSES[u.cls].ability.id === 'fireball') {
    const d = manhattan(u, G.hover);
    G.aoeTiles = d >= 1 && d <= 3
      ? Array.from({ length: 9 }, (_, i) => ({ x: G.hover.x + (i % 3) - 1, y: G.hover.y + Math.floor(i / 3) - 1 })).filter((t) => inBounds(t.x, t.y))
      : null;
  } else if (G.mode !== 'ability') G.aoeTiles = null;
  // live forecast preview when hovering an attackable foe
  const foe = unitAt(G.hover.x, G.hover.y);
  if (foe && foe.side === 'foe' && (G.mode === 'move' || G.mode === 'attack') && canAttack(G.map, u, foe) && u.ap > 0) {
    G.forecast = forecast(G.map, G.units, u, foe);
    G.forecastTarget = foe;
  } else if (!G.lockedTarget) { G.forecast = null; G.forecastTarget = null; }
}

canvas.addEventListener('click', async (ev) => {
  initAudio();
  const [px, py] = canvasPos(ev);
  layoutButtons();
  const btn = G.buttons.find((b) => px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h);
  if (btn && !btn.disabled) { pressButton(btn.id); return; }
  if (G.screen !== 'battle' || G.phase !== 'player' || G.busy) return;
  const tile = tileAt(px, py);
  if (!tile) return;
  const clicked = unitAt(tile.x, tile.y);
  const u = G.selected;

  // ability targeting first
  if (u && u.side === 'hero' && u.ap > 0 && G.mode === 'ability') {
    const ab = CLASSES[u.cls].ability;
    if (ab.id === 'fireball') {
      const d = manhattan(u, tile);
      if (d >= 1 && d <= 3) {
        G.busy = true; u.cd = Math.max(1, ab.cd - G.mods.cd);
        await performFireball(u, tile.x, tile.y);
        u.ap--; G.busy = false; afterHeroAction(); return;
      }
      sfx.error(); return;
    }
    if (ab.id === 'heal' && clicked && clicked.side === 'hero' && manhattan(u, clicked) <= 3) {
      if (clicked.hp >= clicked.maxHp) { log(`${clicked.name} is already at full health.`); sfx.error(); return; }
      G.busy = true; u.cd = Math.max(1, ab.cd - G.mods.cd);
      await performHeal(u, clicked);
      u.ap--; G.busy = false; afterHeroAction(); return;
    }
    if ((ab.id === 'slam' || ab.id === 'pierce') && clicked && clicked.side === 'foe') {
      const inRange = ab.id === 'slam' ? manhattan(u, clicked) === 1 : canAttack(G.map, u, clicked) && manhattan(u, clicked) <= 4;
      if (!inRange) { sfx.error(); return; }
      if (G.lockedTarget === clicked) { heroStrike(u, clicked, ab); return; }
      G.lockedTarget = clicked;
      G.forecast = forecast(G.map, G.units, u, clicked, ab.id === 'pierce' ? { pierce: true } : { flat: 5 });
      G.forecastTarget = clicked; sfx.select(); return;
    }
    if (clicked && clicked.side === 'hero' && clicked !== u) { selectUnit(clicked); return; }
    sfx.error(); return;
  }

  if (clicked && clicked.side === 'hero') { selectUnit(clicked); return; }
  if (clicked && clicked.side === 'foe') {
    if (u && u.side === 'hero' && u.ap > 0 && canAttack(G.map, u, clicked)) {
      if (G.lockedTarget === clicked) { heroStrike(u, clicked, null); return; }
      G.lockedTarget = clicked;
      G.forecast = forecast(G.map, G.units, u, clicked);
      G.forecastTarget = clicked; sfx.select(); return;
    }
    selectUnit(clicked); return;
  }
  if (u && u.side === 'hero' && u.ap > 0 && G.mode === 'move' && G.reach && G.reach.cost.has(key(tile.x, tile.y)) && !(tile.x === u.x && tile.y === u.y)) {
    heroMove(u, tile.x, tile.y); return;
  }
  if (u && u.side === 'hero' && G.mode === 'attack') { setMode('move'); return; }
});

window.addEventListener('keydown', (ev) => {
  initAudio();
  const k = ev.key.toLowerCase();
  if (k === 'm') { log(toggleMute() ? 'Sound off.' : 'Sound on.'); return; }
  if (G.screen === 'title' && (k === 'enter' || k === ' ')) { pressButton('start'); return; }
  if ((G.screen === 'victory' || G.screen === 'defeat') && (k === 'enter' || k === 'r')) { pressButton('restart'); return; }
  if (G.screen !== 'battle' || G.phase !== 'player' || G.busy) return;
  if (k === 'tab') {
    ev.preventDefault();
    const ready = heroes().filter((h) => h.ap > 0);
    if (ready.length) selectUnit(ready[(ready.indexOf(G.selected) + 1) % ready.length]);
  } else if (k === ' ' || k === 'enter') { ev.preventDefault(); endTurn(); }
  else if (k === 'a') pressButton('attack');
  else if (k === 'q') pressButton('ability');
  else if (k === 'g') pressButton('guard');
  else if (k === 'escape') { G.lockedTarget = null; G.forecast = null; G.forecastTarget = null; if (G.selected && G.selected.side === 'hero') setMode('move'); }
  else if (['1', '2', '3', '4', '5'].includes(k)) { const h = heroes()[Number(k) - 1]; if (h) selectUnit(h); }
  else if (k.startsWith('arrow')) {
    ev.preventDefault();
    const cur = G.hover || (G.selected ? { x: G.selected.x, y: G.selected.y } : { x: 0, y: 0 });
    G.hover = { x: clamp(cur.x + (k === 'arrowright' ? 1 : k === 'arrowleft' ? -1 : 0), 0, COLS - 1),
                y: clamp(cur.y + (k === 'arrowdown' ? 1 : k === 'arrowup' ? -1 : 0), 0, ROWS - 1) };
    refreshHover();
  }
});

// ---------- main loop ----------
let last = performance.now();
function frame(now) {
  const dt = Math.min(50, now - last); last = now;
  if (!G.frozen) {
    G.time += dt;
    for (const u of G.units) { u.flash = Math.max(0, u.flash - dt / 320); if (u.lunge > 0) u.lunge = Math.min(1, u.lunge + dt / 240); }
    G.shake = Math.max(0, G.shake - dt / 28);
    G.particles = G.particles.filter((p) => (p.life -= dt) > 0);
    for (const p of G.particles) { p.x += p.vx * dt / 1000; p.y += p.vy * dt / 1000; p.vy += 260 * dt / 1000; }
    G.floaters = G.floaters.filter((f) => (f.life -= dt) > 0);
    for (const f of G.floaters) f.y -= dt * 0.045;
  }
  layoutButtons();
  draw(ctx, G, G.frozen ? 4000 : G.time);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// staged screenshots + playtest handle
const api = { G, startCampaign, loadMap, selectUnit, setMode, log, banner, pressButton, endTurn, heroes, foes, unitAt };
if (params.get('shot')) stageShot(params.get('shot'), api);
window.__ashen = api;
