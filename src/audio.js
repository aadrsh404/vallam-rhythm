/**
 * audio.js — Procedural Web Audio API sound & percussion engine for Vallam Rhythm.
 *
 * Generates original Kerala-inspired percussion (Chenda crack, Maddalam bass,
 * Elathalam brass cymbals), oar splashes, rhythmic crowd ambience, feedback chimes,
 * boost horn, obstacle knocks, and finish fanfare with zero copyrighted audio files.
 *
 * Importantly, `getClockTime()` exposes `AudioContext.currentTime` once unlocked so
 * the rhythm engine, visuals, and player inputs stay strictly synchronized.
 */

// Original uplifting pentatonic boat-song accent notes (D major pentatonic)
const VANCHIPATTU_NOTES = [293.66, 329.63, 369.99, 440.0, 493.88, 587.33];

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.sfxGain = null;
    this.crowdGain = null;
    this.crowdNode = null;
    this.noiseBuffer = null;
    this.muted = false;
    this.unlocked = false;
  }

  /**
   * Unlocks / resumes Web Audio on the first user gesture.
   */
  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;

      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.crowdGain = this.ctx.createGain();

      this.masterGain.gain.value = this.muted ? 0 : 0.85;
      this.sfxGain.gain.value = 0.9;
      this.crowdGain.gain.value = 0.0;

      this.sfxGain.connect(this.masterGain);
      this.crowdGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.noiseBuffer = this.createNoiseBuffer(2.0);
      this.startCrowdAmbience();
      this.unlocked = true;
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return true;
  }

  /**
   * Single clock source used by both audio scheduling and input beat judging.
   */
  getClockTime() {
    if (this.ctx && this.ctx.state === 'running') {
      return this.ctx.currentTime;
    }
    return performance.now() / 1000;
  }

  isAudioClockActive() {
    return Boolean(this.ctx && this.ctx.state === 'running');
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.85, this.ctx.currentTime, 0.03);
    }
  }

  isMuted() {
    return this.muted;
  }

  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  createNoiseBuffer(seconds) {
    const sampleRate = this.ctx.sampleRate;
    const length = Math.floor(sampleRate * seconds);
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  /**
   * Continuous soft crowd cheer bed modulated in intensity during racing & boost.
   */
  startCrowdAmbience() {
    if (!this.ctx || !this.noiseBuffer || this.crowdNode) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 820;
    filter.Q.value = 1.1;

    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.frequency.value = 2.6;
    lfoGain.gain.value = 240;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();

    src.connect(filter);
    filter.connect(this.crowdGain);
    src.start();
    this.crowdNode = src;
  }

  setCrowdIntensity(level) {
    if (!this.ctx || !this.crowdGain) return;
    const clamped = Math.max(0, Math.min(1, level));
    this.crowdGain.gain.setTargetAtTime(clamped * 0.16, this.ctx.currentTime, 0.18);
  }

  /**
   * Schedules one crisp beat of Kerala-inspired Chenda + Maddalam + Elathalam percussion
   * at an exact `AudioContext.currentTime` timestamp.
   */
  scheduleBeat(beatIndex, timeSec, beatDuration, isBoosting = false) {
    if (!this.ctx || !this.sfxGain || this.ctx.state !== 'running') return;
    const step = beatIndex % 4;
    const bar = Math.floor(beatIndex / 4);

    // 1. Maddalam / Thoppi deep bass pulse on beats 1 and 3
    if (step === 0 || step === 2) {
      this.triggerBassDrum(timeSec, step === 0 ? 0.56 : 0.38, step === 0 ? 112 : 98);
    }

    // 2. Chenda crisp rhythmic stick hit on every beat (stronger accent on 1 & 4)
    this.triggerChenda(timeSec, step === 0 ? 0.44 : step === 3 ? 0.36 : 0.28, step === 0 ? 1.12 : 1.0);

    // 3. Elathalam brass cymbal shimmer on the off-beat (gives unmistakable rowing groove!)
    const offBeatTime = timeSec + beatDuration * 0.5;
    this.triggerCymbal(offBeatTime, isBoosting ? 0.12 : 0.075);

    // 4. Syncopated Chenda pickup roll leading back into bar downbeat
    if (step === 3) {
      this.triggerChenda(timeSec + beatDuration * 0.75, 0.18, 1.24);
    }

    // 5. Subtle original Vanchipattu melodic pulse on beats 1 & 3 (non-copyrighted motif)
    if (step === 0) {
      const note = VANCHIPATTU_NOTES[(bar * 2) % VANCHIPATTU_NOTES.length];
      this.triggerChantTone(timeSec, note, 0.08, beatDuration * 0.85);
    } else if (step === 2 && isBoosting) {
      const note = VANCHIPATTU_NOTES[(bar * 2 + 3) % VANCHIPATTU_NOTES.length];
      this.triggerChantTone(timeSec, note, 0.09, beatDuration * 0.7);
    }
  }

  triggerCountdownTick(isGo) {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    if (isGo) {
      this.triggerBassDrum(now, 0.65, 130);
      this.triggerChenda(now, 0.5, 1.25);
      this.triggerChantTone(now, 587.33, 0.16, 0.45);
      this.playCrowdCheerBurst(0.65);
    } else {
      this.triggerChenda(now, 0.34, 0.95);
    }
  }

  triggerBassDrum(time, gainLevel, startFreq) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(startFreq, time);
    osc.frequency.exponentialRampToValueAtTime(46, time + 0.19);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(gainLevel, time + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.28);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(time);
    osc.stop(time + 0.3);
  }

  triggerChenda(time, gainLevel, pitchScale = 1.0) {
    // Wooden resonant body tone
    const osc = this.ctx.createOscillator();
    const bodyGain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(275 * pitchScale, time);
    osc.frequency.exponentialRampToValueAtTime(145 * pitchScale, time + 0.075);

    bodyGain.gain.setValueAtTime(0.0001, time);
    bodyGain.gain.linearRampToValueAtTime(gainLevel * 0.65, time + 0.004);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.11);

    osc.connect(bodyGain);
    bodyGain.connect(this.sfxGain);
    osc.start(time);
    osc.stop(time + 0.12);

    // Crisp stick slap transient
    if (this.noiseBuffer) {
      const n = this.ctx.createBufferSource();
      n.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1850 * pitchScale, time);
      filter.Q.value = 1.8;

      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(gainLevel * 0.42, time);
      ng.gain.exponentialRampToValueAtTime(0.0001, time + 0.055);

      n.connect(filter);
      filter.connect(ng);
      ng.connect(this.sfxGain);
      n.start(time);
      n.stop(time + 0.065);
    }
  }

  triggerCymbal(time, gainLevel) {
    if (!this.noiseBuffer) return;
    const n = this.ctx.createBufferSource();
    n.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(5200, time);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gainLevel, time);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.09);

    n.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    n.start(time);
    n.stop(time + 0.1);
  }

  triggerChantTone(time, freq, gainLevel, duration) {
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, time);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(freq * 2.8, time);

    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(gainLevel, time + 0.025);
    g.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    osc.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    osc.start(time);
    osc.stop(time + duration + 0.03);
  }

  /**
   * Player rhythm feedback SFX (synced immediately on key/tap).
   */
  playJudgment(kind, streak) {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    if (kind === 'perfect') {
      const pitch = VANCHIPATTU_NOTES[Math.min(VANCHIPATTU_NOTES.length - 1, Math.floor(streak / 2))];
      this.playOarSplash(now, 0.22);
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(pitch * 2, now);
      g.gain.setValueAtTime(0.14, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.24);
    } else if (kind === 'good') {
      this.playOarSplash(now, 0.14);
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(440, now);
      g.gain.setValueAtTime(0.08, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.15);
    } else {
      // Soft dull miss clunk
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(82, now + 0.14);
      g.gain.setValueAtTime(0.1, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.17);
    }
  }

  playOarSplash(time, level) {
    if (!this.noiseBuffer) return;
    const n = this.ctx.createBufferSource();
    n.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(980, time);
    filter.frequency.exponentialRampToValueAtTime(420, time + 0.16);
    filter.Q.value = 0.8;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(level, time);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.18);

    n.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    n.start(time);
    n.stop(time + 0.2);
  }

  playBoostStart() {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    // Energetic festival conch-like horn swell + cheer
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(293.66, now);
    osc.frequency.exponentialRampToValueAtTime(587.33, now + 0.28);
    filter.type = 'lowpass';
    filter.frequency.value = 1400;
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.24, now + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.72);
    osc.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.75);

    this.playCrowdCheerBurst(0.9);
  }

  playObstacleHit(kind) {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    if (kind === 'log') {
      // Heavy hollow teak knock
      this.triggerBassDrum(now, 0.48, 175);
      this.triggerChenda(now, 0.35, 0.72);
    } else {
      // Cross-wave wash
      this.playOarSplash(now, 0.3);
    }
  }

  playCrowdCheerBurst(strength = 0.7) {
    if (!this.ctx || !this.noiseBuffer || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const n = this.ctx.createBufferSource();
    n.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(960, now);
    filter.frequency.linearRampToValueAtTime(1450, now + 0.35);
    filter.Q.value = 0.9;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.22 * strength, now + 0.14);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 1.15);

    n.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    n.start(now);
    n.stop(now + 1.2);
  }

  playFinishFanfare(won) {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const notes = won ? [293.66, 369.99, 440, 587.33] : [293.66, 329.63, 369.99];
    notes.forEach((f, idx) => {
      this.triggerChantTone(now + idx * 0.12, f, 0.15, 0.55);
      this.triggerChenda(now + idx * 0.12, 0.25, 1 + idx * 0.08);
    });
    this.playCrowdCheerBurst(won ? 1.1 : 0.7);
  }
}
