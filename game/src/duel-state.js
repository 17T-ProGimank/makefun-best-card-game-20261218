// duel-state.js — creating a duel and the turn machine: draw, play cards,
// chain Rally combos, end the turn. Combat maths lives in combat.js;
// this module owns hands, energy, decks and card-play effects.

import { CARD_BY_ID, RIVALS, STARTER_DECK } from './card-data.js';
import { buildDeck, openingHand, sortHand } from './deck-builder.js';
import {
  LANES, applyBurn, checkWinner, damageHero, damageUnit, emit, foeOf,
  healHero, healUnit, logLine, shieldHero, sweepDead,
} from './combat.js';
import { clamp, createRng } from './rng.js';

export const MAX_ENERGY = 6;
export const HAND_LIMIT = 8;
export const STARTING_HAND = 5;

/** One side of the table. */
function createSide({ name, title, portrait, suit, life, deckIds, relics, rng }) {
  const deck = buildDeck(deckIds, rng);
  const side = {
    name, title, portrait, suit,
    life, maxLife: life,
    energy: 0, maxEnergy: 0,
    deck, hand: [], discard: [],
    board: [null, null, null],
    shield: 0,
    relics: relics.slice(),
    fatigue: 0,
    chainSuit: null, chainCount: 0,
  };
  side.hand = openingHand(deck, STARTING_HAND, rng);
  sortHand(side.hand);
  if (side.relics.includes('candle-heart')) {
    side.maxLife += 6;
    side.life += 6;
  }
  if (side.relics.includes('glass-anchor')) side.shield += 6;
  return side;
}

/**
 * Create a fresh duel. Options:
 *   seed        — rng seed (whole duel reproducible)
 *   courtIndex  — which rival (0..4)
 *   playerDeck  — card id list (defaults to the starter deck)
 *   playerRelics, playerLife — campaign carry-overs
 *   rivalDeck, rivalLife, rivalName — overrides for quick duels/self-test
 */
export function createDuel(options = {}) {
  const courtIndex = options.courtIndex ?? 0;
  const rivalDef = RIVALS[clamp(courtIndex, 0, RIVALS.length - 1)];
  const rng = createRng(options.seed ?? 1);
  const duel = {
    rng,
    courtIndex,
    rivalDef,
    turn: 0,
    active: 'player',
    phase: 'play',
    winner: null,
    log: [],
    events: [],
    stats: {
      cardsPlayed: 0, attacks: 0, damageDealt: 0, damageTaken: 0,
      unitsSlain: 0, bestChain: 0, turnsTaken: 0,
    },
  };
  duel.player = createSide({
    name: options.playerName ?? 'You, the Challenger',
    title: 'Challenger of the Four Suits',
    portrait: 'challenger', suit: 'star',
    life: options.playerLife ?? 30,
    deckIds: options.playerDeck ?? Object.entries(STARTER_DECK)
      .flatMap(([id, n]) => Array(n).fill(id)),
    relics: options.playerRelics ?? [],
    rng,
  });
  duel.rival = createSide({
    name: options.rivalName ?? rivalDef.name,
    title: rivalDef.title,
    portrait: rivalDef.portrait, suit: rivalDef.suit,
    life: options.rivalLife ?? rivalDef.life,
    deckIds: options.rivalDeck ?? Object.entries(rivalDef.deck)
      .flatMap(([id, n]) => Array(n).fill(id)),
    relics: options.rivalRelics ?? [],
    rng,
  });
  logLine(duel, `${rivalDef.court}. ${rivalDef.name}: \u201C${rivalDef.taunt}\u201D`, 'taunt');
  startTurn(duel, 'player', true);
  return duel;
}

