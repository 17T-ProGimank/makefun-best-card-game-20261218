// render-table.js — the duel table: hands, boards, three lanes.
//
// Round 3 framing: the player's hand sits fully inside the frame
// (cards 516..684, orbs included), the rival's hand stays face-up
// and large across the top, lane names carry bold attack totals,
// and the right rail names every held relic as a chip.

import { CARD_BY_ID, SUITS, LANE_NAMES } from './card-data.js';
import { drawCard, roundRect, wrapText } from './render-cards.js';
import {
  LAYOUT, drawHeroPanel, drawForecastPanel, drawCourtPanel,
  drawInspectPanel, drawLogPanel, drawRelicPanel, drawButton,
} from './hud-panels.js';
import { lanePower } from './combat.js';

export function drawBackdrop(ctx, time = 0) {
  const grad = ctx.createRadialGradient(640, 330, 120, 640, 360, 820);
  grad.addColorStop(0, '#2e4a3a');
  grad.addColorStop(0.55, '#1d2f33');
  grad.addColorStop(1, '#0d0616');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1280, 720);
  // Arched court windows, one per suit.
  ['ember', 'tide', 'thorn', 'star'].forEach((key, i) => {
    const x = 150 + i * 330;
    ctx.save();
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = SUITS[key].deep;
    ctx.beginPath();
    ctx.moveTo(x, 300);
    ctx.lineTo(x, 130);
    ctx.quadraticCurveTo(x + 85, 30, x + 170, 130);
    ctx.lineTo(x + 170, 300);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 0.3;
    ctx.fillStyle = SUITS[key].colour;
    ctx.font = '900 54px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(SUITS[key].glyph, x + 85, 190);
    ctx.restore();
  });
  // The table itself: double-ruled ellipse.
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(640, 372, 612, 338, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(24,58,44,0.55)';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(201,162,39,0.55)';
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(640, 372, 578, 308, 0, 0, Math.PI * 2);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(201,162,39,0.25)';
  ctx.stroke();
  ctx.restore();
  // Corner candles with a gentle flicker.
  for (const [cx, cy] of [[44, 150], [1236, 150], [44, 600], [1236, 600]]) {
    ctx.save();
    ctx.fillStyle = '#e8dcc0';
    ctx.fillRect(cx - 5, cy, 10, 34);
    const flicker = Math.sin(time * 9 + cx) * 1.6;
    ctx.fillStyle = '#ffb347';
    ctx.shadowColor = '#ff8a3c';
    ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.ellipse(cx + flicker * 0.4, cy - 10, 5, 10 + flicker, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function laneSlot(ctx, cx, y, w, h, opts = {}) {
  ctx.save();
  roundRect(ctx, cx - w / 2, y, w, h, 14);
  ctx.fillStyle = opts.glow ? 'rgba(255,217,77,0.16)' : 'rgba(10,5,20,0.35)';
  ctx.fill();
  ctx.lineWidth = opts.glow ? 3.5 : 2;
  ctx.strokeStyle = opts.glow ? '#ffd94d' : 'rgba(201,162,39,0.4)';
  if (!opts.glow) ctx.setLineDash([7, 6]);
  ctx.stroke();
  ctx.setLineDash([]);
  if (opts.label) {
    ctx.fillStyle = opts.glow ? '#ffd94d' : 'rgba(233,216,253,0.55)';
    ctx.font = '900 17px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(opts.label, cx, y + h / 2);
  }
  ctx.restore();
}

// Fan a hand centred on the table; registers one hit rect per card.
// The selected card lifts 14px — still fully on-frame by layout.
function drawHand(ctx, hits, handIds, layout, opts) {
  const n = handIds.length;
  if (!n) {
    ctx.save();
    ctx.fillStyle = 'rgba(233,216,253,0.6)';
    ctx.font = 'italic 600 16px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(opts.emptyText || '', 640, layout.y + layout.cardH / 2);
    ctx.restore();
    return;
  }
  const maxSpan = 830;
  const spacing = n === 1 ? 0
    : Math.min(layout.cardW + 10, (maxSpan - layout.cardW) / (n - 1));
  const startX = 640 - (layout.cardW + spacing * (n - 1)) / 2;
  handIds.forEach((cardId, i) => {
    const card = CARD_BY_ID[cardId];
    if (!card) return;
    const selected = opts.selectedIndex === i;
    const x = startX + i * spacing;
    const y = layout.y - (selected ? 14 : 0);
    drawCard(ctx, x, y, layout.cardW, layout.cardH, card, {
      selected,
      dimmed: Boolean(opts.dimUnaffordable && card.cost > opts.energy),
      showText: layout.cardW >= 110,
    });
    if (opts.showIndex) {
      // Number badge tucked inside the card's bottom-right corner.
      ctx.save();
      ctx.beginPath();
      ctx.arc(x + layout.cardW - 15, y + layout.cardH - 15, 12, 0, Math.PI * 2);
      ctx.fillStyle = '#1d1030';
      ctx.fill();
      ctx.strokeStyle = '#c9a227';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#ffd98a';
      ctx.font = '900 14px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(i + 1), x + layout.cardW - 15, y + layout.cardH - 14);
      ctx.restore();
    }
    hits.push({
      x, y, w: layout.cardW, h: layout.cardH,
      action: opts.action, data: { index: i, cardId },
    });
  });
}

export function renderTable(ctx, app) {
  const { state, campaign } = app;
  const hits = app.hits;
  drawBackdrop(ctx, app.time);

  // ---- Left rail: rival hero, forecast, record, your hero, turn ----
  drawHeroPanel(ctx, 8, 8, 198, 118, state.rival, {
    name: state.court.name, subtitle: state.court.place,
    suit: state.court.suit, variant: state.courtIndex,
  });
  drawForecastPanel(ctx, 8, 134, 198, 210, app.forecast);
  drawLogPanel(ctx, 8, 352, 198, 146, state.log);
  drawHeroPanel(ctx, 8, 506, 198, 112, state.you, {
    name: 'You, the Challenger', subtitle: 'Of the Four Suits',
    suit: 'star', variant: 5,
  });
  // Turn banner + current prompt, wrapped inside its chip.
  ctx.save();
  roundRect(ctx, 8, 626, 198, 86, 12);
  ctx.fillStyle = state.active === 'you' ? 'rgba(183,121,31,0.92)' : 'rgba(40,20,70,0.92)';
  ctx.fill();
  ctx.strokeStyle = '#c9a227';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#fff7e6';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 22px Georgia, serif';
  const modeTag = app.mode === 'endless' ? '∞ ' : '';
  ctx.fillText(
    state.winner ? 'DUEL OVER'
      : state.active === 'you' ? `${modeTag}YOUR TURN ${state.turn}` : 'RIVAL TURN',
    107, 646);
  ctx.font = '700 12.5px Georgia, serif';
  wrapText(ctx, app.message || state.court.place, 182).slice(0, 3)
    .forEach((line, i) => ctx.fillText(line, 107, 668 + i * 15));
  ctx.restore();

  // ---- Right rail: court/edict/chain, inspect, relics, buttons -----
  drawCourtPanel(ctx, 1074, 8, 198, 196, state, campaign);
  drawInspectPanel(ctx, 1074, 212, 198, 264, app.inspectCard, app.inspectHint);
  drawRelicPanel(ctx, 1074, 484, 198, 80, state.relics);
  const canEnd = state.active === 'you' && !state.winner && !app.busy;
  drawButton(ctx, hits, 1074, 572, 198, 64, 'END TURN ▸',
    canEnd ? 'end-turn' : null, { primary: canEnd, glow: canEnd, fontSize: 25 });
  drawButton(ctx, hits, 1074, 644, 62, 60, app.muted ? '♪✕' : '♪', 'toggle-sound', { fontSize: 24 });
  drawButton(ctx, hits, 1142, 644, 62, 60, '?', 'howto', { fontSize: 26 });
  drawButton(ctx, hits, 1210, 644, 62, 60, '☰', 'menu', { fontSize: 24 });

  // ---- Rival hand: face-up, large, labelled -------------------------
  ctx.save();
  ctx.fillStyle = '#ffd98a';
  ctx.font = '900 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`▼ ${state.court.name.toUpperCase()}’S HAND — FACE-UP, READ IT ▼`, 640, 14);
  ctx.restore();
  drawHand(ctx, hits, state.rival.hand, LAYOUT.rivalHand, {
    action: 'inspect-rival', emptyText: 'Rival hand is empty',
  });

  // ---- Boards ---------------------------------------------------------
  const selectedCard = app.selectedIndex != null
    ? CARD_BY_ID[state.you.hand[app.selectedIndex]] : null;
  for (let lane = 0; lane < 3; lane++) {
    const cx = LAYOUT.laneCentres[lane];
    const rivalUnit = state.rival.board[lane];
    const yourUnit = state.you.board[lane];
    // Rival slot (glows when a lane spell can strike it).
    laneSlot(ctx, cx, LAYOUT.rivalBoard.y,
      LAYOUT.rivalBoard.cardW + 14, LAYOUT.rivalBoard.cardH + 8,
      { glow: Boolean(selectedCard && selectedCard.target === 'lane' && rivalUnit) });
    if (rivalUnit) {
      drawCard(ctx, cx - LAYOUT.rivalBoard.cardW / 2, LAYOUT.rivalBoard.y + 4,
        LAYOUT.rivalBoard.cardW, LAYOUT.rivalBoard.cardH,
        CARD_BY_ID[rivalUnit.cardId], { unit: rivalUnit, showText: false });
      hits.push({
        x: cx - LAYOUT.rivalBoard.cardW / 2, y: LAYOUT.rivalBoard.y,
        w: LAYOUT.rivalBoard.cardW, h: LAYOUT.rivalBoard.cardH,
        action: 'rival-unit', data: { lane, cardId: rivalUnit.cardId },
      });
    }
    // Your slot (glows for a playable unit or lane spell).
    const playableHere = Boolean(selectedCard && selectedCard.kind === 'unit' && !yourUnit);
    const spellHere = Boolean(selectedCard && selectedCard.target === 'lane' && rivalUnit);
    laneSlot(ctx, cx, LAYOUT.yourBoard.y,
      LAYOUT.yourBoard.cardW + 14, LAYOUT.yourBoard.cardH + 8,
      { glow: playableHere || spellHere, label: yourUnit ? null : 'empty lane' });
    if (yourUnit) {
      drawCard(ctx, cx - LAYOUT.yourBoard.cardW / 2, LAYOUT.yourBoard.y + 4,
        LAYOUT.yourBoard.cardW, LAYOUT.yourBoard.cardH,
        CARD_BY_ID[yourUnit.cardId],
        { unit: yourUnit, showText: false, showReady: state.active === 'you' && !app.busy });
      hits.push({
        x: cx - LAYOUT.yourBoard.cardW / 2, y: LAYOUT.yourBoard.y,
        w: LAYOUT.yourBoard.cardW, h: LAYOUT.yourBoard.cardH,
        action: 'your-unit', data: { lane, cardId: yourUnit.cardId },
      });
    } else {
      hits.push({
        x: cx - LAYOUT.yourBoard.cardW / 2 - 7, y: LAYOUT.yourBoard.y,
        w: LAYOUT.yourBoard.cardW + 14, h: LAYOUT.yourBoard.cardH + 8,
        action: 'lane', data: { lane },
      });
    }
    if (rivalUnit) {
      hits.push({
        x: cx - LAYOUT.rivalBoard.cardW / 2 - 7, y: LAYOUT.rivalBoard.y,
        w: LAYOUT.rivalBoard.cardW + 14, h: LAYOUT.rivalBoard.cardH + 8,
        action: 'lane', data: { lane },
      });
    }
  }

  // ---- Lane strip: name centred, attack totals either side ---------
  for (let lane = 0; lane < 3; lane++) {
    const cx = LAYOUT.laneCentres[lane];
    ctx.save();
    roundRect(ctx, cx - 128, LAYOUT.laneStrip.y, 256, LAYOUT.laneStrip.h, 10);
    ctx.fillStyle = 'rgba(13,5,24,0.9)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(201,162,39,0.7)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.font = '900 20px Georgia, serif';
    ctx.fillStyle = '#feb2b2';
    ctx.fillText(`⚔${lanePower(state, 'rival', lane)}`, cx - 90, LAYOUT.laneStrip.y + 18);
    ctx.fillStyle = '#ffd98a';
    ctx.font = '900 17px Georgia, serif';
    ctx.fillText(`⚔ ${LANE_NAMES[lane].toUpperCase()} ⚔`, cx, LAYOUT.laneStrip.y + 18);
    ctx.fillStyle = '#9ae6b4';
    ctx.font = '900 20px Georgia, serif';
    ctx.fillText(`⚔${lanePower(state, 'you', lane)}`, cx + 90, LAYOUT.laneStrip.y + 18);
    ctx.restore();
  }

  // ---- Your hand + key hints -----------------------------------------
  drawHand(ctx, hits, state.you.hand, LAYOUT.yourHand, {
    action: 'hand-card', selectedIndex: app.selectedIndex,
    dimUnaffordable: state.active === 'you', energy: state.you.energy,
    showIndex: true, emptyText: 'Your hand is empty — end the turn to draw',
  });
  ctx.save();
  ctx.fillStyle = 'rgba(233,216,253,0.8)';
  ctx.font = '600 12.5px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(
    'Click a card, then a glowing lane · click a ⚔ unit to attack · 1–8 select · Q/W/E lanes · A attack all · Space end turn · H help',
    640, 702);
  ctx.restore();
}
