# Ember Court III — 64 Cards, 5 Rival Courts, 12 Relics, 3 Modes: 3-Lane Deckbuilder, Face-Up Rival + Forecast

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/17T-ProGimank/makefun-best-card-game-20261218/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/17T-ProGimank/makefun-best-card-game-20261218/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

A candlelit card game for the browser: three lanes, four suits, five rival
courts, and a rival who plays with their hand **face-up** on the table. You
climb the courts one duel at a time, drafting cards and relics into your deck
after every win, and a **Forecast** panel reads that visible hand each turn so
you can plan around what is coming instead of guessing. The suits are
**◆ Ember** (Burn & Pierce), **≈ Tide** (Draw & Shield), **♣ Thorn** (Guard &
Mend) and **★ Star** (Rally chains).

## What's new in III

- **64 cards** — 43 units and 21 spells, up from 51. New arrivals include the
  Ash Lancer, Cinder Witch, Kelp Knight, Briar Wolf, Orbit Fox, Zenith Archer
  and the Constellation spell.
- **12 relics** — the draft pool doubles. New relics: Lantern Ward, War Drum,
  Briar Seed, Phoenix Feather, Comet Tail and Court Spyglass.
- **3 modes** — Campaign and Quick Duel are joined by **Endless Court**: the
  five courts cycle forever, each new streak level gives the rival +4 life and
  sharper play, you draft after every win, and your current streak and best
  streak are saved.
- **Forecast, kept honest** — the panel still reads the rival's face-up hand
  with the same scoring the rival AI uses, so its warnings (likely plays,
  open-lane damage, lethal) are a real read of the table.
- **Court Edicts** — every court is still ruled by a named edict that applies
  to both sides, shown on the title screen and on the table.

## How to play

```sh
node serve.ts        # then open http://localhost:8142
```

No build step, no dependencies, no network calls: `game/index.html` plus ES
modules, canvas 2D rendering and WebAudio-synthesised sound. Any static file
server pointed at `game/` works just as well.

- **Campaign** — challenge Court I through Court V in order. After each court
  you draft 1 of 3 spoils: a card for your deck, or sometimes a permanent
  relic. Progress, deck and relics save in `localStorage`; losing a court
  keeps what you have drafted, so a run is a climb, not a wall.
- **Quick Duel** — a single duel against a random rival with your current deck.
- **Endless Court** — press `N` on the title screen. The courts cycle; every
  streak level adds +4 life to the rival and raises its skill, you draft a
  spoil after each win, and the run ends when you lose. Streak and best
  streak persist between visits.
- **The duel** — three lanes (West, Court, East). A unit strikes the foe
  across from it, or the rival hero when its lane is empty. Energy grows by 1
  each turn (max 6) and refills; units may attack the turn they arrive, once
  per turn. Bring the rival hero to 0 life to take the court.
- **Rally chains** — play same-suit cards back-to-back in one turn and Rally
  units arrive +1/+1 per link. How you sequence your hand is half the game;
  keep an eye on the chain meter.
- **Forecast** — before ending your turn, read the panel: shore up the lane
  the rival is about to hit, trade into the unit it is about to play, or race
  it for lethal first.

### Controls

| Input | Action |
|---|---|
| Mouse | Click a card, then a glowing lane. Click a ready unit (⚔ badge) to attack. Hover any card — yours or the rival's — to inspect it. |
| `1`–`8` | Select a card from your hand |
| `Q` / `W` / `E` | Play the selected card into the West / Court / East lane |
| `A` | Attack with every ready unit |
| `Space` / `Enter` | End turn (Enter also casts a selected spell) |
| `←` / `→` | Move hand selection |
| `N` | Start Endless Court (from the title screen) |
| `M` / `H` / `Esc` | Sound on/off · How to play · Cancel / back |

## Features

- 64 cards (43 units, 21 spells) across four suits plus court neutrals, and
  12 draft relics. Seven keywords: Guard, Pierce, Burn, Mend, Draw, Rally,
  Shield. Suits read by colour **and** shape glyph, so they survive a
  thumbnail.
- Five named rival courts, each with a themed deck, portrait, taunts,
  escalating AI skill and its own edict; the rival's hand lies face-up and
  is forecast every turn.
- Three modes — Campaign, Quick Duel and Endless Court — with saved progress,
  deck, relics and endless streaks.
- A legible HUD: huge hero life totals with shield and energy orbs, the
  Forecast panel, edict banner, rally chain meter, court progress pips, lane
  attack totals, a court record log, and a large inspect panel that explains
  every keyword.
- Procedural art throughout — card silhouettes, portraits, the trophy, the
  snuffed candle and the courtroom itself are all drawn in code. Zero image,
  font or audio files.
- Particles, floating damage numbers, screen shake, turn banners and a full
  WebAudio synth soundscape (mutable, and the setting persists).
- Deterministic simulation: any duel is reproducible from its seed. Staged
  screenshot scenes live at `?shot=table|title|victory|defeat&seed=1`
  (1-table, 2-title, 3-victory, 4-defeat).
- Balance self-test: `node tools/selftest.mjs` plays AI-vs-AI ladder matches
  through all five courts, a mirror match, endless-scaling and relic checks,
  and random-legal fuzz, all headlessly. The measured results are recorded in
  `methodology.md`.

## Climbing the Endless Court

Endless Court is a score chase, and the score is your streak. The five
courts cycle in order; every level you survive gives the next rival
+4 life and sharper play, and every win drafts one spoil into the deck
you keep. A few habits matter more there than in the campaign:

- **Draft for the court after next.** The cycle is fixed, so when you
  draft against Warden Bramble you already know Astrologer Vex and the
  Candle King are coming. Shield and Guard age well; one-turn burn
  spells do not.
- **Relics compound, cards dilute.** A relic helps in every remaining
  duel of the run, while each drafted card makes your best cards
  slightly rarer. Early in a streak, take the relic.
- **Read the Forecast like a contract.** It uses the rival AI's own
  scoring, so the lane it names is the lane to contest. In endless
  levels the rival's mistake rate shrinks — the panel is how you keep
  planning two turns deep anyway.
- **Sequence Rally chains before you attack.** A chain built first
  changes which trades are profitable; attacking first spends the
  units the chain would have grown.
- **Respect the second cycle.** Courts return with their edicts and
  ever more life. A streak of 3 already beats most runs; the saved
  best streak on the title screen is the number to chase.

`node tools/endless-sim.mjs` measures all of this headlessly: sixty
autopilot runs through the scaling ladder, with the survival curve
and per-court end rates recorded in `methodology.md`.

## Layout

```
game/index.html        the page (canvas + status line)
game/src/              single-job ES modules (simulation, AI + forecast,
                       rendering, HUD, input, campaign, audio, staging…)
screenshots/           4 staged screenshots (table cover, title, victory, defeat)
main.ts                hands game/ + screenshots/ + dossier.json to /output
serve.ts               local static server (port 8142)
tools/selftest.mjs     balance + robustness simulation
tools/endless-sim.mjs  Endless Court survival-curve simulation
tools/relic-impact.mjs paired-seed pricing of all 12 relics
methodology.md         design notes and balance results
```

<sub>Entered on [make.fun](https://make.fun/?ref=m4psg5rh&utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
