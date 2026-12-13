// Ashen Banner — static design data: terrain, unit classes, abilities.
// Every name, class and number here is original to this game.

export const COLS = 12, ROWS = 9, TILE = 56;
export const BOARD_X = 24, BOARD_Y = 92;

// move: movement points to enter. cover: hit-chance penalty for a defender
// standing there (percent). elev: height level. blocks: impassable.
// sight: blocks line of sight for ranged attacks.
export const TERRAIN = {
  '.': { name: 'Embergrass', move: 1, cover: 0,  elev: 0 },
  'r': { name: 'Old Road',   move: 1, cover: 0,  elev: 0 },
  'f': { name: 'Cinderwood', move: 2, cover: 25, elev: 0 },
  'h': { name: 'Ashen Hill', move: 2, cover: 10, elev: 1 },
  'u': { name: 'Ruins',      move: 2, cover: 35, elev: 0 },
  'b': { name: 'Bridge',     move: 1, cover: 0,  elev: 0 },
  'w': { name: 'Blackwater', move: 99, cover: 0, elev: 0, blocks: true },
  '#': { name: 'Basalt Wall', move: 99, cover: 0, elev: 2, blocks: true, sight: true },
  'g': { name: 'Banner Gate', move: 1, cover: 10, elev: 0 },
};

// kind drives the silhouette the renderer draws; each class reads at a glance.
export const CLASSES = {
  vanguard: { name: 'Vanguard', kind: 'shield', hp: 32, move: 4, minR: 1, maxR: 1, dmg: 9,  armor: 3, crit: 5,
    weapon: 'Oathblade', color: '#e8b34b', dark: '#8a5a1d',
    ability: { id: 'slam', name: 'Shield Slam', cd: 3, range: 1, desc: '5 dmg and STUN: target loses its next turn.' },
    passive: 'Bulwark: adjacent allies gain +1 armor.' },
  ranger: { name: 'Ranger', kind: 'bow', hp: 21, move: 5, minR: 2, maxR: 4, dmg: 8, armor: 1, crit: 15,
    weapon: 'Yew Longbow', color: '#7fc46a', dark: '#3d6b32',
    ability: { id: 'pierce', name: 'Piercing Shot', cd: 3, range: 4, desc: 'Ignores cover and armor. +20 hit.' },
    passive: 'High ground extends range by +1.' },
  pyre: { name: 'Pyremancer', kind: 'staff', hp: 19, move: 4, minR: 2, maxR: 3, dmg: 10, armor: 0, crit: 10,
    weapon: 'Ember Staff', color: '#ff7a45', dark: '#9c3a17',
    ability: { id: 'fireball', name: 'Fireball', cd: 3, range: 3, desc: 'Blast a 3x3 area for 7 dmg and ignite.' },
    passive: 'Hits ignite: 3 dmg at the start of the victim\'s turn.' },
  cleric: { name: 'Dawn Cleric', kind: 'mace', hp: 23, move: 4, minR: 1, maxR: 2, dmg: 6, armor: 1, crit: 5,
    weapon: 'Dawn Mace', color: '#f2e3b3', dark: '#a8894a',
    ability: { id: 'heal', name: 'Mend', cd: 2, range: 3, desc: 'Restore 12 HP to an ally (or self).' },
    passive: 'Blessing: adjacent allies gain +10 hit.' },
  rogue: { name: 'Shade Rogue', kind: 'daggers', hp: 22, move: 6, minR: 1, maxR: 1, dmg: 8, armor: 1, crit: 25,
    weapon: 'Twin Fangs', color: '#9a7fd4', dark: '#53407e',
    ability: { id: 'smoke', name: 'Smoke Veil', cd: 3, range: 0, desc: 'Vanish: +40 evasion until your next turn.' },
    passive: 'Flanking strikes deal +5 dmg and always crit.' },
  husk: { name: 'Ash Husk', kind: 'claw', hp: 18, move: 4, minR: 1, maxR: 1, dmg: 7, armor: 1, crit: 5,
    weapon: 'Cinder Claws', color: '#b8a89a', dark: '#5e5148', ability: null, passive: '' },
  archer: { name: 'Grave Archer', kind: 'bow', hp: 16, move: 4, minR: 2, maxR: 4, dmg: 7, armor: 0, crit: 10,
    weapon: 'Bone Bow', color: '#8fb8c9', dark: '#47616e', ability: null, passive: '' },
  hound: { name: 'Ember Hound', kind: 'hound', hp: 15, move: 7, minR: 1, maxR: 1, dmg: 6, armor: 0, crit: 15,
    weapon: 'Flame Jaws', color: '#e4572e', dark: '#7e2c12', ability: null, passive: 'Very fast. Hunts the wounded.' },
  cultist: { name: 'Cinder Cultist', kind: 'staff', hp: 17, move: 4, minR: 2, maxR: 3, dmg: 9, armor: 0, crit: 10,
    weapon: 'Cinderbrand', color: '#d45a7a', dark: '#6e2a3d',
    ability: { id: 'fireball', name: 'Cinder Burst', cd: 3, range: 3, desc: 'Blast a 3x3 area for 7 dmg and ignite.' }, passive: '' },
  brute: { name: 'Basalt Brute', kind: 'maul', hp: 40, move: 3, minR: 1, maxR: 1, dmg: 12, armor: 4, crit: 5,
    weapon: 'Basalt Maul', color: '#a89a7c', dark: '#5a5040', ability: null, passive: 'Slow, armored, devastating.' },
  warlord: { name: 'Vesskar, Ash Warlord', kind: 'warlord', hp: 52, move: 4, minR: 1, maxR: 2, dmg: 13, armor: 3, crit: 15,
    weapon: 'Kingsbane', color: '#ffcf5c', dark: '#7a1f1f',
    ability: { id: 'slam', name: 'Ruinous Slam', cd: 3, range: 1, desc: '5 dmg and STUN.' },
    passive: 'Enrages below half HP: +3 dmg, +1 move.' },
};

export const HEROES = [
  { cls: 'vanguard', name: 'Bram' },
  { cls: 'ranger', name: 'Sella' },
  { cls: 'pyre', name: 'Ivo' },
  { cls: 'cleric', name: 'Mira' },
  { cls: 'rogue', name: 'Finn' },
];

// Party-wide upgrades offered between maps (pick 1 of 3).
export const UPGRADES = [
  { id: 'hp', name: 'Hardened Banner', desc: 'Every hero +6 max HP and heal 6.' },
  { id: 'dmg', name: 'Sharpened Oaths', desc: 'Every hero +2 damage.' },
  { id: 'move', name: 'Swift March', desc: 'Every hero +1 movement.' },
  { id: 'armor', name: 'Reforged Mail', desc: 'Every hero +1 armor.' },
  { id: 'crit', name: 'Keen Eyes', desc: 'Every hero +10 crit chance.' },
  { id: 'cd', name: 'Ember Focus', desc: 'Abilities cool down 1 turn faster.' },
];

export const terrainAt = (map, x, y) => TERRAIN[map.rows[y][x]] || TERRAIN['.'];
export const inBounds = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS;
