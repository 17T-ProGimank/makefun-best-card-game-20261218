// rng.js — deterministic seeded randomness for Ember Court II.
//
// Every duel is reproducible from its seed: deck shuffles, draft offers
// and AI tie-breaks all draw from one mulberry32 stream whose state
// lives inside the duel object, so a saved seed replays the same game
// on any machine. No Math.random anywhere in the simulation.

export function hashSeed(text) {
  // FNV-1a over the string form, so seeds may be words or numbers.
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
  // mulberry32: small, fast, good enough distribution for card draws.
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
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function chance(rng, probability) {
  return nextFloat(rng) < probability;
}
