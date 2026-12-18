// hud-panels.js — side-rail panels for the duel table.
//
// Round 3 legibility pass: the forecast speaks in short, large lines;
// held relics are named chips rather than a bare count; every panel
// clips its own text budget so nothing spills past its border.
// Left rail: rival hero, forecast, court record, your hero, turn chip.
// Right rail: court + edict + rally chain, inspect card, relic chips.

import { SUITS, KEYWORD_HELP, COURTS, RELICS } from './card-data.js';
import { drawCard, roundRect, wrapText } from './render-cards.js';

export const VIEW = { w: 1280, h: 720 };

// Vertical budget (all inside 720):
//   rival hand 24..146 · rival board 158..304 · lane strip 310..344
//   your board 350..496 · your hand 516..684 · key hints at 702
export const LAYOUT = {
  leftRail: { x: 8, w: 198 },
  rightRail: { x: 1074, w: 198 },
  centreX: 640,
  laneCentres: [368, 640, 912],
  rivalHand: { y: 24, cardW: 94, cardH: 122 },
  rivalBoard: { y: 158, cardW: 140, cardH: 146 },
  laneStrip: { y: 310, h: 34 },
  yourBoard: { y: 350, cardW: 140, cardH: 146 },
  yourHand: { y: 516, cardW: 124, cardH: 168 },
};

// Shrink a font until `text` fits `maxWidth`; returns the size used.
function fitFont(ctx, text, maxWidth, startSize, weight = 900) {
  let size = startSize;
  ctx.font = `${weight} ${size}px Georgia, serif`;
  while (ctx.measureText(text).width > maxWidth && size > 10) {
    size -= 0.5;
    ctx.font = `${weight} ${size}px Georgia, serif`;
  }
  return size;
}