/** Draw `count` cards; empty deck means escalating fatigue damage. */
export function drawCards(duel, sideKey, count) {
  const side = duel[sideKey];
  let drawn = 0;
  for (let i = 0; i < count; i += 1) {
    if (side.deck.length === 0) {
      // Reshuffle the discard once, then fatigue: duels always terminate.
      if (side.discard.length > 0 && side.fatigue === 0) {
        side.deck = duel.rng.shuffled(side.discard.splice(0));
        logLine(duel, `${side.name} reshuffles the discard pile.`, 'info');
      } else {
        side.fatigue += 1;
        logLine(duel, `${side.name} has no cards left — fatigue ${side.fatigue}!`, 'burn');
        damageHero(duel, sideKey, side.fatigue, foeOf(sideKey));
        continue;
      }
    }
    if (side.hand.length >= HAND_LIMIT) {
      const burned = side.deck.pop();
      side.discard.push(burned);
      logLine(duel, `${side.name}\u2019s hand is full; ${CARD_BY_ID[burned.id].name} is discarded.`, 'info');
      continue;
    }
    side.hand.push(side.deck.pop());
    drawn += 1;
  }
  sortHand(side.hand);
  return drawn;
}

/**
 * Begin a side's turn: energy grows by 1 (cap 6) and refills, units
 * ready, Burn ticks, relic upkeep fires, draw 1 (+1 with Tide Chalice).
 */
export function startTurn(duel, sideKey, firstTurn = false) {
  const side = duel[sideKey];
  duel.active = sideKey;
  if (sideKey === 'player') {
    duel.turn += 1;
    duel.stats.turnsTaken = duel.turn;
  }
  side.maxEnergy = Math.min(MAX_ENERGY, side.maxEnergy + 1);
  side.energy = side.maxEnergy;
  side.chainSuit = null;
  side.chainCount = 0;
  for (const unit of side.board) if (unit) unit.exhausted = false;
  applyBurn(duel, sideKey);
  if (side.relics.includes('thorn-throne')) healHero(duel, sideKey, 2);
  if (!firstTurn) {
    drawCards(duel, sideKey, side.relics.includes('tide-chalice') ? 2 : 1);
  }
  emit(duel, 'banner', {
    text: sideKey === 'player' ? `YOUR TURN ${duel.turn}` : `${side.name.toUpperCase()}\u2019S TURN`,
  });
  logLine(duel, `— ${side.name}\u2019s turn (energy ${side.energy}) —`, 'turn');
  checkWinner(duel);
}

/** End the active side's turn and hand over. */
export function endTurn(duel) {
  if (duel.winner) return;
  const next = foeOf(duel.active);
  startTurn(duel, next);
}

/**
 * Why a card cannot be played right now, or null when it can.
 * Units need a free lane; lane-target spells need a foe in that lane
 * (or fall back to the hero when the lane is empty — see playCard).
 */
export function playBlocker(duel, sideKey, handIndex, lane) {
  const side = duel[sideKey];
  const inst = side.hand[handIndex];
  if (!inst) return 'no such card';
  if (duel.winner) return 'the duel is over';
  if (duel.active !== sideKey) return 'not your turn';
  const card = CARD_BY_ID[inst.id];
  if (card.cost > side.energy) return `needs ${card.cost} energy`;
  if (card.type === 'unit') {
    if (lane === undefined || lane < 0 || lane >= LANES) return 'choose a lane';
    if (side.board[lane]) return 'that lane is occupied';
  }
  if (card.type === 'spell' && card.effect.kind === 'damageLane') {
    // Lane spells are removal: they need a foe standing in the lane.
    // (Face damage comes from units, Pierce and Meteor Edict — this
    // keeps cheap burn from looping hero damage after a reshuffle.)
    if (lane === undefined || lane < 0 || lane >= LANES || !duel[foeOf(sideKey)].board[lane]) {
      return 'choose a lane with a foe in it';
    }
  }
  return null;
}

/** First free lane for a side, or -1. */
export function firstFreeLane(side) {
  return side.board.findIndex((u) => !u);
}

/**
 * Play a card from hand. `lane` is required for units and used as the
 * target lane for lane spells (empty lane = hit the hero instead, at
 * reduced effect for Kindle/Undertow: full amount, it is their charm).
 * Handles Rally chains: consecutive same-suit plays this turn stack.
 * Returns true when the card was played.
 */
