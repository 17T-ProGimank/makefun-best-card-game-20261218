// render-screens.js — title, how-to-play, victory/draft and defeat.
//
// The title sells the whole game in one frame: four suits, five courts
// WITH their edicts, campaign buttons and a fan of legend cards.
// Victory shows the draft spoils you pick from; defeat is a real
// screen of its own (round 1 never showed one — round 2 does).

import { CARDS, CARD_BY_ID, COURTS, SUITS, RELICS } from './card-data.js';
import { drawCard, roundRect, wrapText } from './render-cards.js';
import { panel, drawButton, drawPortrait } from './hud-panels.js';
import { drawBackdrop } from './render-table.js';
import { deckSummary } from './deck-builder.js';

function bigTitle(ctx, text, y, size = 92) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `900 ${size}px Georgia, serif`;
  const grad = ctx.createLinearGradient(0, y - size / 2, 0, y + size / 2);
  grad.addColorStop(0, '#ffe9b0');
  grad.addColorStop(0.55, '#f6ad2d');
  grad.addColorStop(1, '#b45309');
  ctx.shadowColor = 'rgba(255,138,60,0.65)';
  ctx.shadowBlur = 26;
  ctx.fillStyle = grad;
  ctx.fillText(text, 640, y);
  ctx.shadowBlur = 0;
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(60,25,0,0.8)';
  ctx.strokeText(text, 640, y);
  ctx.restore();
}

export function renderTitle(ctx, app) {
  drawBackdrop(ctx, app.time);
  const { campaign, hits } = app;
  bigTitle(ctx, 'EMBER COURT', 78, 96);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#e9d8fd';
  ctx.font = 'italic 800 30px Georgia, serif';
  ctx.fillText('— Duels of the Four Suits —', 640, 138);
  ctx.fillStyle = '#fff3d6';
  ctx.font = '700 19px Georgia, serif';
  ctx.fillText('A 3-lane deckbuilder: read the rival’s face-up hand, forecast their turn, take the throne.',
    640, 172);
  ctx.restore();
  // Suit chips
  Object.entries(SUITS).forEach(([key, suit], i) => {
    const x = 212 + i * 220;
    ctx.save();
    roundRect(ctx, x, 192, 204, 52, 12);
    ctx.fillStyle = 'rgba(13,5,24,0.85)';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = suit.colour;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = suit.colour;
    ctx.font = '900 24px Georgia, serif';
    ctx.fillText(`${suit.glyph} ${suit.name}`, x + 102, 210);
    ctx.fillStyle = '#f3e9d2';
    ctx.font = '700 14px Georgia, serif';
    ctx.fillText(suit.role, x + 102, 232);
    ctx.restore();
  });
  // Buttons (left column)
  const court = COURTS[campaign.courtIndex];
  const summary = deckSummary(campaign.deck);
  drawButton(ctx, hits, 212, 264, 330, 58,
    campaign.champion ? '♛ DEFEND THE THRONE' : `▶ CAMPAIGN — COURT ${['I', 'II', 'III', 'IV', 'V'][campaign.courtIndex]}`,
    'campaign', { primary: true, glow: true, fontSize: 21 });
  drawButton(ctx, hits, 212, 334, 330, 52, '⚔ QUICK DUEL', 'quick', { fontSize: 21 });
  drawButton(ctx, hits, 212, 398, 330, 52, '📖 HOW TO PLAY', 'howto', { fontSize: 21 });
  drawButton(ctx, hits, 212, 462, 160, 48, app.muted ? '♪ SOUND OFF' : '♪ SOUND ON', 'toggle-sound', { fontSize: 16 });
  drawButton(ctx, hits, 382, 462, 160, 48, '↺ NEW RUN', 'new-campaign', { fontSize: 17 });
  ctx.save();
  ctx.fillStyle = '#d6c7f2';
  ctx.font = '600 14.5px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`Your deck: ${summary.size} cards · ${summary.units} units · ${summary.spells} spells · avg cost ${summary.averageCost.toFixed(1)}`,
    212, 532);
  ctx.fillText(`Relics held: ${campaign.relics.length} · Courts cleared: ${campaign.cleared.length}/5 · Wins ${campaign.wins} · Losses ${campaign.losses}`,
    212, 556);
  ctx.fillStyle = '#ffd98a';
  ctx.font = 'italic 700 14.5px Georgia, serif';
  ctx.fillText(`Next: ${court.name} — ${court.edict.name}`, 212, 580);
  ctx.restore();
  // Five courts with edicts (right column)
  panel(ctx, 572, 264, 496, 330, '♛ THE FIVE RIVAL COURTS — EACH WITH AN EDICT', '#c9a227');
  COURTS.forEach((c, i) => {
    const y = 322 + i * 55;
    drawPortrait(ctx, 584, y - 24, 44, 50, c.suit, i);
    ctx.save();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff7e6';
    ctx.font = '900 18px Georgia, serif';
    const cleared = campaign.cleared.includes(i);
    ctx.fillText(`${i + 1}. ${c.name}${cleared ? '  ✓' : ''}`, 638, y - 12);
    ctx.fillStyle = '#cbb8e8';
    ctx.font = '600 13.5px Georgia, serif';
    ctx.fillText(`${c.place} · ♥ ${c.life}`, 638, y + 7);
    ctx.fillStyle = '#ffd98a';
    ctx.font = '700 13.5px Georgia, serif';
    ctx.fillText(`✦ ${c.edict.name}: ${c.edict.text}`, 638, y + 24);
    ctx.restore();
  });
  // Legend fan along the bottom
  const legends = ['pyre-dragon', 'abyss-whale', 'eclipse-queen', 'worldroot-titan', 'nova-herald'];
  legends.forEach((id, i) => {
    const x = 300 + i * 142;
    ctx.save();
    ctx.translate(x + 62, 712);
    ctx.rotate((i - 2) * 0.07);
    drawCard(ctx, -62, -86, 124, 166, CARD_BY_ID[id], { showText: false });
    ctx.restore();
  });
}

