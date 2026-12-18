// input-controls.js — mouse and keyboard for Ember Court. The canvas is
// a fixed 1280x720 logical stage letterboxed into the window; this module
// converts pointer coordinates into stage space, hit-tests against the
// regions the renderer registered this frame (app.hit, topmost last),
// and forwards semantic actions to app.handleAction / app.handleKey.

import { VIEW_H, VIEW_W } from './hud-panels.js';

/** Letterbox transform: scale + offsets to fit the stage in the window. */
export function stageTransform(canvas) {
  const scale = Math.min(canvas.clientWidth / VIEW_W, canvas.clientHeight / VIEW_H);
  return {
    scale,
    offsetX: (canvas.clientWidth - VIEW_W * scale) / 2,
    offsetY: (canvas.clientHeight - VIEW_H * scale) / 2,
  };
}

/** Convert a pointer event to stage coordinates. */
export function toStage(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  const { scale, offsetX, offsetY } = stageTransform(canvas);
  return {
    x: (event.clientX - rect.left - offsetX) / scale,
    y: (event.clientY - rect.top - offsetY) / scale,
  };
}

/** Topmost hit region containing a stage point, or null. */
export function hitTest(app, x, y) {
  for (let i = app.hit.length - 1; i >= 0; i -= 1) {
    const region = app.hit[i];
    if (x >= region.x && x <= region.x + region.w
      && y >= region.y && y <= region.y + region.h) {
      return region;
    }
  }
  return null;
}

/**
 * Wire pointer + keyboard listeners. The app supplies:
 *   app.mouse {x,y}        — updated on move (hover rendering)
 *   app.onHover(region)    — hover changed (inspect panel, cursor)
 *   app.handleAction(region) — click on a region
 *   app.handleKey(key)     — normalised key name
 *   app.unlockAudio()      — first-gesture audio unlock
 */
export function attachInput(canvas, app) {
  let lastHoverKey = '';
  canvas.addEventListener('pointermove', (event) => {
    const point = toStage(canvas, event);
    app.mouse.x = point.x;
    app.mouse.y = point.y;
    const region = hitTest(app, point.x, point.y);
    const key = region
      ? `${region.action}:${region.index ?? ''}:${region.lane ?? ''}:${region.side ?? ''}:${region.cardId ?? ''}:${region.relicId ?? ''}`
      : '';
    if (key !== lastHoverKey) {
      lastHoverKey = key;
      app.onHover(region);
    }
    canvas.style.cursor = region ? 'pointer' : 'default';
  });
  canvas.addEventListener('pointerdown', (event) => {
    app.unlockAudio();
    const point = toStage(canvas, event);
    app.mouse.x = point.x;
    app.mouse.y = point.y;
    const region = hitTest(app, point.x, point.y);
    if (region) app.handleAction(region);
    else app.handleAction({ action: 'empty' });
  });
  canvas.addEventListener('pointerleave', () => {
    app.mouse.x = -100;
    app.mouse.y = -100;
    lastHoverKey = '';
    app.onHover(null);
  });
  window.addEventListener('keydown', (event) => {
    const key = normaliseKey(event);
    if (!key) return;
    // Keep Space/arrows from scrolling the page behind the canvas.
    if (['space', 'up', 'down', 'left', 'right'].includes(key)) event.preventDefault();
    app.unlockAudio();
    app.handleKey(key);
  });
}

/** Map KeyboardEvent to the game's key vocabulary. */
export function normaliseKey(event) {
  const raw = event.key;
  if (raw === ' ') return 'space';
  if (raw === 'Enter') return 'enter';
  if (raw === 'Escape') return 'escape';
  if (raw === 'ArrowUp') return 'up';
  if (raw === 'ArrowDown') return 'down';
  if (raw === 'ArrowLeft') return 'left';
  if (raw === 'ArrowRight') return 'right';
  if (/^[0-9]$/.test(raw)) return raw;
  if (/^[a-zA-Z]$/.test(raw)) return raw.toLowerCase();
  return null;
}

/** Human-readable control summary (help screen + README parity). */
export const CONTROLS = [
  ['Mouse', 'Click a card, then a lane. Click a ready unit to attack.'],
  ['1–8', 'Select a card from your hand'],
  ['Q / W / E', 'Play the selected card into the West / Court / East lane'],
  ['A', 'Attack with every ready unit'],
  ['Space / Enter', 'End turn (Enter also casts a selected spell)'],
  ['← / →', 'Move hand selection'],
  ['M', 'Toggle sound'],
  ['H', 'How to play'],
  ['Esc', 'Cancel selection / back'],
];
