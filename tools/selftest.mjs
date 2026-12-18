// selftest.mjs — balance + robustness simulation for Ember Court.
// Plays AI-vs-AI duels headlessly through the real game modules:
//   1. Campaign ladder: starter deck (AI skill 0.75, standing in for a
//      competent player) vs each rival court at its own skill.
//   2. Mirror match: identical decks, equal skill — first-player check.
//   3. Random-legal fuzz: random plays/attacks must never crash and
//      every duel must terminate (fatigue guarantees an ending).
// Run: node tools/selftest.mjs [gamesPerMatchup]

import { CARDS, RIVALS, STARTER_DECK, expandRecipe } from '../game/src/card-data.js';
import { aiStep } from '../game/src/ai-rival.js';
import { canAttack, resolveAttack } from '../game/src/combat.js';
import { createDuel, endTurn, playCard } from '../game/src/duel-state.js';
import { createRng } from '../game/src/rng.js';

const GAMES = Number(process.argv[2] || 200);
const MAX_TURNS = 80;
let failures = 0;

function assert(condition, message) {
  if (!condition) {
    failures += 1;
    console.error(`FAIL: ${message}`);
  }
}

/** Play one AI-vs-AI duel to completion; returns the finished duel. */
function playAiDuel({ seed, courtIndex, playerSkill, rivalSkill, playerDeck, playerRelics }) {
  const duel = createDuel({ seed, courtIndex, playerDeck, playerRelics });
  let guard = 0;
  while (!duel.winner && duel.turn <= MAX_TURNS && guard < 4000) {
    guard += 1;
    const side = duel.active;
    const skill = side === 'player' ? playerSkill : rivalSkill;
    let actions = 0;
    while (actions < 40 && aiStep(duel, side, skill)) actions += 1;
    if (!duel.winner) endTurn(duel);
  }
  return duel;
}

/** Random legal moves: pick random affordable cards and attacks. */
function playRandomDuel(seed, courtIndex) {
  const duel = createDuel({ seed, courtIndex });
  const rng = createRng(seed ^ 0x5eed);
  let guard = 0;
  while (!duel.winner && duel.turn <= MAX_TURNS && guard < 4000) {
    guard += 1;
    const side = duel.active;
    let moved = true;
    let steps = 0;
    while (moved && steps < 30 && !duel.winner) {
      steps += 1;
      moved = false;
      const hand = duel[side].hand;
      const order = rng.shuffled(hand.map((_, i) => i));
      for (const index of order) {
        const lanes = rng.shuffled([0, 1, 2, -1]);
        for (const lane of lanes) {
          if (playCard(duel, side, index, lane)) {
            moved = true;
            break;
          }
        }
        if (moved) break;
      }
      if (!moved) {
        const lanes = rng.shuffled([0, 1, 2]);
        for (const lane of lanes) {
          if (canAttack(duel, side, lane)) {
            resolveAttack(duel, side, lane);
            moved = true;
            break;
          }
        }
      }
    }
    if (!duel.winner) endTurn(duel);
  }
  return duel;
}

function summarise(label, duels) {
  const wins = duels.filter((d) => d.winner === 'player').length;
  const unfinished = duels.filter((d) => !d.winner).length;
  const avgTurns = duels.reduce((s, d) => s + d.turn, 0) / duels.length;
  const avgChain = duels.reduce((s, d) => s + d.stats.bestChain, 0) / duels.length;
  console.log(
    `${label.padEnd(46)} player win ${(100 * wins / duels.length).toFixed(1).padStart(5)}%`
    + ` · avg turns ${avgTurns.toFixed(1)} · avg best chain ${avgChain.toFixed(2)}`
    + (unfinished ? ` · UNFINISHED ${unfinished}` : ''),
  );
  assert(unfinished === 0, `${label}: ${unfinished} duels never finished`);
  return wins / duels.length;
}

console.log(`Ember Court self-test — ${CARDS.length} cards, ${GAMES} games per matchup\n`);

// 1. Campaign ladder with the starter deck, then with a drafted deck.
const starterDeck = expandRecipe(STARTER_DECK);
// One draft pick per cleared court, as in a real campaign run.
const draftPicks = ['comet-rider', 'pearl-oracle', 'furnace-knight', 'pyre-dragon'];
const draftedDeck = [...starterDeck, ...draftPicks];
const ladderRates = [];
RIVALS.forEach((rival, courtIndex) => {
  const duels = [];
  for (let g = 0; g < GAMES; g += 1) {
    duels.push(playAiDuel({
      seed: 100000 + courtIndex * 10000 + g,
      courtIndex,
      playerSkill: 0.75,
      rivalSkill: rival.skill,
      playerDeck: [...starterDeck, ...draftPicks.slice(0, courtIndex)],
      playerRelics: courtIndex >= 4 ? ['glass-anchor'] : [],
    }));
  }
  ladderRates.push(summarise(
    `Court ${courtIndex + 1} ${rival.name} (skill ${rival.skill})`, duels,
  ));
});

// 2. Mirror match for first-player advantage.
{
  const duels = [];
  for (let g = 0; g < GAMES; g += 1) {
    duels.push(playAiDuel({
      seed: 555000 + g, courtIndex: 2, playerSkill: 0.75, rivalSkill: 0.75,
      playerDeck: expandRecipe(RIVALS[2].deck),
    }));
  }
  const rate = summarise('Mirror match (Warden deck both sides)', duels);
  assert(rate > 0.3 && rate < 0.75, `mirror win rate ${rate} suggests a broken first-player edge`);
}

// 3. Random-legal fuzz across all courts.
{
  const duels = [];
  for (let g = 0; g < GAMES; g += 1) {
    duels.push(playRandomDuel(777000 + g, g % RIVALS.length));
  }
  summarise('Random-legal fuzz (all courts)', duels);
}

// 4. Determinism: same seed, same outcome, byte for byte on key fields.
{
  const run = () => {
    const d = playAiDuel({
      seed: 424242, courtIndex: 4, playerSkill: 0.8, rivalSkill: 0.95,
      playerDeck: draftedDeck,
    });
    return JSON.stringify({
      winner: d.winner, turn: d.turn,
      playerLife: d.player.life, rivalLife: d.rival.life, stats: d.stats,
    });
  };
  assert(run() === run(), 'same seed produced different duels');
  console.log('Determinism check: same seed → identical duel ✓');
}

console.log(`\nLadder win rates: ${ladderRates.map((r) => `${(r * 100).toFixed(0)}%`).join(' → ')}`);
if (failures) {
  console.error(`\nSELFTEST FAILED (${failures} assertion(s))`);
  process.exit(1);
}
console.log('SELFTEST PASSED');
