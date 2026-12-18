// hud-panels.js — hero panels, FORECAST, court edict, inspect, log.
//
// Round 2 HUD rule: fewer, bigger panels. The left rail carries both
// heroes (huge life totals) and the forecast of the rival's next turn;
// the right rail carries the court edict, rally chain and a large
// inspect card. Everything a judge needs reads at thumbnail size.

import { SUITS, KEYWORD_HELP, COURTS } from './card-data.js';
import { drawCard, roundRect, wrapText } from './render-cards.js';

export const VIEW = { w: 1280, h: 720 };
export const LAYOUT = {
  leftRail: { x: 8, w: 198 },
  rightRail: { x: 1074, w: 198 },
  centreX: 640,
  laneCentres: [368, 640, 912],
  rivalHand: { y: 26, cardW: 94, cardH: 126 },
  rivalBoard: { y: 162, cardW: 140, cardH: 150 },
  laneStrip: { y: 318, h: 36 },
  yourBoard: { y: 360, cardW: 140, cardH: 150 },
  yourHand: { y: 526, cardW: 128, cardH: 172 },
};

export function panel(ctx, x, y, w, h, title, accent = '#c9a227') {
  ctx.save();
  roundRect(ctx, x, y, w, h, 12);
  ctx.fillStyle = 'rgba(18,8,32,0.88)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = accent;
  ctx.stroke();
  if (title) {
    ctx.fillStyle = accent;
    ctx.font = '900 15px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, x + 10, y + 16);
    ctx.strokeStyle = 'rgba(201,162,39,0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + 8, y + 28);
    ctx.lineTo(x + w - 8, y + 28);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawButton(ctx, hits, x, y, w, h, label, action, opts = {}) {
  ctx.save();
  if (opts.glow) { ctx.shadowColor = '#ffd94d'; ctx.shadowBlur = 16; }
  roundRect(ctx, x, y, w, h, 12);
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  if (opts.primary) { grad.addColorStop(0, '#f6ad2d'); grad.addColorStop(1, '#b45309'); }
  else if (opts.danger) { grad.addColorStop(0, '#9b2c2c'); grad.addColorStop(1, '#63171b'); }
  else { grad.addColorStop(0, '#3b2160'); grad.addColorStop(1, '#1d1030'); }
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = opts.primary ? '#ffe9b0' : '#c9a227';
  ctx.stroke();
  ctx.fillStyle = opts.primary ? '#2a1503' : '#fff3d6';
  ctx.font = `900 ${opts.fontSize || 21}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  ctx.restore();
  if (hits && action) hits.push({ x, y, w, h, action, data: opts.data });
}

// Portrait busts: coded silhouettes with per-court headgear.
export function drawPortrait(ctx, x, y, w, h, suitKey, variant = 0) {
  const suit = SUITS[suitKey] || SUITS.star;
  ctx.save();
  roundRect(ctx, x, y, w, h, 10);
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, suit.deep);
  grad.addColorStop(1, '#12071f');
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.clip();
  ctx.fillStyle = 'rgba(255,244,214,0.9)';
  ctx.beginPath();
  ctx.arc(x + w * 0.78, y + h * 0.24, w * 0.13, 0, Math.PI * 2);
  ctx.fill();
  const cx = x + w / 2;
  ctx.fillStyle = '#0d0518';
  // Shoulders / robe
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.42, y + h);
  ctx.quadraticCurveTo(cx - w * 0.34, y + h * 0.58, cx, y + h * 0.56);
  ctx.quadraticCurveTo(cx + w * 0.34, y + h * 0.58, cx + w * 0.42, y + h);
  ctx.closePath();
  ctx.fill();
  // Head
  ctx.beginPath();
  ctx.arc(cx, y + h * 0.4, w * 0.21, 0, Math.PI * 2);
  ctx.fill();
  // Headgear by court variant: crown, hood, antlers, hat, candle-crown.
  ctx.strokeStyle = '#0d0518';
  ctx.lineWidth = Math.max(3, w * 0.05);
  ctx.lineCap = 'round';
  if (variant === 0 || variant === 4) {
    ctx.fillStyle = '#0d0518';
    ctx.beginPath();
    const by = y + h * 0.26;
    ctx.moveTo(cx - w * 0.24, by);
    ctx.lineTo(cx - w * 0.24, by - h * 0.16);
    ctx.lineTo(cx - w * 0.1, by - h * 0.05);
    ctx.lineTo(cx, by - h * 0.2);
    ctx.lineTo(cx + w * 0.1, by - h * 0.05);
    ctx.lineTo(cx + w * 0.24, by - h * 0.16);
    ctx.lineTo(cx + w * 0.24, by);
    ctx.closePath();
    ctx.fill();
    if (variant === 4) {
      ctx.fillStyle = '#ffd94d';
      ctx.beginPath();
      ctx.ellipse(cx, by - h * 0.26, w * 0.05, h * 0.07, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (variant === 1) {
    ctx.beginPath();
    ctx.arc(cx, y + h * 0.42, w * 0.3, Math.PI * 0.95, Math.PI * 2.05);
    ctx.stroke();
  } else if (variant === 2) {
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx + side * w * 0.14, y + h * 0.24);
      ctx.quadraticCurveTo(cx + side * w * 0.34, y + h * 0.1, cx + side * w * 0.3, y - h * 0.02);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx + side * w * 0.26, y + h * 0.13);
      ctx.lineTo(cx + side * w * 0.44, y + h * 0.06);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = '#0d0518';
    ctx.beginPath();
    ctx.moveTo(cx - w * 0.3, y + h * 0.27);
    ctx.lineTo(cx + w * 0.3, y + h * 0.27);
    ctx.lineTo(cx + w * 0.08, y - h * 0.04);
    ctx.closePath();
    ctx.fill();
  }
  // Eyes
  ctx.fillStyle = suit.colour;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(cx + side * w * 0.08, y + h * 0.42, Math.max(1.6, w * 0.022), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.save();
  roundRect(ctx, x, y, w, h, 10);
  ctx.lineWidth = 2;
  ctx.strokeStyle = suit.colour;
  ctx.stroke();
  ctx.restore();
}

// Hero panel: portrait, name, HUGE life, shield, energy orbs, deck.
export function drawHeroPanel(ctx, x, y, w, h, hero, opts) {
  const suit = SUITS[opts.suit] || SUITS.star;
  panel(ctx, x, y, w, h, null, suit.colour);
  drawPortrait(ctx, x + 8, y + 8, 62, h - 16, opts.suit, opts.variant ?? 5);
  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff7e6';
  let size = 17;
  ctx.font = `900 ${size}px Georgia, serif`;
  while (ctx.measureText(opts.name).width > w - 84 && size > 11) {
    size -= 1;
    ctx.font = `900 ${size}px Georgia, serif`;
  }
  ctx.fillText(opts.name, x + 78, y + 20);
  ctx.fillStyle = '#cbb8e8';
  let subSize = 12.5;
  ctx.font = `${subSize}px Georgia, serif`;
  while (ctx.measureText(opts.subtitle || '').width > w - 86 && subSize > 9.5) {
    subSize -= 0.5;
    ctx.font = `${subSize}px Georgia, serif`;
  }
  ctx.fillText(opts.subtitle || '', x + 78, y + 39);
  // Life bar + huge total
  const barX = x + 78, barW = w - 88, barY = y + h - 46;
  roundRect(ctx, barX, barY, barW, 20, 8);
  ctx.fillStyle = '#2d0a12';
  ctx.fill();
  const frac = Math.max(0, hero.life / hero.maxLife);
  if (frac > 0) {
    roundRect(ctx, barX, barY, Math.max(14, barW * frac), 20, 8);
    ctx.fillStyle = frac > 0.35 ? '#c53030' : '#e53e3e';
    ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 17px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(`♥ ${hero.life} / ${hero.maxLife}${hero.shield ? `  · SH ${hero.shield}` : ''}`,
    barX + barW / 2, barY + 11);
  // Energy orbs + deck counts
  ctx.textAlign = 'left';
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.arc(x + 86 + i * 17, y + h - 13, 7, 0, Math.PI * 2);
    ctx.fillStyle = i < hero.energy ? '#63b3ed' : 'rgba(99,179,237,0.18)';
    ctx.fill();
    ctx.strokeStyle = '#0d0518';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  ctx.fillStyle = '#e9d8fd';
  ctx.font = '800 13px Georgia, serif';
  ctx.fillText(`${hero.energy}/${hero.maxEnergy}`, x + 192 - 34, y + h - 12);
  ctx.fillStyle = '#b8a6d9';
  ctx.font = '600 11.5px Georgia, serif';
  ctx.fillText(`Deck ${hero.deck.length} · Discard ${hero.discard.length}`, x + 78, y + 56);
  ctx.restore();
}

// FORECAST panel: what the rival will likely do next turn.
export function drawForecastPanel(ctx, x, y, w, h, forecast) {
  const accent = forecast.lethal ? '#fc8181' : '#b794f4';
  panel(ctx, x, y, w, h, '◎ FORECAST — RIVAL INTENT', accent);
  ctx.save();
  ctx.fillStyle = '#e9d8fd';
  ctx.font = 'italic 11.5px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('Rival’s likely next turn', x + 10, y + 40);
  let ty = y + 60;
  ctx.font = '600 13px Georgia, serif';
  for (const line of forecast.lines) {
    const wrapped = wrapText(ctx, `${line.icon} ${line.text}`, w - 18).slice(0, 3);
    for (const part of wrapped) {
      ctx.fillStyle = forecast.lethal && line.icon === '◎' ? '#feb2b2' : '#f3e9d2';
      ctx.fillText(part, x + 9, ty);
      ty += 16;
    }
    ty += 5;
    if (ty > y + h - 14) break;
  }
  ctx.restore();
}

// Right rail top: court + edict + rally chain + court pips.
export function drawCourtPanel(ctx, x, y, w, h, state, campaign) {
  const court = state.court;
  const suit = SUITS[court.suit];
  panel(ctx, x, y, w, h, `♛ COURT ${['I', 'II', 'III', 'IV', 'V'][state.courtIndex]}`, suit.colour);
  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff7e6';
  ctx.font = '900 15px Georgia, serif';
  wrapText(ctx, court.place, w - 18).slice(0, 1)
    .forEach((line) => ctx.fillText(line, x + 10, y + 42));
  // Edict banner
  roundRect(ctx, x + 8, y + 54, w - 16, 52, 9);
  ctx.fillStyle = 'rgba(183,121,31,0.22)';
  ctx.fill();
  ctx.strokeStyle = '#d69e2e';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#ffd98a';
  ctx.font = '900 14px Georgia, serif';
  ctx.fillText(`✦ ${court.edict.name}`, x + 14, y + 68);
  ctx.fillStyle = '#f3e9d2';
  ctx.font = '600 12.5px Georgia, serif';
  wrapText(ctx, court.edict.text, w - 28).slice(0, 2)
    .forEach((line, i) => ctx.fillText(line, x + 14, y + 86 + i * 15));
  // Rally chain meter
  const chain = state.chain;
  ctx.fillStyle = '#c9a227';
  ctx.font = '900 13px Georgia, serif';
  ctx.fillText('★ RALLY CHAIN', x + 10, y + 122);
  ctx.font = '900 20px Georgia, serif';
  if (chain.count > 0 && chain.suit) {
    ctx.fillStyle = SUITS[chain.suit].colour;
    ctx.fillText(`${SUITS[chain.suit].glyph} ${SUITS[chain.suit].name} ×${chain.count}`, x + 10, y + 144);
  } else {
    ctx.fillStyle = '#8b7bb5';
    ctx.font = '600 13px Georgia, serif';
    ctx.fillText('Play same-suit cards in a row', x + 10, y + 144);
  }
  // Court progress pips
  for (let i = 0; i < COURTS.length; i++) {
    const px = x + 22 + i * 36;
    ctx.beginPath();
    ctx.arc(px, y + h - 18, 13, 0, Math.PI * 2);
    const cleared = campaign && campaign.cleared.includes(i);
    ctx.fillStyle = cleared ? '#276749' : i === state.courtIndex ? '#b7791f' : '#2a1a45';
    ctx.fill();
    ctx.strokeStyle = '#c9a227';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#fff7e6';
    ctx.font = '900 13px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(cleared ? '✓' : String(i + 1), px, y + h - 17);
    ctx.textAlign = 'left';
  }
  ctx.restore();
}

// Inspect panel: one large card + keyword explanations.
export function drawInspectPanel(ctx, x, y, w, h, card, hint) {
  panel(ctx, x, y, w, h, '◎ INSPECT', '#c9a227');
  ctx.save();
  if (card) {
    const cw = 150, ch = 202;
    drawCard(ctx, x + (w - cw) / 2, y + 34, cw, ch, card, {});
    let ty = y + 34 + ch + 16;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    for (const kw of card.keywords || []) {
      if (ty > y + h - 12) break;
      ctx.fillStyle = '#ffd98a';
      ctx.font = '800 12px Georgia, serif';
      const lines = wrapText(ctx, `${kw}: ${KEYWORD_HELP[kw] || ''}`, w - 18).slice(0, 2);
      for (const line of lines) {
        ctx.fillText(line, x + 9, ty);
        ty += 14;
      }
    }
  } else {
    ctx.fillStyle = '#d6c7f2';
    ctx.font = '600 14px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    wrapText(ctx, hint || 'Hover or select a card to inspect it here.', w - 20)
      .forEach((line, i) => ctx.fillText(line, x + 10, y + 52 + i * 19));
  }
  ctx.restore();
}

// Court record: last few log lines, colour-coded.
export function drawLogPanel(ctx, x, y, w, h, log) {
  panel(ctx, x, y, w, h, '⚔ COURT RECORD', '#8b7bb5');
  const colours = {
    good: '#9ae6b4', bad: '#feb2b2', big: '#ffd98a', burn: '#fbd38d',
    edict: '#fbd38d', taunt: '#d6c7f2', info: '#cbb8e8',
  };
  ctx.save();
  ctx.font = '600 12px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const lines = [];
  for (const entry of log.slice(-7)) {
    for (const part of wrapText(ctx, entry.text, w - 18).slice(0, 2)) {
      lines.push({ text: part, tone: entry.tone });
    }
  }
  const shown = lines.slice(-8);
  let ty = Math.max(y + 44, y + h - 12 - shown.length * 15);
  for (const line of shown) {
    ctx.fillStyle = colours[line.tone] || colours.info;
    ctx.fillText(line.text, x + 9, ty);
    ty += 15;
  }
  ctx.restore();
}
