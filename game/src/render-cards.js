// render-cards.js — drawing a card: rarity frame, suit colours, cost gem,
// attack/health pips, rules text, and procedural canvas art. Every card
// names an art motif; drawCardArt paints a distinct silhouette scene per
// motif (dragon, whale, stag, moth...) over a suit-coloured sky, so the
// whole 36-card pool is visually distinct with zero image files.

import { RARITIES, SUITS } from './card-data.js';

export const FONT_DISPLAY = "Georgia, 'Times New Roman', serif";
export const FONT_BODY = "'Segoe UI', Verdana, Geneva, sans-serif";

/** Rounded rectangle path. */
export function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

/** Wrap text to a max width; returns lines. */
export function wrapText(ctx, text, maxWidth) {
  const words = String(text).split(/\s+/);
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else line = trial;
  }
  if (line) lines.push(line);
  return lines;
}

/** Fit a font size so `text` fits `maxWidth` (for card names). */
function fitFont(ctx, text, maxWidth, startSize, weight = 700, family = FONT_DISPLAY) {
  let size = startSize;
  ctx.font = `${weight} ${size}px ${family}`;
  while (ctx.measureText(text).width > maxWidth && size > 8) {
    size -= 1;
    ctx.font = `${weight} ${size}px ${family}`;
  }
  return size;
}

// ---------------------------------------------------------------------
// Procedural art: sky, celestial body, hills, then a creature silhouette.
// Coordinates are relative to the art window (0..1), scaled by w/h.
// ---------------------------------------------------------------------

function skyAndHills(ctx, x, y, w, h, suit, seedN) {
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, suit.dark);
  grad.addColorStop(0.62, suit.color);
  grad.addColorStop(1, suit.light);
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w, h);
  // Sun / moon disc, position varies per card.
  const cx = x + w * (0.24 + ((seedN * 37) % 50) / 100);
  const cy = y + h * 0.3;
  const cr = Math.min(w, h) * 0.17;
  ctx.save();
  ctx.globalAlpha = 0.9;
  ctx.fillStyle = '#fff6dd';
  ctx.shadowColor = '#ffe9a8';
  ctx.shadowBlur = 18;
  ctx.beginPath();
  ctx.arc(cx, cy, cr, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Stars / sparks.
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 14; i += 1) {
    const sx = x + (((seedN * 53 + i * 97) % 100) / 100) * w;
    const sy = y + (((seedN * 29 + i * 61) % 55) / 100) * h;
    ctx.fillRect(sx, sy, 2, 2);
  }
  // Layered hills.
  for (let layer = 0; layer < 2; layer += 1) {
    ctx.fillStyle = layer === 0 ? 'rgba(20,12,20,0.35)' : 'rgba(14,8,14,0.72)';
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    const base = y + h * (0.68 + layer * 0.14);
    for (let i = 0; i <= 4; i += 1) {
      const px = x + (w / 4) * i;
      const py = base - Math.sin(seedN + i * 1.7 + layer * 2.1) * h * 0.07;
      ctx.lineTo(px, py);
    }
    ctx.lineTo(x + w, y + h);
    ctx.closePath();
    ctx.fill();
  }
}

/** Silhouette helpers, all in unit space then transformed by caller. */
function ellipse(ctx, cx, cy, rx, ry, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, rot, 0, Math.PI * 2);
  ctx.fill();
}
function poly(ctx, points) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i += 1) ctx.lineTo(points[i][0], points[i][1]);
  ctx.closePath();
  ctx.fill();
}
function limb(ctx, x1, y1, x2, y2, width) {
  ctx.save();
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.restore();
}

/**
 * Creature silhouettes by motif. Drawn in a 100x100 space, filled with
 * near-black plum and rim-lit by the suit colour (stroke pass offset).
 */
