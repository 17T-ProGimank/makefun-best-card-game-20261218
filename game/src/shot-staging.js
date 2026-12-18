// shot-staging.js — deterministic screenshot scenes (?shot=…&seed=1).
//
// Each scene is a real duel built through createDuel, then arranged
// into a legible mid-action frame and frozen. Round 3 cover shot:
// all six board slots filled, a ×3 Star rally chain, three named
// relics, new cards in both hands, Constellation selected.

import { CARD_BY_ID } from './card-data.js';
import { createDuel } from './duel-state.js';
import { forecastIntent } from './ai-rival.js';
import { freshCampaign } from './campaign.js';
import { STARTER_DECK } from './deck-builder.js';
import { makeFx, addFloater } from './particles.js';

const STAGED_RELICS = ['lantern-ward', 'war-drum', 'star-chart'];

function stagedUnit(cardId, atk, hp, extra = {}) {
  const card = CARD_BY_ID[cardId];
  const finalHp = hp ?? card.hp;
  return {
    cardId, name: card.name, suit: card.suit, motif: card.motif,
    atk: atk ?? card.atk, hp: finalHp,
    maxHp: Math.max(card.hp, finalHp),
    keywords: card.keywords.slice(),
    shield: extra.shield || 0,
    burn: extra.burn || 0,
    ready: extra.ready ?? true,
    rallyBonus: extra.rallyBonus || 0,
  };
}

function stagedCampaign() {
  const campaign = freshCampaign(1);
  campaign.courtIndex = 2;
  campaign.cleared = [0, 1];
  campaign.wins = 2;
  campaign.deck = [...STARTER_DECK, 'comet-rider', 'wildfire', 'constellation'];
  campaign.relics = [...STAGED_RELICS];
  campaign.endlessStreak = 3;
  campaign.endlessBest = 5;
  return campaign;
}

function stagedDuel(seed) {
  const campaign = stagedCampaign();
  const state = createDuel({
    seed, courtIndex: 2, playerDeck: campaign.deck, relics: campaign.relics,
  });
  state.turn = 5;
  state.active = 'you';
  state.relics = [...STAGED_RELICS];
  // Rival: hurt, face-up hand showing new Thorn cards.
  state.rival.life = 19;
  state.rival.maxEnergy = 5;
  state.rival.energy = 0;
  state.rival.hand = ['briar-wolf', 'root-snare', 'overgrowth', 'thorn-druid', 'coal-hound'];
  state.rival.board = [
    stagedUnit('moss-stag', 3, 3, { burn: 1 }),
    stagedUnit('ironbark-elder', 5, 6),
    stagedUnit('rose-fox', 4, 2),
  ];
  // You: shielded, mid-chain, every lane occupied.
  state.you.life = 23;
  state.you.shield = 4;
  state.you.maxEnergy = 5;
  state.you.energy = 3;
  state.you.hand = ['constellation', 'ash-lancer', 'glass-tide', 'wildfire', 'nova-herald', 'zenith-archer'];
  state.you.board = [
    stagedUnit('furnace-knight', 5, 4),
    stagedUnit('comet-rider', 5, 4, { rallyBonus: 1 }),
    stagedUnit('orbit-fox', 4, 3, { rallyBonus: 2 }),
  ];
  state.chain = { suit: 'star', count: 3 };
  state.log = [
    { text: 'Warden Bramble — The Briar Conservatory.', tone: 'big' },
    { text: 'Thorn Edict: All Mend and healing +1.', tone: 'edict' },
    { text: 'War Drum: Furnace Knight arrived +1/+1.', tone: 'good' },
    { text: 'You play Star Page (chain ×1).', tone: 'good' },
    { text: 'You play Comet Rider (chain ×2).', tone: 'good' },
    { text: 'Rally chain ×3! Orbit Fox arrives +2/+2.', tone: 'good' },
    { text: 'Furnace Knight (5) clashes with Moss Stag (3).', tone: 'good' },
  ];
  state.events = [];
  return { state, campaign };
}

export function makeShotApp(name, seed = 1) {
  const fx = makeFx();
  const base = {
    hits: [], time: 2.4, muted: false, busy: false,
    mode: 'campaign', quick: false,
    selectedIndex: null, inspectCard: null, inspectHint: null,
    message: null, offers: null, champion: false, fx,
  };
  if (name === 'title') {
    return { ...base, screen: 'title', campaign: stagedCampaign(), state: null, forecast: null };
  }
  const { state, campaign } = stagedDuel(seed);
  if (name === 'victory') {
    state.winner = 'you';
    state.rival.life = 0;
    state.turn = 9;
    state.stats = { cardsPlayed: 15, bestChain: 4, damageDealt: 36 };
    return {
      ...base, screen: 'victory', state, campaign,
      offers: [
        { kind: 'card', cardId: 'zenith-archer' },
        { kind: 'relic', relicId: 'phoenix-feather' },
        { kind: 'card', cardId: 'pyre-dragon' },
      ],
    };
  }
  if (name === 'defeat') {
    state.winner = 'rival';
    state.you.life = 0;
    state.rival.life = 7;
    state.turn = 11;
    state.stats = { cardsPlayed: 17, bestChain: 4, damageDealt: 29 };
    return { ...base, screen: 'defeat', state, campaign };
  }
  if (name === 'howto') {
    return { ...base, screen: 'howto', state, campaign };
  }
  // Default: the table cover shot.
  addFloater(fx, 300, 148, '-5', '#fc8181', 40);
  return {
    ...base, screen: 'table', state, campaign,
    forecast: forecastIntent(state),
    selectedIndex: 0,
    inspectCard: CARD_BY_ID['zenith-archer'],
    message: 'Constellation selected — click again to cast: Draw 2, Shield 3.',
  };
}
