// render-cards.js — chunky, thumbnail-legible card faces.
//
// One painter serves every context: your hand, board units, the
// rival's face-up hand, inspect and draft spoils. Name banner, bold
// silhouette over a suit-coloured sky, keyword line, short rules
// text, and cost/attack/health in corner orbs that always sit fully
// inside the card frame. Suits read by colour AND shape glyph.

import { SUITS } from './card-data.js';

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function wrapText(ctx, text, maxWidth) {
  const lines = [];
  let line = '';
  for (const word of String(text).split(/\s+/).filter(Boolean)) {
    const trial = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(trial).width > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = trial;
    }
  }
  if (line) lines.push(line);
  return lines;
}

// Art keys collapse into silhouette families. Round 3 additions:
// witch/jester (robed/imp), wolf (beast), giant (brute), jelly (sea).
const FAMILY = {
  hound: 'beast', fox: 'beast', wolf: 'beast', stag: 'stag',
  crab: 'crab', whale: 'whale', jelly: 'whale', serpent: 'whale',
  dragon: 'dragon', phoenix: 'bird', moth: 'bird', sprite: 'bird',
  knight: 'knight', squire: 'knight', lancer: 'knight',
  duellist: 'knight', sentinel: 'knight', warden: 'tree',
  archer: 'archer', imp: 'imp', jester: 'imp',
  brute: 'brute', golem: 'brute', titan: 'brute', giant: 'brute',
  elder: 'tree', druid: 'tree',
  singer: 'robed', oracle: 'robed', acolyte: 'robed', queen: 'robed',
  herald: 'robed', page: 'robed', witch: 'robed', rider: 'rider',
};

