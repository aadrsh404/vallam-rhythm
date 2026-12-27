/**
 * rhythm.js — Audio-clock-synchronized rhythm timing & beat-judgment system.
 *
 * Uses `AudioContext.currentTime` (via `SoundEngine.getClockTime()`) as the
 * single authoritative clock so beat visuals, Chenda drum playback, and player
 * Space/Tap judgments never drift out of sync.
 */

export const TIMING_WINDOWS_MS = {
  perfect: 78, // ±78 ms — crisp yet rewarding for browser keyboards
  good: 155,   // ±155 ms
};

export const STREAK_FOR_BOOST = 10;

export class RhythmEngine {
  constructor(bpm = 96) {
    this.bpm = bpm;
    this.beatDuration = 60 / bpm;

    this.startTime = 0;
    this.pausedElapsed = 0;
    this.active = false;

    // Look-ahead scheduler cursor for Web Audio drum playback
    this.nextScheduledBeat = 0;
    this.lastCompletedBeat = -1;
    this.judgedBeats = new Set();

    // Accuracy & streak stats
    this.perfectCount = 0;
    this.goodCount = 0;
    this.missCount = 0;
    this.perfectStreak = 0;
    this.maxStreak = 0;

    // Transient visual feedback state consumed by renderer
    this.lastJudgment = null; // { kind: 'perfect'|'good'|'miss', hint: 'EARLY'|'LATE'|'', age: 0 }
    this.lastTapFlash = 0;    // 0..1 ring pulse on hit drum
  }

  configure(bpm) {
    this.bpm = bpm;
    this.beatDuration = 60 / bpm;
  }

  start(clockTime) {
    this.startTime = clockTime;
    this.pausedElapsed = 0;
    this.nextScheduledBeat = 0;
    this.lastCompletedBeat = -1;
    this.judgedBeats.clear();
    this.perfectCount = 0;
    this.goodCount = 0;
    this.missCount = 0;
    this.perfectStreak = 0;
    this.maxStreak = 0;
    this.lastJudgment = null;
    this.lastTapFlash = 0;
    this.active = true;
  }

  pause(clockTime) {
    if (!this.active) return;
    this.pausedElapsed = Math.max(0, clockTime - this.startTime);
    this.active = false;
  }

  resume(clockTime) {
    this.startTime = clockTime - this.pausedElapsed;
    this.active = true;
  }

  stop() {
    this.active = false;
  }

  getElapsed(clockTime) {
    if (!this.active) return this.pausedElapsed;
    return Math.max(0, clockTime - this.startTime);
  }

  /**
   * Current continuous beat position (e.g., 4.25 means 25% past beat 4).
   */
  getCurrentBeatFloat(clockTime) {
    return this.getElapsed(clockTime) / this.beatDuration;
  }

  /**
   * Phase within the active beat (0..1), ideal for syncing animated rower oars.
   */
  getBeatPhase(clockTime) {
    const f = this.getCurrentBeatFloat(clockTime);
    return f - Math.floor(f);
  }

  /**
   * Schedules upcoming drum beats slightly ahead using Web Audio's precise clock.
   * Also registers missed beats when a beat passes beyond the Good window unhit.
   */
  update(clockTime, dt, audio, isBoosting, onAutoMiss) {
    if (this.lastJudgment) {
      this.lastJudgment.age += dt;
      if (this.lastJudgment.age > 0.72) {
        this.lastJudgment = null;
      }
    }
    this.lastTapFlash = Math.max(0, this.lastTapFlash - dt * 3.8);

    if (!this.active) return;

    const elapsed = this.getElapsed(clockTime);
    const lookAheadSec = 0.14;

    // Schedule drum percussion ahead of current playback cursor
    while (this.nextScheduledBeat * this.beatDuration <= elapsed + lookAheadSec) {
      const beatSec = this.startTime + this.nextScheduledBeat * this.beatDuration;
      audio.scheduleBeat(this.nextScheduledBeat, Math.max(clockTime, beatSec), this.beatDuration, isBoosting);
      this.nextScheduledBeat++;
    }

    // Detect skipped beats once past the Good window + small grace buffer
    const missThresholdSec = (TIMING_WINDOWS_MS.good + 28) / 1000;
    const overdueBeat = Math.floor((elapsed - missThresholdSec) / this.beatDuration);
    while (this.lastCompletedBeat < overdueBeat) {
      this.lastCompletedBeat++;
      if (this.lastCompletedBeat >= 0 && !this.judgedBeats.has(this.lastCompletedBeat)) {
        this.judgedBeats.add(this.lastCompletedBeat);
        this.registerMiss('');
        if (onAutoMiss) onAutoMiss();
      }
    }
  }