export function renderHowto(ctx, app) {
  drawBackdrop(ctx, app.time);
  panel(ctx, 190, 36, 900, 648, null, '#c9a227');
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd98a';
  ctx.font = '900 40px Georgia, serif';
  ctx.fillText('HOW TO PLAY', 640, 76);
  ctx.restore();
  const columns = [
    ['THE DUEL', [
      'Three lanes: West, Court, East. Play units into lanes; a unit strikes the foe across from it, or the rival hero when that lane is empty.',
      'Energy grows by 1 each turn (max 6) and refills. Units attack the turn they arrive, once per turn. Reduce the rival hero to 0 life.',
      'The rival’s hand is FACE-UP. The ◎ FORECAST panel reads it and predicts their next plays and attacks — plan blocks and trades around it.',
    ]],
    ['SUITS & RALLY', [
      '◆ Ember burns and pierces. ≈ Tide draws and shields. ♣ Thorn guards and mends. ★ Star rallies.',
      'Play same-suit cards back-to-back in one turn to build a Rally chain: Rally units arrive +1/+1 per link. Sequencing your hand is half the game.',
      'Keywords: Guard (must be struck first), Pierce (overflow hits the hero), Burn (end-of-turn damage), Mend, Draw, Shield.',
    ]],
    ['COURTS, EDICTS, DRAFT', [
      'Clear five courts, Baron Cinders to the Candle King. Each court has an EDICT — a rule for both sides, shown on the table. Play around it.',
      'After each court, draft 1 of 3 spoils: a card for your deck or a permanent relic. Losing keeps your deck — climb again.',
      'Controls: click card → lane, click ⚔ unit to attack. Keys 1–8 select, Q/W/E play to a lane, A attack all, Space end turn, M sound, Esc back.',
    ]],
  ];
  columns.forEach(([heading, paragraphs], col) => {
    const x = 222 + col * 292;
    ctx.save();
    ctx.fillStyle = '#ffd98a';
    ctx.font = '900 19px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(heading, x, 122);
    let y = 152;
    ctx.font = '600 15px Georgia, serif';
    for (const para of paragraphs) {
      ctx.fillStyle = '#f3e9d2';
      for (const line of wrapText(ctx, para, 268)) {
        ctx.fillText(line, x, y);
        y += 20;
      }
      y += 14;
    }
    ctx.restore();
  });
  drawButton(ctx, app.hits, 490, 612, 300, 54, '◀ BACK', 'menu', { primary: true, fontSize: 22 });
}

function trophy(ctx, cx, cy, scale, colour = '#f6ad2d') {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.fillStyle = colour;
  ctx.shadowColor = 'rgba(255,180,60,0.7)';
  ctx.shadowBlur = 24;
  ctx.beginPath();
  ctx.moveTo(-52, -60);
  ctx.lineTo(52, -60);
  ctx.quadraticCurveTo(48, 8, 14, 26);
  ctx.lineTo(10, 52);
  ctx.lineTo(34, 52);
  ctx.lineTo(34, 68);
  ctx.lineTo(-34, 68);
  ctx.lineTo(-34, 52);
  ctx.lineTo(-10, 52);
  ctx.lineTo(-14, 26);
  ctx.quadraticCurveTo(-48, 8, -52, -60);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = colour;
  ctx.lineWidth = 9;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(side * 62, -34, 24, side < 0 ? Math.PI * 0.4 : Math.PI * 1.1,
      side < 0 ? Math.PI * 1.5 : Math.PI * 0.6, side > 0);
    ctx.stroke();
  }
  ctx.fillStyle = '#7a2d08';
  ctx.font = '900 44px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('★', 0, -22);
  ctx.restore();
}

