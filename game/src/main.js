// main.js — Ember Court entry point: app state, screen routing, the
// render loop, rival-turn pacing, event-to-effects translation, and all
// player actions (mouse + keyboard). Simulation lives in duel-state /
// combat / ai-rival; drawing lives in render-table / render-screens.

import { CARD_BY_ID, RELIC_BY_ID, RIVALS } from './card-data.js';
import {
  applyDraftPick, clearSave, currentRival, duelSeed, loadCampaign,
  newCampaign, recordResult, saveCampaign,
} from './campaign.js';
import { aiStep } from './ai-rival.js';
import { AudioSynth } from './audio-synth.js';
import { canAttack, resolveAttack } from './combat.js';
import { createDuel, drainEvents, endTurn, playBlocker, playCard } from './duel-state.js';
import { attachInput } from './input-controls.js';
import { ParticleField } from './particles.js';
import { VIEW_H, VIEW_W } from './hud-panels.js';
import { drawDuel, heroCentre, unitCentre } from './render-table.js';
import { drawDefeat, drawDraft, drawHowTo, drawTitle, drawVictory } from './render-screens.js';
import { stageShot } from './shot-staging.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const shotSeed = Number(params.get('seed') || 1);

const app = {
  screen: 'title', // title | duel | draft | victory | defeat | howto
  previousScreen: 'title',
  mode: 'campaign', // campaign | quick
  campaign: loadCampaign() || newCampaign((Date.now() % 2147483647) || 1),
  duel: null,
  draftOffers: null,
  lastRival: RIVALS[0],
  lastStats: { turnsTaken: 0, damageDealt: 0, cardsPlayed: 0, unitsSlain: 0, bestChain: 0, attacks: 0 },
  selectedHand: -1,
  hover: null,
  inspectCard: null,
  inspectUnit: null,
  mouse: { x: -100, y: -100 },
  hit: [],
  banner: { text: '', alpha: 0 },
  particles: new ParticleField(shotSeed * 31 + 7),
  audio: new AudioSynth(),
  muted: false,
  t: 0,
  frozen: false,
  aiTimer: 0,
  endTimer: -1,
  resultRecorded: false,
};
app.muted = app.audio.muted;

// ---------------------------------------------------------------------
// Duel lifecycle
// ---------------------------------------------------------------------

function announce(text) {
  if (statusEl) statusEl.textContent = text;
}

function startCampaignDuel() {
  const rival = currentRival(app.campaign);
  if (!rival) {
    app.screen = 'title';
    return;
  }
  app.mode = 'campaign';
  app.duel = createDuel({
    seed: duelSeed(app.campaign),
    courtIndex: app.campaign.courtIndex,
    playerDeck: app.campaign.deckIds,
    playerRelics: app.campaign.relics,
  });
  beginDuelScreen(rival);
}

function startQuickDuel() {
  app.mode = 'quick';
  const courtIndex = Math.floor(Math.random() * RIVALS.length);
  const rival = RIVALS[courtIndex];
  app.duel = createDuel({
    seed: (Date.now() % 2147483647) || 1,
    courtIndex,
    playerDeck: app.campaign.deckIds,
    playerRelics: app.campaign.relics,
  });
  beginDuelScreen(rival);
}

function beginDuelScreen(rival) {
  app.lastRival = rival;
  app.screen = 'duel';
  app.selectedHand = -1;
  app.inspectCard = null;
  app.inspectUnit = null;
  app.draftOffers = null;
  app.endTimer = -1;
  app.resultRecorded = false;
  app.aiTimer = 0;
  app.particles.clear();
  consumeEvents();
  announce(`Duel against ${rival.name} in ${rival.court}. Your turn.`);
}

function finishDuel() {
  const duel = app.duel;
  const won = duel.winner === 'player';
  app.lastStats = { ...duel.stats };
  app.lastRival = duel.rivalDef;
  if (app.mode === 'campaign' && !app.resultRecorded) {
    app.resultRecorded = true;
    app.draftOffers = recordResult(app.campaign, won, duel.stats);
    saveCampaign(app.campaign);
  }
  app.screen = won ? 'victory' : 'defeat';
  if (won) {
    app.audio.win();
    for (let i = 0; i < 5; i += 1) {
      app.particles.burst(240 + i * 200, 180 + (i % 2) * 90,
        ['#ffb52e', '#ff7a3c', '#c792ff', '#57d977', '#3cb6ff'][i], 34, 240);
    }
  } else {
    app.audio.lose();
  }
  announce(won ? `Victory over ${app.lastRival.name}.` : `Defeated by ${app.lastRival.name}.`);
}

