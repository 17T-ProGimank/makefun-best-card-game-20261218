// input-controls.js — pointer and keyboard mapping, Ember Court III.
//
// The renderer registers hit rectangles each frame (app.hits); this
// module turns pointer/keyboard events into named actions for
// main.js, which owns every state change. Coordinates live in the
// fixed 1280×720 logical space, letterboxed into the window.

export function canvasPoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  const scale = Math.min(rect.width / 1280, rect.height / 720);
  const offsetX = (rect.width - 1280 * scale) / 2;
  const offsetY = (rect.height - 720 * scale) / 2;
  return {
    x: (event.clientX - rect.left - offsetX) / scale,
    y: (event.clientY - rect.top - offsetY) / scale,
  };
}

export function hitAt(hits, x, y) {
  // Later registrations draw on top, so search back to front.
  for (let i = hits.length - 1; i >= 0; i--) {
    const hit = hits[i];
    if (x >= hit.x && x <= hit.x + hit.w && y >= hit.y && y <= hit.y + hit.h) return hit;
  }
  return null;
}

export function attachInput(canvas, app, dispatch) {
  canvas.addEventListener('pointermove', (event) => {
    const point = canvasPoint(canvas, event);
    app.pointer = point;
    const hit = hitAt(app.hits, point.x, point.y);
    app.hoverHit = hit;
    canvas.style.cursor = hit ? 'pointer' : 'default';
    dispatch({ type: 'hover', hit });
  });
  canvas.addEventListener('pointerdown', (event) => {
    const point = canvasPoint(canvas, event);
    const hit = hitAt(app.hits, point.x, point.y);
    if (hit) dispatch({ type: 'click', hit });
  });
  window.addEventListener('keydown', (event) => {
    const key = event.key;
    if (key === ' ' || key.startsWith('Arrow')) event.preventDefault();
    dispatch({ type: 'key', key });
  });
}

// Translate a key press into a game action (null when unbound).
// 1–8 select a hand card, Q/W/E play into a lane, A attacks with all,
// Space/Enter confirms or ends the turn, N opens the Endless Court.
export function keyAction(key) {
  if (/^[1-8]$/.test(key)) return { action: 'select-index', index: Number(key) - 1 };
  switch (key.toLowerCase()) {
    case 'q': return { action: 'play-lane', lane: 0 };
    case 'w': return { action: 'play-lane', lane: 1 };
    case 'e': return { action: 'play-lane', lane: 2 };
    case 'a': return { action: 'attack-all' };
    case 'n': return { action: 'endless' };
    case ' ': case 'enter': return { action: 'confirm-or-end' };
    case 'arrowleft': return { action: 'move-selection', delta: -1 };
    case 'arrowright': return { action: 'move-selection', delta: 1 };
    case 'm': return { action: 'toggle-sound' };
    case 'h': return { action: 'howto' };
    case 'escape': return { action: 'cancel' };
    default: return null;
  }
}
