// ai-rival.js — the rival court's brain, and the autopilot the balance
// self-test uses for both sides. One action per call so the UI can
// animate the rival's turn step by step: aiStep returns a description
// of what it did, or null when the side is done and should end its turn.
//
// Skill (0..1) blends sharp play with mistakes: low-skill rivals pick
// randomly among decent moves, high-skill rivals evaluate every play
// and attack, hunt lethal, trade efficiently and protect their hero.

import { CARD_BY_ID } from './card-data.js';
import { boardAttack, boardHealth, canAttack, foeOf, hasLethal, resolveAttack } from './combat.js';
import { firstFreeLane, playBlocker, playCard } from './duel-state.js';

/** Static value of a card in hand, before board context. */
export function cardValue(card) {
  if (card.type === 'unit') {
    let v = card.atk * 1.15 + card.hp * 0.95;
    if (card.keywords.includes('guard')) v += 1.2;
    if (card.keywords.includes('pierce')) v += 0.8;
    if (card.keywords.includes('draw')) v += 1.6;
    if (card.keywords.includes('mend')) v += 1.0;
    if (card.keywords.includes('shield')) v += 1.0;
    if (card.arrivalDamage) v += card.arrivalDamage * 0.9;
    return v;
  }
  if (card.type === 'relic') return 5.5;
  const fx = card.effect;
  switch (fx.kind) {
    case 'damageLane': return fx.amount * 1.25;
    case 'damageHero': return fx.amount * 1.3;
    case 'damageAllUnits': return fx.amount * 2.2;
    case 'damageAllBoth': return fx.amount * 1.6;
    case 'healHero': return fx.amount * 0.8;
    case 'shieldHero': return fx.amount * 0.9 + 1.2;
    case 'shieldUnits': return fx.amount * 1.8;
    case 'buffUnits': return 4.5;
    case 'draw': return fx.amount * 1.8;
    default: return 2;
  }
}

/** Score a position from `sideKey`'s perspective (higher is better). */
export function evaluate(duel, sideKey) {
  const me = duel[sideKey];
  const foe = duel[foeOf(sideKey)];
  if (duel.winner === sideKey) return 10000;
  if (duel.winner) return -10000;
  let score = 0;
  score += (me.life + me.shield) * 1.6;
  score -= (foe.life + foe.shield) * 1.9; // aggression wins races
  score += boardAttack(me) * 1.25 + boardHealth(me) * 0.8;
  score -= boardAttack(foe) * 1.35 + boardHealth(foe) * 0.85;
  score += me.hand.length * 0.9 - foe.hand.length * 0.7;
  score += me.relics.length * 2.2;
  // Guards protecting a low hero are worth extra.
  if (me.life <= 12) {
    score += me.board.filter((u) => u && CARD_BY_ID[u.id].keywords.includes('guard')).length * 2;
  }
  return score;
}

/** Every legal play right now: {handIndex, lane, score}. */
function legalPlays(duel, sideKey) {
  const side = duel[sideKey];
  const foe = duel[foeOf(sideKey)];
  const plays = [];
  side.hand.forEach((inst, handIndex) => {
    const card = CARD_BY_ID[inst.id];
    if (card.cost > side.energy) return;
    if (card.type === 'unit') {
      for (let lane = 0; lane < 3; lane += 1) {
        if (side.board[lane]) continue;
        let score = cardValue(card) - card.cost * 0.55;
        // Prefer lanes facing a foe we can trade up into, or an open
        // lane when racing; guards prefer lanes facing big attackers.
        const facing = foe.board[lane];
        if (facing && card.atk >= facing.hp) score += 1.6;
        if (facing && card.keywords.includes('guard')) score += facing.atk * 0.35;
        if (!facing) score += 0.7;
        if (card.keywords.includes('rally') && side.chainSuit === card.suit) {
          score += side.chainCount * 1.4;
        }
        plays.push({ handIndex, lane, score, card });
      }
    } else {
      // Spells: hold board-wipes until they hit something worthwhile.
      let score = cardValue(card) - card.cost * 0.55;
      const fx = card.effect;
      if (fx.kind === 'damageAllUnits' || fx.kind === 'damageAllBoth') {
        const targets = foe.board.filter(Boolean).length;
        if (targets === 0) score -= 6;
        else score += targets * 1.5;
      }
      if (fx.kind === 'healHero' && side.life > side.maxLife - 4) score -= 5;
      if (fx.kind === 'buffUnits' && side.board.filter(Boolean).length === 0) score -= 6;
      if (fx.kind === 'shieldUnits' && side.board.filter(Boolean).length === 0) score -= 6;
      if (fx.kind === 'damageHero' && foe.life <= fx.amount + foe.shield) score += 50;
      // Lane spells aim at the biggest foe unit they can kill.
      let lane = -1;
      if (fx.kind === 'damageLane') {
        let best = -1;
        foe.board.forEach((u, l) => {
          if (u && u.hp <= fx.amount && u.atk > best) { best = u.atk; lane = l; }
        });
        if (lane >= 0) score += 2;
      }
      plays.push({ handIndex, lane, score, card });
    }
  });
  return plays;
}

