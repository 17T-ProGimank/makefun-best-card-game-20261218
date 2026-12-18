// audio-synth.js — WebAudio-synthesised sound: no audio files, every
// effect is oscillators and filtered noise shaped by envelopes. The
// context is created lazily on the first user gesture (browser policy)
// and a mute toggle persists in localStorage.

const MUTE_KEY = 'ember-court-muted';

export class AudioSynth {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    try {
      this.muted = globalThis.localStorage?.getItem(MUTE_KEY) === '1';
    } catch {
      this.muted = false;
    }
  }

  /** Create/resume the context. Call from a click/key handler. */
  unlock() {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.5;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }

  toggleMute() {
    this.muted = !this.muted;
    try {
      globalThis.localStorage?.setItem(MUTE_KEY, this.muted ? '1' : '0');
    } catch {
      // storage unavailable; mute still applies this session
    }
    if (this.master && this.ctx) {
      this.master.gain.setValueAtTime(this.muted ? 0 : 0.5, this.ctx.currentTime);
    }
    return this.muted;
  }

  /** One oscillator note with an exponential decay envelope. */
  tone(freq, { type = 'sine', dur = 0.18, vol = 0.3, delay = 0, slide = 0 } = {}) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  /** Filtered noise burst (hits, card whooshes, fire). */
  noise({ dur = 0.2, vol = 0.25, delay = 0, freq = 900, q = 0.8 } = {}) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const length = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    filter.Q.value = q;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(gain).connect(this.master);
    src.start(t0);
  }

  /** A small arpeggio from scale degrees (semitone offsets). */
  arpeggio(base, steps, { type = 'triangle', step = 0.09, vol = 0.26 } = {}) {
    steps.forEach((semi, i) => {
      this.tone(base * Math.pow(2, semi / 12), { type, dur: 0.32, vol, delay: i * step });
    });
  }

  // ---- Named effects the game calls -----------------------------------
  click() { this.tone(660, { type: 'triangle', dur: 0.07, vol: 0.16 }); }
  select() { this.tone(520, { type: 'triangle', dur: 0.09, vol: 0.18 }); this.tone(780, { type: 'triangle', dur: 0.1, vol: 0.14, delay: 0.05 }); }
  playCard(chain = 1) {
    this.noise({ dur: 0.14, vol: 0.18, freq: 1600 });
    this.tone(392 * Math.pow(2, Math.min(chain - 1, 6) / 12), { type: 'triangle', dur: 0.16, vol: 0.22, delay: 0.03 });
  }
  attack() { this.noise({ dur: 0.16, vol: 0.3, freq: 500 }); this.tone(140, { type: 'sawtooth', dur: 0.16, vol: 0.2, slide: -70 }); }
  hit(big = false) {
    this.noise({ dur: big ? 0.34 : 0.18, vol: big ? 0.42 : 0.26, freq: big ? 300 : 700 });
    this.tone(big ? 90 : 160, { type: 'sine', dur: big ? 0.4 : 0.2, vol: 0.34, slide: -50 });
  }
  heal() { this.arpeggio(523, [0, 4, 7], { step: 0.07, vol: 0.18 }); }
  shield() { this.tone(880, { type: 'sine', dur: 0.24, vol: 0.16 }); this.tone(1320, { type: 'sine', dur: 0.2, vol: 0.1, delay: 0.06 }); }
  draw() { this.noise({ dur: 0.1, vol: 0.12, freq: 2200 }); }
  death() { this.tone(220, { type: 'sawtooth', dur: 0.34, vol: 0.16, slide: -150 }); this.noise({ dur: 0.26, vol: 0.18, freq: 380 }); }
  turn() { this.tone(440, { type: 'triangle', dur: 0.12, vol: 0.16 }); this.tone(587, { type: 'triangle', dur: 0.14, vol: 0.16, delay: 0.09 }); }
  draft() { this.arpeggio(440, [0, 4, 7, 12], { step: 0.08, vol: 0.2 }); }
  win() { this.arpeggio(392, [0, 4, 7, 12, 16, 19, 24], { step: 0.13, vol: 0.26 }); }
  lose() { this.arpeggio(330, [0, -3, -7, -12], { type: 'sine', step: 0.2, vol: 0.24 }); }
  error() { this.tone(180, { type: 'square', dur: 0.12, vol: 0.1 }); }
}
