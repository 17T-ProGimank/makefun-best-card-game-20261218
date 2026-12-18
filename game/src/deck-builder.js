// deck-builder.js — starter deck, draft offers and deck statistics.
//
// The challenger starts with a balanced four-suit deck that teaches
// every keyword in the first duel, then drafts one spoil (card or
// relic) after each court cleared, deckbuilder style.

import { CARDS, CARD_BY_ID, RELICS } from './card-data.js';
import { shuffle, pick } from './rng.js';

export const STARTER_DECK = [
  'coal-hound', 'spark-moth', 'briar-squire', 'tide-sprite',
  'cinder-archer', 'rose-fox', 'star-page', 'breaker-crab',
  'kindle', 'second-spring', 'wish', 'reef-warden',
  'comet-rider', 'moss-stag', 'furnace-knight', 'glass-tide',
  'nova-herald', 'hedge-knight',
];

export function deckSummary(deckIds) {
  const suits = { ember: 0, tide: 0, thorn: 0, star: 0 };
  let units = 0;
  let spells = 0;
  let totalCost = 0;
  for (const id of deckIds) {
    const card = CARD_BY_ID[id];
    if (!card) continue;
    suits[card.suit] += 1;
    if (card.kind === 'unit') units += 1; else spells += 1;
    totalCost += card.cost;
  }
  return {
    size: deckIds.length, suits, units, spells,
    averageCost: deckIds.length ? totalCost / deckIds.length : 0,
  };
}

// Three draft spoils after a court falls: usually cards weighted by
// rarity, sometimes a relic the player does not own yet. Deterministic
// from the supplied rng so a campaign seed replays exactly.
export function draftOffers(rng, ownedRelicIds, courtIndex) {
  const offers = [];
  const unownedRelics = RELICS.filter((r) => !ownedRelicIds.includes(r.id));
  const wantRelic = unownedRelics.length > 0 && (courtIndex >= 1) && rngFloat(rng) < 0.45;
  const pool = CARDS.filter((c) => c.rarity !== 'Legend' || courtIndex >= 2);
  const weighted = [];
  for (const card of pool) {
    const weight = card.rarity === 'Common' ? 3 : card.rarity === 'Rare' ? 2 : 1;
    for (let i = 0; i < weight; i++) weighted.push(card);
  }
  const seen = new Set();
  while (offers.length < (wantRelic ? 2 : 3)) {
    const card = pick(rng, weighted);
    if (seen.has(card.id)) continue;
    seen.add(card.id);
    offers.push({ kind: 'card', cardId: card.id });
  }
  if (wantRelic) offers.push({ kind: 'relic', relicId: pick(rng, unownedRelics).id });
  return shuffle(rng, offers);
}

function rngFloat(rng) {
  // Local alias keeps the import list honest about what we use.
  return pick(rng, [0.1, 0.3, 0.5, 0.7, 0.9]);
}

export function applySpoil(deckIds, relicIds, offer) {
  if (offer.kind === 'card') return { deck: [...deckIds, offer.cardId], relics: relicIds.slice() };
  return { deck: deckIds.slice(), relics: [...relicIds, offer.relicId] };
}
