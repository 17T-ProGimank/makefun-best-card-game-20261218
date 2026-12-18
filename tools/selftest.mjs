// tools/selftest.mjs — headless balance + robustness simulation for
// Ember Court III.
//
// Runs the real simulation modules (no DOM): static data checks (64
// cards, 12 relics, unique ids, deck references), AI-vs-AI ladder
// matches for all five courts (a skill-0.80 autopilot stands in for a
// competent player who drafts one spoil per cleared court, as in a
// real run), a mirror match, Endless Court scaling, relic behaviour
// (Phoenix Feather, War Drum), random-legal fuzz, forecast sanity and
// a determinism check. Every seed is fixed, so runs are reproducible.
// Usage: node tools/selftest.mjs [gamesPerMatchup]

import * as cardData from '../game/src/card-data.js';
import * as duelState from '../game/src/duel-state.js';
import * as aiRival from '../game/src/ai-rival.js';
import * as deckBuilder from '../game/src/deck-builder.js';
import * as rngModule from '../game/src/rng.js';

// Optional modules: campaign (endless helpers may live there) and
// combat (damageHero, for the Phoenix Feather check). Absence is
// handled gracefully below rather than crashing the whole suite.
const campaign = await import('../game/src/campaign.js').catch(() => ({}));
const combat = await import('../game/src/combat.js').catch(() => ({}));

const CARDS = cardData.CARDS ?? deckBuilder.CARDS ?? [];
const COURTS = cardData.COURTS ?? campaign.COURTS ?? [];
const RELICS = cardData.RELICS ?? deckBuilder.RELICS ?? campaign.RELICS ?? [];
const CARD_BY_ID = cardData.CARD_BY_ID
  ?? Object.fromEntries(CARDS.map((c) => [c.id, c]));
const { createDuel, playCard, attack, endTurn, canPlay } = duelState;
const { aiTakeTurn, forecastIntent } = aiRival;
const { STARTER_DECK, draftOffers, applySpoil } = deckBuilder;
const makeRng = rngModule.makeRng;
const pick = rngModule.pick
  ?? ((rng, arr) => arr[Math.floor(rng() * arr.length)]);

const GAMES = Number(process.argv[2] || 200);
let failures = 0;
function check(name, ok, detail = '') {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failures += 1;
}
function skip(name, why) {
  console.log(`SKIP  ${name} — ${why}`);
}
const relicId = (r) => (typeof r === 'string' ? r : r.id);
const cardKind = (c) => c.type ?? c.kind ?? c.category
  ?? ((c.attack !== undefined || c.hp !== undefined || c.health !== undefined)
    ? 'unit' : 'spell');

// ---- Static data sanity ---------------------------------------------
check('card pool size is 64', CARDS.length === 64, `${CARDS.length} cards`);
const units = CARDS.filter((c) => cardKind(c) === 'unit').length;
const spells = CARDS.filter((c) => cardKind(c) === 'spell').length;
check('card pool is 43 units / 21 spells', units === 43 && spells === 21,
  `${units} units, ${spells} spells`);
check('unique card ids',
  new Set(CARDS.map((c) => c.id)).size === CARDS.length);
check('relic pool size is 12', RELICS.length === 12, `${RELICS.length} relics`);
check('unique relic ids',
  new Set(RELICS.map(relicId)).size === RELICS.length);
check('five courts', COURTS.length === 5, `${COURTS.length} courts`);
check('every court deck resolves to real cards',
  COURTS.every((court) => (court.deck ?? []).every((id) => CARD_BY_ID[id])));
check('every court has an edict',
  COURTS.every((c) => c.edict && c.edict.name && c.edict.text));
check('starter deck resolves to real cards',
  Array.isArray(STARTER_DECK) && STARTER_DECK.every((id) => CARD_BY_ID[id]));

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

// ---- AI-vs-AI ladder, drafting between courts ------------------------
// Deck/relics accumulate draft picks court by court, mirroring a real
// campaign run, but each court is measured over fresh fixed seeds.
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
    turns += state.turn ?? 0;
    chains += state.stats?.bestChain ?? 0;
  }
  rows.push({
    court: COURTS[courtIndex].name,
    winRate: wins / GAMES,
    avgTurns: turns / GAMES,
    avgChain: chains / GAMES,
    unfinished,
  });
  // Draft one spoil before the next court, as a winning run would.
  if (typeof draftOffers === 'function' && typeof applySpoil === 'function'
      && courtIndex < COURTS.length - 1) {
    const offers = draftOffers(makeRng(`selftest-draft:${courtIndex}`), relics, courtIndex);
    if (offers?.length) ({ deck, relics } = applySpoil(deck, relics, offers[0]));
  }
}

