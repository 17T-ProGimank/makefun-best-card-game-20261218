// render-table.js — the duel table: both hands, both boards, three lanes.
//
// Round 2 layout priorities, learned from round 1's dense table:
// rival hand face-up and LARGE across the top, board cards big enough
// to read at thumbnail size, lane names with attack totals in a bold
// centre strip, and the player's hand fanned large along the bottom.
// Side rails (hud-panels.js) carry heroes, forecast, edict, inspect.

import { CARD_BY_ID, SUITS, LANE_NAMES } from './card-data.js';
import { drawCard, roundRect, wrapText } from './render-cards.js';
import {
  LAYOUT, drawHeroPanel, drawForecastPanel, drawCourtPanel,
  drawInspectPanel, drawLogPanel, drawButton,
} from './hud-panels.js';
import { lanePower } from './combat.js';

export function drawBackdrop(ctx, time = 0) {
  const grad = ctx.createRadialGradient(640, 330, 120, 640, 360, 820);
  grad.addColorStop(0, '#2e4a3a');
  grad.addColorStop(0.55, '#1d2f33');
  grad.addColorStop(1, '#0d0616');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1280, 720);
  // Arched court windows with suit glyphs
  const suits = ['ember', 'tide', 'thorn', 'star'];
  suits.forEach((key, i) => {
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
  // Table ellipse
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
  // Candles at the table corners, flames flickering with time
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

// Fan a hand of cards centred on the table; returns hit rectangles.
function drawHand(ctx, hits, handIds, layout, opts) {
  const n = handIds.length;
  if (!n) {
    ctx.save();
    ctx.fillStyle = 'rgba(233,216,253,0.6)';
    ctx.font = 'italic 600 16px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(opts.emptyText || '', 640, layout.y + layout.cardH / 2);
    ctx.restore();
    return;
  }
  const maxSpan = 830;
  const spacing = n === 1 ? 0 : Math.min(layout.cardW + 10, (maxSpan - layout.cardW) / (n - 1));
  const totalW = layout.cardW + spacing * (n - 1);
  const startX = 640 - totalW / 2;
  handIds.forEach((cardId, i) => {
    const card = CARD_BY_ID[cardId];
    const selected = opts.selectedIndex === i;
    const x = startX + i * spacing;
    const y = layout.y - (selected ? 22 : 0);
    const dimmed = opts.dimUnaffordable && card.cost > opts.energy;
    drawCard(ctx, x, y, layout.cardW, layout.cardH, card, {
      selected, dimmed, showText: layout.cardW >= 110,
    });
    if (opts.showIndex) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(x + layout.cardW - 4, y + layout.cardH - 4, 13, 0, Math.PI * 2);
      ctx.fillStyle = '#1d1030';
      ctx.fill();
      ctx.strokeStyle = '#c9a227';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#ffd98a';
      ctx.font = '900 15px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(i + 1), x + layout.cardW - 4, y + layout.cardH - 3);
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

  // ---- Left rail: rival hero, forecast, record, your hero ----------
  drawHeroPanel(ctx, 8, 8, 198, 124, state.rival, {
    name: state.court.name, subtitle: state.court.place,
    suit: state.court.suit, variant: state.courtIndex,
  });
  drawForecastPanel(ctx, 8, 140, 198, 196, app.forecast);
  drawLogPanel(ctx, 8, 344, 198, 158, state.log);
  drawHeroPanel(ctx, 8, 510, 198, 112, state.you, {
    name: 'You, the Challenger', subtitle: 'Of the Four Suits',
    suit: 'star', variant: 5,
  });
  // Turn banner chip under your hero, with the current prompt
  ctx.save();
  roundRect(ctx, 8, 630, 198, 82, 12);
  ctx.fillStyle = state.active === 'you' ? 'rgba(183,121,31,0.9)' : 'rgba(40,20,70,0.9)';
  ctx.fill();
  ctx.strokeStyle = '#c9a227';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#fff7e6';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 23px Georgia, serif';
  ctx.fillText(state.winner ? 'DUEL OVER' : state.active === 'you' ? `YOUR TURN ${state.turn}` : 'RIVAL TURN', 107, 650);
  ctx.font = '700 12px Georgia, serif';
  const prompt = app.message || state.court.place;
  wrapText(ctx, prompt, 182).slice(0, 3)
    .forEach((line, i) => ctx.fillText(line, 107, 672 + i * 14));
  ctx.restore();

  // ---- Right rail: court/edict/chain, inspect, end turn ------------
  drawCourtPanel(ctx, 1074, 8, 198, 196, state, campaign);
  drawInspectPanel(ctx, 1074, 212, 198, 330, app.inspectCard, app.inspectHint);
  const relicText = state.relics.length
    ? `Relics: ${state.relics.length} held`
    : 'No relics yet — draft one!';
  ctx.save();
  ctx.fillStyle = '#d6c7f2';
  ctx.font = '600 13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(relicText, 1173, 560);
  ctx.restore();
  const canEnd = state.active === 'you' && !state.winner && !app.busy;
  drawButton(ctx, hits, 1074, 576, 198, 62, 'END TURN ▸', canEnd ? 'end-turn' : null,
    { primary: canEnd, glow: canEnd, fontSize: 24 });
  drawButton(ctx, hits, 1074, 648, 62, 56, app.muted ? '♪✕' : '♪', 'toggle-sound', { fontSize: 24 });
  drawButton(ctx, hits, 1142, 648, 62, 56, '?', 'howto', { fontSize: 26 });
  drawButton(ctx, hits, 1210, 648, 62, 56, '☰', 'menu', { fontSize: 24 });

  // ---- Rival hand, face-up and large --------------------------------
  ctx.save();
  ctx.fillStyle = '#ffd98a';
  ctx.font = '900 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(`▼ ${state.court.name.toUpperCase()}’S HAND — FACE-UP, READ IT ▼`, 640, 16);
  ctx.restore();
  drawHand(ctx, hits, state.rival.hand, LAYOUT.rivalHand, {
    action: 'inspect-rival', emptyText: 'Rival hand is empty',
  });

  // ---- Boards ---------------------------------------------------------
  const selectedCard = app.selectedIndex != null
    ? CARD_BY_ID[state.you.hand[app.selectedIndex]] : null;
  for (let lane = 0; lane < 3; lane++) {
    const cx = LAYOUT.laneCentres[lane];
    // Rival board slot
    const rivalUnit = state.rival.board[lane];
    laneSlot(ctx, cx, LAYOUT.rivalBoard.y, LAYOUT.rivalBoard.cardW + 14, LAYOUT.rivalBoard.cardH + 8,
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
    // Your board slot
    const yourUnit = state.you.board[lane];
    const playableHere = selectedCard && selectedCard.kind === 'unit' && !yourUnit;
    const spellHere = selectedCard && selectedCard.target === 'lane' && rivalUnit;
    laneSlot(ctx, cx, LAYOUT.yourBoard.y, LAYOUT.yourBoard.cardW + 14, LAYOUT.yourBoard.cardH + 8,
      { glow: Boolean(playableHere || spellHere), label: yourUnit ? null : 'empty lane' });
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

  // ---- Lane strip: names + attack totals, bold ----------------------
  for (let lane = 0; lane < 3; lane++) {
    const cx = LAYOUT.laneCentres[lane];
    const rivalPower = lanePower(state, 'rival', lane);
    const yourPower = lanePower(state, 'you', lane);
    ctx.save();
    roundRect(ctx, cx - 128, LAYOUT.laneStrip.y, 256, LAYOUT.laneStrip.h, 10);
    ctx.fillStyle = 'rgba(13,5,24,0.88)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(201,162,39,0.7)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.textBaseline = 'middle';
    ctx.font = '900 19px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#feb2b2';
    ctx.fillText(`⚔${rivalPower}`, cx - 88, LAYOUT.laneStrip.y + 19);
    ctx.fillStyle = '#ffd98a';
    ctx.font = '900 17px Georgia, serif';
    ctx.fillText(`⚔ ${LANE_NAMES[lane].toUpperCase()} ⚔`, cx, LAYOUT.laneStrip.y + 19);
    ctx.fillStyle = '#9ae6b4';
    ctx.font = '900 19px Georgia, serif';
    ctx.fillText(`⚔${yourPower}`, cx + 88, LAYOUT.laneStrip.y + 19);
    ctx.restore();
  }

  // ---- Your hand, large along the bottom ------------------------------
  drawHand(ctx, hits, state.you.hand, LAYOUT.yourHand, {
    action: 'hand-card', selectedIndex: app.selectedIndex,
    dimUnaffordable: state.active === 'you', energy: state.you.energy,
    showIndex: true, emptyText: 'Your hand is empty — end the turn to draw',
  });
  ctx.save();
  ctx.fillStyle = 'rgba(233,216,253,0.75)';
  ctx.font = '600 12.5px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Click a card, then a glowing lane · click a ⚔ unit to attack · 1–8 select · Q/W/E lanes · A attack all · Space end turn · H help',
    640, 712);
  ctx.restore();
}
