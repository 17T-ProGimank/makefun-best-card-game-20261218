// campaign.js — five-court campaign progress and localStorage saves.
//
// A run: clear Court I → V, drafting one spoil after each court.
// Losing a court keeps the drafted deck and relics, so the campaign is
// a climb rather than a wall. Progress persists in localStorage; the
// module degrades gracefully where storage is unavailable.

import { STARTER_DECK, applySpoil } from './deck-builder.js';
import { COURTS } from './card-data.js';

const SAVE_KEY = 'ember-court-2-campaign';

export function freshCampaign(seed = 1) {
  return {
    seed,
    courtIndex: 0, // next court to challenge
    deck: STARTER_DECK.slice(),
    relics: [],
    wins: 0,
    losses: 0,
    cleared: [], // court indexes beaten at least once
    champion: false,
  };
}

export function loadCampaign() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data || !Array.isArray(data.deck) || typeof data.courtIndex !== 'number') return null;
    return { ...freshCampaign(data.seed || 1), ...data };
  } catch {
    return null;
  }
}

export function saveCampaign(campaign) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(campaign));
  } catch {
    // Private mode / storage full: the run simply does not persist.
  }
}

export function recordWin(campaign, courtIndex) {
  const next = { ...campaign, wins: campaign.wins + 1 };
  if (!next.cleared.includes(courtIndex)) next.cleared = [...next.cleared, courtIndex];
  next.courtIndex = Math.min(COURTS.length - 1, courtIndex + 1);
  if (courtIndex === COURTS.length - 1) next.champion = true;
  return next;
}

export function recordLoss(campaign) {
  return { ...campaign, losses: campaign.losses + 1 };
}

export function takeSpoil(campaign, offer) {
  const { deck, relics } = applySpoil(campaign.deck, campaign.relics, offer);
  return { ...campaign, deck, relics };
}

export function courtStatus(campaign, index) {
  if (campaign.cleared.includes(index)) return 'cleared';
  if (index === campaign.courtIndex) return 'next';
  return 'locked';
}