  /**
   * Evaluates a player Spacebar / Tap input against the nearest beat timestamp.
   * Returns `{ kind, deltaMs, triggerBoost, streak }`.
   */
  judgeInput(clockTime) {
    if (!this.active) return null;
    this.lastTapFlash = 1;

    const elapsed = this.getElapsed(clockTime);
    const nearestBeat = Math.max(0, Math.round(elapsed / this.beatDuration));
    const beatTime = nearestBeat * this.beatDuration;
    const deltaMs = (elapsed - beatTime) * 1000;
    const absMs = Math.abs(deltaMs);

    // Prevent double-tapping the same beat to farm streak/speed
    if (this.judgedBeats.has(nearestBeat)) {
      this.registerMiss('DOUBLE');
      return { kind: 'miss', deltaMs, triggerBoost: false, streak: this.perfectStreak };
    }

    if (absMs <= TIMING_WINDOWS_MS.perfect) {
      this.judgedBeats.add(nearestBeat);
      this.perfectCount++;
      this.perfectStreak++;
      this.maxStreak = Math.max(this.maxStreak, this.perfectStreak);
      this.lastJudgment = { kind: 'perfect', hint: '', age: 0 };

      const triggerBoost = this.perfectStreak > 0 && this.perfectStreak % STREAK_FOR_BOOST === 0;
      return { kind: 'perfect', deltaMs, triggerBoost, streak: this.perfectStreak };
    }

    if (absMs <= TIMING_WINDOWS_MS.good) {
      this.judgedBeats.add(nearestBeat);
      this.goodCount++;
      // Good preserves momentum without breaking rhythm entirely, though only Perfect chains count toward the 10-Perfect boost
      this.perfectStreak = 0;
      const hint = deltaMs < 0 ? 'EARLY' : 'LATE';
      this.lastJudgment = { kind: 'good', hint, age: 0 };
      return { kind: 'good', deltaMs, triggerBoost: false, streak: 0 };
    }

    const hint = deltaMs < 0 ? 'EARLY' : 'LATE';
    this.judgedBeats.add(nearestBeat);
    this.registerMiss(hint);
    return { kind: 'miss', deltaMs, triggerBoost: false, streak: 0 };
  }

  registerMiss(hint) {
    this.missCount++;
    this.perfectStreak = 0;
    this.lastJudgment = { kind: 'miss', hint, age: 0 };
  }

  /**
   * Percentage accuracy weighting Perfect = 1.0, Good = 0.65, Miss = 0.0.
   */
  getAccuracyPercent() {
    const total = this.perfectCount + this.goodCount + this.missCount;
    if (total === 0) return 0;
    return Math.round(((this.perfectCount + this.goodCount * 0.65) / total) * 100);
  }

  /**
   * Returns upcoming and just-passed beat offsets (in beats relative to now)
   * for rendering the horizontal beat indicator highway.
   */
  getVisibleBeatMarkers(clockTime, beatsAhead = 3.2, beatsBehind = 0.45) {
    const nowBeat = this.getCurrentBeatFloat(clockTime);
    const first = Math.max(0, Math.floor(nowBeat - beatsBehind));
    const last = Math.ceil(nowBeat + beatsAhead);
    const markers = [];
    for (let b = first; b <= last; b++) {
      markers.push({
        beatIndex: b,
        offsetBeats: b - nowBeat, // 0 = exactly on the hit drum
        isBarStart: b % 4 === 0,
        judged: this.judgedBeats.has(b),
      });
    }
    return markers;
  }
}