export function playCard(duel, sideKey, handIndex, lane = -1) {
  const side = duel[sideKey];
  const foeKey = foeOf(sideKey);
  const inst = side.hand[handIndex];
  if (!inst) return false;
  const card = CARD_BY_ID[inst.id];
  if (card.type === 'unit' && (lane < 0 || side.board[lane])) {
    lane = firstFreeLane(side);
  }
  if (playBlocker(duel, sideKey, handIndex, lane)) return false;

  side.hand.splice(handIndex, 1);
  side.energy -= card.cost;
  if (sideKey === 'player') duel.stats.cardsPlayed += 1;

  // Rally chain bookkeeping: same suit as the previous play extends it.
  if (side.chainSuit === card.suit) side.chainCount += 1;
  else {
    side.chainSuit = card.suit;
    side.chainCount = 1;
  }
  const chain = side.chainCount;
  if (sideKey === 'player') {
    duel.stats.bestChain = Math.max(duel.stats.bestChain, chain);
  }
  const rallyBonus = card.keywords.includes('rally')
    ? (chain - 1) * (side.relics.includes('star-lens') ? 2 : 1)
    : 0;
  emit(duel, 'play', { side: sideKey, lane, cardId: card.id, chain });
  logLine(
    duel,
    `${side.name} plays ${card.name}${chain > 1 ? ` (chain ×${chain})` : ''}.`,
    sideKey === 'player' ? 'play' : 'rival',
  );

  if (card.type === 'unit') {
    const unit = {
      uid: inst.uid, id: card.id,
      atk: card.atk + rallyBonus + (side.relics.includes('ember-crown') ? 1 : 0),
      hp: card.hp + rallyBonus,
      maxHp: card.hp + rallyBonus,
      shield: card.keywords.includes('shield')
        ? (card.id === 'abyss-whale' || card.id === 'eclipse-queen' ? 3 : 2)
        : 0,
      burn: 0,
      // No summoning sickness: a unit may attack the turn it arrives.
      // Playtesting showed sickness handed the defender every trade —
      // units died before ever swinging and duels stalled past 25 turns.
      exhausted: false,
      arrivedTurn: duel.turn,
    };
    side.board[lane] = unit;
    if (rallyBonus > 0) {
      logLine(duel, `Rally! ${card.name} arrives +${rallyBonus}/+${rallyBonus}.`, 'play');
    }
    if (card.keywords.includes('draw')) {
      const n = card.id === 'pearl-oracle' ? 2 : 1;
      drawCards(duel, sideKey, n);
      logLine(duel, `${card.name} draws ${n}.`, 'info');
    }
    if (card.keywords.includes('mend')) {
      if (card.mendUnits) {
        for (let l = 0; l < LANES; l += 1) healUnit(duel, sideKey, l, card.mendUnits);
        logLine(duel, `${card.name} mends your units for ${card.mendUnits}.`, 'heal');
      } else {
        const amount = card.id === 'worldroot' ? 4 : 2;
        healHero(duel, sideKey, amount);
        logLine(duel, `${card.name} mends ${side.name} for ${amount}.`, 'heal');
      }
    }
    if (card.arrivalDamage) {
      const targetLane = lane >= 0 && duel[foeKey].board[lane] ? lane : -1;
      if (targetLane >= 0) damageUnit(duel, foeKey, targetLane, card.arrivalDamage, sideKey);
      else damageHero(duel, foeKey, card.arrivalDamage, sideKey);
      logLine(duel, `${card.name} looses a star for ${card.arrivalDamage}.`, 'hit');
    }
  } else if (card.type === 'relic') {
    if (!side.relics.includes(card.effect.relicId)) side.relics.push(card.effect.relicId);
    logLine(duel, `${card.name} takes its place at court.`, 'play');
    side.discard.push(inst);
  } else {
    resolveSpell(duel, sideKey, card, lane);
    side.discard.push(inst);
  }
  sweepDead(duel);
  checkWinner(duel);
  return true;
}

