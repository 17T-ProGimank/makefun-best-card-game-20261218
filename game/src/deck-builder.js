// deck-builder.js — turning card-id recipes into shuffled, instanced decks,
// drafting offers between courts, and summarising a deck for the UI.

import { CARD_BY_ID, DRAFT_POOL, RELICS, SUIT_ORDER, expandRecipe } from './card-data.js';

let nextUid = 1;

/** Reset the instance counter (used by shot staging for determinism). */
export function resetUids(start = 1) {
  nextUid = start;
}

/**
 * Wrap a card id in a unique instance. Instances travel between deck,
 * hand and discard; units on the board get their own mutable stats.
 */
export function instantiate(cardId) {
  const card = CARD_BY_ID[cardId];
  if (!card) throw new Error(`unknown card id: ${cardId}`);
  const inst = { uid: nextUid, id: cardId };
  nextUid += 1;
  return inst;
}

/** Build a shuffled deck (array of instances) from a recipe or id list. */
export function buildDeck(recipeOrIds, rng) {
  const ids = Array.isArray(recipeOrIds) ? recipeOrIds.slice() : expandRecipe(recipeOrIds);
  const deck = ids.map((id) => instantiate(id));
  rng.shuffle(deck);
  return deck;
}

/**
 * Opening hand: draw `count`, but guarantee at least two cards costing
 * 2 or less when the deck allows it (a mulligan-free courtesy so turn 1
 * is never a dead pass). Deterministic given the rng.
 */
export function openingHand(deck, count, rng) {
  const hand = [];
  const cheapIdx = [];
  deck.forEach((inst, i) => {
    if (CARD_BY_ID[inst.id].cost <= 2) cheapIdx.push(i);
  });
  rng.shuffle(cheapIdx);
  const guaranteed = cheapIdx.slice(0, Math.min(2, cheapIdx.length));
  // Pull guaranteed cards first (highest index first to keep splices sane).
  guaranteed.sort((a, b) => b - a);
  for (const i of guaranteed) hand.push(deck.splice(i, 1)[0]);
  while (hand.length < count && deck.length > 0) hand.push(deck.pop());
  rng.shuffle(hand);
  return hand;
}

/** Average cost and suit split of a list of card ids, for deck summaries. */
export function deckSummary(cardIds) {
  const suits = Object.fromEntries(SUIT_ORDER.map((s) => [s, 0]));
  let costTotal = 0;
  let units = 0;
  let spells = 0;
  for (const id of cardIds) {
    const card = CARD_BY_ID[id];
    suits[card.suit] += 1;
    costTotal += card.cost;
    if (card.type === 'unit') units += 1;
    else spells += 1;
  }
  return {
    size: cardIds.length,
    units,
    spells,
    suits,
    avgCost: cardIds.length ? costTotal / cardIds.length : 0,
  };
}

/**
 * Draft offer after clearing a court: three distinct cards, rarity
 * weighted, with at least one unit guaranteed so the deck keeps a board
 * presence. `ownedRelics` excludes relics already held when the offer
 * occasionally swaps the third slot for a relic.
 */
export function draftOffer(rng, ownedRelics = [], courtIndex = 0) {
  const weights = DRAFT_POOL.map((c) => {
    if (c.rarity === 'legend') return 1 + courtIndex;
    if (c.rarity === 'epic') return 3;
    if (c.rarity === 'rare') return 6;
    return 5;
  });
  const picks = [];
  const seen = new Set();
  let guard = 0;
  while (picks.length < 3 && guard < 200) {
    guard += 1;
    const card = rng.weighted(DRAFT_POOL, weights);
    if (seen.has(card.id)) continue;
    seen.add(card.id);
    picks.push({ kind: 'card', cardId: card.id });
  }
  if (!picks.some((p) => CARD_BY_ID[p.cardId].type === 'unit')) {
    const units = DRAFT_POOL.filter((c) => c.type === 'unit' && !seen.has(c.id));
    if (units.length) picks[0] = { kind: 'card', cardId: rng.pick(units).id };
  }
  // Every other court, the third slot may be a permanent relic instead.
  const availableRelics = RELICS.filter((r) => !ownedRelics.includes(r.id));
  if (courtIndex % 2 === 1 && availableRelics.length && rng.chance(0.85)) {
    picks[2] = { kind: 'relic', relicId: rng.pick(availableRelics).id };
  }
  return picks;
}

/** Sort a hand for display: by cost, then suit, then name. */
export function sortHand(hand) {
  const suitRank = Object.fromEntries(SUIT_ORDER.map((s, i) => [s, i]));
  hand.sort((a, b) => {
    const ca = CARD_BY_ID[a.id];
    const cb = CARD_BY_ID[b.id];
    return ca.cost - cb.cost
      || suitRank[ca.suit] - suitRank[cb.suit]
      || ca.name.localeCompare(cb.name);
  });
  return hand;
}

/** How many cards in hand are currently affordable. */
export function playableCount(hand, energy) {
  return hand.filter((inst) => CARD_BY_ID[inst.id].cost <= energy).length;
}
