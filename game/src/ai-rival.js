// ai-rival.js — rival decisions and the FORECAST panel brain.
//
// The rival's hand is face-up, and the forecast makes that promise
// explicit: forecastIntent() reads the visible hand, both boards and
// next turn's energy, then predicts in short plain lines what the
// rival will likely play and where its attacks land. It scores with
// the same function the AI itself uses, so the read is honest —
// skill noise aside, the panel says what the rival tries to do.
// Round III shortens the wording so the HUD can set it larger.

import { CARD_BY_ID, LANE_NAMES } from './card-data.js';
import { canPlay, playCard, attack, endTurn, MAX_ENERGY } from './duel-state.js';
import { otherSide, boardAttack } from './combat.js';
import { chance } from './rng.js';

// How much the AI values playing this card into this lane right now.
export function scorePlay(state, side, card, lane) {
  const foe = otherSide(side);
  let score = card.cost * 1.6;
  if (card.kind === 'unit') {
    score += card.atk * 1.5 + card.hp * 0.9;
    if (card.keywords.includes('Guard')) score += 2;
    if (card.keywords.includes('Pierce')) score += 1.5;
    if (card.keywords.includes('Rally') && state.chain.suit === card.suit) score += 3;
    const across = state[foe].board[lane];
    if (!across) score += card.atk * 0.8; // open lane means hero damage
    else if (card.atk >= across.hp) score += 3; // favourable trade
    else if (across.atk >= card.hp) score -= 1.5; // dies for free
  } else {
    if (card.target === 'lane') {
      const target = state[foe].board[lane];
      if (!target) return -Infinity;
      score += Math.min(card.damage || 0, target.hp) * 1.6;
      if ((card.damage || 0) >= target.hp) score += 3;
    } else if (card.target === 'all') {
      const foes = state[foe].board.filter(Boolean);
      if (foes.length === 0) return -Infinity;
      score += foes.length * (card.damage || 0) * 1.2;
    } else if (card.target === 'hero') {
      score += (card.damage || 0) * 1.4;
      if ((card.damage || 0) >= state[foe].life + state[foe].shield) score += 50; // lethal
    }
    if (card.draw) score += card.draw * 1.8;
    if (card.heal || card.mend) {
      const missing = state[side].maxLife - state[side].life;
      score += Math.min(missing, (card.heal || 0) + (card.mend || 0)) * 0.7;
    }
    if (card.shield) score += card.shield * 0.6;
  }
  if (card.draw) score += card.draw * 1.2;
  if (card.mend) score += Math.min(state[side].maxLife - state[side].life, card.mend) * 0.6;
  return score;
}

function bestPlay(state, side, skill) {
  const hero = state[side];
  let best = null;
  for (let i = 0; i < hero.hand.length; i++) {
    const card = CARD_BY_ID[hero.hand[i]];
    const lanes = card.kind === 'unit' || card.target === 'lane' ? [0, 1, 2] : [null];
    for (const lane of lanes) {
      if (!canPlay(state, side, i, lane).ok) continue;
      let score = scorePlay(state, side, card, lane);
      // Skill is read-noise: weaker rivals misjudge close calls.
      score += (1 - skill) * (chance(state.rng, 0.5) ? 2.4 : -2.4);
      if (!best || score > best.score) best = { handIndex: i, lane, card, score };
    }
  }
  return best && best.score > 0.5 ? best : null;
}

// Play one full turn for `side` synchronously. The self-test and the
// live rival turn both run through here; the UI animates the events.
export function aiTakeTurn(state, side, skill) {
  let guard = 0;
  while (!state.winner && guard++ < 24) {
    const play = bestPlay(state, side, skill);
    if (!play) break;
    const result = playCard(state, side, play.handIndex, play.lane);
    if (!result.ok) break;
  }
  for (let lane = 0; lane < 3 && !state.winner; lane++) {
    const unit = state[side].board[lane];
    if (unit && unit.ready) attack(state, side, lane);
  }
  if (!state.winner) endTurn(state, side);
}

// ---- FORECAST: readable rival intent for the player's turn ---------
// Predicts the rival's next turn from public information only: its
// face-up hand, both boards, and the energy it will have. Returns
// short lines for the HUD plus a threat rating. Line wording is kept
// terse ("▸ Ash Lancer (3) → West") so the panel font can grow.
export function forecastIntent(state) {
  const rival = state.rival;
  const nextEnergy = Math.min(MAX_ENERGY, rival.maxEnergy + 1);
  const lines = [];
  // Greedy spend simulation over the visible hand (no state mutation):
  // repeatedly take the best-scoring affordable card, as the AI would.
  const hand = rival.hand.map((id) => CARD_BY_ID[id]);
  const occupied = rival.board.map((u) => Boolean(u));
  let energy = nextEnergy;
  const planned = [];
  let chainSuit = null;
  for (let step = 0; step < 6; step++) {
    let best = null;
    for (const card of hand) {
      if (planned.includes(card) || card.cost > energy) continue;
      const lanes = card.kind === 'unit' || card.target === 'lane' ? [0, 1, 2] : [null];
      for (const lane of lanes) {
        if (card.kind === 'unit' && occupied[lane]) continue;
        if (card.target === 'lane' && !state.you.board[lane]) continue;
        const fake = { ...state, chain: { suit: chainSuit, count: chainSuit ? 1 : 0 } };
        const score = scorePlay(fake, 'rival', card, lane);
        if (score > 0.5 && (!best || score > best.score)) best = { card, lane, score };
      }
    }
    if (!best) break;
    planned.push(best.card);
    energy -= best.card.cost;
    chainSuit = best.card.suit;
    if (best.card.kind === 'unit' && best.lane != null) occupied[best.lane] = true;
    const where = best.lane != null ? ` → ${LANE_NAMES[best.lane].replace(' Lane', '')}` : '';
    lines.push({ icon: '▸', text: `${best.card.name} (${best.card.cost})${where}` });
  }
  if (planned.length === 0) {
    lines.push({ icon: '▸', text: rival.hand.length
      ? `Holds ${rival.hand.length} — none playable at ${nextEnergy}⚡`
      : 'Empty hand — draws 1' });
  }
  // Attack forecast from the units already standing, lane by lane.
  let heroDamage = 0;
  const laneNotes = [];
  for (let lane = 0; lane < 3; lane++) {
    const attacker = rival.board[lane];
    if (!attacker || !attacker.atk) continue;
    const defender = state.you.board[lane];
    if (!defender) {
      heroDamage += attacker.atk;
      laneNotes.push(`${LANE_NAMES[lane].replace(' Lane', '')} open: ${attacker.atk} to hero`);
    } else if (attacker.atk >= defender.hp + defender.shield) {
      laneNotes.push(`${attacker.name} kills ${defender.name}`);
    }
  }
  if (laneNotes.length) lines.push({ icon: '⚔', text: laneNotes.join(' · ') });
  const boardTotal = boardAttack(state, 'rival');
  const lethal = heroDamage >= state.you.life + state.you.shield && heroDamage > 0;
  let threat = 'calm';
  if (lethal) threat = 'LETHAL — block or heal!';
  else if (heroDamage >= 8) threat = 'heavy pressure';
  else if (heroDamage >= 4 || boardTotal >= 9) threat = 'pressure building';
  else if (boardTotal > 0) threat = 'contained';
  lines.push({ icon: '◎', text: `Atk ${boardTotal} · ${nextEnergy}⚡ next · ${threat}` });
  return { lines: lines.slice(0, 4), heroDamage, boardTotal, nextEnergy, threat, lethal };
}
