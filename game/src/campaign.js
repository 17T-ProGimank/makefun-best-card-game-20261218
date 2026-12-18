// campaign.js — five-court campaign progress, Endless streak, saves.
//
// A run climbs Court I → V, drafting one spoil after each court.
// Losing keeps the drafted deck and relics, so the campaign is a
// climb rather than a wall. Once champion, the Endless Court opens:
// escalating rematches tracked as a win streak. Progress persists in
// localStorage and degrades gracefully where storage is unavailable.

import { STARTER_DECK, applySpoil } from './deck-builder.js';
import { COURTS } from './card-data.js';

const SAVE_KEY = 'ember-court-3-campaign';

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
    endlessStreak: 0, // current Endless Court win streak
    endlessBest: 0, // best streak ever reached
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

// Endless Court bookkeeping: a win extends the streak (and possibly
// the best), a loss resets the streak to zero. Returns a new record.
export function recordEndless(campaign, won) {
  if (!won) return { ...campaign, endlessStreak: 0 };
  const streak = (campaign.endlessStreak || 0) + 1;
  return {
    ...campaign,
    endlessStreak: streak,
    endlessBest: Math.max(campaign.endlessBest || 0, streak),
  };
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
