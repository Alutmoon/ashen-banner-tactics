// Staged, deterministic scenes for screenshots (?shot=cover|title|fireball|boon).
// Each is a real game state rendered by the game's own code, frozen in time.
import { forecast } from './combat.js';

function place(u, x, y, hp) { u.x = x; u.y = y; u.px = x; u.py = y; if (hp) u.hp = hp; }
function byName(G, name) { return G.units.find((u) => u.name === name); }
function foesOf(G, cls) { return G.units.filter((u) => u.side === 'foe' && u.cls === cls); }

export function stageShot(name, api) {
  const { G } = api;
  G.frozen = true;
  if (name === 'title') { G.screen = 'title'; return; }

  if (name === 'cover') {
    // Mid-battle in the ruins: movement overlay, attackable rings, a live
    // forecast with named modifiers, turn order and battle log all visible.
    api.startCampaign();
    api.loadMap(1);
    G.turn = 4; G.score = 1240; G.kills = 2; G.banner = null;
    place(byName(G, 'Bram'), 4, 5, 26);
    place(byName(G, 'Sella'), 5, 4, 21);
    place(byName(G, 'Ivo'), 3, 6, 14);
    place(byName(G, 'Mira'), 4, 7, 23);
    place(byName(G, 'Finn'), 6, 6, 18);
    const archers = foesOf(G, 'archer');
    place(archers[0], 8, 5, 13);           // in ruins: heavy cover
    place(archers[1], 10, 3, 16);
    place(foesOf(G, 'brute')[0], 7, 3, 31);
    place(foesOf(G, 'cultist')[0], 9, 2, 17);
    place(foesOf(G, 'hound')[0], 8, 7, 11);
    place(foesOf(G, 'husk')[0], 6, 2, 9);
    foesOf(G, 'husk')[1].hp = 0;
    foesOf(G, 'hound')[1].hp = 0;
    byName(G, 'Bram').ap = 1;
    byName(G, 'Ivo').ap = 0;
    G.log = [
      '☄ Ivo\'s fireball engulfs 3 units!',
      'Finn hits Ash Husk for 13 (CRITICAL) — flanking! [42 ≤ 100%]',
      'Grave Archer misses Bram (rolled 78 vs 50% — Cinderwood cover -25).',
      '— Turn 4: your move. Sella has the shot, if the ruins allow it. —',
    ];
    const sella = byName(G, 'Sella');
    api.selectUnit(sella);
    G.hover = { x: 8, y: 5 };
    G.lockedTarget = archers[0];
    G.forecast = forecast(G.map, G.units, sella, archers[0]);
    G.forecastTarget = archers[0];
    return;
  }

  if (name === 'fireball') {
    // Ability targeting: 3x3 blast preview over a clustered enemy at the bridge.
    api.startCampaign();
    G.turn = 3; G.score = 640; G.banner = null;
    place(byName(G, 'Bram'), 5, 4, 29);
    place(byName(G, 'Sella'), 4, 2, 21);
    place(byName(G, 'Ivo'), 4, 4, 19);
    place(byName(G, 'Mira'), 3, 5, 23);
    place(byName(G, 'Finn'), 5, 6, 22);
    const husks = foesOf(G, 'husk');
    place(husks[0], 7, 4, 18); place(husks[1], 7, 3, 15); place(husks[2], 8, 5, 18);
    place(foesOf(G, 'cultist')[0], 8, 4, 17);
    place(foesOf(G, 'hound')[0], 8, 3, 15);
    place(foesOf(G, 'archer')[0], 10, 2, 16);
    place(foesOf(G, 'archer')[1], 11, 6, 16);
    G.log = [
      'Bram moves to Bridge. The husks swarm the crossing!',
      'Sella hits Cinder Cultist for 8 [31 ≤ 85%]',
      '— Turn 3: Ivo sees them bunched on the bridge… —',
    ];
    const ivo = byName(G, 'Ivo');
    api.selectUnit(ivo);
    api.setMode('ability');
    G.hover = { x: 7, y: 4 };
    G.aoeTiles = [];
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) G.aoeTiles.push({ x: 7 + dx, y: 4 + dy });
    G.hint = 'Fireball: hover to preview the 3×3 blast (friendly fire!), click to unleash.';
    return;
  }

  if (name === 'boon') {
    api.startCampaign();
    G.screen = 'upgrade';
    G.turn = 6; G.score = 1180; G.banner = null;
    G.upgradeChoices = [
      { id: 'dmg', name: 'Sharpened Oaths', desc: 'Every hero +2 damage.' },
      { id: 'hp', name: 'Hardened Banner', desc: 'Every hero +6 max HP and heal 6.' },
      { id: 'move', name: 'Swift March', desc: 'Every hero +1 movement.' },
    ];
    return;
  }
}
