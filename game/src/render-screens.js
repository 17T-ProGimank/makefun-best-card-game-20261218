// render-screens.js — title, how-to-play, victory/draft, defeat.
//
// Round 3 title sells quantified depth in one frame: a counts banner
// (64 cards · 5 courts · 12 relics · 3 modes), suit chips, three mode
// buttons including Endless Court with its live streak, the five
// courts with edicts, and a showcase fan that fits fully on-frame.

import { CARDS, CARD_BY_ID, COURTS, SUITS, RELICS } from './card-data.js';
import { drawCard, roundRect, wrapText } from './render-cards.js';
import { panel, drawButton, drawPortrait } from './hud-panels.js';
import { drawBackdrop } from './render-table.js';
import { deckSummary } from './deck-builder.js';

export const TOTAL_CARDS = CARDS.length;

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

function centred(ctx, text, x, y, font, colour) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = font;
  ctx.fillStyle = colour;
  ctx.fillText(text, x, y);
  ctx.restore();
}

export function renderTitle(ctx, app) {
  drawBackdrop(ctx, app.time);
  const { campaign, hits } = app;
  const streak = campaign.endlessStreak || 0;
  const best = campaign.endlessBest || 0;

  bigTitle(ctx, 'EMBER COURT III', 58, 84);
  centred(ctx, '— Duels of the Four Suits —', 640, 112,
    'italic 800 27px Georgia, serif', '#e9d8fd');

  // Counts banner: the whole game's depth in one line.
  ctx.save();
  roundRect(ctx, 290, 128, 700, 42, 12);
  ctx.fillStyle = 'rgba(13,5,24,0.88)';
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#c9a227';
  ctx.stroke();
  ctx.restore();
  centred(ctx, '64 CARDS · 5 RIVAL COURTS · 12 RELICS · 3 MODES', 640, 150,
    '900 27px Georgia, serif', '#ffd98a');

  // Suit chips with each suit's job.
  Object.values(SUITS).forEach((suit, i) => {
    const x = 212 + i * 220;
    ctx.save();
    roundRect(ctx, x, 180, 204, 48, 12);
    ctx.fillStyle = 'rgba(13,5,24,0.85)';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = suit.colour;
    ctx.stroke();
    ctx.restore();
    centred(ctx, `${suit.glyph} ${suit.name}`, x + 102, 197,
      '900 23px Georgia, serif', suit.colour);
    centred(ctx, suit.role, x + 102, 217, '700 14px Georgia, serif', '#f3e9d2');
  });

  // Mode buttons (left column). Endless shows the live streak/best.
  const court = COURTS[campaign.courtIndex];
  const summary = deckSummary(campaign.deck);
  drawButton(ctx, hits, 212, 232, 330, 50,
    campaign.champion ? '♛ DEFEND THE THRONE'
      : `▶ CAMPAIGN — COURT ${['I', 'II', 'III', 'IV', 'V'][campaign.courtIndex]}`,
    'campaign', { primary: true, glow: true, fontSize: 21 });
  drawButton(ctx, hits, 212, 290, 330, 50,
    `∞ ENDLESS COURT — STREAK ${streak} · BEST ${best}`,
    'endless', { fontSize: 19 });
  drawButton(ctx, hits, 212, 348, 330, 46, '⚔ QUICK DUEL', 'quick', { fontSize: 21 });
  drawButton(ctx, hits, 212, 402, 330, 46, '📖 HOW TO PLAY', 'howto', { fontSize: 21 });
  drawButton(ctx, hits, 212, 456, 160, 42,
    app.muted ? '♪ SOUND OFF' : '♪ SOUND ON', 'toggle-sound', { fontSize: 16 });
  drawButton(ctx, hits, 382, 456, 160, 42, '↺ NEW RUN', 'new-campaign', { fontSize: 17 });

  // Deck / relic / record stats, large enough to read at a glance.
  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#e9d8fd';
  ctx.font = '700 16.5px Georgia, serif';
  ctx.fillText(
    `Deck ${summary.size} cards · ${summary.units} units · ${summary.spells} spells · avg ${summary.averageCost.toFixed(1)}`,
    212, 514);
  ctx.fillText(
    `Relics ${campaign.relics.length}/12 · Cleared ${campaign.cleared.length}/5 · Wins ${campaign.wins} · Losses ${campaign.losses}`,
    212, 534);
  ctx.fillStyle = '#ffd98a';
  ctx.font = 'italic 700 16px Georgia, serif';
  ctx.fillText(`Next: ${court.name} — ${court.edict.name}`, 212, 554);
  ctx.restore();

  // Five courts with edicts (right column).
  panel(ctx, 572, 232, 496, 308, '♛ THE FIVE RIVAL COURTS — EACH WITH AN EDICT', '#c9a227');
  COURTS.forEach((c, i) => {
    const y = 292 + i * 50;
    drawPortrait(ctx, 584, y - 25, 44, 52, c.suit, i);
    const cleared = campaign.cleared.includes(i);
    ctx.save();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff7e6';
    ctx.font = '900 18px Georgia, serif';
    ctx.fillText(`${i + 1}. ${c.name}${cleared ? '  ✓ CLEARED' : ''}`, 638, y - 15);
    ctx.fillStyle = '#cbb8e8';
    ctx.font = '600 13.5px Georgia, serif';
    ctx.fillText(`${c.place} · ♥ ${c.life}`, 638, y + 3);
    ctx.fillStyle = '#ffd98a';
    ctx.font = '700 13.5px Georgia, serif';
    ctx.fillText(`✦ ${c.edict.name}: ${c.edict.text}`, 638, y + 20);
    ctx.restore();
  });

  // Showcase fan along the bottom, fully inside the frame:
  // cards 110x148 centred at y=638, rotated at most 0.1 rad, so the
  // lowest corner reaches ~638 + 74·cos(.1) + 55·sin(.1) ≈ 717 < 720
  // and the highest reaches ~559, below the courts panel (ends 540)
  // and the last stats line (554).
  const showcase = ['constellation', 'pyre-dragon', 'eclipse-queen', 'worldroot-titan', 'zenith-archer'];
  showcase.forEach((id, i) => {
    if (!CARD_BY_ID[id]) return;
    const cx = 640 + (i - 2) * 128;
    ctx.save();
    ctx.translate(cx, 638);
    ctx.rotate((i - 2) * 0.05);
    drawCard(ctx, -55, -74, 110, 148, CARD_BY_ID[id], { showText: false });
    ctx.restore();
  });
}

