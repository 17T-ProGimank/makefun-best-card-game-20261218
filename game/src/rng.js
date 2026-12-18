// rng.js — seeded randomness for Ember Court III.
//
// The whole simulation is deterministic: shuffles, draft offers and
// AI tie-breaks all pull from one mulberry32 stream whose state sits
// inside the duel object, so any seed replays the identical game.
// Math.random is never used for game logic (only for particles).

export function hashSeed(text) {
  // FNV-1a hash, so a seed may be a word, a number, or a mix.
  let h = 0x811c9dc5;
  const s = String(text);
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

export function makeRng(seed) {
  return { state: hashSeed(seed) || 0x9e3779b9 };
}

export function nextFloat(rng) {
  // mulberry32 step: tiny, fast, plenty uniform for card draws.
  rng.state = (rng.state + 0x6d2b79f5) >>> 0;
  let t = rng.state;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function nextInt(rng, bound) {
  return Math.floor(nextFloat(rng) * bound);
}

export function pick(rng, list) {
  return list[nextInt(rng, list.length)];
}

export function shuffle(rng, list) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = nextInt(rng, i + 1);
    const held = out[i];
    out[i] = out[j];
    out[j] = held;
  }
  return out;
}

export function chance(rng, probability) {
  return nextFloat(rng) < probability;
}
