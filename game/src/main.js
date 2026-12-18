// main.js — Ember Court III application shell.
//
// Owns app state (screen, mode, campaign, duel, selection), routes
// input actions into the simulation, turns simulation events into
// sound and particles, runs the rival turn with a readable pause,
// and draws the current screen each frame at 1280x720 logical size.
//
// Modes: 'campaign' (five courts, draft after wins), 'quick' (one
// random court, no draft), 'endless' (courts cycle, rival scales
// with the streak, draft after each win straight into the next duel,
// one loss ends the run). app.quick mirrors mode==='quick' for any
// render code that still reads it.

import { CARD_BY_ID, COURTS } from './card-data.js';
import { createDuel, playCard, attack, endTurn, readyAttackers } from './duel-state.js';
import { aiTakeTurn, forecastIntent } from './ai-rival.js';
import {
  freshCampaign, loadCampaign, saveCampaign,
  recordWin, recordLoss, recordEndless, takeSpoil,
} from './campaign.js';
import { draftOffers } from './deck-builder.js';
import { makeRng } from './rng.js';
import { renderTable } from './render-table.js';
import { renderTitle, renderHowto, renderVictory, renderDefeat } from './render-screens.js';
import { LAYOUT } from './hud-panels.js';
import { attachInput, keyAction } from './input-controls.js';
import { makeFx, updateFx, drawFx, addFloater, addBurst, seedMotes } from './particles.js';
import { sfx, isMuted, toggleMute } from './audio-synth.js';
import { makeShotApp } from './shot-staging.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const seedParam = Number(params.get('seed') || 1);

const app = {
  screen: 'title',
  mode: 'campaign',
  quick: false,
  campaign: loadCampaign() || freshCampaign(seedParam),
  state: null,
  forecast: null,
  hits: [],
  hoverHit: null,
  pointer: { x: 0, y: 0 },
  selectedIndex: null,
  inspectCard: null,
  inspectHint: 'Hover any card — yours or the rival’s face-up hand — to inspect it.',
  message: null,
  offers: null,
  champion: false,
  busy: false,
  muted: isMuted(),
  time: 0,
  fx: makeFx(),
  returnScreen: 'title',
};
seedMotes(app.fx, 1280, 720);

if (shotName) {
  Object.assign(app, makeShotApp(shotName, seedParam));
  app.quick = app.mode === 'quick';
  app.muted = false;
}

function announce(text) {
  if (statusEl) statusEl.textContent = text;
}

function refreshForecast() {
  if (app.state && !app.state.winner) app.forecast = forecastIntent(app.state);
}

// startDuel(courtIndex, mode). In endless mode the court and level
// derive from the current streak, so courtIndex may be null.
function startDuel(courtIndex, mode = 'campaign') {
  if (typeof mode === 'boolean') mode = mode ? 'quick' : 'campaign';
  const streak = app.campaign.endlessStreak || 0;
  const endlessLevel = mode === 'endless' ? streak : 0;
  const court = mode === 'endless'
    ? streak % COURTS.length
    : (courtIndex ?? app.campaign.courtIndex);
  const seed = mode === 'campaign'
    ? app.campaign.seed * 1000 + court * 37 + app.campaign.wins * 7 + app.campaign.losses
    : Math.floor(Math.random() * 1e9);
  app.mode = mode;
  app.quick = mode === 'quick';
  app.state = createDuel({
    seed,
    courtIndex: court,
    playerDeck: app.campaign.deck,
    relics: app.campaign.relics,
    quick: app.quick,
    endless: mode === 'endless' ? endlessLevel : 0,
  });
  app.screen = 'table';
  app.selectedIndex = null;
  app.inspectCard = null;
  app.offers = null;
  app.champion = false;
  app.busy = false;
  const rival = COURTS[court];
  app.message = mode === 'endless'
    ? `∞ Endless Level ${endlessLevel + 1} (streak ${streak}) — ${rival.name}: ${rival.edict.name}.`
    : `${rival.name} — ${rival.edict.name}: ${rival.edict.text}`;
  refreshForecast();
  announce(mode === 'endless'
    ? `Endless Court level ${endlessLevel + 1} against ${rival.name}. Streak ${streak}. Your turn.`
    : `Duel started against ${rival.name}. Your turn.`);
}

