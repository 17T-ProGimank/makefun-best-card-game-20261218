// combat.js — every number that moves a life total, in one place.
//
// Court edicts bind both sides; relics favour the player only. Both
// are applied here so duel-state.js never does modifier arithmetic of
// its own. Each change also appends to state.events, which the
// renderer turns into floating numbers and bursts; the headless
// self-test just ignores the list.

export function otherSide(side) {
  return side === 'you' ? 'rival' : 'you';
}

export function edictIs(state, id) {
  return Boolean(state.court && state.court.edict && state.court.edict.id === id);
}

function hasRelic(state, side, id) {
  return side === 'you' && state.relics.includes(id);
}

// ---- modifier amounts ------------------------------------------------

export function burnAmount(state, side, base) {
  let amount = base;
  if (edictIs(state, 'burn-plus')) amount += 1;
  if (hasRelic(state, side, 'ember-signet')) amount += 1;
  return amount;
}

// Shield gains: the Tide Edict lifts both sides, the Lantern Ward
// relic lifts only the player's. `side` is who RECEIVES the shield.
export function shieldAmount(state, side, base) {
  let amount = base;
  if (edictIs(state, 'shield-plus')) amount += 1;
  if (hasRelic(state, side, 'lantern-ward')) amount += 2;
  return amount;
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

// ---- log -------------------------------------------------------------

export function logLine(state, text, tone = 'info') {
  state.log.push({ text, tone });
  if (state.log.length > 40) state.log.splice(0, state.log.length - 40);
}

// ---- heroes ----------------------------------------------------------

export function damageHero(state, side, amount, source) {
  const hero = state[side];
  if (amount <= 0 || state.winner) return 0;
  const absorbed = Math.min(hero.shield, amount);
  hero.shield -= absorbed;
  const dealt = amount - absorbed;
  hero.life -= dealt;
  state.events.push({ type: 'hero-damage', side, amount, dealt, absorbed, source });
  if (hero.life <= 0) {
    // Phoenix Feather: once per duel, lethal damage leaves the
    // player standing at 1 life instead of ending the game.
    if (hasRelic(state, side, 'phoenix-feather') && !state.phoenixUsed) {
      state.phoenixUsed = true;
      hero.life = 1;
      state.events.push({ type: 'phoenix', side, source });
      logLine(state, 'Phoenix Feather! You survive at 1 life.', 'big');
    } else {
      hero.life = 0;
      state.winner = otherSide(side);
      logLine(state, side === 'rival' ? 'The rival hero falls!' : 'Your hero falls…', 'big');
    }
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
  const amount = shieldAmount(state, side, base);
  state[side].shield += amount;
  state.events.push({ type: 'hero-shield', side, amount, source });
  return amount;
}

// ---- units -----------------------------------------------------------

// Damage a board unit; returns the overflow past its health, which is
// what Pierce spills onto the hero behind it.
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

// End-of-turn burn tick across one side's board.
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
