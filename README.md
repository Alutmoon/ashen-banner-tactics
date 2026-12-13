# Ashen Banner — Tactics of the Ember Vale

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/Alutmoon/ashen-banner-tactics/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/Alutmoon/ashen-banner-tactics/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![license](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

A complete turn-based tactics game in the browser: lead five heroes — Vanguard,
Ranger, Pyremancer, Dawn Cleric, Shade Rogue — through a three-battle campaign
against the Ash Warlord Vesskar. Built for the make.fun bounty
[Make the best turn-based tactics game](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600).

## Play

```sh
node serve.ts          # then open http://localhost:8941
```

No build step, no dependencies, no network: `game/index.html` plus plain ES
modules and procedural WebAudio.

## How it plays

- **2 AP per hero, any order** — move, attack, ability, guard, or move twice.
- **Terrain is the plan**: Cinderwood and Ruins give cover (−25/−35 hit),
  Ashen Hills give high ground (+10 hit, Ranger range +1), Blackwater and
  Basalt Walls block movement and line of sight.
- **Forecast before you commit**: every shot previews hit %, damage, crit and
  each named modifier (cover, elevation, flanking, blessing, smoke). The
  battle log reports the roll and why a shot missed.
- **Abilities that combine**: Shield Slam stuns, Piercing Shot ignores cover,
  Fireball blasts 3×3 and ignites, Mend heals, Smoke Veil vanishes; passives
  (Bulwark, Dawn Blessing, rogue flanking crits) reward formation play.
- **Enemy AI** scores every reachable tile and target — expected damage, kill
  value, cover, exposure — hunts the wounded, keeps ranged distance, and
  fireballs your clusters. The Warlord enrages below half HP.
- **Campaign**: Blackwater Crossing → Ruins of Sarn Hollow → the Banner Gate,
  with a pick-1-of-3 party boon between battles, scarred revives, score and a
  final grade.

Controls: mouse + `Tab` next hero, `A` attack, `Q` ability, `G` guard,
`Space` end turn, `1–5` select hero, arrows move the cursor, `M` mute.

## Layout

`game/src/` splits one job per file: `config` (terrain/classes), `maps`,
`pathfinding` (Dijkstra movement, LOS), `combat` (forecast/resolution),
`ai` (enemy planning), `render` (canvas, silhouettes, HUD), `audio`
(procedural WebAudio), `shots` (staged screenshots), `main` (state/input).
`main.ts` hands the game in via the kit's `buildDossier`.

## License

MIT — see [LICENSE](LICENSE).