const MOTIFS = {
  dragon(ctx) {
    poly(ctx, [[18, 58], [2, 30], [26, 34], [38, 18], [44, 44]]); // wing
    poly(ctx, [[62, 52], [88, 26], [86, 52], [72, 44]]); // far wing
    ellipse(ctx, 50, 62, 24, 13, -0.25);
    limb(ctx, 66, 54, 84, 36, 11); // neck
    poly(ctx, [[80, 28], [98, 36], [84, 44], [76, 38]]); // head+jaw
    poly(ctx, [[80, 30], [72, 18], [86, 24]]); // horn
    limb(ctx, 30, 68, 6, 84, 8); // tail
    poly(ctx, [[4, 78], [14, 88], [2, 92]]);
    limb(ctx, 44, 72, 40, 90, 8); limb(ctx, 60, 70, 62, 90, 8);
  },
  knight(ctx) {
    poly(ctx, [[38, 30], [62, 30], [66, 78], [34, 78]]); // torso armour
    ellipse(ctx, 50, 20, 11, 13); // helm
    poly(ctx, [[50, 4], [58, 16], [42, 16]]); // plume crest
    limb(ctx, 64, 40, 84, 22, 7); // sword arm
    limb(ctx, 84, 22, 96, 4, 4); // blade
    poly(ctx, [[18, 38], [34, 34], [34, 66], [26, 78], [18, 66]]); // shield
    limb(ctx, 42, 78, 40, 96, 9); limb(ctx, 58, 78, 62, 96, 9);
  },
  hound(ctx) {
    ellipse(ctx, 46, 60, 26, 13);
    ellipse(ctx, 74, 48, 12, 10);
    poly(ctx, [[82, 44], [98, 52], [82, 58]]); // snout
    poly(ctx, [[66, 40], [60, 24], [74, 34]]); // ear
    limb(ctx, 24, 54, 8, 38, 7); // tail up
    limb(ctx, 32, 70, 30, 92, 7); limb(ctx, 42, 72, 44, 92, 7);
    limb(ctx, 58, 72, 56, 92, 7); limb(ctx, 68, 70, 72, 92, 7);
  },
  imp(ctx) {
    ellipse(ctx, 50, 62, 15, 18);
    ellipse(ctx, 50, 36, 13, 12);
    poly(ctx, [[40, 28], [30, 10], [46, 22]]); poly(ctx, [[60, 28], [70, 10], [54, 22]]);
    poly(ctx, [[36, 52], [12, 36], [24, 62]]); poly(ctx, [[64, 52], [88, 36], [76, 62]]);
    limb(ctx, 50, 78, 68, 92, 6); poly(ctx, [[66, 86], [78, 94], [64, 98]]);
    limb(ctx, 42, 78, 36, 94, 7); limb(ctx, 58, 78, 64, 94, 7);
  },
  golem(ctx) {
    poly(ctx, [[28, 34], [72, 30], [80, 76], [20, 78]]); // slab torso
    poly(ctx, [[40, 14], [60, 12], [62, 30], [38, 30]]); // head
    poly(ctx, [[20, 38], [4, 66], [16, 92], [30, 70]]); // arm
    poly(ctx, [[80, 36], [96, 62], [86, 90], [70, 68]]);
    limb(ctx, 38, 78, 36, 96, 13); limb(ctx, 62, 78, 66, 96, 13);
  },
  flame(ctx) {
    poly(ctx, [[50, 2], [66, 34], [78, 58], [66, 88], [34, 88], [22, 58], [34, 32], [40, 48], [48, 30]]);
    ellipse(ctx, 50, 74, 13, 17);
  },
  meteor(ctx) {
    ellipse(ctx, 68, 66, 20, 18);
    poly(ctx, [[58, 52], [14, 8], [30, 6], [72, 44]]);
    poly(ctx, [[50, 62], [6, 34], [16, 26], [58, 52]]);
    poly(ctx, [[62, 78], [26, 66], [34, 56], [66, 68]]);
  },
  sprite(ctx) {
    ellipse(ctx, 50, 58, 12, 17);
    ellipse(ctx, 50, 34, 11, 11);
    poly(ctx, [[40, 48], [10, 26], [18, 56], [38, 60]]);
    poly(ctx, [[60, 48], [90, 26], [82, 56], [62, 60]]);
    poly(ctx, [[50, 20], [56, 6], [62, 20]]);
    limb(ctx, 44, 74, 38, 92, 6); limb(ctx, 56, 74, 64, 90, 6);
  },
  crab(ctx) {
    ellipse(ctx, 50, 62, 26, 16);
    ellipse(ctx, 16, 42, 13, 11); ellipse(ctx, 84, 42, 13, 11); // claws
    poly(ctx, [[8, 34], [20, 22], [24, 38]]); poly(ctx, [[92, 34], [80, 22], [76, 38]]);
    limb(ctx, 42, 48, 40, 34, 5); limb(ctx, 58, 48, 60, 34, 5);
    for (const dx of [-20, -8, 8, 20]) limb(ctx, 50 + dx, 74, 50 + dx * 1.7, 92, 6);
  },
  serpent(ctx) {
    ctx.save();
    ctx.lineWidth = 15; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(10, 88);
    ctx.bezierCurveTo(34, 60, 20, 44, 44, 40);
    ctx.bezierCurveTo(66, 36, 62, 22, 80, 18);
    ctx.stroke();
    ctx.restore();
    poly(ctx, [[74, 8], [98, 16], [82, 28], [70, 20]]);
    poly(ctx, [[76, 10], [70, -2], [84, 4]]);
  },
  oracle(ctx) {
    poly(ctx, [[34, 96], [40, 44], [60, 44], [68, 96]]); // robe
    ellipse(ctx, 50, 32, 12, 13);
    poly(ctx, [[50, 8], [64, 30], [36, 30]]); // hood peak
    ellipse(ctx, 50, 62, 12, 12); // pearl
    limb(ctx, 40, 52, 28, 70, 7); limb(ctx, 60, 52, 72, 70, 7);
  },
  whale(ctx) {
    ellipse(ctx, 46, 56, 34, 17, -0.08);
    poly(ctx, [[76, 48], [98, 30], [94, 52], [98, 70], [78, 64]]); // fluke
    poly(ctx, [[40, 70], [30, 90], [50, 78]]); // fin
    ellipse(ctx, 18, 60, 9, 7);
    limb(ctx, 30, 38, 26, 20, 5); limb(ctx, 38, 36, 40, 16, 5); // spout
  },
  wave(ctx) {
    poly(ctx, [[4, 92], [4, 58], [26, 34], [54, 20], [80, 30], [96, 52], [82, 44], [66, 54], [78, 70], [60, 66], [52, 92]]);
    ellipse(ctx, 70, 26, 8, 8); ellipse(ctx, 86, 38, 6, 6);
  },
  gate(ctx) {
    poly(ctx, [[22, 96], [22, 26], [36, 26], [36, 96]]);
    poly(ctx, [[64, 96], [64, 26], [78, 26], [78, 96]]);
    poly(ctx, [[16, 26], [84, 26], [84, 14], [16, 14]]);
    poly(ctx, [[36, 96], [44, 62], [56, 62], [64, 96]]);
  },
  squire(ctx) {
    poly(ctx, [[40, 36], [60, 36], [62, 74], [38, 74]]);
    ellipse(ctx, 50, 24, 10, 11);
    poly(ctx, [[24, 40], [40, 36], [40, 68], [32, 80], [24, 68]]); // big shield
    limb(ctx, 60, 44, 76, 34, 6); limb(ctx, 76, 34, 84, 14, 4);
    limb(ctx, 44, 74, 42, 94, 8); limb(ctx, 56, 74, 60, 94, 8);
  },
  stag(ctx) {
    ellipse(ctx, 46, 62, 25, 14);
    limb(ctx, 66, 54, 78, 34, 10);
    ellipse(ctx, 82, 30, 10, 8, 0.4);
    limb(ctx, 78, 24, 68, 6, 4); limb(ctx, 72, 14, 60, 10, 3); limb(ctx, 74, 16, 76, 2, 3);
    limb(ctx, 84, 22, 92, 4, 4); limb(ctx, 88, 12, 98, 10, 3);
    limb(ctx, 30, 72, 28, 94, 7); limb(ctx, 40, 74, 42, 94, 7);
    limb(ctx, 56, 74, 54, 94, 7); limb(ctx, 64, 72, 68, 94, 7);
  },
  druid(ctx) {
    poly(ctx, [[32, 96], [38, 42], [62, 42], [70, 96]]);
    ellipse(ctx, 50, 30, 11, 12);
    limb(ctx, 42, 20, 34, 4, 4); limb(ctx, 58, 20, 66, 4, 4); // antler circlet
    limb(ctx, 62, 48, 78, 30, 6); limb(ctx, 78, 30, 80, 6, 5); // staff
    ellipse(ctx, 80, 8, 7, 7);
    limb(ctx, 38, 50, 26, 68, 7);
  },
  treant(ctx) {
    poly(ctx, [[38, 96], [42, 48], [58, 48], [64, 96]]); // trunk
    ellipse(ctx, 50, 30, 26, 20); // canopy
    ellipse(ctx, 30, 42, 15, 12); ellipse(ctx, 70, 42, 15, 12);
    limb(ctx, 42, 56, 18, 40, 9); limb(ctx, 58, 56, 82, 38, 9);
    limb(ctx, 20, 42, 10, 28, 5); limb(ctx, 80, 40, 90, 26, 5);
    poly(ctx, [[36, 96], [26, 100], [40, 88]]); poly(ctx, [[62, 96], [74, 100], [58, 88]]);
  },
  fox(ctx) {
    ellipse(ctx, 44, 62, 24, 12);
    ellipse(ctx, 70, 50, 11, 9);
    poly(ctx, [[78, 46], [96, 54], [78, 60]]);
    poly(ctx, [[62, 42], [58, 24], [72, 36]]); poly(ctx, [[74, 40], [78, 22], [84, 38]]);
    poly(ctx, [[22, 56], [2, 40], [6, 68], [22, 72]]); // brush tail
    limb(ctx, 32, 72, 30, 92, 6); limb(ctx, 42, 74, 44, 92, 6);
    limb(ctx, 56, 74, 54, 92, 6); limb(ctx, 64, 72, 68, 92, 6);
  },
  leaf(ctx) {
    poly(ctx, [[50, 2], [84, 26], [80, 66], [50, 92], [20, 66], [16, 26]]);
    limb(ctx, 50, 90, 50, 12, 5);
    limb(ctx, 50, 40, 32, 28, 4); limb(ctx, 50, 40, 68, 28, 4);
    limb(ctx, 50, 62, 34, 52, 4); limb(ctx, 50, 62, 66, 52, 4);
  },
  wall(ctx) {
    poly(ctx, [[8, 96], [8, 40], [24, 40], [24, 30], [40, 30], [40, 40], [58, 40], [58, 30], [74, 30], [74, 40], [92, 40], [92, 96]]);
    limb(ctx, 16, 96, 30, 52, 5); limb(ctx, 84, 96, 68, 50, 5); limb(ctx, 50, 96, 50, 58, 5);
  },
  moth(ctx) {
    ellipse(ctx, 50, 58, 8, 20);
    ellipse(ctx, 50, 34, 8, 8);
    poly(ctx, [[44, 46], [8, 22], [14, 58], [42, 62]]);
    poly(ctx, [[56, 46], [92, 22], [86, 58], [58, 62]]);
    poly(ctx, [[44, 66], [18, 82], [30, 94], [46, 78]]);
    poly(ctx, [[56, 66], [82, 82], [70, 94], [54, 78]]);
    limb(ctx, 46, 28, 34, 10, 3); limb(ctx, 54, 28, 66, 10, 3);
  },
  rider(ctx) {
    ellipse(ctx, 44, 66, 26, 12); // comet-horse body
    limb(ctx, 64, 60, 78, 42, 9); ellipse(ctx, 82, 38, 9, 7, 0.4);
    poly(ctx, [[20, 60], [2, 44], [8, 72], [22, 74]]); // tail flame
    limb(ctx, 30, 76, 24, 94, 6); limb(ctx, 40, 78, 42, 94, 6);
    limb(ctx, 56, 78, 54, 94, 6); limb(ctx, 64, 76, 70, 92, 6);
    poly(ctx, [[42, 56], [46, 32], [58, 34], [56, 58]]); // rider
    ellipse(ctx, 52, 26, 8, 8);
    limb(ctx, 56, 38, 76, 24, 5); limb(ctx, 76, 24, 94, 12, 4); // lance
  },
  owl(ctx) {
    ellipse(ctx, 50, 56, 20, 26);
    poly(ctx, [[34, 34], [30, 14], [46, 26]]); poly(ctx, [[66, 34], [70, 14], [54, 26]]);
    poly(ctx, [[32, 50], [14, 66], [30, 82]]); poly(ctx, [[68, 50], [86, 66], [70, 82]]);
    limb(ctx, 42, 82, 40, 94, 5); limb(ctx, 58, 82, 60, 94, 5);
  },
  herald(ctx) {
    poly(ctx, [[38, 96], [42, 44], [58, 44], [64, 96]]);
    ellipse(ctx, 50, 32, 11, 12);
    poly(ctx, [[40, 46], [12, 20], [22, 58], [40, 62]]); // wing
    poly(ctx, [[60, 46], [88, 20], [78, 58], [60, 62]]);
    limb(ctx, 58, 50, 78, 38, 6); poly(ctx, [[76, 30], [96, 38], [76, 46]]); // trumpet
  },
  queen(ctx) {
    poly(ctx, [[30, 96], [42, 44], [58, 44], [72, 96]]); // gown
    ellipse(ctx, 50, 32, 11, 12);
    poly(ctx, [[38, 22], [42, 6], [50, 18], [58, 6], [62, 22]]); // crown
    ellipse(ctx, 50, 58, 9, 9); // eclipse orb
    limb(ctx, 42, 50, 28, 66, 7); limb(ctx, 58, 50, 72, 66, 7);
  },
  archer(ctx) {
    poly(ctx, [[42, 96], [44, 46], [58, 46], [62, 96]]);
    ellipse(ctx, 51, 34, 10, 11);
    poly(ctx, [[51, 20], [64, 34], [38, 34]]); // hood
    ctx.save();
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(72, 52, 26, -1.2, 1.2);
    ctx.stroke();
    ctx.restore();
    limb(ctx, 58, 52, 92, 52, 4); poly(ctx, [[92, 46], [100, 52], [92, 58]]);
  },
  omen(ctx) {
    ellipse(ctx, 50, 44, 26, 26);
    ellipse(ctx, 50, 44, 15, 15);
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      limb(ctx, 50 + Math.cos(a) * 30, 44 + Math.sin(a) * 30,
        50 + Math.cos(a) * 42, 44 + Math.sin(a) * 42, 5);
    }
    poly(ctx, [[34, 84], [50, 72], [66, 84], [58, 96], [42, 96]]);
  },
  nova(ctx) {
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      const long = i % 2 === 0 ? 48 : 30;
      poly(ctx, [
        [50 + Math.cos(a - 0.16) * 12, 50 + Math.sin(a - 0.16) * 12],
        [50 + Math.cos(a) * long, 50 + Math.sin(a) * long],
        [50 + Math.cos(a + 0.16) * 12, 50 + Math.sin(a + 0.16) * 12],
      ]);
    }
    ellipse(ctx, 50, 50, 15, 15);
  },
  crown(ctx) {
    poly(ctx, [[14, 76], [18, 34], [36, 54], [50, 22], [64, 54], [82, 34], [86, 76]]);
    poly(ctx, [[14, 76], [86, 76], [86, 88], [14, 88]]);
    ellipse(ctx, 50, 66, 7, 7); ellipse(ctx, 28, 68, 5, 5); ellipse(ctx, 72, 68, 5, 5);
  },
  chalice(ctx) {
    poly(ctx, [[26, 14], [74, 14], [68, 48], [32, 48]]);
    limb(ctx, 50, 48, 50, 76, 8);
    poly(ctx, [[30, 88], [70, 88], [62, 76], [38, 76]]);
    ellipse(ctx, 50, 32, 9, 9);
    limb(ctx, 26, 20, 14, 36, 6); limb(ctx, 74, 20, 86, 36, 6);
  },
  throne(ctx) {
    poly(ctx, [[32, 96], [32, 20], [42, 8], [50, 22], [58, 8], [68, 20], [68, 96]]);
    poly(ctx, [[20, 62], [80, 62], [80, 74], [20, 74]]);
    ellipse(ctx, 50, 40, 10, 12);
    limb(ctx, 32, 30, 16, 16, 5); limb(ctx, 68, 30, 84, 16, 5);
  },
};

