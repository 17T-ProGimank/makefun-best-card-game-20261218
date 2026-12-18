// duel-state.js — the three-lane duel simulation.
//
// Rules in one paragraph: each side has a hero (life + shield), a deck,
// a face-up hand, and one unit slot in each of three lanes (West,
// Court, East). Energy grows by 1 each of your turns (max 6) and
// refills. A unit may attack the turn it arrives, once per turn: it
// strikes the foe across its lane, or the rival hero if that lane is
// empty (a Guard unit must be struck first — with one slot per lane
// that simply means you cannot bypass the unit standing there).
// Same-suit cards played back-to-back build a Rally chain. Fatigue
// after one reshuffle guarantees every duel ends.

import { CARD_BY_ID, COURTS, LANE_NAMES } from './card-data.js';
import { makeRng, shuffle } from './rng.js';
import {
  otherSide, logLine, damageHero, healHero, gainShield,
  damageUnit, applyBurn, tickBurn, rallyLinks, edictIs,
} from './combat.js';

export const MAX_ENERGY = 6;
export const HAND_LIMIT = 8;

function makeHero(deckIds, life) {
  return {
    life, maxLife: life, shield: 0,
    energy: 0, maxEnergy: 0,
    deck: deckIds.slice(), hand: [], discard: [],
    board: [null, null, null],
    fatigue: 0, reshuffled: false, turnsTaken: 0,
  };
}

export function createDuel({ seed = 1, courtIndex = 0, playerDeck, rivalDeck, relics = [], quick = false }) {
  const court = COURTS[Math.max(0, Math.min(COURTS.length - 1, courtIndex))];
  const rng = makeRng(`ember-court:${seed}:${courtIndex}:${quick ? 'quick' : 'campaign'}`);
  const playerLife = 30 + (relics.includes('candle-heart') ? 6 : 0);
  const state = {
    seed, courtIndex, court, quick, rng,
    turn: 1, active: 'you', winner: null,
    you: makeHero(shuffle(rng, playerDeck), playerLife),
    rival: makeHero(shuffle(rng, rivalDeck || court.deck), court.life),
    relics: relics.slice(),
    chain: { suit: null, count: 0 },
    log: [], events: [],
    stats: { cardsPlayed: 0, bestChain: 0, damageDealt: 0 },
  };
  if (relics.includes('tide-pearl')) state.you.shield += 4;
  // Opening hands: the challenger draws 5, the rival 5 face-up. Cheap
  // openers are guaranteed so turn one always has a real decision.
  drawOpeningHand(state, 'you', 5);
  drawOpeningHand(state, 'rival', 5);
  logLine(state, `${court.name} — ${court.place}.`, 'big');
  logLine(state, `${court.edict.name}: ${court.edict.text}`, 'edict');
  logLine(state, `“${court.taunt}”`, 'taunt');
  startTurn(state, 'you');
  return state;
}

function drawOpeningHand(state, side, count) {
  const hero = state[side];
  // Pull up to two cheap cards (cost ≤ 2) to the front of the deck.
  const cheap = hero.deck.filter((id) => CARD_BY_ID[id].cost <= 2).slice(0, 2);
  hero.deck = [...cheap, ...hero.deck.filter((id) => !cheap.includes(id))];
  for (let i = 0; i < count; i++) drawCard(state, side, true);
}

export function drawCard(state, side, opening = false) {
  const hero = state[side];
  if (hero.hand.length >= HAND_LIMIT) {
    logLine(state, `${side === 'you' ? 'Your' : 'Rival'} hand is full — draw skipped.`, 'info');
    return null;
  }
  if (hero.deck.length === 0) {
    if (!hero.reshuffled && hero.discard.length > 0) {
      hero.deck = shuffle(state.rng, hero.discard);
      hero.discard = [];
      hero.reshuffled = true;
      logLine(state, 'The discard pile is reshuffled into the deck.', 'info');
    } else {
      hero.fatigue += 1;
      logLine(state, `Fatigue! ${side === 'you' ? 'You take' : 'Rival takes'} ${hero.fatigue}.`, 'bad');
      damageHero(state, side, hero.fatigue, 'fatigue');
      return null;
    }
  }
  const id = hero.deck.pop();
  hero.hand.push(id);
  if (!opening) state.events.push({ type: 'draw', side, cardId: id });
  return id;
}

