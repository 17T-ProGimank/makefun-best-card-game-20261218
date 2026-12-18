// campaign.js — the five-court campaign: progress, deck growth through
// drafts, relic collection, and localStorage persistence. A campaign is
// a plain object so it serialises straight to storage.

import { RIVALS, STARTER_DECK, expandRecipe } from './card-data.js';
import { draftOffer } from './deck-builder.js';
import { createRng, deriveSeed } from './rng.js';

export const SAVE_KEY = 'ember-court-save-v1';
export const COURTS = RIVALS.length;

/** A brand-new campaign at Court I with the starter deck. */
export function newCampaign(seed = 1) {
  return {
    version: 1,
    seed,
    courtIndex: 0, // next court to challenge
    deckIds: expandRecipe(STARTER_DECK),
    relics: [],
    wins: 0,
    losses: 0,
    duelsPlayed: 0,
    bestCourt: 0, // furthest court reached (for the title screen)
    champion: false,
    totals: { damageDealt: 0, cardsPlayed: 0, unitsSlain: 0, bestChain: 0 },
    history: [], // {court, result, turns} per duel
  };
}

/** The rival the campaign faces next, or null when champion. */
export function currentRival(campaign) {
  return campaign.courtIndex < COURTS ? RIVALS[campaign.courtIndex] : null;
}

/** Deterministic seed for the next duel of this campaign. */
export function duelSeed(campaign) {
  return deriveSeed(campaign.seed, `duel-${campaign.duelsPlayed}-court-${campaign.courtIndex}`);
}

/**
 * Record a finished duel. On a win the court advances and a draft offer
 * is generated (unless that was the final court). Returns the offer
 * array or null.
 */
export function recordResult(campaign, won, stats) {
  const court = campaign.courtIndex;
  campaign.duelsPlayed += 1;
  campaign.history.push({ court, result: won ? 'win' : 'loss', turns: stats.turnsTaken });
  campaign.totals.damageDealt += stats.damageDealt;
  campaign.totals.cardsPlayed += stats.cardsPlayed;
  campaign.totals.unitsSlain += stats.unitsSlain;
  campaign.totals.bestChain = Math.max(campaign.totals.bestChain, stats.bestChain);
  if (!won) {
    campaign.losses += 1;
    return null;
  }
  campaign.wins += 1;
  campaign.courtIndex += 1;
  campaign.bestCourt = Math.max(campaign.bestCourt, campaign.courtIndex);
  if (campaign.courtIndex >= COURTS) {
    campaign.champion = true;
    return null;
  }
  const rng = createRng(deriveSeed(campaign.seed, `draft-${court}`));
  return draftOffer(rng, campaign.relics, court);
}

/** Apply a chosen draft pick to the campaign deck/relics. */
export function applyDraftPick(campaign, pick) {
  if (!pick) return;
  if (pick.kind === 'card') campaign.deckIds.push(pick.cardId);
  else if (pick.kind === 'relic' && !campaign.relics.includes(pick.relicId)) {
    campaign.relics.push(pick.relicId);
  }
}

/** Progress pips for the HUD: one entry per court. */
export function courtPips(campaign) {
  return RIVALS.map((rival, i) => ({
    rival,
    state: i < campaign.courtIndex ? 'cleared'
      : i === campaign.courtIndex ? 'current' : 'locked',
  }));
}

/** Save to localStorage when available (no-op headless). */
export function saveCampaign(campaign, storage) {
  try {
    const store = storage ?? globalThis.localStorage;
    if (store) store.setItem(SAVE_KEY, JSON.stringify(campaign));
    return true;
  } catch {
    return false;
  }
}

/** Load a saved campaign, or null when absent/corrupt. */
export function loadCampaign(storage) {
  try {
    const store = storage ?? globalThis.localStorage;
    if (!store) return null;
    const raw = store.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed.version !== 1 || !Array.isArray(parsed.deckIds)) return null;
    return { ...newCampaign(parsed.seed ?? 1), ...parsed };
  } catch {
    return null;
  }
}

/** Wipe the save (New Campaign from the title screen). */
export function clearSave(storage) {
  try {
    const store = storage ?? globalThis.localStorage;
    if (store) store.removeItem(SAVE_KEY);
  } catch {
    // storage unavailable; nothing to clear
  }
}

/** One-line campaign summary for title/victory screens. */
export function campaignSummary(campaign) {
  if (campaign.champion) return 'Champion of the Ember Court — all five courts cleared.';
  const rival = currentRival(campaign);
  return `Court ${campaign.courtIndex + 1} of ${COURTS}: ${rival.name} awaits. `
    + `${campaign.wins} wins, ${campaign.deckIds.length}-card deck, ${campaign.relics.length} relics.`;
}
