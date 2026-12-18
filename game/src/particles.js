// particles.js — floating combat numbers, ember motes, screen shake.
//
// Presentation only: the simulation emits events, main.js converts
// them into floaters and bursts here. In screenshot mode time is
// frozen and a few floaters are staged by hand.

export function makeFx() {
  return { floaters: [], bursts: [], motes: [], shake: 0, banner: null };
}

export function addFloater(fx, x, y, text, colour = '#ffffff', size = 30) {
  fx.floaters.push({ x, y, text, colour, size, age: 0, life: 1.15 });
}

export function addBurst(fx, x, y, colour = '#ffb347', count = 16) {
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + Math.random() * 0.4;
    const speed = 40 + Math.random() * 130;
    fx.bursts.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 30,
      colour, age: 0, life: 0.55 + Math.random() * 0.4,
      r: 2 + Math.random() * 3,
    });
  }
}

export function seedMotes(fx, width, height, count = 42) {
  fx.motes = [];
  for (let i = 0; i < count; i++) {
    fx.motes.push({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 1 + Math.random() * 2.4,
      drift: 4 + Math.random() * 10,
      phase: Math.random() * Math.PI * 2,
    });
  }
}

export function updateFx(fx, dt, time) {
  for (const f of fx.floaters) { f.age += dt; f.y -= 42 * dt; }
  fx.floaters = fx.floaters.filter((f) => f.age < f.life);
  for (const p of fx.bursts) {
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 190 * dt;
  }
  fx.bursts = fx.bursts.filter((p) => p.age < p.life);
  fx.shake = Math.max(0, fx.shake - dt * 26);
  if (fx.banner) {
    fx.banner.age += dt;
    if (fx.banner.age > fx.banner.life) fx.banner = null;
  }
  for (const m of fx.motes) {
    m.y -= m.drift * dt;
    m.x += Math.sin(time * 0.7 + m.phase) * 7 * dt;
    if (m.y < -6) { m.y = 726; m.x = Math.random() * 1280; }
  }
}

export function drawFx(ctx, fx) {
  // Ambient ember motes drifting up through the hall.
  ctx.save();
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = '#ffcf8a';
  for (const m of fx.motes) {
    ctx.beginPath();
    ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  for (const p of fx.bursts) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
    ctx.fillStyle = p.colour;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  for (const f of fx.floaters) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - (f.age / f.life) ** 2);
    ctx.font = `900 ${f.size}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(10,4,16,0.9)';
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = f.colour;
    ctx.fillText(f.text, f.x, f.y);
    ctx.restore();
  }
  if (fx.banner) {
    const b = fx.banner;
    const alpha = Math.min(1, b.age * 5, (b.life - b.age) * 3);
    ctx.save();
    ctx.globalAlpha = Math.max(0, alpha);
    ctx.fillStyle = 'rgba(16,6,26,0.78)';
    ctx.fillRect(0, 318, 1280, 84);
    ctx.fillStyle = b.colour || '#ffd98a';
    ctx.font = '900 44px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(b.text, 640, 372);
    ctx.restore();
  }
}