/** Resolve a spell card's effect. Lane spells hit the foe unit in the
 *  chosen lane, or the foe hero when that lane stands empty. */
function resolveSpell(duel, sideKey, card, lane) {
  const foeKey = foeOf(sideKey);
  const fx = card.effect;
  switch (fx.kind) {
    case 'damageLane': {
      const target = lane >= 0 && lane < LANES && duel[foeKey].board[lane] ? lane : -1;
      if (target >= 0) {
        logLine(duel, `${card.name} hits ${CARD_BY_ID[duel[foeKey].board[target].id].name} for ${fx.amount}.`, 'hit');
        damageUnit(duel, foeKey, target, fx.amount, sideKey);
      } else {
        logLine(duel, `${card.name} hits ${duel[foeKey].name} for ${fx.amount}.`, 'hit');
        damageHero(duel, foeKey, fx.amount, sideKey);
      }
      break;
    }
    case 'damageAllUnits':
      for (let l = 0; l < LANES; l += 1) {
        if (duel[foeKey].board[l]) {
          damageUnit(duel, foeKey, l, fx.amount, sideKey);
          if (fx.burn && duel[foeKey].board[l].hp > 0) {
            duel[foeKey].board[l].burn = Math.max(duel[foeKey].board[l].burn, fx.burn);
          }
        }
      }
      logLine(duel, `${card.name} scorches every rival unit for ${fx.amount}.`, 'hit');
      break;
    case 'damageAllBoth':
      for (const key of ['player', 'rival']) {
        for (let l = 0; l < LANES; l += 1) {
          if (duel[key].board[l]) damageUnit(duel, key, l, fx.amount, sideKey);
        }
      }
      logLine(duel, `${card.name} shakes the whole table for ${fx.amount}.`, 'hit');
      if (fx.draw) drawCards(duel, sideKey, fx.draw);
      break;
    case 'damageHero':
      logLine(duel, `${card.name} strikes ${duel[foeKey].name} for ${fx.amount}.`, 'hit');
      damageHero(duel, foeKey, fx.amount, sideKey);
      break;
    case 'healHero':
      healHero(duel, sideKey, fx.amount);
      logLine(duel, `${card.name} restores ${fx.amount} life.`, 'heal');
      break;
    case 'shieldHero':
      shieldHero(duel, sideKey, fx.amount);
      if (fx.draw) drawCards(duel, sideKey, fx.draw);
      logLine(duel, `${card.name} raises a shield of ${fx.amount}.`, 'info');
      break;
    case 'shieldUnits':
      for (const unit of duel[sideKey].board) {
        if (unit) unit.shield = Math.min(8, unit.shield + fx.amount);
      }
      logLine(duel, `${card.name} shields every friendly unit.`, 'info');
      break;
    case 'buffUnits':
      for (const unit of duel[sideKey].board) {
        if (unit) {
          unit.atk += fx.atk;
          unit.hp += fx.hp;
          unit.maxHp += fx.hp;
        }
      }
      logLine(duel, `${card.name}: friendly units +${fx.atk}/+${fx.hp}.`, 'play');
      break;
    case 'draw':
      drawCards(duel, sideKey, fx.amount);
      logLine(duel, `${card.name}: draw ${fx.amount}.`, 'info');
      break;
    default:
      break;
  }
}

/** Drain pending visual events (renderer consumes, simulation ignores). */
export function drainEvents(duel) {
  const events = duel.events;
  duel.events = [];
  return events;
}

/** Compact snapshot for the self-test and debugging. */
export function duelSummary(duel) {
  const side = (s) => ({
    life: s.life, shield: s.shield, hand: s.hand.length,
    deck: s.deck.length, board: s.board.filter(Boolean).length,
  });
  return {
    turn: duel.turn, active: duel.active, winner: duel.winner,
    player: side(duel.player), rival: side(duel.rival),
    stats: { ...duel.stats },
  };
}
