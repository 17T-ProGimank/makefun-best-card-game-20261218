// duel-state.js — the three-lane duel simulation, Ember Court III.
//
// The rules in brief: each side fields a hero (life + shield), a
// deck, a face-up hand, and one unit slot in each of three lanes
// (West, Court, East). Energy grows by 1 on each of your turns (cap
// 6) and refills. A unit may attack the turn it arrives, once per
// turn, striking the foe across its lane — or the rival hero when
// that lane stands empty (a Guard unit is simply the unit you cannot
// bypass). Playing same-suit cards back-to-back builds a Rally chain.
// One reshuffle, then fatigue, guarantees every duel ends.
//
// Round III adds the Endless Court: pass `endless: n` (n ≥ 1) and the
// rival gains +4 life and +0.02 skill per level, capped at 0.98.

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

export function createDuel({
  seed = 1, courtIndex = 0, playerDeck, rivalDeck,
  relics = [], quick = false, endless = 0,
}) {
  const baseCourt = COURTS[Math.max(0, Math.min(COURTS.length - 1, courtIndex))];
  // Copy the court record: Endless scaling must never mutate COURTS,
  // and the AI reads its skill from state.court.skill.
  const court = endless > 0
    ? { ...baseCourt, skill: Math.min(0.98, baseCourt.skill + 0.02 * endless) }
    : { ...baseCourt };
  const rng = makeRng(`ember-court:${seed}:${courtIndex}:${quick ? 'quick' : 'campaign'}`);
  const playerLife = 30 + (relics.includes('candle-heart') ? 6 : 0);
  const rivalLife = court.life + 4 * endless;
  const state = {
    seed, courtIndex, court, quick, endless, rng,
    turn: 1, active: 'you', winner: null,
    you: makeHero(shuffle(rng, playerDeck), playerLife),
    rival: makeHero(shuffle(rng, rivalDeck || court.deck), rivalLife),
    relics: relics.slice(),
    phoenixUsed: false,
    chain: { suit: null, count: 0 },
    log: [], events: [],
    stats: { cardsPlayed: 0, bestChain: 0, damageDealt: 0 },
  };
  if (relics.includes('tide-pearl')) state.you.shield += 4;
  // Opening hands are face-up on both sides. Cheap openers are pulled
  // forward so turn one always offers a real decision. The Court
  // Spyglass relic deals the player a sixth opening card.
  drawOpeningHand(state, 'you', relics.includes('court-spyglass') ? 6 : 5);
  drawOpeningHand(state, 'rival', 5);
  logLine(state, `${court.name} — ${court.place}.`, 'big');
  if (endless > 0) {
    logLine(state, `Endless Court ${endless}: rival +${4 * endless} life, sharper play.`, 'edict');
  }
  logLine(state, `${court.edict.name}: ${court.edict.text}`, 'edict');
  logLine(state, `“${court.taunt}”`, 'taunt');
  startTurn(state, 'you');
  return state;
}

function drawOpeningHand(state, side, count) {
  const hero = state[side];
  // Guarantee up to two cheap cards (cost ≤ 2) in the opening hand.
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
  // Briar Seed: a steady 1-life mend at the start of each of the
  // player's turns after the first, capped at max life.
  if (side === 'you' && hero.turnsTaken > 1 && state.relics.includes('briar-seed')) {
    if (hero.life < hero.maxLife) {
      hero.life += 1;
      state.events.push({ type: 'hero-heal', side, amount: 1, source: 'Briar Seed' });
      logLine(state, 'Briar Seed: you heal 1.', 'good');
    }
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
  // Rally chain: same suit as the previous card played this turn.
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
    // War Drum: your first unit of the duel arrives +1/+1. Priced by
    // tools/relic-impact.mjs: +0/+1 on every unit was worth +32.5
    // win-rate points alone and once per turn still +28.5, dwarfing
    // the pool — one health flips lane trades all game long. One
    // drumbeat per duel keeps the relic a tempo play, not a tax on
    // every trade the rival makes.
    const drumReady = side === 'you'
      && state.relics.includes('war-drum')
      && !state.drumUsed;
    const drum = drumReady ? 1 : 0;
    if (drumReady) state.drumUsed = true;
    const unit = {
      cardId: card.id, name: card.name, suit: card.suit, motif: card.motif,
      atk: card.atk + links + drum, hp: card.hp + links + drum, maxHp: card.hp + links + drum,
      keywords: card.keywords.slice(), shield: card.shield || 0,
      burn: 0, ready: true, rallyBonus: links,
    };
    hero.board[lane] = unit;
    if (links > 0) logLine(state, `Rally! ${card.name} arrives +${links}/+${links}.`, 'good');
    if (drum > 0) logLine(state, `War Drum: ${card.name} arrives +1/+1.`, 'good');
  } else {
    resolveSpell(state, side, card, lane);
    hero.discard.push(card.id);
  }
  // On-play effects shared by units and spells alike.
  if (card.draw) for (let i = 0; i < card.draw; i++) drawCard(state, side);
  if (card.mend) healHero(state, side, card.mend, card.name);
  // A unit's Shield sits on the unit itself, never on the hero.
  if (state[foe].life <= 0 && !state.winner) state.winner = side;
  return { ok: true, card };
}

// Spell resolution. Damage follows the card's target; heal and shield
// fields then apply to the caster whatever the target was, so hybrid
// spells (Root Snare, Riptide, Floodgate…) need no special cases.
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
    let overflow = damageUnit(state, foe, lane, unit.atk, unit.name);
    if (unit.keywords.includes('Pierce') && overflow > 0) {
      // Comet Tail: the player's Pierce spill hits 1 harder.
      if (side === 'you' && state.relics.includes('comet-tail')) overflow += 1;
      logLine(state, `Pierce! ${overflow} spills onto the ${foe === 'rival' ? 'rival' : 'your'} hero.`, 'big');
      damageHero(state, foe, overflow, 'pierce');
      if (side === 'you') state.stats.damageDealt += overflow;
    }
    if (unit.keywords.includes('Burn')) {
      const burnCard = CARD_BY_ID[unit.cardId];
      if (burnCard.burn) applyBurn(state, foe, lane, burnCard.burn, side);
    }
    // A surviving defender strikes back.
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
