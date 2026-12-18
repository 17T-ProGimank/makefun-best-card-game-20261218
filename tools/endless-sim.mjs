// endless-sim.mjs — how far does the Endless Court actually let you climb?
//
// Round III adds Endless Court: the five courts cycle, the rival gains
// +4 life and +0.02 skill per streak level, and the player drafts a
// spoil after every win. That design only works if the scaling clock
// and the drafting growth race at comparable speeds — too slow and the
// mode never ends, too fast and streaks die at level two. This tool
// measures the race directly with the real simulation modules: a
// skill-0.80 autopilot (the same stand-in the balance self-test uses
// for a competent human who reads the Forecast) plays endless runs,
// drafting between duels exactly as the mode does, and we record where
// each run ends.
//
// Usage: node tools/endless-sim.mjs [runs]
// Deterministic: every run derives from a fixed seed ladder, so the
// numbers in methodology.md reproduce byte for byte.

import { COURTS } from '../game/src/card-data.js';
import { createDuel } from '../game/src/duel-state.js';
import { aiTakeTurn } from '../game/src/ai-rival.js';
import { STARTER_DECK, draftOffers, applySpoil } from '../game/src/deck-builder.js';
import { makeRng } from '../game/src/rng.js';

const RUNS = Math.max(1, Number(process.argv[2] || 60));
const PLAYER_SKILL = 0.8;
const LEVEL_CAP = 30; // a run that reaches here is reported as capped

// One duel, autopilot on both sides. The rival plays at the court's
// (possibly endless-scaled) skill stored on state.court; the player
// at PLAYER_SKILL. Returns true when the player takes the court.
function playDuel(seed, courtIndex, endless, deck, relics) {
  const state = createDuel({
    seed, courtIndex, endless, playerDeck: deck, relics,
  });
  let guard = 0;
  while (!state.winner && guard < 200) {
    guard += 1;
    if (state.active === 'you') aiTakeTurn(state, 'you', PLAYER_SKILL);
    else aiTakeTurn(state, 'rival', state.court.skill);
  }
  return state.winner === 'you';
}

// The deck an endless run realistically starts with: the starter
// deck plus the five spoils a cleared campaign drafts into it. A
// fresh starter deck is the floor, not the expectation — Endless
// Court is where a grown deck goes after the Candle King falls, so
// the simulation seeds that growth before level 0.
function grownDeck(runIndex) {
  let deck = STARTER_DECK.slice();
  let relics = [];
  for (let court = 0; court < COURTS.length; court += 1) {
    const rng = makeRng(`endless-sim:grown:${runIndex}:${court}`);
    const offers = draftOffers(rng, relics, court);
    if (offers.length) ({ deck, relics } = applySpoil(deck, relics, offers[0]));
  }
  return { deck, relics };
}

// One endless run: court cycles L mod 5, level = current streak,
// draft one spoil after each win, stop at the first loss.
function playRun(runIndex) {
  let { deck, relics } = grownDeck(runIndex);
  let streak = 0;
  while (streak < LEVEL_CAP) {
    const courtIndex = streak % COURTS.length;
    const seed = 91000 + runIndex * 977 + streak * 131;
    const won = playDuel(seed, courtIndex, streak, deck, relics);
    if (!won) return { streak, capped: false };
    streak += 1;
    const rng = makeRng(`endless-sim:${runIndex}:${streak}`);
    const offers = draftOffers(rng, relics, courtIndex);
    if (offers.length) {
      ({ deck, relics } = applySpoil(deck, relics, offers[0]));
    }
  }
  return { streak, capped: true };
}

const results = [];
for (let i = 0; i < RUNS; i += 1) results.push(playRun(i));

const streaks = results.map((r) => r.streak).sort((a, b) => a - b);
const capped = results.filter((r) => r.capped).length;
const mean = streaks.reduce((sum, n) => sum + n, 0) / streaks.length;
const median = streaks[Math.floor(streaks.length / 2)];
const best = streaks[streaks.length - 1];

// Survival curve: share of runs still alive when level L begins,
// i.e. that won at least L duels. This is the number a player feels:
// early levels should be welcoming, the tail should thin steadily.
const survival = [];
for (let level = 0; level <= Math.min(best, 15); level += 1) {
  const alive = streaks.filter((n) => n >= level).length;
  survival.push({ level, pct: (100 * alive) / streaks.length });
}

// Per-court danger inside endless: which court ends the most runs,
// normalised by how often each court is reached. The Candle King
// returns every fifth level with ever more life, so he should lead;
// if an early court leads instead, its edict scales too hard.
const reached = new Array(COURTS.length).fill(0);
const endedBy = new Array(COURTS.length).fill(0);
for (const { streak } of results) {
  for (let level = 0; level <= streak; level += 1) {
    reached[level % COURTS.length] += 1;
  }
  if (streak < LEVEL_CAP) endedBy[streak % COURTS.length] += 1;
}

console.log(`Endless Court simulation — ${RUNS} runs, autopilot skill ${PLAYER_SKILL}`);
console.log(`streak: mean ${mean.toFixed(2)}, median ${median}, best ${best}, capped at ${LEVEL_CAP}: ${capped}`);
console.log('');
console.log('| Level reached | Runs still alive |');
console.log('|---|---|');
for (const { level, pct } of survival) {
  console.log(`| ${level} | ${pct.toFixed(1)}% |`);
}
console.log('');
console.log('| Court | Times reached | Runs ended here | End rate |');
console.log('|---|---|---|---|');
COURTS.forEach((court, i) => {
  const rate = reached[i] ? (100 * endedBy[i]) / reached[i] : 0;
  console.log(`| ${court.name} | ${reached[i]} | ${endedBy[i]} | ${rate.toFixed(1)}% |`);
});
console.log('');
if (capped > 0) {
  console.log(`WARNING: ${capped} run(s) hit the level cap — scaling may be too gentle.`);
} else {
  console.log('Every run ended: the scaling clock beats drafting growth, as designed.');
}
