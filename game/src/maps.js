// Three hand-built campaign maps. Terrain chars are defined in config.js.
// Each map changes the plan: a river crossing, a ruined ambush, a gate siege.

export const MAPS = [
  {
    name: 'I. The Blackwater Crossing',
    objective: 'Defeat every foe. Hold the bridge — forest and hills give cover.',
    rows: [
      '..f...ww..f.',
      '.f..h.ww..h.',
      '....f.ww.f..',
      '..u...bb....',
      '.f..r.bb.r.f',
      '....f.ww..u.',
      '..h...ww.f..',
      '.f....ww..h.',
      '..f.u.ww....',
    ],
    heroes: [[1, 4], [0, 3], [0, 5], [1, 6], [2, 2]],
    foes: [
      ['husk', 8, 3], ['husk', 9, 5], ['archer', 10, 2], ['hound', 9, 7],
      ['archer', 11, 6], ['cultist', 10, 4], ['husk', 8, 6],
    ],
  },
  {
    name: 'II. Ruins of Sarn Hollow',
    objective: 'Ambushed in the ruins! Ruins give heavy cover — flank the archers.',
    rows: [
      '.u..f....f..',
      '..##..uu..h.',
      '.f....f...u.',
      '...uu...##..',
      '.h..f..f....',
      '..##...uu.f.',
      '.f....h.....',
      '..u..##..f..',
      '....f....u..',
    ],
    heroes: [[1, 7], [0, 6], [2, 8], [0, 8], [1, 5]],
    foes: [
      ['husk', 6, 4], ['archer', 9, 1], ['archer', 10, 6], ['hound', 7, 7],
      ['cultist', 7, 3], ['brute', 9, 4], ['husk', 5, 2], ['hound', 11, 8],
    ],
  },
  {
    name: 'III. The Banner Gate',
    objective: 'Slay Vesskar, Ash Warlord, and break the siege of the Banner Gate.',
    rows: [
      '..f..##..f..',
      '.h...##...h.',
      '....fggf....',
      '.u...gg...u.',
      '..f..rr..f..',
      '.h...rr...h.',
      '....f..f....',
      '.u........u.',
      '..f..hh..f..',
    ],
    heroes: [[4, 8], [3, 7], [6, 8], [5, 7], [7, 7]],
    foes: [
      ['warlord', 5, 2], ['brute', 4, 3], ['brute', 7, 3], ['archer', 2, 1],
      ['archer', 9, 1], ['cultist', 5, 4], ['hound', 1, 5], ['hound', 10, 5],
      ['husk', 3, 4], ['husk', 8, 4],
    ],
  },
];
