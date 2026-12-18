// combat.js — damage, healing, shield, burn and edict/relic modifiers.
//
// All numbers that change life totals flow through here so the court
// edict (both sides) and the player's relics (player side only) apply
// in exactly one place. Every function appends to state.events, which
// the renderer turns into floating numbers and particles; the headless
// self-test simply ignores the event list.

export function otherSide(side) {
  return side === 'you' ? 'rival' : 'you';
}

export function edictIs(state, id) {
  return state.court && state.court.edict && state.court.edict.id === id;
}

function hasRelic(state, side, id) {
  return side === 'you' && state.relics.includes(id);
}

export function burnAmount(state, side, base) {
  let amount = base;
  if (edictIs(state, 'burn-plus')) amount += 1;
  if (hasRelic(state, side, 'ember-signet')) amount += 1;
  return amount;
}

export function shieldAmount(state, base) {
  return base + (edictIs(state, 'shield-plus') ? 1 : 0);
}

export function healAmount(state, side, base) {
  let amount = base;
  if (edictIs(state, 'mend-plus')) amount += 1;
  if (hasRelic(state, side, 'thorn-crown')) amount += 2;
  return amount;
}

export function rallyLinks(state, side, chainCount) {
  let links = Math.max(0, chainCount - 1);
  if (links > 0 && edictIs(state, 'rally-plus')) links += 1;
  if (links > 0 && hasRelic(state, side, 'star-chart')) links += 1;
  return links;
}

export function logLine(state, text, tone = 'info') {
  state.log.push({ text, tone });
  if (state.log.length > 40) state.log.splice(0, state.log.length - 40);
}

export function damageHero(state, side, amount, source) {
  const hero = state[side];
  if (amount <= 0 || state.winner) return 0;
  const absorbed = Math.min(hero.shield, amount);
  hero.shield -= absorbed;
  const dealt = amount - absorbed;
  hero.life -= dealt;
  state.events.push({ type: 'hero-damage', side, amount, dealt, absorbed, source });
  if (hero.life <= 0) {
    hero.life = 0;
    state.winner = otherSide(side);
    logLine(state, side === 'rival' ? 'The rival hero falls!' : 'Your hero falls…', 'big');
  }
  return dealt;
}

export function healHero(state, side, base, source) {
  const hero = state[side];
  const amount = healAmount(state, side, base);
  const before = hero.life;
  hero.life = Math.min(hero.maxLife, hero.life + amount);
  const healed = hero.life - before;
  if (healed > 0) state.events.push({ type: 'hero-heal', side, amount: healed, source });
  return healed;
}

export function gainShield(state, side, base, source) {
  const amount = shieldAmount(state, base);
  state[side].shield += amount;
  state.events.push({ type: 'hero-shield', side, amount, source });
  return amount;
}

// Damage a board unit; returns overflow past its health (for Pierce).
export function damageUnit(state, side, lane, amount, source) {
  const unit = state[side].board[lane];
  if (!unit || amount <= 0) return 0;
  const absorbed = Math.min(unit.shield, amount);
  unit.shield -= absorbed;
  const dealt = amount - absorbed;
  unit.hp -= dealt;
  state.events.push({ type: 'unit-damage', side, lane, amount, dealt, absorbed, source });
  if (unit.hp <= 0) {
    const overflow = -unit.hp;
    state[side].board[lane] = null;
    state[side].discard.push(unit.cardId);
    state.events.push({ type: 'unit-death', side, lane, name: unit.name });
    logLine(state, `${unit.name} is destroyed.`, side === 'rival' ? 'good' : 'bad');
    return overflow;
  }
  return 0;
}

export function applyBurn(state, side, lane, base, sourceSide) {
  const unit = state[side].board[lane];
  if (!unit || base <= 0) return;
  unit.burn += burnAmount(state, sourceSide, base);
  state.events.push({ type: 'burn', side, lane, amount: unit.burn });
}

// End-of-turn burn tick for one side's board.
export function tickBurn(state, side) {
  for (let lane = 0; lane < 3; lane++) {
    const unit = state[side].board[lane];
    if (unit && unit.burn > 0) {
      const amount = unit.burn;
      unit.burn = 0;
      logLine(state, `${unit.name} burns for ${amount}.`, 'burn');
      damageUnit(state, side, lane, amount, 'burn');
    }
  }
}

export function boardAttack(state, side) {
  return state[side].board.reduce((sum, u) => sum + (u ? u.atk : 0), 0);
}

export function lanePower(state, side, lane) {
  const unit = state[side].board[lane];
  return unit ? unit.atk : 0;
}