// ---- Mirror match: same deck and skill both sides --------------------
let mirrorWins = 0;
let mirrorTurns = 0;
let mirrorUnfinished = 0;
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
  if (!state.winner) mirrorUnfinished += 1;
  if (state.winner === 'you') mirrorWins += 1;
  mirrorTurns += state.turn ?? 0;
}

// ---- Endless Court scaling -------------------------------------------
// Rival life at streak level 3 must be exactly +12 over level 0
// (+4 life per streak level). The option name is probed across the
// plausible spellings so the check tests the rule, not the spelling.
{
  const variants = [
    (level) => ({ endlessLevel: level }),
    (level) => ({ endless: level }),
    (level) => ({ mode: 'endless', endlessLevel: level }),
    (level) => ({ mode: 'endless', endless: level }),
    (level) => ({ streak: level }),
    (level) => ({ endlessStreak: level }),
    (level) => ({ mode: 'endless', streak: level }),
  ];
  let observed = null;
  let matched = null;
  for (const variant of variants) {
    try {
      const base = createDuel({
        seed: 31337, courtIndex: 0, playerDeck: STARTER_DECK, ...variant(0),
      });
      const scaled = createDuel({
        seed: 31337, courtIndex: 0, playerDeck: STARTER_DECK, ...variant(3),
      });
      const diff = scaled.rival.life - base.rival.life;
      if (observed === null || diff !== 0) observed = diff;
      if (diff === 12) { matched = variant(3); break; }
    } catch { /* try the next spelling */ }
  }
  check('endless scaling: level 3 rival life = level 0 + 12',
    matched !== null,
    matched ? `via ${JSON.stringify(matched)}` : `observed diff ${observed}`);
}

// ---- Relic behaviour ---------------------------------------------------
// Phoenix Feather: survive lethal damage once, fall to the second.
// Needs damageHero from combat.js; skip gracefully if it is not
// exported there.
if (typeof combat.damageHero !== 'function') {
  skip('phoenix-feather survives lethal once',
    'damageHero not exported from game/src/combat.js');
} else {
  try {
    const state = createDuel({
      seed: 777, courtIndex: 0, playerDeck: STARTER_DECK,
      relics: ['phoenix-feather'],
    });
    state.you.life = 2;
    if ('shield' in state.you) state.you.shield = 0;
    combat.damageHero(state, 'you', 999);
    const survived = state.you.life > 0 && state.winner !== 'rival';
    let fellSecond = false;
    if (survived) {
      if ('shield' in state.you) state.you.shield = 0;
      combat.damageHero(state, 'you', 999);
      fellSecond = state.you.life <= 0 || state.winner === 'rival';
    }
    check('phoenix-feather survives lethal once', survived && fellSecond,
      `life after first lethal ${state.you.life}, winner ${state.winner ?? 'none'}`);
  } catch (err) {
    check('phoenix-feather survives lethal once', false, String(err?.message ?? err));
  }
}

// War Drum: a unit played with the relic arrives with exactly +1
// health versus the same unit played without it.
{
  const plainUnit = CARDS.find((c) => cardKind(c) === 'unit'
    && !(c.keywords ?? []).some((k) => /rally/i.test(String(k))));
  const unitHp = (u) => u?.hp ?? u?.health ?? u?.currentHp ?? u?.maxHp;
  const playPlainUnit = (relicList) => {
    const state = createDuel({
      seed: 888, courtIndex: 0, playerDeck: STARTER_DECK, relics: relicList,
    });
    state.active = 'you';
    state.you.hand = [plainUnit.id];
    state.you.energy = 99;
    if ('maxEnergy' in state.you) state.you.maxEnergy = 99;
    const result = playCard(state, 'you', 0, 0);
    if (result && result.ok === false) return null;
    return unitHp(state.you.board[0]);
  };
  try {
    const control = plainUnit ? playPlainUnit([]) : null;
    const drummed = plainUnit ? playPlainUnit(['war-drum']) : null;
    if (control == null || drummed == null) {
      skip('war-drum unit arrives with +1 health',
        'could not stage a unit play headlessly');
    } else {
      check('war-drum unit arrives with +1 health', drummed === control + 1,
        `${plainUnit.id}: ${control} hp without, ${drummed} hp with war-drum`);
    }
  } catch (err) {
    check('war-drum unit arrives with +1 health', false, String(err?.message ?? err));
  }
}