/** Paint a card's art window. `t` animates a gentle bob in live play. */
export function drawCardArt(ctx, x, y, w, h, card, t = 0) {
  const suit = SUITS[card.suit];
  const seedN = [...card.id].reduce((s, ch) => s + ch.charCodeAt(0), 0);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  skyAndHills(ctx, x, y, w, h, suit, seedN);
  const motif = MOTIFS[card.art] || MOTIFS.omen;
  const bob = Math.sin(t * 1.6 + seedN) * h * 0.012;
  const scale = Math.min(w, h) / 100;
  const ox = x + (w - 100 * scale) / 2;
  const oy = y + h - 100 * scale + bob;
  // Rim light pass, then the dark silhouette.
  for (const [dx, dy, color] of [[2.2, -2.2, suit.light], [0, 0, '#180d1c']]) {
    ctx.save();
    ctx.translate(ox + dx, oy + dy);
    ctx.scale(scale, scale);
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    motif(ctx);
    ctx.restore();
  }
  // Glowing eyes for creature motifs: two suit-coloured sparks.
  ctx.fillStyle = suit.light;
  ctx.shadowColor = suit.color;
  ctx.shadowBlur = 6;
  const eyeY = oy + h * 0.34;
  ctx.beginPath();
  ctx.arc(ox + w * 0.46, eyeY, Math.max(1.4, w * 0.016), 0, Math.PI * 2);
  ctx.arc(ox + w * 0.54, eyeY, Math.max(1.4, w * 0.016), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** A stat pip: sword-red attack or heart-green health, big and readable. */
function statPip(ctx, cx, cy, r, value, kind) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = kind === 'atk' ? '#b3231b' : '#1e7a34';
  ctx.fill();
  ctx.lineWidth = Math.max(2, r * 0.14);
  ctx.strokeStyle = '#ffe9a8';
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 ${Math.round(r * 1.25)}px ${FONT_BODY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(value), cx, cy + 1);
  ctx.restore();
}

/** Cost gem in the top-left corner. */
function costGem(ctx, cx, cy, r, cost, affordable) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  const grad = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.2, cx, cy, r);
  grad.addColorStop(0, affordable ? '#bfe9ff' : '#8a929c');
  grad.addColorStop(1, affordable ? '#1463b8' : '#4a5058');
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.lineWidth = Math.max(2, r * 0.14);
  ctx.strokeStyle = '#ffe9a8';
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 ${Math.round(r * 1.3)}px ${FONT_BODY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(cost), cx, cy + 1);
  ctx.restore();
}