// Convert simulation events since the last drain into fx + sound.
function drainEvents() {
  const state = app.state;
  if (!state) return;
  for (const event of state.events.splice(0)) {
    const laneX = event.lane != null ? LAYOUT.laneCentres[event.lane] : 640;
    if (event.type === 'hero-damage') {
      const y = event.side === 'rival' ? 70 : 566;
      addFloater(app.fx, 107, y, `-${event.amount}`,
        event.side === 'rival' ? '#fc8181' : '#feb2b2', 34);
      app.fx.shake = Math.min(7, 2 + event.amount);
      sfx.damage(event.amount);
    } else if (event.type === 'hero-heal') {
      addFloater(app.fx, 107, event.side === 'rival' ? 70 : 566,
        `+${event.amount}`, '#9ae6b4', 30);
      sfx.heal();
    } else if (event.type === 'hero-shield') {
      addFloater(app.fx, 107, event.side === 'rival' ? 92 : 588,
        `SH +${event.amount}`, '#90cdf4', 26);
      sfx.shield();
    } else if (event.type === 'unit-damage') {
      const y = event.side === 'rival' ? LAYOUT.rivalBoard.y + 60 : LAYOUT.yourBoard.y + 60;
      addFloater(app.fx, laneX, y, `-${event.amount}`, '#ffd98a', 32);
      addBurst(app.fx, laneX, y + 30, '#ffb347', 12);
      sfx.damage(event.amount);
    } else if (event.type === 'unit-death') {
      const y = event.side === 'rival' ? LAYOUT.rivalBoard.y + 80 : LAYOUT.yourBoard.y + 80;
      addBurst(app.fx, laneX, y, '#c792ff', 22);
    } else if (event.type === 'attack') {
      sfx.attack();
    } else if (event.type === 'play') {
      sfx.play();
    } else if (event.type === 'draw' && event.side === 'you') {
      sfx.draw();
    }
  }
}

function afterAction() {
  drainEvents();
  refreshForecast();
  const state = app.state;
  if (!state || !state.winner || app.screen !== 'table') return;
  app.busy = true;
  const won = state.winner === 'you';
  setTimeout(() => {
    app.busy = false;
    if (won) {
      sfx.victory();
      app.champion = app.mode === 'campaign' && state.courtIndex === COURTS.length - 1;
      if (app.mode === 'campaign') {
        app.campaign = recordWin(app.campaign, state.courtIndex);
        saveCampaign(app.campaign);
        const rng = makeRng(`draft:${app.campaign.seed}:${state.courtIndex}:${app.campaign.wins}`);
        app.offers = draftOffers(rng, app.campaign.relics, state.courtIndex);
      } else if (app.mode === 'endless') {
        app.campaign = recordEndless(app.campaign, true) || app.campaign;
        saveCampaign(app.campaign);
        const rng = makeRng(
          `endless-draft:${app.campaign.seed}:${app.campaign.endlessStreak}:${app.campaign.wins}`);
        app.offers = draftOffers(rng, app.campaign.relics, state.courtIndex);
      } else {
        app.offers = null; // quick duel: no spoils
      }
      app.screen = 'victory';
      announce(app.mode === 'endless'
        ? `Victory. Endless streak ${app.campaign.endlessStreak}. Draft, then the next court.`
        : 'Victory. Choose your spoils.');
    } else {
      sfx.defeat();
      if (app.mode === 'campaign') {
        app.campaign = recordLoss(app.campaign);
        saveCampaign(app.campaign);
      } else if (app.mode === 'endless') {
        app.campaign = recordEndless(app.campaign, false) || app.campaign;
        saveCampaign(app.campaign);
      }
      app.screen = 'defeat';
      announce(app.mode === 'endless'
        ? `Defeat. Endless run over; best streak ${app.campaign.endlessBest || 0}.`
        : 'Defeat. Your deck is kept; rematch when ready.');
    }
  }, 900);
}