export function startTurn(state, side) {
  const hero = state[side];
  state.active = side;
  hero.turnsTaken += 1;
  hero.maxEnergy = Math.min(MAX_ENERGY, hero.maxEnergy + 1);
  hero.energy = hero.maxEnergy;
  for (const unit of hero.board) if (unit) unit.ready = true;
  state.chain = { suit: null, count: 0 };
  if (edictIs(state, 'throne-tax') && hero.turnsTaken > 1) {
    logLine(state, 'Throne Edict: the court demands 1 life.', 'edict');
    damageHero(state, side, 1, 'edict');
    if (state.winner) return;
  }
  const draws = hero.turnsTaken === 1 ? 0 : 1;
  for (let i = 0; i < draws; i++) drawCard(state, side);
  if (side === 'you' && hero.turnsTaken === 1 && state.relics.includes('gilded-key')) {
    drawCard(state, side);
    logLine(state, 'Gilded Key: you draw an extra card.', 'good');
  }
}

export function canPlay(state, side, handIndex, lane) {
  if (state.winner || state.active !== side) return { ok: false, why: 'Not your turn.' };
  const hero = state[side];
  const cardId = hero.hand[handIndex];
  if (!cardId) return { ok: false, why: 'No such card.' };
  const card = CARD_BY_ID[cardId];
  if (card.cost > hero.energy) return { ok: false, why: `Needs ${card.cost} energy.` };
  if (card.kind === 'unit') {
    if (lane == null || lane < 0 || lane > 2) return { ok: false, why: 'Choose a lane.' };
    if (hero.board[lane]) return { ok: false, why: `${LANE_NAMES[lane]} is occupied.` };
  } else if (card.target === 'lane') {
    if (lane == null || lane < 0 || lane > 2) return { ok: false, why: 'Choose a lane.' };
    if (!state[otherSide(side)].board[lane]) return { ok: false, why: 'No foe stands in that lane.' };
  }
  return { ok: true, card };
}

export function playCard(state, side, handIndex, lane) {
  const check = canPlay(state, side, handIndex, lane);
  if (!check.ok) return check;
  const card = check.card;
  const hero = state[side];
  const foe = otherSide(side);
  hero.hand.splice(handIndex, 1);
  hero.energy -= card.cost;
  // Rally chain bookkeeping: same suit as the previous card this turn.
  if (state.chain.suit === card.suit) state.chain.count += 1;
  else state.chain = { suit: card.suit, count: 1 };
  state.stats.bestChain = Math.max(state.stats.bestChain, state.chain.count);
  if (side === 'you') state.stats.cardsPlayed += 1;
  const who = side === 'you' ? 'You play' : `${state.court.name} plays`;
  logLine(state, `${who} ${card.name}${state.chain.count > 1 ? ` (chain ×${state.chain.count})` : ''}.`,
    side === 'you' ? 'good' : 'bad');
  state.events.push({ type: 'play', side, cardId: card.id, lane });

  if (card.kind === 'unit') {
    const links = card.keywords.includes('Rally') ? rallyLinks(state, side, state.chain.count) : 0;
    const unit = {
      cardId: card.id, name: card.name, suit: card.suit, motif: card.motif,
      atk: card.atk + links, hp: card.hp + links, maxHp: card.hp + links,
      keywords: card.keywords.slice(), shield: card.shield || 0,
      burn: 0, ready: true, rallyBonus: links,
    };
    hero.board[lane] = unit;
    if (links > 0) logLine(state, `Rally! ${card.name} arrives +${links}/+${links}.`, 'good');
  } else {
    resolveSpell(state, side, card, lane);
    hero.discard.push(card.id);
  }
  // On-play keyword effects shared by units and spells.
  if (card.draw) for (let i = 0; i < card.draw; i++) drawCard(state, side);
  if (card.mend) healHero(state, side, card.mend, card.name);
  if (card.kind === 'unit' && card.shield) {
    // Unit shield sits on the unit (already set); nothing for the hero.
  }
  if (state[foe].life <= 0 && !state.winner) state.winner = side;
  return { ok: true, card };
}