// ---------------------------------------------------------------------
// Events -> particles, floating text, sound, banners
// ---------------------------------------------------------------------

function anchorFor(event) {
  if (event.lane >= 0) return unitCentre(event.side, event.lane);
  return heroCentre(event.side);
}

function consumeEvents() {
  if (!app.duel) return;
  for (const event of drainEvents(app.duel)) {
    const anchor = event.side ? anchorFor(event) : { x: 640, y: 360 };
    switch (event.kind) {
      case 'damage':
        app.particles.floatText(anchor.x, anchor.y - 62,
          event.absorbed ? `⛨-${event.amount}` : `-${event.amount}`,
          event.side === 'rival' ? '#ff8a5c' : '#ff5a4d', event.amount >= 6 ? 42 : 32);
        app.particles.burst(anchor.x, anchor.y - 20, '#ff7a3c', 12, 150);
        app.audio.hit(event.amount >= 6);
        break;
      case 'heal':
        app.particles.floatText(anchor.x, anchor.y - 62, `+${event.amount} ♥`, '#9fe8b0', 30);
        app.audio.heal();
        break;
      case 'shield':
        app.particles.floatText(anchor.x, anchor.y - 62, `⛨ +${event.amount}`, '#8fd0ff', 28);
        app.audio.shield();
        break;
      case 'play': {
        const card = CARD_BY_ID[event.cardId];
        app.particles.burst(anchor.x, anchor.y, card ? '#ffd34d' : '#ffffff', 14, 130);
        app.audio.playCard(event.chain || 1);
        if (event.chain >= 3) {
          app.particles.floatText(anchor.x, anchor.y - 96, `RALLY ×${event.chain}`, '#c792ff', 30);
        }
        break;
      }
      case 'attack':
        app.audio.attack();
        break;
      case 'death':
        app.particles.burst(anchor.x, anchor.y, '#e8e2f2', 26, 200);
        app.particles.ring(anchor.x, anchor.y, '#ffb52e');
        app.audio.death();
        break;
      case 'shake':
        app.particles.addShake(event.strength || 6);
        break;
      case 'banner':
        if (event.text !== 'VICTORY' && event.text !== 'DEFEAT') {
          app.banner = { text: event.text, alpha: 1.6 };
        }
        break;
      default:
        break;
    }
  }
}

// ---------------------------------------------------------------------
// Player actions
// ---------------------------------------------------------------------

function tryPlaySelected(lane) {
  const duel = app.duel;
  if (!duel || app.selectedHand < 0) return false;
  const blocker = playBlocker(duel, 'player', app.selectedHand, lane);
  if (blocker) {
    app.audio.error();
    announce(`Cannot play that card: ${blocker}.`);
    return false;
  }
  const ok = playCard(duel, 'player', app.selectedHand, lane);
  if (ok) {
    app.selectedHand = -1;
    app.inspectCard = null;
    consumeEvents();
    checkDuelEnd();
  }
  return ok;
}

function tryAttack(lane) {
  const duel = app.duel;
  if (!duel || duel.active !== 'player' || !canAttack(duel, 'player', lane)) return false;
  resolveAttack(duel, 'player', lane);
  consumeEvents();
  checkDuelEnd();
  return true;
}

function attackAll() {
  let any = false;
  for (let lane = 0; lane < 3; lane += 1) {
    if (canAttack(app.duel, 'player', lane)) any = tryAttack(lane) || any;
  }
  if (!any) app.audio.error();
}

function playerEndTurn() {
  const duel = app.duel;
  if (!duel || duel.active !== 'player' || duel.winner) return;
  app.selectedHand = -1;
  endTurn(duel);
  app.aiTimer = 0.55;
  app.audio.turn();
  consumeEvents();
  announce(`${duel.rival.name}\u2019s turn.`);
}

function checkDuelEnd() {
  if (app.duel && app.duel.winner && app.endTimer < 0) {
    app.endTimer = 1.7; // let the killing blow land visually
    consumeEvents();
  }
}

