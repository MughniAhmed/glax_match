import { GameSettings } from './types';

// Pentatonic cosmic scale frequencies (C5, D5, E5, G5, A5, C6, D6, E6)
const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];

class CosmicAudio {
  private ctx: AudioContext | null = null;
  private ambientGain: GainNode | null = null;
  private ambientStarted = false;
  private settings: GameSettings = {
    musicEnabled: true,
    sfxEnabled: true,
    musicVolume: 0.35,
    sfxVolume: 0.65,
    autoHint: true,
    colorblindSymbols: false,
    reducedMotion: false,
  };

  syncSettings(settings: GameSettings) {
    this.settings = settings;
    if (this.ambientGain && this.ctx) {
      const target = settings.musicEnabled ? settings.musicVolume * 0.08 : 0;
      this.ambientGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.25);
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        this.ctx = new AudioCtx();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => undefined);
    }
    return this.ctx;
  }

  unlockAndStartAmbient() {
    const ctx = this.ensureContext();
    if (!ctx || this.ambientStarted) return;
    this.ambientStarted = true;

    const master = ctx.createGain();
    master.gain.value = this.settings.musicEnabled ? this.settings.musicVolume * 0.08 : 0;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 520;
    master.connect(ctx.destination);
    filter.connect(master);
    this.ambientGain = master;

    // Gentle warm space pad chord (C3, G3, B3, D4)
    const chord = [130.81, 196.0, 246.94, 293.66];
    chord.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.value = freq;
      osc.detune.value = (idx - 1.5) * 4;
      const g = ctx.createGain();
      g.gain.value = idx === 0 ? 0.42 : 0.2;
      osc.connect(g);
      g.connect(filter);
      osc.start();
    });

    // Subtle slow shimmer LFO on filter cutoff
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.type = 'sine';
    lfo.frequency.value = 0.08;
    lfoGain.gain.value = 180;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();
  }

  setPaused(paused: boolean) {
    if (!this.ambientGain || !this.ctx) return;
    const target =
      !paused && this.settings.musicEnabled ? this.settings.musicVolume * 0.08 : 0;
    this.ambientGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.2);
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    endFreq?: number,
    delay = 0,
  ) {
    if (!this.settings.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), start + duration);
    }
    const peak = Math.max(0.001, volume * this.settings.sfxVolume);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(peak, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.04);
  }

  click() {
    this.playTone(620, 0.06, 'sine', 0.14, 480);
  }

  select() {
    this.playTone(540 + (Math.random() - 0.5) * 40, 0.07, 'triangle', 0.16, 720);
  }

  swap() {
    this.playTone(320, 0.11, 'sine', 0.14, 480);
  }

  invalid() {
    this.playTone(190, 0.14, 'sawtooth', 0.11, 130);
    this.playTone(150, 0.15, 'triangle', 0.1, 110, 0.06);
  }

  match(chainIndex: number) {
    const idx = Math.min(PENTATONIC.length - 1, Math.max(0, chainIndex - 1));
    const base = PENTATONIC[idx];
    this.playTone(base, 0.22, 'triangle', 0.22);
    this.playTone(base * 1.25, 0.26, 'sine', 0.16, undefined, 0.04);
    if (chainIndex >= 2) {
      this.playTone(base * 1.5, 0.3, 'sine', 0.14, undefined, 0.08);
    }
  }

  beam() {
    this.playTone(980, 0.24, 'sawtooth', 0.13, 210);
    this.playTone(1480, 0.18, 'sine', 0.14, 420, 0.03);
  }

  nova() {
    this.playTone(160, 0.36, 'triangle', 0.3, 46);
    this.playTone(440, 0.22, 'sine', 0.18, 120, 0.02);
  }

  quantum() {
    [0, 1, 2, 3, 4].forEach((i) => {
      this.playTone(PENTATONIC[i + 2], 0.28, 'sine', 0.15, PENTATONIC[i + 2] * 1.2, i * 0.045);
    });
  }

  iceCrack() {
    this.playTone(1550, 0.08, 'triangle', 0.16, 980);
  }

  crateBreak() {
    this.playTone(210, 0.15, 'square', 0.12, 85);
  }

  undo() {
    this.playTone(520, 0.09, 'sine', 0.14, 340);
  }

  hint() {
    this.playTone(783.99, 0.14, 'sine', 0.13);
    this.playTone(1046.5, 0.2, 'sine', 0.13, undefined, 0.09);
  }

  victory() {
    const fanfare = [523.25, 659.25, 783.99, 1046.5];
    fanfare.forEach((f, i) => {
      this.playTone(f, 0.38, 'triangle', 0.2, undefined, i * 0.09);
      this.playTone(f * 0.5, 0.42, 'sine', 0.14, undefined, i * 0.09);
    });
  }

  defeat() {
    const notes = [392.0, 349.23, 311.13, 261.63];
    notes.forEach((f, i) => {
      this.playTone(f, 0.32, 'sine', 0.16, undefined, i * 0.11);
    });
  }
}

export const audio = new CosmicAudio();