function resolveSpell(state, side, card, lane) {
  const foe = otherSide(side);
  if (card.target === 'lane') {
    damageUnit(state, foe, lane, card.damage || 0, card.name);
    if (card.burn) applyBurn(state, foe, lane, card.burn, side);
  } else if (card.target === 'all') {
    for (let l = 0; l < 3; l++) {
      if (state[foe].board[l]) {
        damageUnit(state, foe, l, card.damage || 0, card.name);
        if (card.burn) applyBurn(state, foe, l, card.burn, side);
      }
    }
  } else if (card.target === 'hero') {
    damageHero(state, foe, card.damage || 0, card.name);
    if (side === 'you') state.stats.damageDealt += card.damage || 0;
  }
  if (card.heal) healHero(state, side, card.heal, card.name);
  if (card.shield) gainShield(state, side, card.shield, card.name);
}

export function attack(state, side, lane) {
  if (state.winner || state.active !== side) return { ok: false, why: 'Not your turn.' };
  const unit = state[side].board[lane];
  if (!unit) return { ok: false, why: 'No unit in that lane.' };
  if (!unit.ready) return { ok: false, why: `${unit.name} already attacked.` };
  const foe = otherSide(side);
  unit.ready = false;
  const defender = state[foe].board[lane];
  state.events.push({ type: 'attack', side, lane, target: defender ? 'unit' : 'hero' });
  if (defender) {
    logLine(state, `${unit.name} (${unit.atk}) clashes with ${defender.name} (${defender.atk}) in the ${LANE_NAMES[lane]}.`,
      side === 'you' ? 'good' : 'bad');
    const overflow = damageUnit(state, foe, lane, unit.atk, unit.name);
    if (unit.keywords.includes('Pierce') && overflow > 0) {
      logLine(state, `Pierce! ${overflow} spills onto the ${foe === 'rival' ? 'rival' : 'your'} hero.`, 'big');
      damageHero(state, foe, overflow, 'pierce');
      if (side === 'you') state.stats.damageDealt += overflow;
    }
    if (unit.burn || unit.keywords.includes('Burn')) {
      const burnCard = CARD_BY_ID[unit.cardId];
      if (burnCard.burn) applyBurn(state, foe, lane, burnCard.burn, side);
    }
    // The defender strikes back if it survived.
    const stillThere = state[foe].board[lane];
    if (stillThere) damageUnit(state, side, lane, stillThere.atk, stillThere.name);
  } else {
    logLine(state, `${unit.name} strikes the ${foe === 'rival' ? 'rival' : 'your'} hero for ${unit.atk}!`,
      side === 'you' ? 'good' : 'bad');
    damageHero(state, foe, unit.atk, unit.name);
    if (side === 'you') state.stats.damageDealt += unit.atk;
  }
  return { ok: true };
}

export function endTurn(state, side) {
  if (state.winner) return;
  tickBurn(state, side);
  if (state.winner) return;
  const next = otherSide(side);
  if (next === 'you') state.turn += 1;
  startTurn(state, next);
}

export function readyAttackers(state, side) {
  return state[side].board
    .map((unit, lane) => (unit && unit.ready ? lane : -1))
    .filter((lane) => lane >= 0);
}
