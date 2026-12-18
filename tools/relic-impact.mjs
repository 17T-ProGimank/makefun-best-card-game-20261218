// relic-impact.mjs — are the twelve relics worth drafting?
//
// A relic pool only works if no single relic is an automatic pick
// and none is a trap. Round III doubles the pool from six to twelve,
// so this tool prices every relic the direct way: the skill-0.80
// autopilot plays the same seeded ladder of duels (all five courts,
// campaign-grown deck) once with no relic and once with each relic
// alone, and we compare win rates on identical seeds. Paired seeds
// matter — the same shuffles and AI noise face both sides of the
// comparison, so a delta is the relic talking, not the draw.
//
// Usage: node tools/relic-impact.mjs [gamesPerCourt]
// Deterministic from fixed seeds; methodology.md records the table.

import { CARDS, COURTS, RELICS } from '../game/src/card-data.js';
import { createDuel } from '../game/src/duel-state.js';
import { aiTakeTurn } from '../game/src/ai-rival.js';
import { STARTER_DECK, draftOffers, applySpoil } from '../game/src/deck-builder.js';
import { makeRng } from '../game/src/rng.js';

const GAMES = Math.max(5, Number(process.argv[2] || 40));
const PLAYER_SKILL = 0.8;

// The campaign-grown deck from the endless simulation: starter plus
// five drafted spoils, fixed once so every relic faces the same deck.
function grownDeck() {
  let deck = STARTER_DECK.slice();
  let relics = [];
  for (let court = 0; court < COURTS.length; court += 1) {
    const rng = makeRng(`relic-impact:grown:${court}`);
    const offers = draftOffers(rng, relics, court);
    if (offers.length) ({ deck, relics } = applySpoil(deck, relics, offers[0]));
  }
  return deck;
}

const DECK = grownDeck();

function playDuel(seed, courtIndex, relics) {
  const state = createDuel({
    seed, courtIndex, playerDeck: DECK, relics,
  });
  let guard = 0;
  while (!state.winner && guard < 200) {
    guard += 1;
    if (state.active === 'you') aiTakeTurn(state, 'you', PLAYER_SKILL);
    else aiTakeTurn(state, 'rival', state.court.skill);
  }
  return state.winner === 'you';
}

// Win rate across every court on the paired seed ladder.
function winRate(relics) {
  let wins = 0;
  let games = 0;
  for (let court = 0; court < COURTS.length; court += 1) {
    for (let g = 0; g < GAMES; g += 1) {
      const seed = 55000 + court * 1000 + g * 37;
      if (playDuel(seed, court, relics)) wins += 1;
      games += 1;
    }
  }
  return { wins, games, pct: (100 * wins) / games };
}

const baseline = winRate([]);
console.log(`Relic impact — ${GAMES} games per court, ${baseline.games} duels per relic, paired seeds`);
console.log(`baseline (no relic): ${baseline.pct.toFixed(1)}% wins`);
console.log('');
console.log('| Relic | Effect | Win rate | Delta |');
console.log('|---|---|---|---|');

const rows = RELICS.map((relic) => {
  const result = winRate([relic.id]);
  return { relic, ...result, delta: result.pct - baseline.pct };
});
rows.sort((a, b) => b.delta - a.delta);
for (const row of rows) {
  const sign = row.delta >= 0 ? '+' : '';
  console.log(
    `| ${row.relic.name} | ${row.relic.text} | ${row.pct.toFixed(1)}% | ${sign}${row.delta.toFixed(1)} pts |`,
  );
}

const best = rows[0];
const worst = rows[rows.length - 1];
console.log('');
console.log(`pool: ${CARDS.length} cards, ${RELICS.length} relics`);
console.log(`strongest alone: ${best.relic.name} (${best.delta >= 0 ? '+' : ''}${best.delta.toFixed(1)} pts)`);
console.log(`weakest alone: ${worst.relic.name} (${worst.delta >= 0 ? '+' : ''}${worst.delta.toFixed(1)} pts)`);
console.log(
  'Read small deltas as noise: with paired seeds a couple of points is ' +
  'a handful of duels. The check that matters is the spread — no relic ' +
  'should tower over the pool, and none should be worse than taking a card.',
);