/** Every legal attack right now: {lane, score}. */
function legalAttacks(duel, sideKey) {
  const foe = duel[foeOf(sideKey)];
  const attacks = [];
  for (let lane = 0; lane < 3; lane += 1) {
    if (!canAttack(duel, sideKey, lane)) continue;
    const unit = duel[sideKey].board[lane];
    const defender = foe.board[lane];
    let score;
    if (!defender) {
      score = 3 + unit.atk * 1.3; // face damage is progress
      if (unit.atk >= foe.life + foe.shield) score += 100; // lethal
    } else {
      const kills = unit.atk >= defender.hp + defender.shield;
      const dies = defender.atk >= unit.hp + unit.shield;
      score = 1;
      if (kills && !dies) score += 4 + defender.atk; // free trade up
      else if (kills && dies) score += defender.atk - unit.atk + 1.5;
      else if (!kills && dies) score -= 3.5; // suicidal chip
      else score += 0.8;
      if (CARD_BY_ID[unit.id].keywords.includes('pierce') && kills) score += 1.5;
    }
    attacks.push({ lane, score });
  }
  return attacks;
}

/**
 * Take one AI action for `sideKey`. Returns {type:'play'|'attack', ...}
 * or null when nothing worthwhile remains (caller ends the turn).
 * Plays come before attacks so buffs and Rally chains land first,
 * except when lethal is on the table.
 */
export function aiStep(duel, sideKey, skill = 0.7) {
  if (duel.winner || duel.active !== sideKey) return null;
  const rng = duel.rng;
  const plays = legalPlays(duel, sideKey).filter(
    (p) => !playBlocker(duel, sideKey, p.handIndex, p.lane),
  );
  const attacks = legalAttacks(duel, sideKey);

  const pickBest = (options) => {
    if (!options.length) return null;
    const sorted = options.slice().sort((a, b) => b.score - a.score);
    // Skill: sharp rivals take the best; careless ones wander.
    if (rng.chance(skill)) return sorted[0];
    const window = sorted.slice(0, Math.min(3, sorted.length));
    return rng.pick(window);
  };

  if (hasLethal(duel, sideKey) && attacks.length) {
    const best = pickBest(attacks);
    resolveAttack(duel, sideKey, best.lane);
    return { type: 'attack', lane: best.lane };
  }

  const bestPlay = pickBest(plays);
  if (bestPlay && bestPlay.score > -1) {
    const cardId = duel[sideKey].hand[bestPlay.handIndex].id;
    if (playCard(duel, sideKey, bestPlay.handIndex, bestPlay.lane)) {
      return { type: 'play', cardId, lane: bestPlay.lane };
    }
  }
  const bestAttack = pickBest(attacks.filter((a) => a.score > -2));
  if (bestAttack) {
    resolveAttack(duel, sideKey, bestAttack.lane);
    return { type: 'attack', lane: bestAttack.lane };
  }
  // Last resort: dump any affordable card rather than waste energy.
  const dump = plays.find((p) => p.card.type !== 'unit')
    || (firstFreeLane(duel[sideKey]) >= 0 ? plays[0] : null);
  if (dump && skill < 0.9) {
    const cardId = duel[sideKey].hand[dump.handIndex].id;
    if (playCard(duel, sideKey, dump.handIndex, dump.lane)) {
      return { type: 'play', cardId, lane: dump.lane };
    }
  }
  return null;
}

/** Play a whole AI turn (self-test / fast-forward). Returns action count. */
export function aiTakeTurn(duel, sideKey, skill = 0.7, maxActions = 40) {
  let actions = 0;
  while (actions < maxActions && aiStep(duel, sideKey, skill)) actions += 1;
  return actions;
}
