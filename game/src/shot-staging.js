// shot-staging.js — deterministic screenshot scenes behind
// ?shot=title|table|draft|victory&seed=1. Each scene builds a real duel
// through the same createDuel/playCard machinery the game uses, then
// arranges a legible mid-action state (full boards, both hands, combo
// meter lit, damage numbers in flight) and freezes animation time, so
// the same seed always renders the same frame.

import { CARD_BY_ID, RIVALS } from './card-data.js';
import { newCampaign } from './campaign.js';
import { createDuel } from './duel-state.js';
import { instantiate, resetUids } from './deck-builder.js';
import { unitCentre } from './render-table.js';

/** Build a board unit object from a card id with stat overrides. */
function stagedUnit(cardId, overrides = {}) {
  const card = CARD_BY_ID[cardId];
  return {
    uid: instantiate(cardId).uid,
    id: cardId,
    atk: card.atk,
    hp: card.hp,
    maxHp: card.hp,
    shield: card.keywords.includes('shield') ? 2 : 0,
    burn: 0,
    exhausted: false,
    arrivedTurn: 1,
    ...overrides,
  };
}

/** Replace a hand with specific cards (face-up, readable). */
function stagedHand(cardIds) {
  return cardIds.map((id) => instantiate(id));
}

/** A campaign part-way through, for HUD pips and summaries. */
function stagedCampaign(courtIndex) {
  const campaign = newCampaign(20261218);
  campaign.courtIndex = courtIndex;
  campaign.bestCourt = courtIndex;
  campaign.wins = courtIndex;
  campaign.duelsPlayed = courtIndex + 1;
  campaign.relics = ['ember-crown', 'glass-anchor'];
  campaign.deckIds.push('pyre-dragon', 'comet-rider', 'pearl-oracle');
  return campaign;
}

/** Pre-roll ambient embers + a few sparks so the frame feels alive. */
function dressParticles(app, seed) {
  app.particles.clear();
  for (let i = 0; i < 90; i += 1) {
    app.particles.spawnEmbers(1280, 720, 2);
    app.particles.update(1 / 12);
  }
  const centre = unitCentre('rival', 1);
  app.particles.burst(centre.x, centre.y - 30, '#ffb52e', 22, 170);
  app.particles.burst(centre.x - 260, centre.y + 150, '#c792ff', 14, 130);
  app.particles.update(0.18);
  void seed;
}

function stageTitle(app) {
  app.screen = 'title';
  app.campaign = stagedCampaign(2);
  app.t = 2.4;
}

function stageTable(app, seed) {
  resetUids(1000);
  app.campaign = stagedCampaign(2);
  const duel = createDuel({
    seed,
    courtIndex: 2,
    playerDeck: app.campaign.deckIds,
    playerRelics: app.campaign.relics,
  });
  // Mid-duel, turn 5: both boards full, damage already traded.
  duel.turn = 5;
  duel.stats.turnsTaken = 5;
  duel.active = 'player';
  duel.player.life = 23;
  duel.player.shield = 4;
  duel.player.maxEnergy = 5;
  duel.player.energy = 3;
  duel.player.chainSuit = 'star';
  duel.player.chainCount = 2;
  duel.rival.life = 19;
  duel.rival.maxEnergy = 5;
  duel.rival.energy = 0;
  duel.player.board = [
    stagedUnit('furnace-knight', { hp: 3 }),
    stagedUnit('comet-rider', { atk: 5, hp: 4, maxHp: 4 }),
    stagedUnit('reef-warden', { shield: 2 }),
  ];
  duel.rival.board = [
    stagedUnit('moss-stag', { hp: 2, burn: 1 }),
    stagedUnit('ironbark', { hp: 6 }),
    stagedUnit('rose-fox', { atk: 4, hp: 3, maxHp: 3 }),
  ];
  duel.player.hand = stagedHand(
    ['spark-moth', 'glass-tide', 'second-spring', 'wildfire', 'nova-herald', 'pyre-dragon'],
  );
  duel.rival.hand = stagedHand(
    ['thorn-druid', 'bramble-wall', 'overgrowth', 'briar-squire', 'coal-hound'],
  );
  duel.log = [
    { text: 'Court III — The Briar Conservatory. Warden Bramble: “Everything here bites.”', tone: 'taunt', turn: 1 },
    { text: 'You play Spark Moth (chain ×1).', tone: 'play', turn: 4 },
    { text: 'You play Comet Rider (chain ×2).', tone: 'play', turn: 5 },
    { text: 'Rally! Comet Rider arrives +1/+1.', tone: 'play', turn: 5 },
    { text: 'Furnace Knight (5) clashes with Moss Stag (3).', tone: 'hit', turn: 5 },
    { text: 'Moss Stag is burning (1).', tone: 'burn', turn: 5 },
    { text: 'Reef Warden guards the East Lane.', tone: 'info', turn: 5 },
  ];
  duel.events = [];
  app.duel = duel;
  app.screen = 'duel';
  app.selectedHand = 0; // Spark Moth lifted (affordable), lanes glow
  app.inspectCard = CARD_BY_ID['nova-herald'];
  app.inspectUnit = null;
  app.banner = { text: '', alpha: 0 };
  app.t = 3.1;
  dressParticles(app, seed);
  const foe = unitCentre('rival', 0);
  app.particles.floatText(foe.x - 92, foe.y - 70, '-5', '#ff5a4d', 38);
  // (The Rally ×2 chain already shows in the combo meter, top right.)
  app.particles.update(0.22);
}

function stageDraft(app) {
  app.campaign = stagedCampaign(3); // Court III just cleared
  app.screen = 'draft';
  app.draftOffers = [
    { kind: 'card', cardId: 'pyre-dragon' },
    { kind: 'card', cardId: 'eclipse-queen' },
    { kind: 'relic', relicId: 'star-lens' },
  ];
  app.hover = { kind: 'draft', index: 0 };
  app.t = 1.8;
}

function stageVictory(app) {
  app.campaign = stagedCampaign(3);
  app.screen = 'victory';
  app.lastRival = RIVALS[2];
  app.lastStats = {
    turnsTaken: 9, damageDealt: 34, cardsPlayed: 17,
    unitsSlain: 8, bestChain: 4, attacks: 14,
  };
  app.draftOffers = [
    { kind: 'card', cardId: 'pyre-dragon' },
    { kind: 'card', cardId: 'eclipse-queen' },
    { kind: 'relic', relicId: 'star-lens' },
  ];
  app.t = 2.2;
}

function stageDefeat(app) {
  app.campaign = stagedCampaign(2);
  app.screen = 'defeat';
  app.lastRival = RIVALS[2];
  app.lastStats = {
    turnsTaken: 11, damageDealt: 21, cardsPlayed: 15,
    unitsSlain: 5, bestChain: 3, attacks: 10,
  };
  app.t = 1.6;
}

/**
 * Stage the named scene on the app and freeze it. Returns true when the
 * name was recognised (title is the fallback for unknown names).
 */
export function stageShot(app, name, seed = 1) {
  app.frozen = true;
  app.mouse = { x: -100, y: -100 };
  if (name === 'table') stageTable(app, seed);
  else if (name === 'draft' || name === 'climax') stageDraft(app);
  else if (name === 'victory') stageVictory(app);
  else if (name === 'defeat') stageDefeat(app);
  else if (name === 'howto') {
    app.campaign = stagedCampaign(0);
    app.screen = 'howto';
    app.t = 1.2;
  } else stageTitle(app);
  if (name !== 'table') dressParticles(app, seed);
  return true;
}