/**
 * Draw a full card face. Options:
 *   unit        board unit stats override (atk/hp/shield/burn/exhausted)
 *   dim         unaffordable / inactive greying
 *   selected    gold lift outline
 *   glow        playable highlight
 *   compact     small rival-hand style (no rules text)
 *   t           animation time
 */
export function drawCard(ctx, x, y, w, h, card, opts = {}) {
  const suit = SUITS[card.suit];
  const rarity = RARITIES[card.rarity];
  const unit = opts.unit || null;
  ctx.save();
  if (opts.glow) {
    ctx.shadowColor = '#ffd34d';
    ctx.shadowBlur = 22;
  } else if (opts.selected) {
    ctx.shadowColor = '#ffffff';
    ctx.shadowBlur = 18;
  } else {
    ctx.shadowColor = 'rgba(0,0,0,0.55)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 4;
  }
  // Body + rarity frame.
  roundRect(ctx, x, y, w, h, w * 0.07);
  const body = ctx.createLinearGradient(x, y, x, y + h);
  body.addColorStop(0, suit.dark);
  body.addColorStop(0.5, '#241626');
  body.addColorStop(1, '#160d1a');
  ctx.fillStyle = body;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.lineWidth = Math.max(2.5, w * 0.028);
  ctx.strokeStyle = opts.selected ? '#ffffff' : rarity.frame;
  ctx.stroke();
  roundRect(ctx, x + w * 0.035, y + w * 0.035, w * 0.93, h - w * 0.07, w * 0.055);
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = suit.color;
  ctx.globalAlpha = 0.75;
  ctx.stroke();
  ctx.globalAlpha = 1;

  const pad = w * 0.07;
  // Name bar.
  const nameH = h * 0.115;
  roundRect(ctx, x + pad, y + pad * 0.8, w - pad * 2, nameH, 6);
  ctx.fillStyle = 'rgba(10,6,14,0.82)';
  ctx.fill();
  ctx.fillStyle = '#fff4dc';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const small = w < 140;
  fitFont(ctx, card.name, w - pad * 2 - w * (small ? 0.24 : 0.34), Math.round(w * 0.115));
  ctx.fillText(card.name, x + w / 2 + w * (small ? 0.07 : 0.045), y + pad * 0.8 + nameH / 2 + 1);

  // Art window.
  const artY = y + pad * 0.8 + nameH + h * 0.02;
  const artH = h * (opts.compact ? 0.52 : 0.4);
  ctx.save();
  roundRect(ctx, x + pad, artY, w - pad * 2, artH, 6);
  ctx.clip();
  drawCardArt(ctx, x + pad, artY, w - pad * 2, artH, card, opts.t || 0);
  ctx.restore();
  roundRect(ctx, x + pad, artY, w - pad * 2, artH, 6);
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = 'rgba(255,233,168,0.65)';
  ctx.stroke();

  // Type line: suit icon + type + rarity.
  const typeY = artY + artH + h * 0.045;
  ctx.font = `700 ${Math.round(w * 0.082)}px ${FONT_BODY}`;
  ctx.fillStyle = suit.light;
  ctx.textAlign = 'center';
  const typeLabel = card.type === 'unit' ? 'Unit' : card.type === 'spell' ? 'Spell' : 'Relic';
  ctx.fillText(`${suit.icon} ${suit.name} ${typeLabel} · ${rarity.name}`, x + w / 2, typeY);

  if (!opts.compact) {
    // Rules text box.
    const textY = typeY + h * 0.035;
    const textH = y + h - textY - h * 0.085;
    roundRect(ctx, x + pad, textY, w - pad * 2, textH, 6);
    ctx.fillStyle = 'rgba(255,246,226,0.94)';
    ctx.fill();
    ctx.fillStyle = '#2a1a12';
    const fontSize = Math.max(10, Math.round(w * 0.088));
    ctx.font = `600 ${fontSize}px ${FONT_BODY}`;
    const lines = wrapText(ctx, card.text, w - pad * 2 - 12).slice(0, 4);
    ctx.textBaseline = 'top';
    lines.forEach((line, i) => {
      ctx.fillText(line, x + w / 2, textY + 6 + i * (fontSize * 1.22));
    });
    ctx.textBaseline = 'middle';
  }

  // Cost gem + suit icon.
  costGem(ctx, x + w * 0.13, y + w * 0.13, w * 0.115, card.cost, !opts.dim);
  if (w >= 140) {
    ctx.font = `${Math.round(w * 0.13)}px ${FONT_BODY}`;
    ctx.fillStyle = suit.color;
    ctx.textAlign = 'center';
    ctx.fillText(suit.icon, x + w * 0.885, y + w * 0.14);
  }

  // Attack / health pips for units.
  if (card.type === 'unit') {
    const atk = unit ? unit.atk : card.atk;
    const hp = unit ? Math.max(0, unit.hp) : card.hp;
    const r = w * 0.125;
    statPip(ctx, x + r + 3, y + h - r - 3, r, atk, 'atk');
    statPip(ctx, x + w - r - 3, y + h - r - 3, r, hp, 'hp');
    if (unit && hp < unit.maxHp) {
      ctx.fillStyle = '#ff5a4d';
      ctx.font = `900 ${Math.round(w * 0.09)}px ${FONT_BODY}`;
      ctx.fillText('!', x + w - r - 3, y + h - r * 2 - 8);
    }
  } else {
    // Spell/relic banner glyph at the bottom centre.
    ctx.font = `${Math.round(w * 0.16)}px ${FONT_BODY}`;
    ctx.fillStyle = suit.color;
    ctx.textAlign = 'center';
    ctx.fillText(card.type === 'spell' ? '✦' : '♛', x + w / 2, y + h - h * 0.055);
  }

  // Board-unit status badges: shield bubble, burn flame, exhausted veil.
  if (unit) {
    if (unit.shield > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(x + w - w * 0.14, y + h * 0.3, w * 0.11, 0, Math.PI * 2);
      ctx.fillStyle = '#2e7fd9';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#c4ecff';
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = `900 ${Math.round(w * 0.11)}px ${FONT_BODY}`;
      ctx.textAlign = 'center';
      ctx.fillText(`⛨${unit.shield}`, x + w - w * 0.14, y + h * 0.3 + 1);
      ctx.restore();
    }
    if (unit.burn > 0) {
      ctx.font = `${Math.round(w * 0.15)}px ${FONT_BODY}`;
      ctx.textAlign = 'center';
      ctx.fillText('🔥', x + w * 0.15, y + h * 0.32);
      ctx.fillStyle = '#ffb52e';
      ctx.font = `900 ${Math.round(w * 0.1)}px ${FONT_BODY}`;
      ctx.fillText(String(unit.burn), x + w * 0.15, y + h * 0.32 + 2);
    }
    if (unit.exhausted && opts.veilExhausted) {
      roundRect(ctx, x, y, w, h, w * 0.07);
      ctx.fillStyle = 'rgba(8,6,16,0.42)';
      ctx.fill();
      ctx.fillStyle = '#e8e2f2';
      ctx.font = `700 ${Math.round(w * 0.085)}px ${FONT_BODY}`;
      ctx.textAlign = 'center';
      ctx.fillText('RESTING', x + w / 2, y + h * 0.52);
    }
  }

  if (opts.dim) {
    roundRect(ctx, x, y, w, h, w * 0.07);
    ctx.fillStyle = 'rgba(10,8,18,0.52)';
    ctx.fill();
  }
  ctx.restore();
}

