// render-table.js — the duel table itself: rival hand face-up across the
// top, both boards in three lanes, the player's fanned hand along the
// bottom, and the HUD columns either side. Layout constants are exported
// so input handling and shot staging agree on where everything sits.

import { CARD_BY_ID, RIVALS, SUITS } from './card-data.js';
import { canAttack } from './combat.js';
import {
  addHit, button, comboMeter, courtPips, drawBackdrop, heroPanel,
  inspectPanel, laneLabels, logPanel, panel, relicRow, turnBanner,
} from './hud-panels.js';
import { FONT_BODY, FONT_DISPLAY, drawCard, roundRect } from './render-cards.js';

export const LAYOUT = {
  leftX: 10, leftW: 204,
  rightX: 1056, rightW: 214,
  centerX: 224, centerW: 822,
  rivalHandY: 6, rivalCardW: 68, rivalCardH: 96,
  rivalBoardY: 110, boardH: 152,
  laneY: 270,
  playerBoardY: 286,
  playerHandY: 448, handCardW: 132, handCardH: 190,
  laneW: 262, laneGap: 18,
  unitW: 116, unitH: 148,
  bottomY: 648,
};

/** X of lane i's slot. */
export function laneSlotX(lane) {
  return LAYOUT.centerX + lane * (LAYOUT.laneW + LAYOUT.laneGap);
}

/** Centre point of a board unit (particles / floating text anchor). */
export function unitCentre(sideKey, lane) {
  const y = sideKey === 'rival' ? LAYOUT.rivalBoardY : LAYOUT.playerBoardY;
  return { x: laneSlotX(lane) + LAYOUT.laneW / 2, y: y + LAYOUT.boardH / 2 };
}

/** Centre point of a hero panel. */
export function heroCentre(sideKey) {
  return { x: LAYOUT.leftX + LAYOUT.leftW / 2, y: sideKey === 'rival' ? 86 : 556 };
}

/** Empty lane slot: dashed frame, suit-tinted, "play here" when targeted. */
function drawLaneSlot(ctx, app, sideKey, lane, y) {
  const x = laneSlotX(lane);
  const targeted = app.selectedHand >= 0 && sideKey === 'player'
    && app.screen === 'duel' && app.duel.active === 'player';
  const hovered = app.mouse.x >= x && app.mouse.x <= x + LAYOUT.laneW
    && app.mouse.y >= y && app.mouse.y <= y + LAYOUT.boardH;
  ctx.save();
  roundRect(ctx, x, y, LAYOUT.laneW, LAYOUT.boardH, 14);
  ctx.fillStyle = targeted && hovered ? 'rgba(255,211,77,0.20)'
    : sideKey === 'rival' ? 'rgba(90,20,30,0.28)' : 'rgba(20,60,40,0.30)';
  ctx.fill();
  ctx.lineWidth = targeted ? 3 : 1.8;
  ctx.setLineDash(targeted ? [] : [7, 6]);
  ctx.strokeStyle = targeted ? '#ffd34d'
    : sideKey === 'rival' ? 'rgba(255,120,110,0.55)' : 'rgba(120,255,170,0.5)';
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.font = `700 15px ${FONT_BODY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = targeted ? '#ffd34d' : 'rgba(232,226,242,0.55)';
  const label = sideKey === 'player'
    ? (targeted ? '▼ PLAY HERE ▼' : 'empty lane — play a unit')
    : 'empty lane';
  ctx.fillText(label, x + LAYOUT.laneW / 2, y + LAYOUT.boardH / 2);
  ctx.restore();
  addHit(app, x, y, LAYOUT.laneW, LAYOUT.boardH, 'lane', { side: sideKey, lane });
}

/** One board row (rival or player) with its three lane slots/units. */
function drawBoardRow(ctx, app, sideKey, y, t) {
  const duel = app.duel;
  const side = duel[sideKey];
  for (let lane = 0; lane < 3; lane += 1) {
    const unit = side.board[lane];
    if (!unit) {
      drawLaneSlot(ctx, app, sideKey, lane, y);
      continue;
    }
    const card = CARD_BY_ID[unit.id];
    const x = laneSlotX(lane) + (LAYOUT.laneW - LAYOUT.unitW) / 2;
    const uy = y + (LAYOUT.boardH - LAYOUT.unitH) / 2;
    // Lane slot backdrop behind the unit.
    ctx.save();
    roundRect(ctx, laneSlotX(lane), y, LAYOUT.laneW, LAYOUT.boardH, 14);
    ctx.fillStyle = sideKey === 'rival' ? 'rgba(90,20,30,0.22)' : 'rgba(20,60,40,0.24)';
    ctx.fill();
    ctx.restore();
    const ready = sideKey === 'player' && canAttack(duel, 'player', lane);
    drawCard(ctx, x, uy, LAYOUT.unitW, LAYOUT.unitH, card, {
      unit, t, compact: true, glow: ready,
      veilExhausted: sideKey === 'player' && duel.active === 'player',
    });
    if (ready) {
      // Gold crossed-swords badge: this unit can attack (click it).
      ctx.save();
      ctx.beginPath();
      ctx.arc(x + LAYOUT.unitW - 4, uy + 4, 15, 0, Math.PI * 2);
      ctx.fillStyle = '#e8930c';
      ctx.fill();
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = '#ffe9a8';
      ctx.stroke();
      ctx.font = `900 16px ${FONT_BODY}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#2a1602';
      ctx.fillText('⚔', x + LAYOUT.unitW - 4, uy + 5);
      ctx.restore();
    }
    addHit(app, x, uy, LAYOUT.unitW, LAYOUT.unitH, 'unit', { side: sideKey, lane });
    // Wider lane hit behind the card for spell targeting.
    addHit(app, laneSlotX(lane), y, LAYOUT.laneW, LAYOUT.boardH, 'lane', { side: sideKey, lane });
  }
}

