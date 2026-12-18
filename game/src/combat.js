// combat.js — damage, healing, shields and lane combat resolution.
// Pure simulation: functions mutate the duel state and append events to
// duel.events, which the renderer turns into floating numbers, particles
// and screen shake. The self-test runs this headlessly with no renderer.

import { CARD_BY_ID } from './card-data.js';
import { clamp } from './rng.js';

export const LANES = 3;
export const LANE_NAMES = ['West Lane', 'Court Lane', 'East Lane'];

/** The opposing side key. */
export function foeOf(sideKey) {
  return sideKey === 'player' ? 'rival' : 'player';
}

/** Push a visual/log event. kind: damage|heal|shield|death|play|banner. */
export function emit(duel, kind, data = {}) {
  duel.events.push({ kind, ...data });
}

/** Append a line to the combat log (kept to the last 40 lines). */
export function logLine(duel, text, tone = 'info') {
  duel.log.push({ text, tone, turn: duel.turn });
  if (duel.log.length > 40) duel.log.splice(0, duel.log.length - 40);
}

/**
 * Deal damage to a hero, shield first. Returns damage that reached life.
 * Records stats when the source is the player.
 */
export function damageHero(duel, sideKey, amount, source = '') {
  const side = duel[sideKey];
  if (amount <= 0 || duel.winner) return 0;
  const absorbed = Math.min(side.shield, amount);
  side.shield -= absorbed;
  const through = amount - absorbed;
  side.life -= through;
  if (source === 'player') duel.stats.damageDealt += through;
  if (sideKey === 'player') duel.stats.damageTaken += through;
  emit(duel, 'damage', { side: sideKey, lane: -1, amount, absorbed });
  if (through >= 6) emit(duel, 'shake', { strength: Math.min(10, through) });
  checkWinner(duel);
  return through;
}

/** Heal a hero, capped at max life. Returns the amount actually healed. */
export function healHero(duel, sideKey, amount) {
  const side = duel[sideKey];
  const healed = Math.min(amount, side.maxLife - side.life);
  if (healed <= 0) return 0;
  side.life += healed;
  emit(duel, 'heal', { side: sideKey, lane: -1, amount: healed });
  return healed;
}

/** Add shield to a hero (cap 12 so turtle decks still end). */
export function shieldHero(duel, sideKey, amount) {
  const side = duel[sideKey];
  side.shield = Math.min(12, side.shield + amount);
  emit(duel, 'shield', { side: sideKey, lane: -1, amount });
}

/**
 * Deal damage to a board unit, shield first. Kills are cleaned up by
 * sweepDead so simultaneous damage (Wildfire etc.) resolves fairly.
 * Returns excess damage beyond lethal (for Pierce).
 */
export function damageUnit(duel, sideKey, lane, amount, source = '') {
  const unit = duel[sideKey].board[lane];
  if (!unit || amount <= 0) return amount;
  const absorbed = Math.min(unit.shield, amount);
  unit.shield -= absorbed;
  const through = amount - absorbed;
  const excess = Math.max(0, through - unit.hp);
  unit.hp -= through;
  if (source === 'player') duel.stats.damageDealt += Math.min(through, unit.maxHp);
  emit(duel, 'damage', { side: sideKey, lane, amount, absorbed });
  return excess;
}

/** Heal a board unit up to its max health. */
export function healUnit(duel, sideKey, lane, amount) {
  const unit = duel[sideKey].board[lane];
  if (!unit) return 0;
  const healed = Math.min(amount, unit.maxHp - unit.hp);
  if (healed <= 0) return 0;
  unit.hp += healed;
  emit(duel, 'heal', { side: sideKey, lane, amount: healed });
  return healed;
}

/** Remove dead units from both boards, logging each fall. */
export function sweepDead(duel) {
  for (const sideKey of ['player', 'rival']) {
    const side = duel[sideKey];
    for (let lane = 0; lane < LANES; lane += 1) {
      const unit = side.board[lane];
      if (unit && unit.hp <= 0) {
        const card = CARD_BY_ID[unit.id];
        side.board[lane] = null;
        side.discard.push({ uid: unit.uid, id: unit.id });
        logLine(duel, `${card.name} falls in the ${LANE_NAMES[lane]}.`, 'death');
        emit(duel, 'death', { side: sideKey, lane, cardId: unit.id });
        if (sideKey === 'rival') duel.stats.unitsSlain += 1;
      }
    }
  }
}

