// tools/selftest.mjs — headless balance + robustness simulation.
//
// Runs the real simulation modules (no DOM): AI-vs-AI ladder matches
// for all five courts (a skill-0.80 autopilot stands in for a competent
// player who drafts one spoil per cleared court, as in a real run), a
// mirror match, random-legal fuzz, forecast sanity checks and a
// determinism check. Usage: node tools/selftest.mjs [gamesPerMatchup]

import { CARDS, COURTS, CARD_BY_ID } from '../game/src/card-data.js';
import { createDuel, playCard, attack, endTurn, canPlay } from '../game/src/duel-state.js';
import { aiTakeTurn, forecastIntent } from '../game/src/ai-rival.js';
import { STARTER_DECK, draftOffers, applySpoil } from '../game/src/deck-builder.js';
import { makeRng, pick } from '../game/src/rng.js';

const GAMES = Number(process.argv[2] || 300);
let failures = 0;
function check(name, ok, detail = '') {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failures += 1;
}

// ---- Static data sanity ---------------------------------------------
check('card pool size', CARDS.length === 51, `${CARDS.length} cards`);
check('unique card ids', new Set(CARDS.map((c) => c.id)).size === CARDS.length);
check('every court deck resolves',
  COURTS.every((court) => court.deck.every((id) => CARD_BY_ID[id])));
check('every court has an edict', COURTS.every((c) => c.edict && c.edict.name && c.edict.text));
check('starter deck resolves', STARTER_DECK.every((id) => CARD_BY_ID[id]));

// Play one duel: autopilot (skill) controls 'you', court AI the rival.
function playDuel(seed, courtIndex, playerDeck, relics, playerSkill = 0.8) {
  const state = createDuel({ seed, courtIndex, playerDeck, relics });
  let guard = 0;
  while (!state.winner && guard++ < 200) {
    if (state.active === 'you') aiTakeTurn(state, 'you', playerSkill);
    else aiTakeTurn(state, 'rival', COURTS[courtIndex].skill);
  }
  return state;
}

// Ladder: deck/relics accumulate draft picks court by court, mirroring
// a real campaign run, but each court is measured over fresh seeds.
let deck = STARTER_DECK.slice();
let relics = [];
const rows = [];
for (let courtIndex = 0; courtIndex < COURTS.length; courtIndex++) {
  let wins = 0;
  let turns = 0;
  let chains = 0;
  let unfinished = 0;
  for (let g = 0; g < GAMES; g++) {
    const state = playDuel(10000 + courtIndex * 1000 + g, courtIndex, deck, relics);
    if (!state.winner) unfinished += 1;
    if (state.winner === 'you') wins += 1;
    turns += state.turn;
    chains += state.stats.bestChain;
  }
  rows.push({
    court: COURTS[courtIndex].name,
    winRate: wins / GAMES,
    avgTurns: turns / GAMES,
    avgChain: chains / GAMES,
    unfinished,
  });
  // Draft one spoil before the next court, as a winning run would.
  const offers = draftOffers(makeRng(`selftest-draft:${courtIndex}`), relics, courtIndex);
  ({ deck, relics } = applySpoil(deck, relics, offers[0]));
}

// Mirror: same deck and skill both sides (Warden court frame).
let mirrorWins = 0;
let mirrorTurns = 0;
for (let g = 0; g < GAMES; g++) {
  const state = createDuel({
    seed: 50000 + g, courtIndex: 2,
    playerDeck: COURTS[2].deck, rivalDeck: COURTS[2].deck,
  });
  state.you.life = state.you.maxLife = COURTS[2].life;
  let guard = 0;
  while (!state.winner && guard++ < 200) {
    aiTakeTurn(state, state.active, 0.8);
  }
  if (state.winner === 'you') mirrorWins += 1;
  mirrorTurns += state.turn;
}

// Random-legal fuzz: both sides play uniformly random legal actions.
function randomTurn(state, side, rng) {
  let guard = 0;
  while (!state.winner && guard++ < 30) {
    const options = [];
    state[side].hand.forEach((id, i) => {
      for (const lane of [0, 1, 2, null]) {
        if (canPlay(state, side, i, lane).ok) options.push({ i, lane });
      }
    });
    if (!options.length || pick(rng, [0, 1, 2]) === 0) break;
    const move = pick(rng, options);
    if (!playCard(state, side, move.i, move.lane).ok) break;
  }
  for (let lane = 0; lane < 3 && !state.winner; lane++) {
    if (state[side].board[lane] && state[side].board[lane].ready) attack(state, side, lane);
  }
  if (!state.winner) endTurn(state, side);
}
let fuzzWins = 0;
let fuzzTurns = 0;
let fuzzUnfinished = 0;
for (let g = 0; g < GAMES; g++) {
  const courtIndex = g % COURTS.length;
  const state = createDuel({ seed: 70000 + g, courtIndex, playerDeck: STARTER_DECK });
  const rng = makeRng(`fuzz:${g}`);
  let guard = 0;
  while (!state.winner && guard++ < 300) randomTurn(state, state.active, rng);
  if (!state.winner) fuzzUnfinished += 1;
  if (state.winner === 'you') fuzzWins += 1;
  fuzzTurns += state.turn;
}

// Forecast sanity: never crashes, lines are readable, lethal flagged.
let forecastOk = true;
let lethalSeen = 0;
for (let g = 0; g < 200; g++) {
  const state = createDuel({ seed: 90000 + g, courtIndex: g % 5, playerDeck: STARTER_DECK });
  let guard = 0;
  while (!state.winner && guard++ < 12) {
    const forecast = forecastIntent(state);
    if (!forecast.lines.length || forecast.lines.some((l) => !l.text)) forecastOk = false;
    if (forecast.lethal) lethalSeen += 1;
    aiTakeTurn(state, state.active, 0.8);
  }
}
check('forecast produces readable lines', forecastOk, `lethal flagged ${lethalSeen}× in sampled turns`);

// Determinism: same seed, same duel, byte-identical outcome summary.
function outcome(seed) {
  const state = playDuel(seed, 3, STARTER_DECK, []);
  return JSON.stringify({
    winner: state.winner, turn: state.turn,
    you: state.you.life, rival: state.rival.life,
    chain: state.stats.bestChain, log: state.log.map((l) => l.text),
  });
}
check('deterministic from seed', outcome(4242) === outcome(4242));

const totalUnfinished = rows.reduce((s, r) => s + r.unfinished, 0) + fuzzUnfinished;
check('every duel terminates', totalUnfinished === 0, `${totalUnfinished} unfinished`);

console.log('');
console.log(`Balance — ${GAMES} games per matchup, autopilot skill 0.80, drafting between courts`);
console.log('| Matchup | Player win | Avg turns | Avg best chain |');
console.log('|---|---|---|---|');
for (const row of rows) {
  console.log(`| ${row.court} | ${(row.winRate * 100).toFixed(1)}% | ${row.avgTurns.toFixed(1)} | ${row.avgChain.toFixed(2)} |`);
}
console.log(`| Mirror (equal decks/skill) | ${(mirrorWins / GAMES * 100).toFixed(1)}% | ${(mirrorTurns / GAMES).toFixed(1)} | — |`);
console.log(`| Random-legal fuzz (all courts) | ${(fuzzWins / GAMES * 100).toFixed(1)}% | ${(fuzzTurns / GAMES).toFixed(1)} | — |`);
console.log('');
console.log(failures ? `SELFTEST FAILED (${failures})` : 'SELFTEST OK');
process.exitCode = failures ? 1 : 0;