function tryPlay(lane) {
  const state = app.state;
  if (!state || app.selectedIndex == null || app.busy) return;
  const result = playCard(state, 'you', app.selectedIndex, lane);
  if (!result.ok) {
    app.message = result.why;
    sfx.error();
    return;
  }
  app.selectedIndex = null;
  app.message = 'Click a ⚔ unit to attack, play more cards, or END TURN.';
  afterAction();
}

function selectHand(index) {
  const state = app.state;
  if (!state || state.active !== 'you' || app.busy) return;
  const cardId = state.you.hand[index];
  if (!cardId) return;
  const card = CARD_BY_ID[cardId];
  app.inspectCard = card;
  if (app.selectedIndex === index) {
    // Second click casts a non-lane spell.
    if (card.kind === 'spell' && card.target !== 'lane') { tryPlay(null); return; }
    app.selectedIndex = null;
    app.message = null;
    return;
  }
  app.selectedIndex = index;
  sfx.select();
  if (card.cost > state.you.energy) {
    app.message = `${card.name} needs ${card.cost} energy — you have ${state.you.energy}.`;
  } else if (card.kind === 'unit') {
    app.message = `${card.name} selected — click a glowing lane (or Q/W/E).`;
  } else if (card.target === 'lane') {
    app.message = `${card.name} selected — click the foe’s lane to strike.`;
  } else {
    app.message = `${card.name} selected — click it again (or Enter) to cast.`;
  }
}

function endPlayerTurn() {
  const state = app.state;
  if (!state || state.active !== 'you' || state.winner || app.busy) return;
  app.selectedIndex = null;
  app.busy = true;
  sfx.endTurn();
  endTurn(state, 'you');
  drainEvents();
  if (state.winner) { app.busy = false; afterAction(); return; }
  app.message = `${state.court.name} is thinking… watch the forecast come true.`;
  app.fx.banner = {
    text: `${state.court.name.toUpperCase()}’S TURN`, age: 0, life: 1.1, colour: '#feb2b2',
  };
  setTimeout(() => {
    aiTakeTurn(state, 'rival', state.court.skill);
    app.busy = false;
    if (!state.winner) {
      app.message = app.mode === 'endless'
        ? `Your turn ${state.turn} — Endless streak ${app.campaign.endlessStreak || 0}. Block the open lanes.`
        : `Your turn ${state.turn}. Forecast updated — block the open lanes.`;
      app.fx.banner = { text: `YOUR TURN ${state.turn}`, age: 0, life: 1.0, colour: '#ffd98a' };
    }
    afterAction();
  }, 850);
}

function dispatch(event) {
  if (shotName) return; // screenshot scenes are frozen
  if (event.type === 'hover') {
    const hit = event.hit;
    if (hit && hit.data && hit.data.cardId) app.inspectCard = CARD_BY_ID[hit.data.cardId];
    return;
  }
  if (event.type === 'key') {
    const mapped = keyAction(event.key);
    if (mapped) handleAction(mapped.action, mapped);
    return;
  }
  if (event.type === 'click' && event.hit) {
    handleAction(event.hit.action, event.hit.data || {});
  }
}

