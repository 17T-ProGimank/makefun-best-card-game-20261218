// hud-panels.js — the candlelit court table backdrop and every HUD panel:
// hero portraits with life bars, energy orbs, deck/discard counts, the
// combat log, combo meter, court progress pips, relic row, inspect panel
// and buttons. Panels register hit regions on app.hit for input-controls.

import { CARD_BY_ID, KEYWORDS, RELIC_BY_ID, SUITS } from './card-data.js';
import { LANE_NAMES, boardAttack, displayLife } from './combat.js';
import { FONT_BODY, FONT_DISPLAY, drawCard, drawPortrait, roundRect, wrapText } from './render-cards.js';

export const VIEW_W = 1280;
export const VIEW_H = 720;

/** Register a clickable region for this frame. */
export function addHit(app, x, y, w, h, action, data = {}) {
  app.hit.push({ x, y, w, h, action, ...data });
}

/** The courtroom: dark plum walls, arched windows, candle glow, table. */
export function drawBackdrop(ctx, t = 0) {
  const wall = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  wall.addColorStop(0, '#1c0f24');
  wall.addColorStop(0.55, '#2a1430');
  wall.addColorStop(1, '#170b1c');
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Arched stained-glass windows in the four suit colours.
  const suitIds = ['ember', 'tide', 'thorn', 'star'];
  suitIds.forEach((suitId, i) => {
    const suit = SUITS[suitId];
    const wx = 120 + i * 300;
    const wy = 26;
    const ww = 150;
    const wh = 300;
    ctx.save();
    ctx.globalAlpha = 0.34;
    ctx.beginPath();
    ctx.moveTo(wx, wy + wh);
    ctx.lineTo(wx, wy + ww / 2);
    ctx.arc(wx + ww / 2, wy + ww / 2, ww / 2, Math.PI, 0);
    ctx.lineTo(wx + ww, wy + wh);
    ctx.closePath();
    const grad = ctx.createLinearGradient(wx, wy, wx, wy + wh);
    grad.addColorStop(0, suit.color);
    grad.addColorStop(1, suit.dark);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.globalAlpha = 0.5;
    ctx.strokeStyle = '#0d0612';
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(wx + ww / 2, wy);
    ctx.lineTo(wx + ww / 2, wy + wh);
    ctx.moveTo(wx, wy + wh * 0.45);
    ctx.lineTo(wx + ww, wy + wh * 0.45);
    ctx.stroke();
    ctx.globalAlpha = 0.8;
    ctx.fillStyle = '#fff4dc';
    ctx.font = `44px ${FONT_BODY}`;
    ctx.textAlign = 'center';
    ctx.fillText(suit.icon, wx + ww / 2, wy + wh * 0.32);
    ctx.restore();
  });
  // The great table: green-black felt with a gold rim.
  const table = ctx.createRadialGradient(640, 380, 120, 640, 380, 760);
  table.addColorStop(0, '#274435');
  table.addColorStop(0.6, '#1b3327');
  table.addColorStop(1, '#101f18');
  ctx.fillStyle = table;
  ctx.beginPath();
  ctx.ellipse(640, 392, 660, 348, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#8a5a1e';
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255,181,46,0.5)';
  ctx.beginPath();
  ctx.ellipse(640, 392, 638, 328, 0, 0, Math.PI * 2);
  ctx.stroke();
  // Candle glows at the table corners (flicker with t).
  for (const [cx, cy] of [[70, 120], [1210, 120], [70, 640], [1210, 640]]) {
    const flicker = 0.85 + Math.sin(t * 7 + cx) * 0.1 + Math.sin(t * 13 + cy) * 0.05;
    const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, 120 * flicker);
    glow.addColorStop(0, 'rgba(255,190,90,0.5)');
    glow.addColorStop(1, 'rgba(255,140,40,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, 120 * flicker, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f3e2c2';
    ctx.fillRect(cx - 5, cy, 10, 34);
    ctx.fillStyle = '#ffb52e';
    ctx.beginPath();
    ctx.ellipse(cx, cy - 8, 5, 10 * flicker, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** A dark translucent panel with a gold edge. */
export function panel(ctx, x, y, w, h, title = '') {
  ctx.save();
  roundRect(ctx, x, y, w, h, 12);
  ctx.fillStyle = 'rgba(16,9,22,0.88)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255,181,46,0.55)';
  ctx.stroke();
  if (title) {
    ctx.fillStyle = '#ffb52e';
    ctx.font = `700 15px ${FONT_DISPLAY}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, x + 12, y + 17);
    ctx.strokeStyle = 'rgba(255,181,46,0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + 10, y + 30);
    ctx.lineTo(x + w - 10, y + 30);
    ctx.stroke();
  }
  ctx.restore();
}

/** A chunky court button; registers its hit region. */
export function button(ctx, app, x, y, w, h, label, action, opts = {}) {
  const hovered = app.mouse.x >= x && app.mouse.x <= x + w
    && app.mouse.y >= y && app.mouse.y <= y + h;
  ctx.save();
  roundRect(ctx, x, y, w, h, 10);
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  if (opts.disabled) {
    grad.addColorStop(0, '#3a3442');
    grad.addColorStop(1, '#262130');
  } else if (opts.primary) {
    grad.addColorStop(0, hovered ? '#ffb52e' : '#e8930c');
    grad.addColorStop(1, hovered ? '#e8930c' : '#b96a04');
  } else {
    grad.addColorStop(0, hovered ? '#4a2c5c' : '#38224a');
    grad.addColorStop(1, hovered ? '#38224a' : '#281838');
  }
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = opts.disabled ? '#554c66' : '#ffe9a8';
  ctx.stroke();
  ctx.fillStyle = opts.disabled ? '#9a92ad' : opts.primary ? '#2a1602' : '#fff4dc';
  ctx.font = `800 ${opts.fontSize || 19}px ${FONT_BODY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  ctx.restore();
  if (!opts.disabled) addHit(app, x, y, w, h, action, opts.data || {});
  return hovered;
}

/** Life bar with heart, shield bubble count and numeric total. */
export function lifeBar(ctx, x, y, w, side) {
  const life = displayLife(side);
  const frac = Math.max(0, Math.min(1, life / side.maxLife));
  ctx.save();
  roundRect(ctx, x, y, w, 22, 8);
  ctx.fillStyle = '#2a0f14';
  ctx.fill();
  if (frac > 0) {
    roundRect(ctx, x + 2, y + 2, (w - 4) * frac, 18, 6);
    const grad = ctx.createLinearGradient(x, y, x + w, y);
    grad.addColorStop(0, life <= 8 ? '#ff3b30' : '#d92b2b');
    grad.addColorStop(1, life <= 8 ? '#ff7a3c' : '#ff5a4d');
    ctx.fillStyle = grad;
    ctx.fill();
  }
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = 'rgba(255,233,168,0.7)';
  roundRect(ctx, x, y, w, 22, 8);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 16px ${FONT_BODY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,0.8)';
  ctx.shadowBlur = 4;
  ctx.fillText(`♥ ${life} / ${side.maxLife}${side.shield ? `   ⛨ ${side.shield}` : ''}`, x + w / 2, y + 12);
  ctx.restore();
}

/** Energy orbs: filled = available, hollow = spent, grey = not yet grown. */
export function energyOrbs(ctx, x, y, side, maxEnergy = 6) {
  ctx.save();
  ctx.font = `700 13px ${FONT_BODY}`;
  ctx.fillStyle = '#c4ecff';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('⚡', x, y);
  for (let i = 0; i < maxEnergy; i += 1) {
    const cx = x + 30 + i * 20;
    ctx.beginPath();
    ctx.arc(cx, y, 9, 0, Math.PI * 2);
    if (i < side.energy) {
      const grad = ctx.createRadialGradient(cx - 3, y - 3, 2, cx, y, 9);
      grad.addColorStop(0, '#bfe9ff');
      grad.addColorStop(1, '#1463b8');
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = '#ffe9a8';
    } else if (i < side.maxEnergy) {
      ctx.fillStyle = '#1c2c3e';
      ctx.fill();
      ctx.strokeStyle = '#4a6a8a';
    } else {
      ctx.fillStyle = 'rgba(30,24,40,0.6)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(120,110,140,0.5)';
    }
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 15px ${FONT_BODY}`;
  ctx.fillText(`${side.energy}/${side.maxEnergy}`, x + 30 + maxEnergy * 20 + 2, y);
  ctx.restore();
}

/**
 * Hero panel (left column): portrait, name, title, life bar, energy,
 * deck/discard/hand counts and board threat.
 */
export function heroPanel(ctx, app, x, y, w, side, sideKey, isActive) {
  const h = 158;
  panel(ctx, x, y, w, h);
  if (isActive) {
    ctx.save();
    roundRect(ctx, x - 2, y - 2, w + 4, h + 4, 14);
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#ffd34d';
    ctx.shadowColor = '#ffd34d';
    ctx.shadowBlur = 14;
    ctx.stroke();
    ctx.restore();
  }
  drawPortrait(ctx, x + 10, y + 10, 74, 92, side.portrait, side.suit);
  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff4dc';
  let nameSize = 16;
  ctx.font = `800 ${nameSize}px ${FONT_DISPLAY}`;
  while (ctx.measureText(side.name).width > w - 98 && nameSize > 11) {
    nameSize -= 1;
    ctx.font = `800 ${nameSize}px ${FONT_DISPLAY}`;
  }
  ctx.fillText(side.name, x + 92, y + 20);
  ctx.fillStyle = SUITS[side.suit].light;
  ctx.font = `600 11.5px ${FONT_BODY}`;
  wrapText(ctx, side.title, w - 96).slice(0, 2).forEach((line, i) => {
    ctx.fillText(line, x + 92, y + 40 + i * 14);
  });
  ctx.restore();
  lifeBar(ctx, x + 10, y + 108, w - 20, side);
  energyOrbs(ctx, x + 12, y + 144, side);
  // Deck / discard / board-threat counts, one tidy line by the portrait.
  ctx.save();
  ctx.font = `700 12px ${FONT_BODY}`;
  ctx.fillStyle = '#e8e2f2';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`Deck ${side.deck.length} · Discard ${side.discard.length}`, x + 92, y + 76);
  ctx.fillStyle = '#ffb0a0';
  ctx.fillText(`Board attack ⚔ ${boardAttack(side)}`, x + 92, y + 93);
  ctx.restore();
  addHit(app, x, y, w, h, 'hero', { side: sideKey });
  return h;
}

/** Combat log panel with colour-coded lines, newest at the bottom. */
export function logPanel(ctx, x, y, w, h, duel) {
  panel(ctx, x, y, w, h, '⚔  COURT RECORD');
  const tones = {
    info: '#cfc6de', play: '#a8e6a1', rival: '#ffb0a0', hit: '#ffd9b0',
    heal: '#9fe8b0', burn: '#ff9a5c', death: '#ff7a6e', turn: '#ffe9a8', taunt: '#e6c8ff',
  };
  ctx.save();
  ctx.beginPath();
  ctx.rect(x + 6, y + 34, w - 12, h - 40);
  ctx.clip();
  ctx.font = `600 12.5px ${FONT_BODY}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  const wrapped = [];
  for (const entry of duel.log) {
    for (const line of wrapText(ctx, entry.text, w - 24)) {
      wrapped.push({ line, tone: entry.tone });
    }
  }
  const lineH = 16;
  const visible = Math.floor((h - 42) / lineH);
  const start = Math.max(0, wrapped.length - visible);
  wrapped.slice(start).forEach((entry, i) => {
    ctx.fillStyle = tones[entry.tone] || tones.info;
    ctx.fillText(entry.line, x + 12, y + 38 + i * lineH);
  });
  ctx.restore();
}

/** Rally combo meter: current chain suit and multiplier. */
export function comboMeter(ctx, x, y, w, duel) {
  const side = duel.player;
  panel(ctx, x, y, w, 64, '✦  RALLY CHAIN');
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (side.chainSuit && side.chainCount > 0 && duel.active === 'player') {
    const suit = SUITS[side.chainSuit];
    ctx.font = `900 24px ${FONT_DISPLAY}`;
    ctx.fillStyle = suit.color;
    ctx.fillText(`${suit.icon} ${suit.name} ×${side.chainCount}`, x + w / 2, y + 47);
  } else {
    ctx.font = `600 14px ${FONT_BODY}`;
    ctx.fillStyle = '#9a92ad';
    ctx.fillText('Play same-suit cards in a row', x + w / 2, y + 47);
  }
  ctx.restore();
}

/** Court progress pips: cleared / current / locked rivals. */
export function courtPips(ctx, x, y, w, campaign, rivals) {
  panel(ctx, x, y, w, 74, '♛  THE FIVE COURTS');
  ctx.save();
  rivals.forEach((rival, i) => {
    const cx = x + 30 + i * ((w - 52) / 4);
    const cy = y + 50;
    const state = i < campaign.courtIndex ? 'cleared'
      : i === campaign.courtIndex ? 'current' : 'locked';
    ctx.beginPath();
    ctx.arc(cx, cy, 16, 0, Math.PI * 2);
    ctx.fillStyle = state === 'cleared' ? '#1e7a34'
      : state === 'current' ? '#e8930c' : '#332a44';
    ctx.fill();
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = state === 'current' ? '#ffffff' : '#ffe9a8';
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 15px ${FONT_BODY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(state === 'cleared' ? '✓' : String(i + 1), cx, cy + 1);
    ctx.font = `600 10px ${FONT_BODY}`;
    ctx.fillStyle = '#cfc6de';
    ctx.fillText(SUITS[rival.suit].icon, cx, cy + 26);
  });
  ctx.restore();
}

/** Relic row with icons; hover text goes to the inspect panel. */
export function relicRow(ctx, app, x, y, w, relicIds) {
  panel(ctx, x, y, w, 58, '♕  RELICS');
  ctx.save();
  if (!relicIds.length) {
    ctx.font = `600 13px ${FONT_BODY}`;
    ctx.fillStyle = '#9a92ad';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('None yet — clear a court', x + w / 2, y + 42);
  } else {
    relicIds.forEach((id, i) => {
      const relic = RELIC_BY_ID[id];
      const cx = x + 34 + i * 44;
      const cy = y + 42;
      ctx.beginPath();
      ctx.arc(cx, cy, 17, 0, Math.PI * 2);
      ctx.fillStyle = SUITS[relic.suit].dark;
      ctx.fill();
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = SUITS[relic.suit].color;
      ctx.stroke();
      ctx.fillStyle = '#fff4dc';
      ctx.font = `19px ${FONT_BODY}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(relic.icon, cx, cy + 1);
      addHit(app, cx - 18, cy - 18, 36, 36, 'relic', { relicId: id });
    });
  }
  ctx.restore();
}

/**
 * Inspect panel (right column): the hovered/selected card at large size
 * with keyword explanations, or a hint when nothing is inspected.
 */
export function inspectPanel(ctx, x, y, w, card, unit, t) {
  const cardW = Math.min(w - 40, 174);
  const cardH = cardW * 1.42;
  panel(ctx, x, y, w, cardH + 126, '🔍  INSPECT');
  if (!card) {
    ctx.save();
    ctx.font = `600 15px ${FONT_BODY}`;
    ctx.fillStyle = '#cfc6de';
    ctx.textAlign = 'center';
    const lines = wrapText(ctx, 'Hover or select a card to inspect it here. Click a card, then a lane, to play it.', w - 36);
    lines.forEach((line, i) => ctx.fillText(line, x + w / 2, y + 90 + i * 22));
    ctx.font = `44px ${FONT_BODY}`;
    ctx.fillStyle = '#ffb52e';
    ctx.fillText('◆ ≈ ♣ ★', x + w / 2, y + 220);
    ctx.restore();
    return cardH + 126;
  }
  drawCard(ctx, x + (w - cardW) / 2, y + 40, cardW, cardH, card, { unit, t, veilExhausted: false });
  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  let ty = y + 46 + cardH;
  ctx.font = `700 13px ${FONT_BODY}`;
  for (const kw of card.keywords) {
    if (!KEYWORDS[kw]) continue;
    ctx.fillStyle = SUITS[card.suit].light;
    for (const line of wrapText(ctx, KEYWORDS[kw], w - 28)) {
      ctx.fillText(line, x + 14, ty);
      ty += 17;
    }
  }
  if (unit) {
    ctx.fillStyle = '#ffd9b0';
    ctx.fillText(`On board: ⚔ ${unit.atk} · ♥ ${Math.max(0, unit.hp)}/${unit.maxHp}`
      + `${unit.shield ? ` · ⛨ ${unit.shield}` : ''}${unit.burn ? ` · 🔥 ${unit.burn}` : ''}`, x + 14, ty);
  }
  ctx.restore();
  return cardH + 126;
}

/** Lane label strip between the two boards. */
export function laneLabels(ctx, laneX, y, laneW, gap) {
  ctx.save();
  ctx.font = `800 15px ${FONT_DISPLAY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  LANE_NAMES.forEach((name, i) => {
    const cx = laneX + i * (laneW + gap) + laneW / 2;
    ctx.fillStyle = 'rgba(16,9,22,0.75)';
    roundRect(ctx, cx - 76, y - 13, 152, 26, 13);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,181,46,0.5)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText(`⚔ ${name} ⚔`, cx, y + 1);
  });
  ctx.restore();
}

/** Turn banner across the table centre (fades via alpha). */
export function turnBanner(ctx, text, alpha) {
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, alpha);
  const w = Math.max(420, text.length * 30);
  roundRect(ctx, 640 - w / 2, 316, w, 66, 16);
  ctx.fillStyle = 'rgba(20,8,10,0.88)';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#ffb52e';
  ctx.stroke();
  ctx.fillStyle = '#fff4dc';
  ctx.font = `900 40px ${FONT_DISPLAY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 640, 350);
  ctx.restore();
}

/** Card lookup helper for panels that receive ids. */
export function cardOf(id) {
  return CARD_BY_ID[id];
}