export function renderVictory(ctx, app) {
  drawBackdrop(ctx, app.time);
  const { state, offers, hits } = app;
  trophy(ctx, 640, 128, 1.05);
  bigTitle(ctx, app.champion ? 'THE THRONE IS YOURS' : 'VICTORY!', 238, app.champion ? 64 : 84);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff3d6';
  ctx.font = '700 21px Georgia, serif';
  ctx.fillText(app.champion
    ? 'The Candle King kneels. All five courts are yours, Challenger.'
    : `${state.court.name} falls in ${state.turn} turns — best Rally chain ×${Math.max(1, state.stats.bestChain)}, ${state.stats.damageDealt} hero damage dealt.`,
    640, 292);
  ctx.fillStyle = '#ffd98a';
  ctx.font = '900 24px Georgia, serif';
  ctx.fillText(offers && offers.length ? '✦ DRAFT YOUR SPOILS — CHOOSE 1 OF 3 ✦' : '✦ THE COURT IS YOURS ✦', 640, 332);
  ctx.restore();
  if (offers && offers.length) {
    offers.forEach((offer, i) => {
      const x = 640 + (i - 1) * 252 - 104;
      if (offer.kind === 'card') {
        drawCard(ctx, x, 360, 208, 278, CARD_BY_ID[offer.cardId], { glow: '#ffd94d' });
      } else {
        const relic = RELICS.find((r) => r.id === offer.relicId);
        panel(ctx, x, 360, 208, 278, null, '#ffd94d');
        ctx.save();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#ffd94d';
        ctx.font = '900 84px Georgia, serif';
        ctx.fillText(relic.glyph, x + 104, 452);
        ctx.fillStyle = '#fff7e6';
        ctx.font = '900 24px Georgia, serif';
        wrapText(ctx, relic.name, 190).forEach((line, j) => ctx.fillText(line, x + 104, 528 + j * 28));
        ctx.fillStyle = '#f3e9d2';
        ctx.font = '600 16px Georgia, serif';
        wrapText(ctx, relic.text, 184).forEach((line, j) => ctx.fillText(line, x + 104, 574 + j * 20));
        ctx.fillStyle = '#ffd98a';
        ctx.font = '900 14px Georgia, serif';
        ctx.fillText('PERMANENT RELIC', x + 104, 386);
        ctx.restore();
      }
      hits.push({ x, y: 360, w: 208, h: 278, action: 'draft', data: { index: i } });
    });
  } else {
    drawButton(ctx, hits, 490, 430, 300, 60, '▶ CONTINUE', 'menu', { primary: true, glow: true, fontSize: 24 });
  }
}

export function renderDefeat(ctx, app) {
  drawBackdrop(ctx, app.time);
  const { state, hits } = app;
  // Snuffed candle
  ctx.save();
  ctx.fillStyle = '#e8dcc0';
  ctx.fillRect(626, 120, 28, 92);
  ctx.strokeStyle = 'rgba(200,190,220,0.8)';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(640, 112);
  ctx.quadraticCurveTo(622, 84, 644, 62);
  ctx.quadraticCurveTo(662, 44, 650, 26);
  ctx.stroke();
  ctx.restore();
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 88px Georgia, serif';
  ctx.fillStyle = '#a0aec0';
  ctx.shadowColor = 'rgba(120,130,180,0.6)';
  ctx.shadowBlur = 22;
  ctx.fillText('DEFEAT', 640, 268);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#fff3d6';
  ctx.font = '700 22px Georgia, serif';
  ctx.fillText(`${state.court.name} keeps ${state.court.place} — this time.`, 640, 330);
  ctx.fillStyle = '#d6c7f2';
  ctx.font = '600 18px Georgia, serif';
  ctx.fillText(`You survived ${state.turn} turns · best Rally chain ×${Math.max(1, state.stats.bestChain)} · rival left on ♥ ${state.rival.life}`,
    640, 364);
  ctx.fillText('Your drafted deck and relics are kept. Read the forecast, block the open lanes, climb again.',
    640, 394);
  ctx.restore();
  drawPortrait(ctx, 574, 424, 132, 148, state.court.suit, state.courtIndex);
  drawButton(ctx, hits, 330, 600, 290, 58, '↻ REMATCH COURT', 'rematch', { primary: true, glow: true, fontSize: 22 });
  drawButton(ctx, hits, 660, 600, 290, 58, '☰ TITLE', 'menu', { fontSize: 22 });
}

export const TOTAL_CARDS = CARDS.length;
