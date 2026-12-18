// particles.js — candle embers, hit sparks, floating damage numbers and
// screen shake. Purely cosmetic: driven by duel events, never feeds back
// into the simulation. A fixed-step update keeps staged screenshots
// deterministic when the shot stager pre-rolls the system.

import { createRng } from './rng.js';

export class ParticleField {
  constructor(seed = 7) {
    this.rng = createRng(seed);
    this.particles = [];
    this.floats = []; // floating text: damage, heal, banners-in-miniature
    this.shake = 0;
    this.time = 0;
  }

  /** Ambient candle embers drifting up across the table. */
  spawnEmbers(width, height, count = 2) {
    for (let i = 0; i < count; i += 1) {
      if (this.particles.length > 420) return;
      this.particles.push({
        x: this.rng.next() * width,
        y: height + 6,
        vx: (this.rng.next() - 0.5) * 14,
        vy: -(18 + this.rng.next() * 34),
        life: 0,
        maxLife: 4 + this.rng.next() * 5,
        size: 1 + this.rng.next() * 2.4,
        color: this.rng.pick(['#ffb52e', '#ff7a3c', '#ffd9b0', '#c792ff']),
        kind: 'ember',
      });
    }
  }

  /** A burst of sparks at a point (card played, unit hit, death). */
  burst(x, y, color, count = 16, speed = 150) {
    for (let i = 0; i < count; i += 1) {
      const angle = this.rng.next() * Math.PI * 2;
      const v = speed * (0.3 + this.rng.next() * 0.9);
      this.particles.push({
        x, y,
        vx: Math.cos(angle) * v,
        vy: Math.sin(angle) * v - 40,
        life: 0,
        maxLife: 0.45 + this.rng.next() * 0.6,
        size: 1.6 + this.rng.next() * 3,
        color,
        kind: 'spark',
      });
    }
  }

  /** A ring shockwave (big spells, lethal blows). */
  ring(x, y, color) {
    this.particles.push({
      x, y, vx: 0, vy: 0, life: 0, maxLife: 0.55,
      size: 8, color, kind: 'ring',
    });
  }

  /** Floating combat text that rises and fades. */
  floatText(x, y, text, color = '#ffffff', size = 30) {
    this.floats.push({
      x, y, text, color, size, life: 0, maxLife: 1.25,
      vx: (this.rng.next() - 0.5) * 22,
    });
  }

  /** Add screen shake energy (decays in update). */
  addShake(strength) {
    this.shake = Math.min(14, this.shake + strength);
  }

  /** Current shake offset for the renderer to translate by. */
  shakeOffset() {
    if (this.shake < 0.2) return { x: 0, y: 0 };
    return {
      x: (this.rng.next() - 0.5) * 2 * this.shake,
      y: (this.rng.next() - 0.5) * 2 * this.shake,
    };
  }

  update(dt) {
    this.time += dt;
    this.shake = Math.max(0, this.shake - dt * 26);
    for (const p of this.particles) {
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === 'spark') p.vy += 260 * dt;
      if (p.kind === 'ember') p.x += Math.sin(this.time * 1.7 + p.y * 0.02) * 9 * dt;
    }
    this.particles = this.particles.filter((p) => p.life < p.maxLife);
    for (const f of this.floats) {
      f.life += dt;
      f.x += f.vx * dt;
      f.y -= 46 * dt;
    }
    this.floats = this.floats.filter((f) => f.life < f.maxLife);
  }

  draw(ctx) {
    for (const p of this.particles) {
      const t = p.life / p.maxLife;
      const alpha = p.kind === 'ember' ? 0.55 * (1 - t) : 1 - t;
      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      if (p.kind === 'ring') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 4 * (1 - t) + 1;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size + t * 120, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = p.kind === 'ember' ? 8 : 5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (p.kind === 'spark' ? 1 - t * 0.6 : 1), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    for (const f of this.floats) {
      const t = f.life / f.maxLife;
      const pop = t < 0.16 ? 0.6 + (t / 0.16) * 0.55 : 1.15 - (t - 0.16) * 0.18;
      ctx.save();
      ctx.globalAlpha = t > 0.72 ? 1 - (t - 0.72) / 0.28 : 1;
      ctx.font = `900 ${Math.round(f.size * pop)}px Georgia, 'Times New Roman', serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 6;
      ctx.strokeStyle = 'rgba(12,6,4,0.88)';
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
      ctx.restore();
    }
  }

  clear() {
    this.particles = [];
    this.floats = [];
    this.shake = 0;
  }
}
