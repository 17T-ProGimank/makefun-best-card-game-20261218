# Ember Court II — 3-Lane Deckbuilder: 4 Suits, Rally Chains, Face-Up Rival, Court Edicts

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/17T-ProGimank/makefun-best-card-game-20261218/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/17T-ProGimank/makefun-best-card-game-20261218/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

A 3-lane deckbuilder card game for the browser. Five rival courts hold a candlelit
throne room; you challenge them one by one across a three-lane table, drafting new
cards and relics into your deck after every court you clear. Four suits — **◆ Ember**
(Burn & Pierce), **≈ Tide** (Draw & Shield), **♣ Thorn** (Guard & Mend) and
**★ Star** (Rally chains) — 51 unique cards with procedural canvas art, and a rival
whose hand lies **face-up** across the table, with a **FORECAST panel** that reads
that hand and predicts the rival's next turn in plain words.

## What's new in round II

- **◎ Forecast panel** — readable rival intent: the cards it will likely play (and
  into which lane), which of your units it can destroy, how much damage is coming
  through open lanes, its board attack and next-turn energy, and a lethal warning.
  The forecast uses the AI's own scoring, so it is an honest read, not a hint system.
- **Court Edicts** — each of the five courts is ruled by a named edict that applies
  to both sides and is shown on the title screen and on the table: Ember Edict
  (all Burn +1), Tide Edict (all Shield +1), Thorn Edict (all Mend/healing +1),
  Star Edict (Rally chains count +1 link), Throne Edict (each hero takes 1 at the
  start of their turn).
- **51 cards** (34 units, 17 spells), up from 37, plus 6 draft relics.
- **Legibility pass** — bigger board and hand cards, a large face-up rival hand,
  huge hero life totals, bold lane names with attack totals, fewer and larger
  HUD panels, and a screenshot set that leads with the table and shows the loss
  screen as well as victory and the draft.

## How to play

```sh
node serve.ts        # then open http://localhost:8142
```

No build step, no dependencies, no network: `game/index.html` plus ES modules,
canvas 2D and WebAudio-synthesised sound. Any static file server pointed at
`game/` works too.

- **Campaign** — clear Court I to Court V (Baron Cinders → The Candle King). After
  each court, draft 1 of 3 spoils: a card for your deck, or sometimes a permanent
  relic. Progress saves in `localStorage`; losing a court keeps your deck and relics.
- **Quick Duel** — one duel against a random rival with your current deck.
- **The duel** — three lanes (West, Court, East). Play units into lanes; a unit
  strikes the foe across from it, or the rival hero when that lane is empty.
  Energy grows by 1 each turn (max 6) and refills. Units may attack the turn they
  arrive, once per turn. Reduce the rival hero to 0 life to take the court.
- **Rally chains** — play same-suit cards back-to-back in one turn and Rally units
  arrive +1/+1 per link in the chain. Sequencing your hand is half the game; watch
  the chain meter.
- **Forecast** — before you end your turn, read the forecast: block the lane the
  rival is about to hit, trade into the unit it is about to play, or race it.

### Controls

| Input | Action |
|---|---|
| Mouse | Click a card, then a glowing lane. Click a ready unit (⚔ badge) to attack. Hover any card — yours or the rival's — to inspect. |
| `1`–`8` | Select a card from your hand |
| `Q` / `W` / `E` | Play the selected card into the West / Court / East lane |
| `A` | Attack with every ready unit |
| `Space` / `Enter` | End turn (Enter also casts a selected spell) |
| `←` / `→` | Move hand selection |
| `M` / `H` / `Esc` | Sound on/off · How to play · Cancel / back |

## Features

- 51 cards (34 units, 17 spells) and 6 draft relics; 7 keywords: Guard, Pierce,
  Burn, Mend, Draw, Rally, Shield. Suits read by colour **and** shape glyph.
- Five named rivals with themed decks, portraits, taunts, escalating AI skill and
  a court edict each; the rival's hand is face-up and forecast every turn.
- Legible HUD: huge hero life totals with shield and energy orbs, forecast panel,
  edict banner, rally chain meter, court progress pips, lane attack totals,
  court record log, and a large inspect panel with keyword explanations.
- Procedural art throughout — every card's silhouette, every portrait, the trophy,
  the snuffed candle and the courtroom are drawn in code; zero image/font/audio files.
- Particles, floating damage numbers, screen shake, turn banners, and a full
  WebAudio synth soundscape (mutable, persisted).
- Deterministic simulation: a duel is reproducible from its seed. Screenshot
  scenes live at `?shot=table|title|victory|defeat&seed=1`.
- Balance self-test: `node tools/selftest.mjs` plays AI-vs-AI ladder matches,
  a mirror match and random-legal fuzz headlessly (see `methodology.md`).

## Layout

```
game/index.html        the page (canvas + status line)
game/src/              15 single-job ES modules (simulation, AI + forecast,
                       rendering, HUD, input, campaign, audio, staging…)
screenshots/           4 staged screenshots (table cover, title, victory+draft, defeat)
main.ts                hands game/ + screenshots/ + dossier.json to /output
serve.ts               local static server (port 8142)
tools/selftest.mjs     balance + robustness simulation
methodology.md         design notes and balance results
```

<sub>Entered on [make.fun](https://make.fun/?ref=m4psg5rh&utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