/** Set duel.winner when a hero reaches 0 life (or both: active side loses). */
export function checkWinner(duel) {
  if (duel.winner) return duel.winner;
  const playerDead = duel.player.life <= 0;
  const rivalDead = duel.rival.life <= 0;
  if (playerDead && rivalDead) duel.winner = foeOf(duel.active);
  else if (rivalDead) duel.winner = 'player';
  else if (playerDead) duel.winner = 'rival';
  if (duel.winner) {
    duel.phase = 'over';
    emit(duel, 'banner', { text: duel.winner === 'player' ? 'VICTORY' : 'DEFEAT' });
  }
  return duel.winner;
}

/**
 * Can the unit in `lane` attack right now? Units may attack the turn
 * they arrive; attacking exhausts them until their next turn.
 */
export function canAttack(duel, sideKey, lane) {
  const unit = duel[sideKey].board[lane];
  return Boolean(unit) && !unit.exhausted && duel.active === sideKey && !duel.winner;
}

/**
 * Resolve one lane attack: the attacker strikes the opposing unit in
 * its lane, or the hero if the lane is empty. Guard forces the unit
 * target (it already is the lane target), the defender strikes back,
 * Pierce carries excess to the hero, Burn brands the survivor.
 */
export function resolveAttack(duel, sideKey, lane) {
  const foeKey = foeOf(sideKey);
  const attacker = duel[sideKey].board[lane];
  if (!attacker || !canAttack(duel, sideKey, lane)) return false;
  const card = CARD_BY_ID[attacker.id];
  const defender = duel[foeKey].board[lane];
  attacker.exhausted = true;
  duel.stats.attacks += sideKey === 'player' ? 1 : 0;
  emit(duel, 'attack', { side: sideKey, lane, cardId: attacker.id });

  if (!defender) {
    logLine(duel, `${card.name} strikes ${duel[foeKey].name} for ${attacker.atk}.`, 'hit');
    damageHero(duel, foeKey, attacker.atk, sideKey);
  } else {
    const defCard = CARD_BY_ID[defender.id];
    logLine(duel, `${card.name} (${attacker.atk}) clashes with ${defCard.name} (${defender.atk}).`, 'hit');
    const excess = damageUnit(duel, foeKey, lane, attacker.atk, sideKey);
    // Defender strikes back even if it dies — simultaneous combat.
    damageUnit(duel, sideKey, lane, defender.atk, foeKey);
    if (card.keywords.includes('pierce') && excess > 0) {
      logLine(duel, `Pierce! ${excess} carries through to ${duel[foeKey].name}.`, 'hit');
      damageHero(duel, foeKey, excess, sideKey);
    }
    if (card.keywords.includes('burn') && defender.hp > 0) {
      defender.burn = Math.max(defender.burn, card.id === 'pyre-dragon' ? 2 : 1);
      logLine(duel, `${defCard.name} is burning (${defender.burn}).`, 'burn');
    }
    if (defCard.keywords.includes('burn') && attacker.hp > 0) {
      attacker.burn = Math.max(attacker.burn, 1);
    }
  }
  sweepDead(duel);
  checkWinner(duel);
  return true;
}

/** Apply Burn at the start of a side's turn to its units. */
export function applyBurn(duel, sideKey) {
  const side = duel[sideKey];
  for (let lane = 0; lane < LANES; lane += 1) {
    const unit = side.board[lane];
    if (unit && unit.burn > 0) {
      logLine(duel, `${CARD_BY_ID[unit.id].name} burns for ${unit.burn}.`, 'burn');
      damageUnit(duel, sideKey, lane, unit.burn, foeOf(sideKey));
    }
  }
  sweepDead(duel);
}

/** Total attack a side has on board (AI evaluation + HUD threat meter). */
export function boardAttack(side) {
  return side.board.reduce((sum, u) => sum + (u ? u.atk : 0), 0);
}

/** Total health a side has on board. */
export function boardHealth(side) {
  return side.board.reduce((sum, u) => sum + (u ? Math.max(0, u.hp) + u.shield : 0), 0);
}

/** Lethal check: unblocked attack power versus hero life + shield. */
export function hasLethal(duel, sideKey) {
  const foeKey = foeOf(sideKey);
  let reach = 0;
  for (let lane = 0; lane < LANES; lane += 1) {
    const unit = duel[sideKey].board[lane];
    if (unit && !unit.exhausted && !duel[foeKey].board[lane]) reach += unit.atk;
  }
  return reach >= duel[foeKey].life + duel[foeKey].shield;
}

/** Clamp a life total for display. */
export function displayLife(side) {
  return clamp(side.life, 0, side.maxLife);
}