function silhouette(ctx, motif, cx, cy, s, colour) {
  const family = FAMILY[motif] || 'burst';
  ctx.save();
  ctx.fillStyle = colour;
  ctx.strokeStyle = colour;
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  ctx.lineWidth = 0.09;
  ctx.lineCap = 'round';
  const poly = (pts) => {
    ctx.beginPath();
    pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
    ctx.closePath();
    ctx.fill();
  };
  const limb = (x1, y1, x2, y2) => {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  };
  if (family === 'beast') {
    poly([[-0.55, 0.05], [-0.35, -0.28], [0.25, -0.3], [0.5, -0.55], [0.72, -0.42],
      [0.55, -0.12], [0.45, 0.1], [0.4, 0.55], [0.22, 0.55], [0.15, 0.15],
      [-0.3, 0.15], [-0.38, 0.55], [-0.55, 0.55], [-0.5, 0.1]]);
    limb(-0.5, -0.1, -0.85, -0.45); // tail
  } else if (family === 'stag') {
    poly([[-0.5, 0.1], [-0.3, -0.25], [0.3, -0.28], [0.45, -0.5], [0.68, -0.4],
      [0.5, -0.08], [0.42, 0.55], [0.24, 0.55], [0.16, 0.12], [-0.28, 0.12],
      [-0.36, 0.55], [-0.54, 0.55]]);
    limb(0.5, -0.55, 0.35, -0.95); limb(0.42, -0.75, 0.15, -0.85);
    limb(0.55, -0.55, 0.75, -0.95); limb(0.65, -0.75, 0.9, -0.8);
  } else if (family === 'crab') {
    ctx.beginPath(); ctx.ellipse(0, 0.05, 0.55, 0.34, 0, 0, Math.PI * 2); ctx.fill();
    for (const side of [-1, 1]) {
      ctx.beginPath(); ctx.arc(side * 0.72, -0.3, 0.22, 0, Math.PI * 2); ctx.fill();
      limb(side * 0.4, 0.25, side * 0.8, 0.55);
      limb(side * 0.15, -0.25, side * 0.2, -0.55);
    }
  } else if (family === 'whale') {
    poly([[-0.85, -0.05], [-0.4, -0.42], [0.45, -0.38], [0.8, -0.05], [0.55, 0.3],
      [-0.2, 0.42], [-0.7, 0.28]]);
    poly([[0.75, -0.05], [1.0, -0.45], [0.98, 0.05], [1.0, 0.4]]);
    limb(-0.1, 0.35, -0.35, 0.7);
  } else if (family === 'dragon') {
    poly([[-0.2, 0.55], [-0.35, -0.1], [0.1, -0.45], [0.55, -0.75], [0.85, -0.6],
      [0.5, -0.25], [0.55, 0.3], [0.75, 0.55], [0.35, 0.55], [0.1, 0.2], [-0.05, 0.55]]);
    poly([[-0.3, -0.15], [-0.95, -0.75], [-0.75, -0.05], [-1.0, 0.1], [-0.4, 0.25]]);
    limb(-0.25, 0.45, -0.85, 0.75);
  } else if (family === 'bird') {
    poly([[0, -0.55], [0.18, -0.1], [0.95, -0.55], [0.55, 0.15], [0.2, 0.3],
      [0.3, 0.75], [0, 0.5], [-0.3, 0.75], [-0.2, 0.3], [-0.55, 0.15],
      [-0.95, -0.55], [-0.18, -0.1]]);
  } else if (family === 'knight') {
    poly([[-0.3, 0.7], [-0.32, -0.15], [0, -0.35], [0.32, -0.15], [0.3, 0.7],
      [0.1, 0.7], [0.08, 0.25], [-0.08, 0.25], [-0.1, 0.7]]);
    ctx.beginPath(); ctx.arc(0, -0.55, 0.24, 0, Math.PI * 2); ctx.fill();
    limb(0.3, -0.05, 0.75, -0.7); // raised sword
    poly([[-0.75, -0.25], [-0.4, -0.35], [-0.4, 0.35], [-0.58, 0.6], [-0.75, 0.35]]);
  } else if (family === 'archer') {
    poly([[-0.25, 0.7], [-0.28, -0.2], [0.05, -0.4], [0.3, -0.1], [0.25, 0.7],
      [0.05, 0.7], [0, 0.2], [-0.08, 0.7]]);
    ctx.beginPath(); ctx.arc(0, -0.62, 0.22, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(0.45, -0.1, 0.55, -1.2, 1.2); ctx.stroke();
    limb(0.45, -0.62, 0.45, 0.42);
  } else if (family === 'imp') {
    poly([[-0.35, 0.65], [-0.4, -0.1], [0, -0.3], [0.4, -0.1], [0.35, 0.65],
      [0.12, 0.65], [0.08, 0.2], [-0.08, 0.2], [-0.12, 0.65]]);
    ctx.beginPath(); ctx.arc(0, -0.5, 0.3, 0, Math.PI * 2); ctx.fill();
    poly([[-0.28, -0.68], [-0.55, -1.0], [-0.05, -0.8]]);
    poly([[0.28, -0.68], [0.55, -1.0], [0.05, -0.8]]);
    limb(0.35, 0.4, 0.8, 0.75);
  } else if (family === 'brute') {
    poly([[-0.55, 0.7], [-0.62, -0.25], [-0.25, -0.55], [0.3, -0.55], [0.62, -0.2],
      [0.55, 0.7], [0.2, 0.7], [0.12, 0.15], [-0.12, 0.15], [-0.2, 0.7]]);
    ctx.beginPath(); ctx.arc(0.02, -0.72, 0.24, 0, Math.PI * 2); ctx.fill();
    limb(-0.55, -0.1, -0.85, 0.45); limb(0.55, -0.1, 0.85, 0.45);
  } else if (family === 'tree') {
    poly([[-0.12, 0.75], [-0.08, 0.0], [-0.55, -0.35], [-0.3, -0.42], [-0.15, -0.2],
      [-0.2, -0.75], [0.05, -0.45], [0.3, -0.8], [0.28, -0.3], [0.6, -0.5],
      [0.55, -0.15], [0.12, 0.05], [0.16, 0.75]]);
    ctx.beginPath(); ctx.arc(0, -0.55, 0.42, 0, Math.PI * 2);
    ctx.globalAlpha = 0.55; ctx.fill(); ctx.globalAlpha = 1;
  } else if (family === 'rider') {
    poly([[-0.6, 0.25], [-0.35, -0.1], [0.3, -0.12], [0.55, -0.4], [0.78, -0.3],
      [0.55, 0.05], [0.45, 0.65], [0.28, 0.65], [0.2, 0.22], [-0.3, 0.22],
      [-0.4, 0.65], [-0.58, 0.65]]);
    poly([[-0.05, -0.1], [0.0, -0.55], [0.22, -0.62], [0.3, -0.15]]);
    ctx.beginPath(); ctx.arc(0.16, -0.78, 0.17, 0, Math.PI * 2); ctx.fill();
    limb(0.25, -0.5, 0.8, -0.85);
  } else if (family === 'robed') {
    poly([[-0.45, 0.75], [-0.3, -0.25], [0, -0.45], [0.3, -0.25], [0.45, 0.75]]);
    ctx.beginPath(); ctx.arc(0, -0.62, 0.23, 0, Math.PI * 2); ctx.fill();
    limb(-0.28, -0.1, -0.75, -0.55); limb(0.28, -0.1, 0.75, -0.55);
    ctx.beginPath(); ctx.arc(0, -1.0, 0.13, 0, Math.PI * 2); ctx.fill();
  } else {
    // Spell burst: radiating shards around a bright core.
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const reach = i % 2 === 0 ? 0.95 : 0.6;
      poly([[Math.cos(a - 0.16) * 0.22, Math.sin(a - 0.16) * 0.22],
        [Math.cos(a) * reach, Math.sin(a) * reach],
        [Math.cos(a + 0.16) * 0.22, Math.sin(a + 0.16) * 0.22]]);
    }
    ctx.beginPath(); ctx.arc(0, 0, 0.26, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function orb(ctx, x, y, r, fill, text) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = Math.max(2, r * 0.14);
  ctx.strokeStyle = '#14081f';
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 ${Math.round(r * 1.25)}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(text), x, y + r * 0.06);
  ctx.restore();
}

// opts: { unit, selected, dimmed, showText (default true), glow,
//         showReady } — unit carries live atk/hp/shield/burn/ready.
export function drawCard(ctx, x, y, w, h, card, opts = {}) {
  const suit = SUITS[card.suit] || SUITS.star;
  const unit = opts.unit || null;
  ctx.save();
  if (opts.selected || opts.glow) {
    ctx.shadowColor = opts.glow || '#ffd94d';
    ctx.shadowBlur = 22;
  }
  // Frame in the suit gradient.
  roundRect(ctx, x, y, w, h, w * 0.09);
  const frame = ctx.createLinearGradient(x, y, x, y + h);
  frame.addColorStop(0, suit.colour);
  frame.addColorStop(0.55, suit.deep);
  frame.addColorStop(1, '#160a24');
  ctx.fillStyle = frame;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineWidth = opts.selected ? 4 : 2.5;
  ctx.strokeStyle = opts.selected ? '#ffd94d' : '#0d0518';
  ctx.stroke();
  // Inner field.
  const pad = w * 0.055;
  roundRect(ctx, x + pad, y + pad, w - pad * 2, h - pad * 2, w * 0.06);
  ctx.fillStyle = '#1d1030';
  ctx.fill();
  // Name banner (name shrinks to fit, never under the suit glyph).
  ctx.fillStyle = 'rgba(8,3,16,0.82)';
  roundRect(ctx, x + pad, y + pad, w - pad * 2, h * 0.135, w * 0.05);
  ctx.fill();
  ctx.fillStyle = '#fff7e6';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  let nameSize = Math.round(h * 0.082);
  ctx.font = `800 ${nameSize}px Georgia, serif`;
  while (ctx.measureText(card.name).width > w * 0.6 && nameSize > 9) {
    nameSize -= 1;
    ctx.font = `800 ${nameSize}px Georgia, serif`;
  }
  ctx.fillText(card.name, x + w * 0.215, y + pad + h * 0.068);
  ctx.fillStyle = suit.colour;
  ctx.font = `900 ${Math.round(h * 0.1)}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.fillText(suit.glyph, x + w * 0.9, y + pad + h * 0.07);
  // Art window: suit sky, moon, ground shadow, silhouette.
  const ax = x + pad * 1.4, ay = y + h * 0.185;
  const aw = w - pad * 2.8, ah = h * 0.36;
  roundRect(ctx, ax, ay, aw, ah, w * 0.05);
  const sky = ctx.createLinearGradient(ax, ay, ax, ay + ah);
  sky.addColorStop(0, suit.deep);
  sky.addColorStop(1, suit.colour);
  ctx.fillStyle = sky;
  ctx.fill();
  ctx.save();
  roundRect(ctx, ax, ay, aw, ah, w * 0.05);
  ctx.clip();
  ctx.fillStyle = 'rgba(255,244,214,0.92)';
  ctx.beginPath();
  ctx.arc(ax + aw * 0.76, ay + ah * 0.3, ah * 0.17, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(10,4,20,0.35)';
  ctx.beginPath();
  ctx.ellipse(ax + aw / 2, ay + ah * 1.02, aw * 0.62, ah * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();
  silhouette(ctx, card.motif, ax + aw / 2, ay + ah * 0.56, ah * 0.4, '#12071f');
  ctx.restore();
  ctx.strokeStyle = 'rgba(0,0,0,0.55)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, ax, ay, aw, ah, w * 0.05);
  ctx.stroke();
  // Type line.
  ctx.fillStyle = suit.colour;
  ctx.font = `800 ${Math.round(h * 0.058)}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.fillText(
    `${suit.glyph} ${suit.name} ${card.kind === 'unit' ? 'Unit' : 'Spell'} · ${card.rarity}`,
    x + w / 2, y + h * 0.578);
  if (opts.showText === false) {
    // Compact face: one bold keyword/effect summary line.
    const summary = card.keywords && card.keywords.length
      ? card.keywords.join(' · ').toUpperCase()
      : [
        card.damage ? `DMG ${card.damage}` : '',
        card.draw ? `DRAW ${card.draw}` : '',
        card.shield ? `SHIELD ${card.shield}` : '',
        card.heal ? `HEAL ${card.heal}` : '',
        card.burn ? `BURN ${card.burn}` : '',
      ].filter(Boolean).join(' · ');
    if (summary) {
      ctx.fillStyle = '#ffd98a';
      let size = Math.round(h * 0.068);
      ctx.font = `900 ${size}px Georgia, serif`;
      while (ctx.measureText(summary).width > w * 0.86 && size > 9) {
        size -= 1;
        ctx.font = `900 ${size}px Georgia, serif`;
      }
      ctx.fillText(summary, x + w / 2, y + h * 0.68);
    }
  } else {
    let ty = y + h * 0.635;
    if (card.keywords && card.keywords.length) {
      ctx.fillStyle = '#ffd98a';
      ctx.font = `800 ${Math.round(h * 0.056)}px Georgia, serif`;
      ctx.fillText(card.keywords.join(' · ').toUpperCase(), x + w / 2, ty);
      ty += h * 0.06;
    }
    ctx.fillStyle = '#f3e9d2';
    ctx.font = `${Math.round(h * 0.056)}px Georgia, serif`;
    for (const line of wrapText(ctx, card.text, w * 0.84).slice(0, 3)) {
      ctx.fillText(line, x + w / 2, ty);
      ty += h * 0.06;
    }
  }
  // Corner orbs, centres pulled in so the whole orb stays on-card:
  // cost centre (0.10w, 0.08h) r 0.09w; atk/hp centres at 0.90h
  // with r 0.12w — for a 124x168 hand card the lowest orb pixel is
  // 0.90*168 + 0.12*124 = 166.1 < 168.
  orb(ctx, x + w * 0.1, y + h * 0.08, w * 0.09, '#2b6cb0', card.cost);
  if (card.kind === 'unit') {
    const atk = unit ? unit.atk : card.atk;
    const hp = unit ? unit.hp : card.hp;
    const hurt = Boolean(unit && unit.hp < unit.maxHp);
    orb(ctx, x + w * 0.14, y + h * 0.9, w * 0.12, '#c53030', atk);
    orb(ctx, x + w * 0.86, y + h * 0.9, w * 0.12, hurt ? '#dd6b20' : '#276749', hp);
    if (unit && unit.rallyBonus > 0) {
      ctx.fillStyle = '#c792ff';
      ctx.font = `900 ${Math.round(h * 0.062)}px Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.fillText(`★+${unit.rallyBonus}`, x + w / 2, y + h * 0.9);
    }
  } else {
    ctx.fillStyle = suit.colour;
    ctx.font = `900 ${Math.round(h * 0.082)}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.fillText('✦ SPELL ✦', x + w / 2, y + h * 0.9);
  }
  // Live-unit badges: shield orb, burn tag, ready-to-attack sword.
  if (unit) {
    if (unit.shield > 0) orb(ctx, x + w * 0.87, y + h * 0.21, w * 0.1, '#2b6cb0', unit.shield);
    if (unit.burn > 0) {
      ctx.fillStyle = '#ff8a3c';
      ctx.font = `900 ${Math.round(h * 0.078)}px Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.fillText(`BURN ${unit.burn}`, x + w * 0.26, y + h * 0.22);
    }
    if (unit.ready && opts.showReady) {
      ctx.save();
      ctx.shadowColor = '#ffd94d';
      ctx.shadowBlur = 12;
      orb(ctx, x + w / 2, y + h * 0.78, w * 0.11, '#b7791f', '⚔');
      ctx.restore();
    }
  }
  if (opts.dimmed) {
    roundRect(ctx, x, y, w, h, w * 0.09);
    ctx.fillStyle = 'rgba(8,4,16,0.52)';
    ctx.fill();
  }
  ctx.restore();
}