function handleAction(action, data = {}) {
  switch (action) {
    case 'campaign':
      startDuel(app.campaign.courtIndex, 'campaign');
      break;
    case 'endless':
      startDuel(null, 'endless');
      break;
    case 'quick':
      startDuel(Math.floor(Math.random() * COURTS.length), 'quick');
      break;
    case 'rematch':
      if (app.mode === 'endless') startDuel(null, 'endless');
      else startDuel(app.state ? app.state.courtIndex : app.campaign.courtIndex, app.mode);
      break;
    case 'new-campaign':
      app.campaign = freshCampaign(Math.floor(Math.random() * 1e6) + 1);
      saveCampaign(app.campaign);
      app.mode = 'campaign';
      app.quick = false;
      app.screen = 'title';
      app.message = null;
      break;
    case 'menu':
      app.screen = 'title';
      app.selectedIndex = null;
      break;
    case 'howto':
      app.returnScreen = app.screen;
      app.screen = 'howto';
      break;
    case 'toggle-sound':
      app.muted = toggleMute();
      if (!app.muted) sfx.select();
      break;
    case 'draft': {
      const offer = app.offers && app.offers[data.index];
      if (offer) {
        app.campaign = takeSpoil(app.campaign, offer);
        saveCampaign(app.campaign);
        sfx.victory();
      }
      app.offers = null;
      // Endless: the next, harder court starts immediately.
      if (app.mode === 'endless') startDuel(null, 'endless');
      else app.screen = 'title';
      break;
    }
    case 'hand-card':
      selectHand(data.index);
      break;
    case 'inspect-rival':
    case 'rival-unit':
      if (data.cardId) app.inspectCard = CARD_BY_ID[data.cardId];
      if (app.selectedIndex != null && data.lane != null) tryPlay(data.lane);
      break;
    case 'lane':
      tryPlay(data.lane);
      break;
    case 'your-unit': {
      if (data.cardId) app.inspectCard = CARD_BY_ID[data.cardId];
      const state = app.state;
      if (state && state.active === 'you' && !app.busy && app.selectedIndex == null) {
        const result = attack(state, 'you', data.lane);
        if (!result.ok) { app.message = result.why; sfx.error(); }
        else afterAction();
      }
      break;
    }
    case 'end-turn':
      endPlayerTurn();
      break;
    case 'select-index':
      if (app.screen === 'table') selectHand(data.index);
      break;
    case 'play-lane':
      if (app.screen === 'table') tryPlay(data.lane);
      break;
    case 'attack-all': {
      const state = app.state;
      if (state && state.active === 'you' && !app.busy) {
        for (const lane of readyAttackers(state, 'you')) {
          if (state.winner) break;
          attack(state, 'you', lane);
        }
        afterAction();
      }
      break;
    }
    case 'confirm-or-end': {
      if (app.screen !== 'table') break;
      const state = app.state;
      const card = app.selectedIndex != null
        ? CARD_BY_ID[state.you.hand[app.selectedIndex]] : null;
      if (card && card.kind === 'spell' && card.target !== 'lane') tryPlay(null);
      else endPlayerTurn();
      break;
    }
    case 'move-selection': {
      const state = app.state;
      if (!state || !state.you.hand.length) break;
      const next = ((app.selectedIndex ?? -data.delta) + data.delta + state.you.hand.length)
        % state.you.hand.length;
      selectHand(next);
      break;
    }
    case 'cancel':
      if (app.screen === 'howto') app.screen = app.returnScreen;
      else if (app.selectedIndex != null) { app.selectedIndex = null; app.message = null; }
      else if (app.screen === 'table') app.screen = 'title';
      break;
    default:
      break;
  }
}

attachInput(canvas, app, dispatch);

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(window.innerWidth * dpr);
  canvas.height = Math.round(window.innerHeight * dpr);
}
window.addEventListener('resize', resize);
resize();

let lastTimestamp = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastTimestamp) / 1000);
  lastTimestamp = now;
  if (!shotName) {
    app.time += dt;
    updateFx(app.fx, dt, app.time);
  }
  const scale = Math.min(canvas.width / 1280, canvas.height / 720);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#0d0612';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const shakeX = app.fx.shake ? (Math.random() - 0.5) * app.fx.shake : 0;
  const shakeY = app.fx.shake ? (Math.random() - 0.5) * app.fx.shake : 0;
  ctx.setTransform(scale, 0, 0, scale,
    (canvas.width - 1280 * scale) / 2 + shakeX * scale,
    (canvas.height - 720 * scale) / 2 + shakeY * scale);
  app.hits = [];
  if (app.screen === 'title') renderTitle(ctx, app);
  else if (app.screen === 'howto') renderHowto(ctx, app);
  else if (app.screen === 'victory') renderVictory(ctx, app);
  else if (app.screen === 'defeat') renderDefeat(ctx, app);
  else renderTable(ctx, app);
  drawFx(ctx, app.fx);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
announce('Ember Court III. Campaign, Endless Court, or Quick Duel — or press H for how to play.');