/** Rival hand, face-up and readable across the top of the table. */
function drawRivalHand(ctx, app, t) {
  const hand = app.duel.rival.hand;
  const { rivalCardW: w, rivalCardH: h, rivalHandY: y } = LAYOUT;
  const step = hand.length > 1
    ? Math.min(w + 8, (LAYOUT.centerW - w) / (hand.length - 1))
    : 0;
  const totalW = w + step * Math.max(0, hand.length - 1);
  const startX = LAYOUT.centerX + (LAYOUT.centerW - totalW) / 2;
  hand.forEach((inst, i) => {
    const x = startX + i * step;
    drawCard(ctx, x, y, w, h, CARD_BY_ID[inst.id], { t, compact: true });
    addHit(app, x, y, w, h, 'rivalCard', { index: i });
  });
}

/** Player hand: fanned, playable cards glow, selected card lifts. */
function drawPlayerHand(ctx, app, t) {
  const duel = app.duel;
  const hand = duel.player.hand;
  const { handCardW: w, handCardH: h, playerHandY: y } = LAYOUT;
  const step = hand.length > 1
    ? Math.min(w + 10, (LAYOUT.centerW - w) / (hand.length - 1))
    : 0;
  const totalW = w + step * Math.max(0, hand.length - 1);
  const startX = LAYOUT.centerX + (LAYOUT.centerW - totalW) / 2;
  hand.forEach((inst, i) => {
    const card = CARD_BY_ID[inst.id];
    const affordable = card.cost <= duel.player.energy && duel.active === 'player' && !duel.winner;
    const selected = app.selectedHand === i;
    const hovered = app.hover && app.hover.kind === 'hand' && app.hover.index === i;
    const lift = selected ? 26 : hovered ? 14 : 0;
    const x = startX + i * step;
    drawCard(ctx, x, y - lift, w, h, card, {
      t, dim: !affordable, selected, glow: affordable && !selected,
    });
    // Keyboard number badge.
    ctx.save();
    ctx.beginPath();
    ctx.arc(x + w - 13, y - lift + 13, 11, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(16,9,22,0.9)';
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = '#ffe9a8';
    ctx.stroke();
    ctx.fillStyle = '#ffe9a8';
    ctx.font = `900 13px ${FONT_BODY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(i + 1), x + w - 13, y - lift + 14);
    ctx.restore();
    addHit(app, x, y - lift, w, h, 'handCard', { index: i });
  });
  if (!hand.length) {
    ctx.save();
    ctx.font = `700 18px ${FONT_BODY}`;
    ctx.fillStyle = '#cfc6de';
    ctx.textAlign = 'center';
    ctx.fillText('Your hand is empty — end the turn to draw.', 640, y + 80);
    ctx.restore();
  }
}

/** Bottom hint bar: context-sensitive instructions, always legible. */
function drawHintBar(ctx, app) {
  const duel = app.duel;
  panel(ctx, LAYOUT.centerX, LAYOUT.bottomY, LAYOUT.centerW, 62);
  let hint;
  if (duel.winner) {
    hint = duel.winner === 'player' ? 'The court is yours!' : 'The court has fallen…';
  } else if (duel.active === 'rival') {
    hint = `${duel.rival.name} is playing… watch their hand above.`;
  } else if (app.selectedHand >= 0 && duel.player.hand[app.selectedHand]) {
    const card = CARD_BY_ID[duel.player.hand[app.selectedHand].id];
    hint = card.type === 'unit'
      ? `${card.name} selected — click a glowing lane (or press Q / W / E). Esc cancels.`
      : `${card.name} selected — click a lane to aim it, or press Enter to cast. Esc cancels.`;
  } else {
    hint = 'Click a glowing card, then a lane. Click a ready unit (⚔) to attack. Space ends turn.';
  }
  ctx.save();
  ctx.font = `700 18px ${FONT_BODY}`;
  ctx.fillStyle = '#fff4dc';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(hint, 640, LAYOUT.bottomY + 22);
  ctx.font = `600 13px ${FONT_BODY}`;
  ctx.fillStyle = '#b8aec9';
  ctx.fillText('Keys: 1–8 select card · Q/W/E lanes · A attack all ready · Space end turn · M sound · H help',
    640, LAYOUT.bottomY + 46);
  ctx.restore();
}

/** Left column under the player hero: turn + court + sound/help buttons. */
function drawTurnBox(ctx, app) {
  const duel = app.duel;
  panel(ctx, LAYOUT.leftX, 644, LAYOUT.leftW, 66);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `900 21px ${FONT_DISPLAY}`;
  ctx.fillStyle = duel.active === 'player' ? '#ffd34d' : '#ffb0a0';
  ctx.fillText(duel.winner ? 'DUEL OVER'
    : duel.active === 'player' ? `YOUR TURN ${duel.turn}` : 'RIVAL\u2019S TURN',
  LAYOUT.leftX + LAYOUT.leftW / 2, 664);
  ctx.font = `600 12px ${FONT_BODY}`;
  ctx.fillStyle = '#cfc6de';
  const courtName = app.duel.rivalDef.court.split('—')[1].trim();
  ctx.fillText(courtName, LAYOUT.leftX + LAYOUT.leftW / 2, 690);
  ctx.restore();
}

/**
 * Draw the whole duel screen. app: {duel, campaign, selectedHand, hover,
 * mouse, hit, banner:{text,alpha}, inspectCard, inspectUnit, muted, t}
 */
export function drawDuel(ctx, app) {
  const t = app.t;
  const duel = app.duel;
  drawBackdrop(ctx, t);
  // Left column.
  heroPanel(ctx, app, LAYOUT.leftX, 8, LAYOUT.leftW, duel.rival, 'rival', duel.active === 'rival');
  logPanel(ctx, LAYOUT.leftX, 174, LAYOUT.leftW, 296, duel);
  heroPanel(ctx, app, LAYOUT.leftX, 478, LAYOUT.leftW, duel.player, 'player', duel.active === 'player');
  drawTurnBox(ctx, app);
  // Centre table.
  drawRivalHand(ctx, app, t);
  drawBoardRow(ctx, app, 'rival', LAYOUT.rivalBoardY, t);
  laneLabels(ctx, LAYOUT.centerX, LAYOUT.laneY, LAYOUT.laneW, LAYOUT.laneGap);
  drawBoardRow(ctx, app, 'player', LAYOUT.playerBoardY, t);
  drawPlayerHand(ctx, app, t);
  drawHintBar(ctx, app);
  // Right column.
  courtPips(ctx, LAYOUT.rightX, 8, LAYOUT.rightW, app.campaign, RIVALS);
  comboMeter(ctx, LAYOUT.rightX, 90, LAYOUT.rightW, duel);
  inspectPanel(ctx, LAYOUT.rightX, 162, LAYOUT.rightW, app.inspectCard, app.inspectUnit, t);
  relicRow(ctx, app, LAYOUT.rightX, 558, LAYOUT.rightW, duel.player.relics);
  const canEnd = duel.active === 'player' && !duel.winner;
  button(ctx, app, LAYOUT.rightX, 624, LAYOUT.rightW, 54,
    canEnd ? 'END TURN ⏎' : 'RIVAL PLAYING…', 'endTurn',
    { primary: canEnd, disabled: !canEnd, fontSize: 21 });
  // Sound + help mini-buttons over the hint bar's right end.
  button(ctx, app, 1216, 648, 54, 30, app.muted ? '🔇' : '🔊', 'sound', { fontSize: 16 });
  button(ctx, app, 1216, 684, 54, 30, '?', 'help', { fontSize: 17 });
  if (app.banner && app.banner.alpha > 0) turnBanner(ctx, app.banner.text, app.banner.alpha);
}

/** Suit legend strip used on title/help screens. */
export function suitLegend(ctx, cx, y) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const labels = [
    ['ember', 'Burn & Pierce'], ['tide', 'Draw & Shield'],
    ['thorn', 'Guard & Mend'], ['star', 'Rally chains'],
  ];
  labels.forEach(([suitId, text], i) => {
    const suit = SUITS[suitId];
    const x = cx - 330 + i * 220;
    roundRect(ctx, x - 100, y - 24, 200, 48, 12);
    ctx.fillStyle = 'rgba(16,9,22,0.85)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = suit.color;
    ctx.stroke();
    ctx.font = `900 20px ${FONT_DISPLAY}`;
    ctx.fillStyle = suit.color;
    ctx.fillText(`${suit.icon} ${suit.name}`, x, y - 8);
    ctx.font = `600 13px ${FONT_BODY}`;
    ctx.fillStyle = '#e8e2f2';
    ctx.fillText(text, x, y + 13);
  });
  ctx.restore();
}
