// LOOP//ZERO — synthesized sound effects. No audio files: every sound is a small
// WebAudio oscillator envelope, created lazily on the first user gesture so the
// game stays silent (and error-free) until the player interacts.

export class SoundBank {
  constructor() {
    this.context = null;
    this.muted = false;
    this.lastMoveBlip = 0;
  }

  /** Create the AudioContext on a user gesture; safe to call repeatedly. */
  unlock() {
    if (this.context) {
      if (this.context.state === 'suspended') this.context.resume();
      return;
    }
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return;
      this.context = new Ctor();
    } catch {
      this.context = null;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  /** One oscillator blip: frequency slide, gain envelope, short life. */
  blip({ from = 440, to = 440, seconds = 0.08, type = 'square', gain = 0.05, delay = 0 }) {
    if (this.muted || !this.context) return;
    try {
      const ctx = this.context;
      const t0 = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const amp = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(from, t0);
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t0 + seconds);
      amp.gain.setValueAtTime(gain, t0);
      amp.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
      osc.connect(amp).connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + seconds + 0.02);
    } catch {
      // Audio must never break the game.
    }
  }

  moveBlip() {
    const now = performance.now();
    if (now - this.lastMoveBlip < 120) return;
    this.lastMoveBlip = now;
    this.blip({ from: 220, to: 260, seconds: 0.05, type: 'triangle', gain: 0.02 });
  }

  switchFlip() {
    this.blip({ from: 520, to: 780, seconds: 0.09, type: 'square', gain: 0.05 });
  }

  doorOpen() {
    this.blip({ from: 180, to: 520, seconds: 0.18, type: 'sawtooth', gain: 0.04 });
  }

  keyPickup() {
    this.blip({ from: 880, to: 1320, seconds: 0.1, type: 'triangle', gain: 0.05 });
    this.blip({ from: 1320, to: 1760, seconds: 0.1, type: 'triangle', gain: 0.04, delay: 0.08 });
  }

  /** The signature loop-reset sweep: time folds back on itself. */
  loopReset() {
    this.blip({ from: 900, to: 120, seconds: 0.35, type: 'sine', gain: 0.07 });
    this.blip({ from: 180, to: 900, seconds: 0.3, type: 'sine', gain: 0.05, delay: 0.3 });
  }

  ghostSpawn() {
    this.blip({ from: 660, to: 990, seconds: 0.15, type: 'sine', gain: 0.045 });
  }

  death() {
    this.blip({ from: 320, to: 60, seconds: 0.3, type: 'sawtooth', gain: 0.07 });
  }

  paradoxWarning() {
    this.blip({ from: 440, to: 415, seconds: 0.12, type: 'square', gain: 0.05 });
  }

  collapse() {
    this.blip({ from: 220, to: 40, seconds: 0.6, type: 'sawtooth', gain: 0.08 });
    this.blip({ from: 440, to: 55, seconds: 0.6, type: 'square', gain: 0.05, delay: 0.1 });
  }

  levelComplete() {
    const notes = [523, 659, 784, 1047];
    notes.forEach((freq, i) => {
      this.blip({ from: freq, to: freq, seconds: 0.14, type: 'triangle', gain: 0.06, delay: i * 0.09 });
    });
  }

  gameOver() {
    const notes = [392, 330, 262, 196];
    notes.forEach((freq, i) => {
      this.blip({ from: freq, to: freq * 0.94, seconds: 0.2, type: 'triangle', gain: 0.06, delay: i * 0.14 });
    });
  }
}
