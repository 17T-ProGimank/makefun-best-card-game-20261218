// rng.js — deterministic seeded random number generation for Ember Court.
// Every shuffle, draft offer and AI tie-break flows through one of these
// generators, so a duel is fully reproducible from its seed. That matters
// for the screenshot staging (?shot=...&seed=1 always renders the same
// frame) and for the balance self-test, which replays thousands of duels.

/**
 * Create a mulberry32 generator. Small, fast, and good enough for card
 * shuffling; the state is a single 32-bit integer.
 * @param {number} seed any integer; coerced to uint32
 * @returns {object} generator with next/int/range/pick/shuffle helpers
 */
export function createRng(seed) {
  let state = (seed >>> 0) || 0x9e3779b9;
  const rng = {
    /** Current raw state, exposed so a duel can be snapshotted. */
    get state() {
      return state;
    },
    /** Next float in [0, 1). */
    next() {
      state = (state + 0x6d2b79f5) >>> 0;
      let t = state;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    /** Integer in [0, bound). */
    int(bound) {
      return Math.floor(rng.next() * bound);
    },
    /** Integer in [low, high] inclusive. */
    range(low, high) {
      return low + rng.int(high - low + 1);
    },
    /** True with probability p. */
    chance(p) {
      return rng.next() < p;
    },
    /** A uniformly chosen element of a non-empty array. */
    pick(list) {
      return list[rng.int(list.length)];
    },
    /** Fisher-Yates shuffle in place; returns the same array. */
    shuffle(list) {
      for (let i = list.length - 1; i > 0; i -= 1) {
        const j = rng.int(i + 1);
        const tmp = list[i];
        list[i] = list[j];
        list[j] = tmp;
      }
      return list;
    },
    /** A shuffled copy, leaving the input untouched. */
    shuffled(list) {
      return rng.shuffle(list.slice());
    },
    /** Sample `count` distinct elements without replacement. */
    sample(list, count) {
      const pool = rng.shuffled(list);
      return pool.slice(0, Math.min(count, pool.length));
    },
    /** Weighted pick: items paired with positive weights. */
    weighted(items, weights) {
      let total = 0;
      for (const w of weights) total += w;
      let roll = rng.next() * total;
      for (let i = 0; i < items.length; i += 1) {
        roll -= weights[i];
        if (roll <= 0) return items[i];
      }
      return items[items.length - 1];
    },
  };
  return rng;
}

/** Hash a string seed ("court-3") into a uint32 for createRng. */
export function hashSeed(text) {
  let h = 2166136261;
  const s = String(text);
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Derive an independent child seed from a parent seed and a label. */
export function deriveSeed(seed, label) {
  return (hashSeed(label) ^ Math.imul(seed >>> 0, 2654435761)) >>> 0;
}

/** Clamp helper shared by the simulation modules. */
export function clamp(value, low, high) {
  return value < low ? low : value > high ? high : value;
}