function selectHand(index) {
  const duel = app.duel;
  if (!duel || !duel.player.hand[index]) return;
  const card = CARD_BY_ID[duel.player.hand[index].id];
  if (card.cost > duel.player.energy || duel.active !== 'player') {
    app.audio.error();
    announce(`${card.name} costs ${card.cost} energy; you have ${duel.player.energy}.`);
    app.inspectCard = card;
    app.inspectUnit = null;
    return;
  }
  app.selectedHand = app.selectedHand === index ? -1 : index;
  app.inspectCard = card;
  app.inspectUnit = null;
  app.audio.select();
  announce(app.selectedHand >= 0
    ? `${card.name} selected. Choose a lane.`
    : `${card.name} deselected.`);
}

// ---------------------------------------------------------------------
// Input dispatch
// ---------------------------------------------------------------------

app.unlockAudio = () => app.audio.unlock();

app.onHover = (region) => {
  if (app.frozen) return;
  app.hover = null;
  if (!region) return;
  if (region.action === 'handCard' && app.duel) {
    app.hover = { kind: 'hand', index: region.index };
    const inst = app.duel.player.hand[region.index];
    if (inst) {
      app.inspectCard = CARD_BY_ID[inst.id];
      app.inspectUnit = null;
    }
  } else if (region.action === 'rivalCard' && app.duel) {
    const inst = app.duel.rival.hand[region.index];
    if (inst) {
      app.inspectCard = CARD_BY_ID[inst.id];
      app.inspectUnit = null;
    }
  } else if (region.action === 'unit' && app.duel) {
    const unit = app.duel[region.side].board[region.lane];
    if (unit) {
      app.inspectCard = CARD_BY_ID[unit.id];
      app.inspectUnit = unit;
    }
  } else if (region.action === 'fanCard') {
    app.inspectCard = CARD_BY_ID[region.cardId];
  } else if (region.action === 'draftCard') {
    app.hover = { kind: 'draft', index: region.index };
  } else if (region.action === 'relic') {
    const relic = RELIC_BY_ID[region.relicId];
    if (relic) announce(`${relic.name}: ${relic.text}`);
  }
};

app.handleAction = (region) => {
  if (app.frozen) return;
  const duel = app.duel;
  switch (region.action) {
    case 'campaign':
      app.audio.click();
      if (app.mode === 'quick' && (app.screen === 'victory' || app.screen === 'defeat')) startQuickDuel();
      else startCampaignDuel();
      break;
    case 'quickDuel':
      app.audio.click();
      startQuickDuel();
      break;
    case 'newCampaign':
      app.audio.click();
      clearSave();
      app.campaign = newCampaign((Date.now() % 2147483647) || 1);
      saveCampaign(app.campaign);
      startCampaignDuel();
      break;
    case 'title':
      app.audio.click();
      app.screen = 'title';
      app.campaign = loadCampaign() || app.campaign;
      break;
    case 'help':
      app.audio.click();
      app.previousScreen = app.screen;
      app.screen = 'howto';
      break;
    case 'back':
      app.audio.click();
      app.screen = app.previousScreen === 'howto' ? 'title' : app.previousScreen;
      break;
    case 'sound':
      app.muted = app.audio.toggleMute();
      if (!app.muted) app.audio.click();
      break;
    case 'toDraft':
      app.audio.draft();
      app.screen = 'draft';
      break;
    case 'draftPick': {
      const offer = app.draftOffers && app.draftOffers[region.index];
      if (offer) {
        applyDraftPick(app.campaign, offer);
        saveCampaign(app.campaign);
        app.draftOffers = null;
        app.audio.draft();
        announce(offer.kind === 'card'
          ? `${CARD_BY_ID[offer.cardId].name} joins your deck.`
          : `${RELIC_BY_ID[offer.relicId].name} is yours.`);
        startCampaignDuel();
      }
      break;
    }
    case 'draftCard':
      app.handleAction({ action: 'draftPick', index: region.index });
      break;
    case 'handCard':
      selectHand(region.index);
      break;
    case 'unit':
      if (region.side === 'player' && app.selectedHand < 0) {
        if (!tryAttack(region.lane)) {
          const unit = duel.player.board[region.lane];
          if (unit) {
            app.inspectCard = CARD_BY_ID[unit.id];
            app.inspectUnit = unit;
          }
        }
      } else if (app.selectedHand >= 0) {
        tryPlaySelected(region.lane);
      } else if (duel) {
        const unit = duel[region.side].board[region.lane];
        if (unit) {
          app.inspectCard = CARD_BY_ID[unit.id];
          app.inspectUnit = unit;
        }
      }
      break;
    case 'lane':
      if (app.selectedHand >= 0) tryPlaySelected(region.lane);
      break;
    case 'hero':
      if (app.selectedHand >= 0 && region.side === 'rival') tryPlaySelected(-1);
      break;
    case 'endTurn':
      playerEndTurn();
      break;
    case 'empty':
      app.selectedHand = -1;
      break;
    default:
      break;
  }
};

