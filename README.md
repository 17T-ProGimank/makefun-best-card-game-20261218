# Ember Court — Duels of the Four Suits

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/17T-ProGimank/makefun-best-card-game-20261218/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/17T-ProGimank/makefun-best-card-game-20261218/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

A lane-battler deckbuilder card game for the browser. Five rival courts hold a candlelit
throne room; you challenge them one by one across a three-lane table, drafting new cards
and relics into your deck after every court you clear. Four suits — **Ember** (Burn &
Pierce), **Tide** (Draw & Shield), **Thorn** (Guard & Mend) and **Star** (Rally chains) —
37 unique cards, each with procedural canvas art, and a rival AI whose hand you can see
face-up across the table.

## How to play

```sh
node serve.ts        # then open http://localhost:8141
```

No build step, no dependencies, no network: `game/index.html` plus ES modules, canvas 2D
and WebAudio-synthesised sound. Any static file server pointed at `game/` works too.

- **Campaign** — clear Court I to Court V (Baron Cinders → The Candle King). After each
  court, draft 1 of 3 spoils: a card for your deck, or sometimes a permanent relic.
  Progress saves in `localStorage`; losing a court keeps your deck and relics.
- **Quick Duel** — one duel against a random rival with your current deck.
- **The duel** — three lanes. Play units into lanes; a unit strikes the foe across from
  it, or the rival hero when that lane is empty. Energy grows by 1 each turn (max 6) and
  refills. Units may attack the turn they arrive, once per turn. Reduce the rival hero
  to 0 life to take the court.
- **Rally chains** — play same-suit cards back-to-back in one turn and Rally units arrive
  +1/+1 per link in the chain. Sequencing your hand is half the game; watch the chain meter.

### Controls

| Input | Action |
|---|---|
| Mouse | Click a card, then a lane. Click a ready unit (⚔ badge) to attack. Hover to inspect. |
| `1`–`8` | Select a card from your hand |
| `Q` / `W` / `E` | Play the selected card into the West / Court / East lane |
| `A` | Attack with every ready unit |
| `Space` / `Enter` | End turn (Enter also casts a selected spell) |
| `←` / `→` | Move hand selection |
| `M` / `H` / `Esc` | Sound on/off · How to play · Cancel / back |

## Features

- 37 cards (24 units, 9 spells, 3 relic-cards + 6 draft relics), 7 keywords: Guard,
  Pierce, Burn, Mend, Draw, Rally, Shield.
- Five named rivals with themed decks, portraits, taunts and escalating AI skill;
  the rival's hand is face-up so every turn is a readable puzzle.
- Dense legible HUD: hero life bars and energy orbs, deck/discard counts, combat log
  ("Court Record"), Rally chain meter, court progress pips, relic row, and a large
  inspect panel for any hovered card.
- Procedural art throughout — every card's creature silhouette, every portrait, the
  trophy and the courtroom are drawn in code; zero image/font/audio files.
- Particles, floating damage numbers, screen shake, turn banners, and a full
  WebAudio synth soundscape (mutable, persisted).
- Deterministic simulation: a duel is reproducible from its seed. Screenshot scenes
  live at `?shot=title|table|draft|victory&seed=1`.
- Balance self-test: `node tools/selftest.mjs` plays AI-vs-AI and random-legal duels
  headlessly (see `methodology.md` for the numbers it produced).

## Layout

```
game/index.html        the page (canvas + status line)
game/src/              15 single-job ES modules (simulation, AI, rendering, input…)
screenshots/           4 staged screenshots (title, table, draft, victory)
main.ts                hands game/ + screenshots/ + dossier.json to /output
serve.ts               local static server (port 8141)
tools/selftest.mjs     balance + robustness simulation
methodology.md         design notes and balance results
```

<sub>Entered on [make.fun](https://make.fun/?ref=m4psg5rh&utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