export function panel(ctx, x, y, w, h, title, accent = '#c9a227') {
  ctx.save();
  roundRect(ctx, x, y, w, h, 12);
  ctx.fillStyle = 'rgba(18,8,32,0.9)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = accent;
  ctx.stroke();
  if (title) {
    ctx.fillStyle = accent;
    fitFont(ctx, title, w - 20, 15);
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
  fitFont(ctx, label, w - 16, opts.fontSize || 21);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  ctx.restore();
  if (hits && action) hits.push({ x, y, w, h, action, data: opts.data });
}

// Coded portrait busts; headgear varies per court (crown, hood,
// antlers, pointed hat, candle-crown, plain circlet for the player).
export function drawPortrait(ctx, x, y, w, h, suitKey, variant = 0) {
  const suit = SUITS[suitKey] || SUITS.star;
  const cx = x + w / 2;
  ctx.save();
  roundRect(ctx, x, y, w, h, 10);
  const sky = ctx.createLinearGradient(x, y, x, y + h);
  sky.addColorStop(0, suit.deep);
  sky.addColorStop(1, '#12071f');
  ctx.fillStyle = sky;
  ctx.fill();
  ctx.clip();
  // Moon disc behind the sitter.
  ctx.fillStyle = 'rgba(255,244,214,0.9)';
  ctx.beginPath();
  ctx.arc(x + w * 0.78, y + h * 0.24, w * 0.13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0d0518';
  ctx.strokeStyle = '#0d0518';
  // Robed shoulders.
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.42, y + h);
  ctx.quadraticCurveTo(cx - w * 0.34, y + h * 0.58, cx, y + h * 0.56);
  ctx.quadraticCurveTo(cx + w * 0.34, y + h * 0.58, cx + w * 0.42, y + h);
  ctx.closePath();
  ctx.fill();
  // Head.
  ctx.beginPath();
  ctx.arc(cx, y + h * 0.4, w * 0.21, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = Math.max(3, w * 0.05);
  ctx.lineCap = 'round';
  if (variant === 0 || variant === 4) {
    // Crown (variant 4 carries a candle flame on its centre spike).
    const baseY = y + h * 0.26;
    ctx.beginPath();
    ctx.moveTo(cx - w * 0.24, baseY);
    ctx.lineTo(cx - w * 0.24, baseY - h * 0.16);
    ctx.lineTo(cx - w * 0.1, baseY - h * 0.05);
    ctx.lineTo(cx, baseY - h * 0.2);
    ctx.lineTo(cx + w * 0.1, baseY - h * 0.05);
    ctx.lineTo(cx + w * 0.24, baseY - h * 0.16);
    ctx.lineTo(cx + w * 0.24, baseY);
    ctx.closePath();
    ctx.fill();
    if (variant === 4) {
      ctx.fillStyle = '#ffd94d';
      ctx.beginPath();
      ctx.ellipse(cx, baseY - h * 0.27, w * 0.05, h * 0.07, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (variant === 1) {
    ctx.beginPath(); // hood arc
    ctx.arc(cx, y + h * 0.42, w * 0.3, Math.PI * 0.95, Math.PI * 2.05);
    ctx.stroke();
  } else if (variant === 2) {
    for (const side of [-1, 1]) { // antlers
      ctx.beginPath();
      ctx.moveTo(cx + side * w * 0.14, y + h * 0.24);
      ctx.quadraticCurveTo(cx + side * w * 0.34, y + h * 0.1, cx + side * w * 0.3, y - h * 0.02);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx + side * w * 0.26, y + h * 0.13);
      ctx.lineTo(cx + side * w * 0.44, y + h * 0.06);
      ctx.stroke();
    }
  } else if (variant === 3) {
    ctx.beginPath(); // pointed hat
    ctx.moveTo(cx - w * 0.3, y + h * 0.27);
    ctx.lineTo(cx + w * 0.3, y + h * 0.27);
    ctx.lineTo(cx + w * 0.08, y - h * 0.04);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.beginPath(); // circlet
    ctx.arc(cx, y + h * 0.34, w * 0.22, Math.PI * 1.05, Math.PI * 1.95);
    ctx.stroke();
  }
  // Glowing eyes in the suit colour.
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

// Hero panel: portrait, name, deck counts, big life bar, energy orbs.
export function drawHeroPanel(ctx, x, y, w, h, hero, opts) {
  const suit = SUITS[opts.suit] || SUITS.star;
  panel(ctx, x, y, w, h, null, suit.colour);
  drawPortrait(ctx, x + 8, y + 8, 60, h - 16, opts.suit, opts.variant ?? 5);
  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff7e6';
  fitFont(ctx, opts.name, w - 84, 17);
  ctx.fillText(opts.name, x + 76, y + 19);
  ctx.fillStyle = '#cbb8e8';
  fitFont(ctx, opts.subtitle || '', w - 84, 12.5, 600);
  ctx.fillText(opts.subtitle || '', x + 76, y + 38);
  ctx.fillStyle = '#b8a6d9';
  ctx.font = '600 11.5px Georgia, serif';
  ctx.fillText(`Deck ${hero.deck.length} · Discard ${hero.discard.length}`, x + 76, y + 54);
  // Life bar with the total printed inside it.
  const barX = x + 76, barW = w - 86, barY = y + h - 44;
  roundRect(ctx, barX, barY, barW, 20, 8);
  ctx.fillStyle = '#2d0a12';
  ctx.fill();
  const frac = Math.max(0, Math.min(1, hero.life / hero.maxLife));
  if (frac > 0) {
    roundRect(ctx, barX, barY, Math.max(14, barW * frac), 20, 8);
    ctx.fillStyle = frac > 0.35 ? '#c53030' : '#e53e3e';
    ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  fitFont(ctx, `♥ ${hero.life}/${hero.maxLife}${hero.shield ? ` SH${hero.shield}` : ''}`, barW - 6, 16);
  ctx.textAlign = 'center';
  ctx.fillText(`♥ ${hero.life}/${hero.maxLife}${hero.shield ? ` · SH ${hero.shield}` : ''}`,
    barX + barW / 2, barY + 11);
  // Energy orbs (six slots) plus the numeric readout.
  ctx.textAlign = 'left';
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.arc(x + 84 + i * 16, y + h - 12, 6.5, 0, Math.PI * 2);
    ctx.fillStyle = i < hero.energy ? '#63b3ed' : 'rgba(99,179,237,0.18)';
    ctx.fill();
    ctx.strokeStyle = '#0d0518';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  ctx.fillStyle = '#e9d8fd';
  ctx.font = '800 13px Georgia, serif';
  ctx.fillText(`${hero.energy}/${hero.maxEnergy}`, x + w - 38, y + h - 11);
  ctx.restore();
}

// FORECAST: the rival's likely next turn, in short 15px lines.
// At most two wrapped lines per intent, and never past the panel floor.
export function drawForecastPanel(ctx, x, y, w, h, forecast) {
  const accent = forecast && forecast.lethal ? '#fc8181' : '#b794f4';
  panel(ctx, x, y, w, h, '◎ FORECAST', accent);
  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#cbb8e8';
  ctx.font = 'italic 700 13px Georgia, serif';
  ctx.fillText('Rival’s likely next turn:', x + 10, y + 42);
  ctx.font = '700 15px Georgia, serif';
  let ty = y + 66;
  const floor = y + h - 13;
  for (const line of (forecast && forecast.lines) || []) {
    const wrapped = wrapText(ctx, `${line.icon} ${line.text}`, w - 18).slice(0, 2);
    for (const part of wrapped) {
      if (ty > floor) break;
      ctx.fillStyle = forecast.lethal && line.icon === '◎' ? '#feb2b2' : '#f3e9d2';
      ctx.fillText(part, x + 9, ty);
      ty += 19;
    }
    ty += 6;
    if (ty > floor) break;
  }
  ctx.restore();
}

// Court panel: place, edict banner, rally chain meter, progress pips
// (or the Endless level when the duel is an Endless Court run).
export function drawCourtPanel(ctx, x, y, w, h, state, campaign) {
  const court = state.court;
  const suit = SUITS[court.suit];
  const numeral = ['I', 'II', 'III', 'IV', 'V'][state.courtIndex] || '';
  panel(ctx, x, y, w, h, `♛ COURT ${numeral}`, suit.colour);
  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff7e6';
  fitFont(ctx, court.place, w - 20, 15);
  ctx.fillText(court.place, x + 10, y + 42);
  // Edict banner.
  roundRect(ctx, x + 8, y + 54, w - 16, 50, 9);
  ctx.fillStyle = 'rgba(183,121,31,0.22)';
  ctx.fill();
  ctx.strokeStyle = '#d69e2e';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#ffd98a';
  fitFont(ctx, `✦ ${court.edict.name}`, w - 28, 14.5);
  ctx.fillText(`✦ ${court.edict.name}`, x + 14, y + 68);
  ctx.fillStyle = '#f3e9d2';
  ctx.font = '600 12.5px Georgia, serif';
  wrapText(ctx, court.edict.text, w - 28).slice(0, 2)
    .forEach((line, i) => ctx.fillText(line, x + 14, y + 85 + i * 15));
  // Rally chain meter.
  ctx.fillStyle = '#c9a227';
  ctx.font = '900 13px Georgia, serif';
  ctx.fillText('★ RALLY CHAIN', x + 10, y + 118);
  const chain = state.chain || { suit: null, count: 0 };
  if (chain.count > 0 && chain.suit && SUITS[chain.suit]) {
    ctx.fillStyle = SUITS[chain.suit].colour;
    fitFont(ctx, `${SUITS[chain.suit].glyph} ${SUITS[chain.suit].name} ×${chain.count}`, w - 20, 21);
    ctx.fillText(`${SUITS[chain.suit].glyph} ${SUITS[chain.suit].name} ×${chain.count}`, x + 10, y + 140);
  } else {
    ctx.fillStyle = '#8b7bb5';
    ctx.font = '600 13px Georgia, serif';
    ctx.fillText('Same-suit cards in a row', x + 10, y + 140);
  }
  // Footer: endless level, else campaign progress pips.
  if (state.endless) {
    const level = typeof state.endless === 'number' ? state.endless : 0;
    ctx.fillStyle = '#ffd98a';
    fitFont(ctx, `∞ ENDLESS COURT · LEVEL ${level + 1}`, w - 20, 15);
    ctx.fillText(`∞ ENDLESS COURT · LEVEL ${level + 1}`, x + 10, y + h - 16);
  } else {
    for (let i = 0; i < COURTS.length; i++) {
      const px = x + 24 + i * 36;
      const cleared = Boolean(campaign && campaign.cleared.includes(i));
      ctx.beginPath();
      ctx.arc(px, y + h - 17, 13, 0, Math.PI * 2);
      ctx.fillStyle = cleared ? '#276749' : i === state.courtIndex ? '#b7791f' : '#2a1a45';
      ctx.fill();
      ctx.strokeStyle = '#c9a227';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#fff7e6';
      ctx.font = '900 13px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(cleared ? '✓' : String(i + 1), px, y + h - 16);
      ctx.textAlign = 'left';
    }
  }
  ctx.restore();
}

// Inspect panel: one large card plus keyword explanations beneath it.
export function drawInspectPanel(ctx, x, y, w, h, card, hint) {
  panel(ctx, x, y, w, h, '◎ INSPECT', '#c9a227');
  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  if (card) {
    const cw = 134, ch = 180;
    drawCard(ctx, x + (w - cw) / 2, y + 34, cw, ch, card, {});
    let ty = y + 34 + ch + 15;
    for (const kw of card.keywords || []) {
      if (ty > y + h - 11) break;
      ctx.fillStyle = '#ffd98a';
      ctx.font = '700 12px Georgia, serif';
      for (const line of wrapText(ctx, `${kw}: ${KEYWORD_HELP[kw] || ''}`, w - 18).slice(0, 2)) {
        if (ty > y + h - 11) break;
        ctx.fillText(line, x + 9, ty);
        ty += 14;
      }
    }
  } else {
    ctx.fillStyle = '#d6c7f2';
    ctx.font = '600 14px Georgia, serif';
    wrapText(ctx, hint || 'Hover or select a card to inspect it here.', w - 20)
      .slice(0, 6)
      .forEach((line, i) => ctx.fillText(line, x + 10, y + 52 + i * 19));
  }
  ctx.restore();
}

// Relic chips: glyph + NAME for every held relic (up to four rows,
// then a "+N more" chip), so the build reads at a glance.
export function drawRelicPanel(ctx, x, y, w, h, relicIds) {
  panel(ctx, x, y, w, h, '✦ RELICS HELD', '#c9a227');
  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const ids = relicIds || [];
  if (!ids.length) {
    ctx.fillStyle = '#b8a6d9';
    ctx.font = '600 13px Georgia, serif';
    ctx.fillText('None yet — win a court!', x + 10, y + 48);
    ctx.restore();
    return;
  }
  const shown = ids.slice(0, 3);
  shown.forEach((id, i) => {
    const relic = RELICS.find((r) => r.id === id);
    const label = relic ? `${relic.glyph} ${relic.name.toUpperCase()}` : id.toUpperCase();
    const cy = y + 40 + i * 17;
    roundRect(ctx, x + 8, cy - 8, w - 16, 16, 8);
    ctx.fillStyle = 'rgba(183,121,31,0.25)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(214,158,46,0.7)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#ffe9b0';
    fitFont(ctx, label, w - 30, 13);
    ctx.fillText(label, x + 15, cy + 0.5);
  });
  if (ids.length > shown.length) {
    ctx.fillStyle = '#d6c7f2';
    ctx.font = '700 12px Georgia, serif';
    ctx.fillText(`+${ids.length - shown.length} more relics`, x + 10, y + h - 9);
  }
  ctx.restore();
}

// Court record: the most recent log lines, colour-coded by tone.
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
  for (const entry of (log || []).slice(-7)) {
    for (const part of wrapText(ctx, entry.text, w - 18).slice(0, 2)) {
      lines.push({ text: part, tone: entry.tone });
    }
  }
  const maxLines = Math.max(1, Math.floor((h - 44) / 15));
  const shown = lines.slice(-maxLines);
  let ty = y + h - 12 - (shown.length - 1) * 15;
  for (const line of shown) {
    ctx.fillStyle = colours[line.tone] || colours.info;
    ctx.fillText(line.text, x + 9, ty);
    ty += 15;
  }
  ctx.restore();
}