app.handleKey = (key) => {
  if (app.frozen) return;
  if (key === 'm') {
    app.handleAction({ action: 'sound' });
    return;
  }
  if (key === 'h') {
    app.handleAction({ action: app.screen === 'howto' ? 'back' : 'help' });
    return;
  }
  if (key === 'escape') {
    if (app.screen === 'howto') app.handleAction({ action: 'back' });
    else app.selectedHand = -1;
    return;
  }
  if (app.screen === 'title' && (key === 'enter' || key === 'space')) {
    startCampaignDuel();
    return;
  }
  if (app.screen === 'draft' && ['1', '2', '3'].includes(key)) {
    app.handleAction({ action: 'draftPick', index: Number(key) - 1 });
    return;
  }
  if (app.screen !== 'duel' || !app.duel) return;
  const duel = app.duel;
  if (/^[1-8]$/.test(key)) {
    selectHand(Number(key) - 1);
  } else if (key === 'q' || key === 'w' || key === 'e') {
    tryPlaySelected({ q: 0, w: 1, e: 2 }[key]);
  } else if (key === 'a') {
    if (duel.active === 'player') attackAll();
  } else if (key === 'space') {
    playerEndTurn();
  } else if (key === 'enter') {
    if (app.selectedHand >= 0) {
      const card = CARD_BY_ID[duel.player.hand[app.selectedHand].id];
      if (card.type !== 'unit') tryPlaySelected(-1);
      else playerEndTurn();
    } else playerEndTurn();
  } else if (key === 'left' || key === 'right') {
    const n = duel.player.hand.length;
    if (!n) return;
    const delta = key === 'left' ? -1 : 1;
    const next = app.selectedHand < 0
      ? (delta > 0 ? 0 : n - 1)
      : (app.selectedHand + delta + n) % n;
    app.selectedHand = -1;
    selectHand(next);
  }
};

// ---------------------------------------------------------------------
// Update + render loop
// ---------------------------------------------------------------------

function update(dt) {
  if (app.frozen) return;
  app.t += dt;
  app.particles.spawnEmbers(VIEW_W, VIEW_H, 1);
  app.particles.update(dt);
  if (app.banner.alpha > 0) app.banner.alpha = Math.max(0, app.banner.alpha - dt * 0.85);
  const duel = app.duel;
  if (app.screen === 'duel' && duel) {
    if (duel.winner) {
      checkDuelEnd();
      if (app.endTimer > 0) {
        app.endTimer -= dt;
        if (app.endTimer <= 0) finishDuel();
      }
    } else if (duel.active === 'rival') {
      app.aiTimer -= dt;
      if (app.aiTimer <= 0) {
        const action = aiStep(duel, 'rival', duel.rivalDef.skill);
        consumeEvents();
        if (!action) {
          endTurn(duel);
          app.audio.turn();
          consumeEvents();
          announce(`Your turn ${duel.turn}. Energy ${duel.player.energy}.`);
        } else {
          app.aiTimer = 0.72;
        }
        checkDuelEnd();
      }
    }
  }
}

function render() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
  }
  const scale = Math.min(width / VIEW_W, height / VIEW_H) * dpr;
  const offsetX = (width * dpr - VIEW_W * scale) / 2;
  const offsetY = (height * dpr - VIEW_H * scale) / 2;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#0d0612';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const shake = app.particles.shakeOffset();
  ctx.setTransform(scale, 0, 0, scale, offsetX + shake.x * scale, offsetY + shake.y * scale);
  app.hit = [];
  switch (app.screen) {
    case 'duel': drawDuel(ctx, app); break;
    case 'draft': drawDraft(ctx, app); break;
    case 'victory': drawVictory(ctx, app); break;
    case 'defeat': drawDefeat(ctx, app); break;
    case 'howto': drawHowTo(ctx, app); break;
    default: drawTitle(ctx, app); break;
  }
  app.particles.draw(ctx);
}

let lastTime = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  update(dt);
  render();
  requestAnimationFrame(frame);
}

attachInput(canvas, app);
if (shotName) stageShot(app, shotName, shotSeed);
announce('Ember Court — Duels of the Four Suits. Press Enter for the campaign, H for how to play.');
requestAnimationFrame(frame);
