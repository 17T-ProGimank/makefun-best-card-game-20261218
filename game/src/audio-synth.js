// audio-synth.js — WebAudio-synthesised sound, zero audio files.
//
// Card plays are soft paper swishes (filtered noise), attacks land
// as low thuds, damage ticks blip higher with the amount, and the
// duel's end gets a little arpeggio either way. The mute preference
// persists in localStorage under the same key as round II.

let ctx = null;
let muted = false;
try { muted = localStorage.getItem('ember-court-2-muted') === '1'; } catch { muted = false; }

export function isMuted() { return muted; }

export function toggleMute() {
  muted = !muted;
  try { localStorage.setItem('ember-court-2-muted', muted ? '1' : '0'); } catch { /* ignore */ }
  return muted;
}

function ensureContext() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.08, slideTo = null, delay = 0) {
  if (muted) return;
  const ac = ensureContext();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noiseBurst(dur, filterFreq, gain = 0.05, delay = 0) {
  if (muted) return;
  const ac = ensureContext();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const buffer = ac.createBuffer(1, Math.max(1, Math.floor(ac.sampleRate * dur)), ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = filterFreq;
  const amp = ac.createGain();
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  select() { tone(660, 0.06, 'triangle', 0.04); },
  play() { noiseBurst(0.14, 1800, 0.06); tone(392, 0.1, 'triangle', 0.05, 523); },
  attack() { noiseBurst(0.1, 500, 0.09); tone(140, 0.16, 'sine', 0.12, 70); },
  damage(amount) { tone(220 + Math.min(amount, 9) * 30, 0.1, 'square', 0.045, 150); },
  heal() { tone(523, 0.14, 'sine', 0.06, 784); },
  shield() { tone(880, 0.12, 'triangle', 0.05, 1175); },
  draw() { noiseBurst(0.08, 2600, 0.035); },
  endTurn() { tone(330, 0.12, 'triangle', 0.06, 262); },
  error() { tone(160, 0.14, 'sawtooth', 0.04, 120); },
  victory() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.28, 'triangle', 0.09, null, i * 0.13)); },
  defeat() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.32, 'triangle', 0.08, null, i * 0.16)); },
};