/** Card back (deck piles, title-screen fan backs). */
export function drawCardBack(ctx, x, y, w, h, suitId = 'ember') {
  const suit = SUITS[suitId];
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 3;
  roundRect(ctx, x, y, w, h, w * 0.07);
  const grad = ctx.createLinearGradient(x, y, x + w, y + h);
  grad.addColorStop(0, suit.dark);
  grad.addColorStop(1, '#160d1a');
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#ffb52e';
  ctx.stroke();
  roundRect(ctx, x + w * 0.08, y + w * 0.08, w * 0.84, h - w * 0.16, w * 0.05);
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = suit.color;
  ctx.stroke();
  ctx.fillStyle = suit.color;
  ctx.font = `${Math.round(w * 0.42)}px ${FONT_BODY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(suit.icon, x + w / 2, y + h / 2);
  ctx.font = `700 ${Math.round(w * 0.1)}px ${FONT_DISPLAY}`;
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText('EMBER COURT', x + w / 2, y + h * 0.82);
  ctx.restore();
}

// ---------------------------------------------------------------------
// Hero portraits: bust silhouettes with distinct headgear per rival.
// ---------------------------------------------------------------------

export function drawPortrait(ctx, x, y, w, h, kind, suitId) {
  const suit = SUITS[suitId] || SUITS.ember;
  ctx.save();
  roundRect(ctx, x, y, w, h, 10);
  ctx.clip();
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, suit.dark);
  grad.addColorStop(1, '#140a18');
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w, h);
  // Halo disc behind the head.
  ctx.fillStyle = 'rgba(255,240,200,0.85)';
  ctx.beginPath();
  ctx.arc(x + w / 2, y + h * 0.42, Math.min(w, h) * 0.3, 0, Math.PI * 2);
  ctx.fill();
  const cx = x + w / 2;
  const headY = y + h * 0.44;
  const headR = Math.min(w, h) * 0.2;
  // Shoulders / robe.
  ctx.fillStyle = '#1d1026';
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.42, y + h);
  ctx.quadraticCurveTo(cx - w * 0.4, y + h * 0.68, cx - headR * 0.7, headY + headR * 0.9);
  ctx.lineTo(cx + headR * 0.7, headY + headR * 0.9);
  ctx.quadraticCurveTo(cx + w * 0.4, y + h * 0.68, cx + w * 0.42, y + h);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = suit.color;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx - headR * 0.7, headY + headR * 0.9);
  ctx.lineTo(cx, y + h * 0.92);
  ctx.lineTo(cx + headR * 0.7, headY + headR * 0.9);
  ctx.stroke();
  // Face.
  ctx.fillStyle = '#e8b98d';
  ctx.beginPath();
  ctx.ellipse(cx, headY, headR * 0.82, headR, 0, 0, Math.PI * 2);
  ctx.fill();
  // Eyes + brows + mouth: stern court expressions.
  ctx.fillStyle = '#241118';
  const eyeDX = headR * 0.34;
  const eyeY = headY - headR * 0.05;
  ctx.beginPath();
  ctx.arc(cx - eyeDX, eyeY, headR * 0.09, 0, Math.PI * 2);
  ctx.arc(cx + eyeDX, eyeY, headR * 0.09, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#241118';
  ctx.lineWidth = Math.max(2, headR * 0.09);
  ctx.beginPath();
  ctx.moveTo(cx - eyeDX - headR * 0.16, eyeY - headR * 0.28);
  ctx.lineTo(cx - eyeDX + headR * 0.16, eyeY - headR * 0.18);
  ctx.moveTo(cx + eyeDX + headR * 0.16, eyeY - headR * 0.28);
  ctx.lineTo(cx + eyeDX - headR * 0.16, eyeY - headR * 0.18);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, headY + headR * 0.52, headR * 0.3, Math.PI * 1.15, Math.PI * 1.85);
  ctx.stroke();
  // Headgear per rival.
  ctx.fillStyle = '#180d1c';
  ctx.strokeStyle = '#180d1c';
  if (kind === 'baron') {
    ctx.fillRect(cx - headR * 0.72, headY - headR * 2.05, headR * 1.44, headR * 1.25);
    ctx.fillRect(cx - headR * 1.25, headY - headR * 0.92, headR * 2.5, headR * 0.22);
    ctx.fillStyle = suit.color;
    ctx.fillRect(cx - headR * 0.72, headY - headR * 1.12, headR * 1.44, headR * 0.3);
  } else if (kind === 'lady') {
    ctx.beginPath();
    ctx.ellipse(cx, headY - headR * 0.25, headR * 1.05, headR * 1.3, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(cx - headR * 1.05, headY - headR * 0.3, headR * 0.34, headR * 1.7);
    ctx.fillRect(cx + headR * 0.71, headY - headR * 0.3, headR * 0.34, headR * 1.7);
    ctx.fillStyle = suit.light;
    ctx.beginPath();
    ctx.arc(cx, headY - headR * 1.12, headR * 0.22, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'warden') {
    ctx.lineWidth = headR * 0.16;
    ctx.lineCap = 'round';
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx + s * headR * 0.55, headY - headR * 0.8);
      ctx.quadraticCurveTo(cx + s * headR * 1.3, headY - headR * 1.7, cx + s * headR * 1.15, headY - headR * 2.3);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx + s * headR * 0.95, headY - headR * 1.45);
      ctx.lineTo(cx + s * headR * 1.6, headY - headR * 1.75);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.ellipse(cx, headY - headR * 0.72, headR * 0.88, headR * 0.42, 0, Math.PI, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'astrologer') {
    ctx.beginPath();
    ctx.moveTo(cx - headR * 1.05, headY + headR * 0.4);
    ctx.quadraticCurveTo(cx - headR * 0.9, headY - headR * 1.5, cx + headR * 0.35, headY - headR * 2.15);
    ctx.quadraticCurveTo(cx + headR * 0.95, headY - headR * 1.2, cx + headR * 1.05, headY + headR * 0.4);
    ctx.quadraticCurveTo(cx, headY - headR * 0.55, cx - headR * 1.05, headY + headR * 0.4);
    ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.font = `${Math.round(headR * 0.55)}px ${FONT_BODY}`;
    ctx.textAlign = 'center';
    ctx.fillText('★', cx + headR * 0.3, headY - headR * 1.55);
  } else if (kind === 'king') {
    ctx.fillStyle = '#ffb52e';
    ctx.beginPath();
    const cw = headR * 1.9;
    const cy0 = headY - headR * 0.78;
    ctx.moveTo(cx - cw / 2, cy0);
    ctx.lineTo(cx - cw / 2, cy0 - headR * 0.85);
    ctx.lineTo(cx - cw / 4, cy0 - headR * 0.35);
    ctx.lineTo(cx, cy0 - headR * 1.15);
    ctx.lineTo(cx + cw / 4, cy0 - headR * 0.35);
    ctx.lineTo(cx + cw / 2, cy0 - headR * 0.85);
    ctx.lineTo(cx + cw / 2, cy0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#b3231b';
    ctx.beginPath();
    ctx.arc(cx, cy0 - headR * 0.32, headR * 0.16, 0, Math.PI * 2);
    ctx.fill();
    // Beard.
    ctx.fillStyle = '#3a2418';
    ctx.beginPath();
    ctx.ellipse(cx, headY + headR * 0.78, headR * 0.62, headR * 0.55, 0, 0, Math.PI);
    ctx.fill();
  } else {
    // challenger: hood + scarf
    ctx.beginPath();
    ctx.moveTo(cx - headR * 1.02, headY + headR * 0.55);
    ctx.quadraticCurveTo(cx - headR * 1.05, headY - headR * 1.35, cx, headY - headR * 1.45);
    ctx.quadraticCurveTo(cx + headR * 1.05, headY - headR * 1.35, cx + headR * 1.02, headY + headR * 0.55);
    ctx.quadraticCurveTo(cx, headY - headR * 0.62, cx - headR * 1.02, headY + headR * 0.55);
    ctx.fill();
    ctx.fillStyle = suit.color;
    ctx.fillRect(cx - headR * 0.85, headY + headR * 0.78, headR * 1.7, headR * 0.34);
  }
  ctx.restore();
  roundRect(ctx, x, y, w, h, 10);
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#ffb52e';
  ctx.stroke();
}