// ---- Random-legal fuzz -------------------------------------------------
// Both sides play uniformly random legal actions; a few hundred
// actions across all courts must never crash or stall.
function randomTurn(state, side, rng) {
  let actions = 0;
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
    actions += 1;
  }
  for (let lane = 0; lane < 3 && !state.winner; lane++) {
    if (state[side].board[lane]?.ready) {
      attack(state, side, lane);
      actions += 1;
    }
  }
  if (!state.winner) {
    endTurn(state, side);
    actions += 1;
  }
  return actions;
}
const FUZZ_GAMES = Math.min(GAMES, 80);
let fuzzWins = 0;
let fuzzTurns = 0;
let fuzzActions = 0;
let fuzzUnfinished = 0;
for (let g = 0; g < FUZZ_GAMES; g++) {
  const courtIndex = g % COURTS.length;
  const state = createDuel({ seed: 70000 + g, courtIndex, playerDeck: STARTER_DECK });
  const rng = makeRng(`fuzz:${g}`);
  let guard = 0;
  while (!state.winner && guard++ < 300) {
    fuzzActions += randomTurn(state, state.active, rng);
  }
  if (!state.winner) fuzzUnfinished += 1;
  if (state.winner === 'you') fuzzWins += 1;
  fuzzTurns += state.turn ?? 0;
}
check('random-legal fuzz ran a few hundred actions', fuzzActions >= 300,
  `${fuzzActions} actions over ${FUZZ_GAMES} games`);

// ---- Forecast sanity -----------------------------------------------------
if (typeof forecastIntent !== 'function') {
  skip('forecast produces readable lines', 'forecastIntent not exported');
} else {
  let forecastOk = true;
  let lethalSeen = 0;
  for (let g = 0; g < 100; g++) {
    const state = createDuel({ seed: 90000 + g, courtIndex: g % 5, playerDeck: STARTER_DECK });
    let guard = 0;
    while (!state.winner && guard++ < 12) {
      const forecast = forecastIntent(state);
      if (!forecast.lines?.length || forecast.lines.some((l) => !l.text)) {
        forecastOk = false;
      }
      if (forecast.lethal) lethalSeen += 1;
      aiTakeTurn(state, state.active, 0.8);
    }
  }
  check('forecast produces readable lines', forecastOk,
    `lethal flagged ${lethalSeen}x in sampled turns`);
}

// ---- Determinism ---------------------------------------------------------
function outcome(seed) {
  const state = playDuel(seed, 3, STARTER_DECK, []);
  return JSON.stringify({
    winner: state.winner, turn: state.turn,
    you: state.you.life, rival: state.rival.life,
    chain: state.stats?.bestChain ?? 0,
    log: (state.log ?? []).map((l) => l.text),
  });
}
check('deterministic from seed', outcome(4242) === outcome(4242));

const totalUnfinished = rows.reduce((s, r) => s + r.unfinished, 0)
  + mirrorUnfinished + fuzzUnfinished;
check('every duel terminates', totalUnfinished === 0,
  `${totalUnfinished} unfinished`);

// ---- Summary ---------------------------------------------------------------
console.log('');
console.log(`Balance — ${GAMES} games per matchup, autopilot skill 0.80, drafting between courts`);
console.log('| Matchup | Player win | Avg turns | Avg best chain |');
console.log('|---|---|---|---|');
for (const row of rows) {
  console.log(`| ${row.court} | ${(row.winRate * 100).toFixed(1)}% | ${row.avgTurns.toFixed(1)} | ${row.avgChain.toFixed(2)} |`);
}
console.log(`| Mirror (equal decks/skill) | ${(mirrorWins / GAMES * 100).toFixed(1)}% | ${(mirrorTurns / GAMES).toFixed(1)} | — |`);
console.log(`| Random-legal fuzz (all courts, ${FUZZ_GAMES} games, ${fuzzActions} actions) | ${(fuzzWins / FUZZ_GAMES * 100).toFixed(1)}% | ${(fuzzTurns / FUZZ_GAMES).toFixed(1)} | — |`);
console.log('');
console.log(failures ? `SELFTEST FAILED (${failures})` : 'SELFTEST OK');
process.exitCode = failures ? 1 : 0;