export function renderHowto(ctx, app) {
  drawBackdrop(ctx, app.time);
  panel(ctx, 190, 36, 900, 648, null, '#c9a227');
  centred(ctx, 'HOW TO PLAY', 640, 76, '900 40px Georgia, serif', '#ffd98a');
  centred(ctx, '64 cards · 5 rival courts · 12 relics · 3 modes', 640, 104,
    '800 17px Georgia, serif', '#e9d8fd');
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
    ['3 MODES & DRAFT', [
      'CAMPAIGN: clear five courts, Baron Cinders to the Candle King. Each court has an EDICT — a rule for both sides, shown on the table.',
      'ENDLESS COURT: courts repeat in order, but every win raises the level — the rival gains life and skill. Draft after each win; one loss ends the streak. Best streak is kept.',
      'QUICK DUEL: one random court, no draft. After campaign/endless wins, draft 1 of 3 spoils: a card or one of 12 permanent relics.',
      'Controls: click card → lane, click ⚔ unit to attack. Keys 1–8, Q/W/E lanes, A attack all, Space end turn, N endless, M sound, Esc back.',
    ]],
  ];
  columns.forEach(([heading, paragraphs], col) => {
    const x = 222 + col * 292;
    ctx.save();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffd98a';
    ctx.font = '900 19px Georgia, serif';
    ctx.fillText(heading, x, 138);
    let y = 168;
    ctx.font = '600 15px Georgia, serif';
    for (const para of paragraphs) {
      ctx.fillStyle = '#f3e9d2';
      for (const line of wrapText(ctx, para, 268)) {
        if (y > 592) break;
        ctx.fillText(line, x, y);
        y += 20;
      }
      y += 14;
    }
    ctx.restore();
  });
  drawButton(ctx, app.hits, 490, 612, 300, 54, '◀ BACK', 'menu',
    { primary: true, fontSize: 22 });
}

