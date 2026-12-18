// render-screens.js — title, how-to-play, draft, victory and defeat.
// Each screen is a full 1280x720 scene over the court backdrop with big
// display type, fanned cards and chunky menu buttons, so every screenshot
// reads instantly: what game this is, what to do next, how you did.

import { CARD_BY_ID, KEYWORDS, RELIC_BY_ID, RIVALS, SUITS } from './card-data.js';
import { campaignSummary } from './campaign.js';
import { addHit, button, drawBackdrop, panel } from './hud-panels.js';
import { FONT_BODY, FONT_DISPLAY, drawCard, drawCardBack, drawPortrait, roundRect, wrapText } from './render-cards.js';
import { suitLegend } from './render-table.js';

const TITLE_CARDS = ['pyre-dragon', 'abyss-whale', 'eclipse-queen', 'worldroot', 'furnace-knight'];

/** Big display title with a gold gradient and drop shadow. */
function bigTitle(ctx, text, cx, y, size) {
  ctx.save();
  ctx.font = `900 ${size}px ${FONT_DISPLAY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,0.75)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 5;
  const grad = ctx.createLinearGradient(cx, y - size / 2, cx, y + size / 2);
  grad.addColorStop(0, '#fff0c2');
  grad.addColorStop(0.55, '#ffb52e');
  grad.addColorStop(1, '#e86a0c');
  ctx.fillStyle = grad;
  ctx.fillText(text, cx, y);
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = 'rgba(90,40,4,0.85)';
  ctx.strokeText(text, cx, y);
  ctx.restore();
}

/** A fan of cards along the bottom, gently bobbing. */
function cardFan(ctx, app, cardIds, cx, baseY, cardW = 150, spread = 118) {
  const cardH = cardW * 1.42;
  cardIds.forEach((id, i) => {
    const offset = i - (cardIds.length - 1) / 2;
    const x = cx + offset * spread - cardW / 2;
    const y = baseY + Math.abs(offset) * 16 + Math.sin(app.t * 1.4 + i * 1.3) * 5;
    ctx.save();
    ctx.translate(x + cardW / 2, y + cardH);
    ctx.rotate(offset * 0.07);
    ctx.translate(-cardW / 2, -cardH);
    drawCard(ctx, 0, 0, cardW, cardH, CARD_BY_ID[id], { t: app.t });
    ctx.restore();
    addHit(app, x, y, cardW, cardH, 'fanCard', { cardId: id });
  });
}

/** Title screen: name, menu, rival portraits, fanned legend cards. */
export function drawTitle(ctx, app) {
  drawBackdrop(ctx, app.t);
  // Dim the table so the title pops.
  ctx.fillStyle = 'rgba(10,5,16,0.45)';
  ctx.fillRect(0, 0, 1280, 720);
  bigTitle(ctx, 'EMBER COURT', 640, 92, 96);
  ctx.save();
  ctx.font = `700 30px ${FONT_DISPLAY}`;
  ctx.fillStyle = '#e6c8ff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('— Duels of the Four Suits —', 640, 158);
  ctx.font = `600 19px ${FONT_BODY}`;
  ctx.fillStyle = '#fff4dc';
  ctx.fillText('A lane-battler deckbuilder: outplay five rival courts, draft your deck, take the throne.',
    640, 194);
  ctx.restore();
  suitLegend(ctx, 640, 240);

  // Menu (left) + campaign status (right of menu).
  const menuX = 330;
  const menuW = 300;
  const hasSave = app.campaign && app.campaign.duelsPlayed > 0 && !app.campaign.champion;
  button(ctx, app, menuX, 292, menuW, 58,
    hasSave ? `▶  CONTINUE — COURT ${app.campaign.courtIndex + 1}` : '▶  CAMPAIGN',
    'campaign', { primary: true, fontSize: 21 });
  button(ctx, app, menuX, 362, menuW, 52, '⚔  QUICK DUEL', 'quickDuel', { fontSize: 20 });
  button(ctx, app, menuX, 426, menuW, 52, '📖  HOW TO PLAY', 'help', { fontSize: 20 });
  button(ctx, app, menuX, 490, menuW, 52,
    app.muted ? '🔇  SOUND: OFF' : '🔊  SOUND: ON', 'sound', { fontSize: 20 });
  if (hasSave) {
    button(ctx, app, menuX, 554, menuW, 44, '↺  NEW CAMPAIGN', 'newCampaign', { fontSize: 17 });
  }

  // Rival court preview panel.
  panel(ctx, 668, 292, 330, 262, '♛  THE FIVE RIVAL COURTS');
  RIVALS.forEach((rival, i) => {
    const y = 336 + i * 42;
    const cleared = app.campaign && i < app.campaign.courtIndex;
    drawPortrait(ctx, 684, y - 17, 34, 38, rival.portrait, rival.suit);
    ctx.save();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = `800 17px ${FONT_DISPLAY}`;
    ctx.fillStyle = cleared ? '#9fe8b0' : '#fff4dc';
    ctx.fillText(`${i + 1}. ${rival.name}${cleared ? '  ✓' : ''}`, 728, y - 6);
    ctx.font = `600 12.5px ${FONT_BODY}`;
    ctx.fillStyle = SUITS[rival.suit].light;
    ctx.fillText(`${rival.court.split('—')[1].trim()} · ♥ ${rival.life}`, 728, y + 13);
    ctx.restore();
  });
  cardFan(ctx, app, TITLE_CARDS, 640, 598, 118, 150);
}

/** How-to-play overlay: rules, keywords, controls. */
export function drawHowTo(ctx, app) {
  drawBackdrop(ctx, app.t);
  ctx.fillStyle = 'rgba(10,5,16,0.72)';
  ctx.fillRect(0, 0, 1280, 720);
  bigTitle(ctx, 'HOW TO PLAY', 640, 58, 54);
  panel(ctx, 90, 104, 520, 470, '⚔  THE DUEL');
  const rules = [
    'Three lanes. Play units into lanes; each unit strikes the foe',
    'across from it — or the rival hero when that lane is empty.',
    '',
    'Energy grows by 1 each turn (max 6) and refills. Cards cost',
    'energy; units may attack the turn they arrive, once per turn,',
    'then rest. Reduce the rival hero to 0 life to take the court.',
    '',
    'RALLY: play same-suit cards back-to-back in one turn and',
    'Rally units arrive +1/+1 per link in the chain. Watch the',
    'chain meter — sequencing is half the game.',
    '',
    'Clear a court to draft 1 of 3 spoils (cards and relics) into',
    'your deck. Five courts stand between you and the throne.',
  ];
  ctx.save();
  ctx.font = `600 17px ${FONT_BODY}`;
  ctx.fillStyle = '#fff4dc';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  rules.forEach((line, i) => ctx.fillText(line, 116, 146 + i * 26));
  ctx.restore();

  panel(ctx, 640, 104, 550, 470, '✦  KEYWORDS');
  ctx.save();
  ctx.textBaseline = 'top';
  let y = 146;
  for (const [kw, text] of Object.entries(KEYWORDS)) {
    ctx.font = `900 18px ${FONT_DISPLAY}`;
    ctx.fillStyle = '#ffb52e';
    ctx.textAlign = 'left';
    ctx.fillText(kw.toUpperCase(), 666, y);
    ctx.font = `600 16px ${FONT_BODY}`;
    ctx.fillStyle = '#e8e2f2';
    const body = text.split('—')[1].trim();
    wrapText(ctx, body, 360).forEach((line, i) => ctx.fillText(line, 800, y + 1 + i * 21));
    y += 56;
  }
  ctx.restore();

  panel(ctx, 90, 584, 1100, 72, '⌨  CONTROLS');
  ctx.save();
  ctx.font = `700 16px ${FONT_BODY}`;
  ctx.fillStyle = '#fff4dc';
  ctx.textAlign = 'center';
  ctx.fillText('Mouse: click a card, then a lane · click a ready unit (⚔) to attack', 640, 622);
  ctx.fillText('Keys: 1–8 select · Q/W/E lanes · A attack all · Space end turn · M sound · Esc back', 640, 645);
  ctx.restore();
  button(ctx, app, 520, 666, 240, 42, '←  BACK', 'back', { primary: true, fontSize: 19 });
}

/** Draft screen: choose 1 of 3 spoils after clearing a court. */
export function drawDraft(ctx, app) {
  drawBackdrop(ctx, app.t);
  ctx.fillStyle = 'rgba(10,5,16,0.55)';
  ctx.fillRect(0, 0, 1280, 720);
  const cleared = RIVALS[Math.max(0, app.campaign.courtIndex - 1)];
  bigTitle(ctx, `${cleared.court.split('—')[0].trim().toUpperCase()} CLEARED!`, 640, 66, 56);
  ctx.save();
  ctx.font = `700 25px ${FONT_DISPLAY}`;
  ctx.fillStyle = '#e6c8ff';
  ctx.textAlign = 'center';
  ctx.fillText(`${cleared.name} yields the floor. Choose your spoil — it joins your deck for the courts ahead.`,
    640, 118);
  ctx.restore();
  drawPortrait(ctx, 90, 150, 120, 150, cleared.portrait, cleared.suit);
  ctx.save();
  ctx.font = `800 17px ${FONT_DISPLAY}`;
  ctx.fillStyle = '#ffb0a0';
  ctx.textAlign = 'center';
  ctx.fillText('DEFEATED', 150, 322);
  ctx.font = `600 14px ${FONT_BODY}`;
  ctx.fillStyle = '#cfc6de';
  wrapText(ctx, `“${cleared.taunt}”`, 180).forEach((line, i) => ctx.fillText(line, 150, 348 + i * 19));
  ctx.restore();

  const offers = app.draftOffers || [];
  offers.forEach((offer, i) => {
    const cx = 430 + i * 290;
    const hovered = app.hover && app.hover.kind === 'draft' && app.hover.index === i;
    const y = hovered ? 158 : 172;
    if (offer.kind === 'card') {
      drawCard(ctx, cx - 105, y, 210, 298, CARD_BY_ID[offer.cardId],
        { t: app.t, glow: hovered, selected: hovered });
    } else {
      const relic = RELIC_BY_ID[offer.relicId];
      panel(ctx, cx - 105, y, 210, 298);
      ctx.save();
      ctx.textAlign = 'center';
      ctx.font = `84px ${FONT_BODY}`;
      ctx.fillStyle = SUITS[relic.suit].color;
      ctx.fillText(relic.icon, cx, y + 110);
      ctx.font = `900 24px ${FONT_DISPLAY}`;
      ctx.fillStyle = '#fff4dc';
      wrapText(ctx, relic.name, 186).forEach((line, li) => ctx.fillText(line, cx, y + 176 + li * 28));
      ctx.font = `600 16px ${FONT_BODY}`;
      ctx.fillStyle = '#e8e2f2';
      wrapText(ctx, relic.text, 180).forEach((line, li) => ctx.fillText(line, cx, y + 236 + li * 21));
      ctx.font = `800 14px ${FONT_BODY}`;
      ctx.fillStyle = '#ffb52e';
      ctx.fillText('PERMANENT RELIC', cx, y + 52);
      ctx.restore();
    }
    button(ctx, app, cx - 90, 492, 180, 50, `TAKE ${['①', '②', '③'][i]}`, 'draftPick',
      { primary: hovered, fontSize: 19, data: { index: i } });
    addHit(app, cx - 105, y, 210, 298, 'draftCard', { index: i });
  });

  ctx.save();
  ctx.font = `700 18px ${FONT_BODY}`;
  ctx.fillStyle = '#fff4dc';
  ctx.textAlign = 'center';
  const next = RIVALS[app.campaign.courtIndex];
  ctx.fillText(next
    ? `Next: ${next.court} — ${next.name} (♥ ${next.life}) · Your deck: ${app.campaign.deckIds.length} cards · Relics: ${app.campaign.relics.length}`
    : 'The throne awaits.', 640, 586);
  ctx.font = `600 14px ${FONT_BODY}`;
  ctx.fillStyle = '#b8aec9';
  ctx.fillText('Keys 1–3 also choose. Your campaign saves automatically.', 640, 614);
  ctx.restore();
}

/** Stat grid shared by victory/defeat. */
function statGrid(ctx, stats, cx, y) {
  const rows = [
    ['Turns taken', stats.turnsTaken],
    ['Damage dealt', stats.damageDealt],
    ['Cards played', stats.cardsPlayed],
    ['Units slain', stats.unitsSlain],
    ['Best Rally chain', `×${Math.max(1, stats.bestChain)}`],
    ['Attacks made', stats.attacks],
  ];
  panel(ctx, cx - 230, y, 460, 176, '📜  DUEL RECORD');
  ctx.save();
  ctx.textBaseline = 'middle';
  rows.forEach(([label, value], i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = cx - 206 + col * 228;
    const ry = y + 58 + row * 40;
    ctx.font = `600 15px ${FONT_BODY}`;
    ctx.fillStyle = '#b8aec9';
    ctx.textAlign = 'left';
    ctx.fillText(label, x, ry);
    ctx.font = `900 22px ${FONT_DISPLAY}`;
    ctx.fillStyle = '#fff4dc';
    ctx.textAlign = 'right';
    ctx.fillText(String(value), x + 196, ry);
  });
  ctx.restore();
}

/** Trophy drawn in code: cup, handles, stem, star. */
function drawTrophy(ctx, cx, cy, scale = 1) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  const gold = ctx.createLinearGradient(0, -90, 0, 90);
  gold.addColorStop(0, '#fff0c2');
  gold.addColorStop(0.5, '#ffb52e');
  gold.addColorStop(1, '#b96a04');
  ctx.fillStyle = gold;
  ctx.strokeStyle = '#7a4a04';
  ctx.lineWidth = 3;
  // Cup bowl.
  ctx.beginPath();
  ctx.moveTo(-58, -84);
  ctx.lineTo(58, -84);
  ctx.quadraticCurveTo(54, -6, 0, 6);
  ctx.quadraticCurveTo(-54, -6, -58, -84);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Handles.
  ctx.lineWidth = 11;
  ctx.strokeStyle = '#e8930c';
  ctx.beginPath();
  ctx.arc(-66, -52, 24, Math.PI * 0.5, Math.PI * 1.55);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(66, -52, 24, Math.PI * 1.45, Math.PI * 0.5);
  ctx.stroke();
  // Stem + base.
  ctx.fillStyle = gold;
  ctx.fillRect(-11, 6, 22, 34);
  roundRect(ctx, -44, 40, 88, 18, 6);
  ctx.fill();
  ctx.strokeStyle = '#7a4a04';
  ctx.lineWidth = 3;
  ctx.stroke();
  // Star on the bowl.
  ctx.fillStyle = '#7a2d12';
  ctx.font = `52px ${FONT_BODY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('★', 0, -44);
  ctx.restore();
}

/** Victory screen: trophy, stats, campaign progress, next steps. */
export function drawVictory(ctx, app) {
  drawBackdrop(ctx, app.t);
  ctx.fillStyle = 'rgba(10,5,16,0.5)';
  ctx.fillRect(0, 0, 1280, 720);
  const champion = app.campaign.champion;
  const rival = app.lastRival;
  bigTitle(ctx, champion ? 'CHAMPION OF THE EMBER COURT!' : 'VICTORY!', 640, 72, champion ? 58 : 84);
  ctx.save();
  ctx.font = `700 24px ${FONT_DISPLAY}`;
  ctx.fillStyle = '#e6c8ff';
  ctx.textAlign = 'center';
  ctx.fillText(champion
    ? 'The Candle King kneels. Four suits, one throne — yours.'
    : `${rival.name} is defeated. ${rival.court} belongs to you.`, 640, 128);
  ctx.restore();
  drawTrophy(ctx, 330, 300, 1.25);
  drawPortrait(ctx, 196, 430, 110, 138, rival.portrait, rival.suit);
  ctx.save();
  ctx.font = `800 16px ${FONT_DISPLAY}`;
  ctx.fillStyle = '#ffb0a0';
  ctx.textAlign = 'center';
  ctx.fillText('DEFEATED', 251, 590);
  ctx.restore();
  statGrid(ctx, app.lastStats, 720, 176);
  // Campaign progress strip.
  panel(ctx, 490, 372, 460, 92, '♛  CAMPAIGN PROGRESS');
  RIVALS.forEach((r, i) => {
    const cx = 548 + i * 86;
    const cleared = i < app.campaign.courtIndex;
    drawPortrait(ctx, cx - 26, 406, 52, 52, r.portrait, r.suit);
    if (cleared) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx + 24, 410, 11, 0, Math.PI * 2);
      ctx.fillStyle = '#1e7a34';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#ffe9a8';
      ctx.stroke();
      ctx.font = `900 14px ${FONT_BODY}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffffff';
      ctx.fillText('✓', cx + 24, 411);
      ctx.restore();
    }
  });
  ctx.save();
  ctx.font = `600 15px ${FONT_BODY}`;
  ctx.fillStyle = '#cfc6de';
  ctx.textAlign = 'center';
  ctx.fillText(campaignSummary(app.campaign), 720, 492);
  ctx.restore();
  if (champion) {
    button(ctx, app, 540, 530, 360, 58, '↺  NEW CAMPAIGN', 'newCampaign', { primary: true, fontSize: 21 });
    button(ctx, app, 540, 600, 360, 50, '⌂  TITLE', 'title', { fontSize: 19 });
  } else if (app.draftOffers) {
    button(ctx, app, 540, 530, 360, 58, '🎁  CHOOSE YOUR SPOIL →', 'toDraft', { primary: true, fontSize: 21 });
    button(ctx, app, 540, 600, 360, 50, '⌂  TITLE (progress saved)', 'title', { fontSize: 18 });
  } else {
    button(ctx, app, 540, 530, 360, 58, '⚔  NEXT COURT →', 'campaign', { primary: true, fontSize: 21 });
    button(ctx, app, 540, 600, 360, 50, '⌂  TITLE', 'title', { fontSize: 19 });
  }
  cardFan(ctx, app, ['pyre-dragon', 'eclipse-queen'], 1120, 520, 110, 96);
}

/** Defeat screen: fallen banner, stats, retry. */
export function drawDefeat(ctx, app) {
  drawBackdrop(ctx, app.t);
  ctx.fillStyle = 'rgba(8,4,12,0.68)';
  ctx.fillRect(0, 0, 1280, 720);
  bigTitle(ctx, 'THE COURT FALLS…', 640, 84, 72);
  const rival = app.lastRival;
  ctx.save();
  ctx.font = `700 24px ${FONT_DISPLAY}`;
  ctx.fillStyle = '#ffb0a0';
  ctx.textAlign = 'center';
  ctx.fillText(`${rival.name} keeps ${rival.court.split('—')[0].trim()}. “${rival.taunt}”`, 640, 142);
  ctx.restore();
  // Fallen banner: tilted standard with a torn pennant.
  ctx.save();
  ctx.translate(330, 330);
  ctx.rotate(0.5);
  ctx.fillStyle = '#4a3220';
  ctx.fillRect(-5, -170, 10, 340);
  ctx.fillStyle = '#7a2d12';
  ctx.beginPath();
  ctx.moveTo(5, -170);
  ctx.lineTo(150, -140);
  ctx.lineTo(118, -104);
  ctx.lineTo(146, -70);
  ctx.lineTo(5, -52);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffb52e';
  ctx.font = `54px ${FONT_BODY}`;
  ctx.textAlign = 'center';
  ctx.fillText('◆', 62, -96);
  ctx.restore();
  drawPortrait(ctx, 900, 196, 150, 188, rival.portrait, rival.suit);
  ctx.save();
  ctx.font = `800 17px ${FONT_DISPLAY}`;
  ctx.fillStyle = '#ffb0a0';
  ctx.textAlign = 'center';
  ctx.fillText(rival.name.toUpperCase(), 975, 408);
  ctx.font = `600 14px ${FONT_BODY}`;
  ctx.fillStyle = '#cfc6de';
  ctx.fillText(rival.title, 975, 432);
  ctx.restore();
  statGrid(ctx, app.lastStats, 640, 196);
  ctx.save();
  ctx.font = `600 16px ${FONT_BODY}`;
  ctx.fillStyle = '#cfc6de';
  ctx.textAlign = 'center';
  const lines = wrapText(ctx,
    'Tip: sequence same-suit cards for Rally chains, guard the lane facing their biggest unit, '
    + 'and hold board-wipes until two or more foes stand. Your deck and relics are kept.', 600);
  lines.forEach((line, i) => ctx.fillText(line, 580, 424 + i * 23));
  ctx.restore();
  button(ctx, app, 460, 520, 360, 58, '⚔  RETRY THIS COURT', 'campaign', { primary: true, fontSize: 21 });
  button(ctx, app, 460, 592, 360, 50, '⌂  TITLE', 'title', { fontSize: 19 });
  // Two face-down cards, discarded hopes.
  drawCardBack(ctx, 120, 540, 96, 136, 'ember');
  drawCardBack(ctx, 1064, 540, 96, 136, 'star');
}