function trophy(ctx, cx, cy, scale) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#f6ad2d';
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
  ctx.strokeStyle = '#f6ad2d';
  ctx.lineWidth = 9;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(side * 62, -34, 24,
      side < 0 ? Math.PI * 0.4 : Math.PI * 1.1,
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
  const { state, offers, hits, campaign } = app;
  trophy(ctx, 640, 118, 1.0);
  bigTitle(ctx, app.champion ? 'THE THRONE IS YOURS' : 'VICTORY!', 228,
    app.champion ? 62 : 82);
  centred(ctx,
    app.champion
      ? 'The Candle King kneels. All five courts are yours, Challenger.'
      : `${state.court.name} falls in ${state.turn} turns — best Rally chain ×${Math.max(1, state.stats.bestChain)}, ${state.stats.damageDealt} hero damage dealt.`,
    640, 276, '700 20px Georgia, serif', '#fff3d6');
  if (app.mode === 'endless') {
    centred(ctx,
      `∞ Endless streak ${campaign.endlessStreak || 0} (best ${campaign.endlessBest || 0}) — draft, then the next court rises harder.`,
      640, 300, '700 17px Georgia, serif', '#ffd98a');
  }
  centred(ctx,
    offers && offers.length ? '✦ DRAFT YOUR SPOILS — CHOOSE 1 OF 3 ✦' : '✦ THE COURT IS YOURS ✦',
    640, 322, '900 24px Georgia, serif', '#ffd98a');
  if (offers && offers.length) {
    offers.forEach((offer, i) => {
      const x = 640 + (i - 1) * 252 - 104;
      if (offer.kind === 'card') {
        drawCard(ctx, x, 352, 208, 278, CARD_BY_ID[offer.cardId], { glow: '#ffd94d' });
      } else {
        const relic = RELICS.find((r) => r.id === offer.relicId);
        panel(ctx, x, 352, 208, 278, null, '#ffd94d');
        if (relic) {
          centred(ctx, 'PERMANENT RELIC', x + 104, 380,
            '900 14px Georgia, serif', '#ffd98a');
          centred(ctx, relic.glyph, x + 104, 448, '900 84px Georgia, serif', '#ffd94d');
          ctx.save();
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = '#fff7e6';
          ctx.font = '900 24px Georgia, serif';
          wrapText(ctx, relic.name, 190)
            .forEach((line, j) => ctx.fillText(line, x + 104, 522 + j * 28));
          ctx.fillStyle = '#f3e9d2';
          ctx.font = '600 16px Georgia, serif';
          wrapText(ctx, relic.text, 184).slice(0, 3)
            .forEach((line, j) => ctx.fillText(line, x + 104, 568 + j * 20));
          ctx.restore();
        }
      }
      hits.push({ x, y: 352, w: 208, h: 278, action: 'draft', data: { index: i } });
    });
  } else {
    drawButton(ctx, hits, 490, 430, 300, 60, '▶ CONTINUE', 'menu',
      { primary: true, glow: true, fontSize: 24 });
  }
}

export function renderDefeat(ctx, app) {
  drawBackdrop(ctx, app.time);
  const { state, hits, campaign } = app;
  // Snuffed candle with a curl of smoke.
  ctx.save();
  ctx.fillStyle = '#e8dcc0';
  ctx.fillRect(626, 112, 28, 92);
  ctx.strokeStyle = 'rgba(200,190,220,0.8)';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(640, 104);
  ctx.quadraticCurveTo(622, 76, 644, 54);
  ctx.quadraticCurveTo(662, 36, 650, 20);
  ctx.stroke();
  ctx.restore();
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 88px Georgia, serif';
  ctx.fillStyle = '#a0aec0';
  ctx.shadowColor = 'rgba(120,130,180,0.6)';
  ctx.shadowBlur = 22;
  ctx.fillText('DEFEAT', 640, 262);
  ctx.restore();
  centred(ctx, `${state.court.name} keeps ${state.court.place} — this time.`,
    640, 324, '700 22px Georgia, serif', '#fff3d6');
  centred(ctx,
    `You survived ${state.turn} turns · best Rally chain ×${Math.max(1, state.stats.bestChain)} · rival left on ♥ ${state.rival.life}`,
    640, 358, '600 18px Georgia, serif', '#d6c7f2');
  if (app.mode === 'endless') {
    centred(ctx,
      `∞ Endless run ended — best streak ${campaign.endlessBest || 0}. Draft stronger and climb again.`,
      640, 388, '700 18px Georgia, serif', '#ffd98a');
  } else {
    centred(ctx,
      'Your drafted deck and relics are kept. Read the forecast, block the open lanes, climb again.',
      640, 388, '600 18px Georgia, serif', '#d6c7f2');
  }
  drawPortrait(ctx, 574, 416, 132, 148, state.court.suit, state.courtIndex);
  drawButton(ctx, hits, 330, 596, 290, 58,
    app.mode === 'endless' ? '∞ NEW ENDLESS RUN' : '↻ REMATCH COURT',
    'rematch', { primary: true, glow: true, fontSize: 22 });
  drawButton(ctx, hits, 660, 596, 290, 58, '☰ TITLE', 'menu', { fontSize: 22 });
}
