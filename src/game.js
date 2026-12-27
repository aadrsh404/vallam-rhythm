/**
 * game.js — Core state machine & simulation coordinator for Vallam Rhythm.
 *
 * Milestone 1 delivers Race 1 ("Aranmula Morning", 96 BPM) fully playable end-to-end
 * with rhythm-based speed, Sync meter, 10-Perfect boost, steering, logs/waves, 2 AI rivals,
 * Web Audio drum beat + crowd cheers, countdown, pause, restart, mute, and Pookalam results.
 *
 * Races 2 & 3 are defined cleanly below so they can be unlocked right after Race 1 playtesting.
 */

import { SoundEngine } from './audio.js';
import { SnakeBoat } from './boat.js';
import { generateObstacles, resolveObstacleCollisions } from './obstacles.js';
import { RaceRenderer, drawPookalam } from './renderer.js';
import { RhythmEngine } from './rhythm.js';
import { createRivals, updateRivals } from './rivals.js';

export const RACES = [
  {
    id: 1,
    name: 'Aranmula Morning',
    theme: 'morning',
    bpm: 96,
    length: 5600,
    obstacleSpacing: 360,
    logRatio: 0.55,
    playerBaseSpeed: 135,
    playerMaxSpeed: 315,
    rivalBaseSpeed: 150,
    rivalMaxSpeed: 280,
    seed: 1001,
  },
  {
    id: 2,
    name: 'Punnamada Clash',
    theme: 'golden',
    bpm: 112,
    length: 7000,
    obstacleSpacing: 300,
    logRatio: 0.62,
    playerBaseSpeed: 145,
    playerMaxSpeed: 350,
    rivalBaseSpeed: 168,
    rivalMaxSpeed: 315,
    seed: 2002,
  },
  {
    id: 3,
    name: 'Onam Grand Finale',
    theme: 'twilight',
    bpm: 128,
    length: 8400,
    obstacleSpacing: 260,
    logRatio: 0.68,
    playerBaseSpeed: 155,
    playerMaxSpeed: 385,
    rivalBaseSpeed: 185,
    rivalMaxSpeed: 350,
    seed: 3003,
  },
];

const BEST_TIME_STORAGE_KEY = 'vallam_rhythm_best_time_race_';
const BEST_PLACE_STORAGE_KEY = 'vallam_rhythm_best_place_race_';
const UNLOCKED_RACE_STORAGE_KEY = 'vallam_rhythm_unlocked_index';

export class VallamGame {
  constructor(canvas, ui) {
    this.audio = new SoundEngine();
    this.renderer = new RaceRenderer(canvas);
    this.ui = ui;

    // Race selection & persisted unlock progression (0 = Race 1, 1 = Race 2, 2 = Race 3)
    this.unlockedMaxIndex = this.loadUnlockedIndex();
    this.raceIndex = 0;
    this.raceConfig = RACES[this.raceIndex];
    this.rhythm = new RhythmEngine(this.raceConfig.bpm);

    this.player = new SnakeBoat({
      id: 'player',
      name: 'Aranmula Gold',
      hullColor: '#4b2714',
      trimColor: '#f4c95d',
      bannerColor: '#f08a24',
      jerseyColor: '#fff7e0',
      startLaneX: 0,
      baseSpeed: this.raceConfig.playerBaseSpeed,
      maxSpeed: this.raceConfig.playerMaxSpeed,
      isPlayer: true,
    });
    this.rivals = createRivals(this.raceConfig);
    this.obstacles = generateObstacles(this.raceConfig);

    // Game lifecycle state: menu | tutorial | countdown | racing | paused | finished
    this.phase = 'menu';
    this.steerLeft = false;
    this.steerRight = false;

    this.countdownTimer = 0;
    this.lastCountdownDigit = 4;
    this.shake = 0;
    this.splashParticles = [];
    this.callouts = [];
    this.confetti = [];
    this.lastPlacement = 2;

    this.rafId = null;
    this.lastFrameMs = 0;
    this.ambientTime = 0;

    // Sync initial menu cards, best time & audio label
    this.refreshMenuUI();
    this.ui.setMutedState(this.audio.isMuted());

    // Draw idle Pookalam once so it's immediately crisp when finished
    const pookalamCanvas = document.getElementById('pookalam-canvas');
    if (pookalamCanvas) drawPookalam(pookalamCanvas, this.raceConfig.theme);
  }

  startLoop() {
    if (this.rafId !== null) return;
    this.lastFrameMs = performance.now();
    const tick = (nowMs) => {
      const dt = Math.min(0.05, Math.max(0.001, (nowMs - this.lastFrameMs) / 1000));
      this.lastFrameMs = nowMs;
      this.update(dt);
      this.render();
      this.rafId = window.requestAnimationFrame(tick);
    };
    this.rafId = window.requestAnimationFrame(tick);
  }

  handleResize() {
    this.renderer.resize();
  }

  loadBestTime(raceId) {
    try {
      const raw = window.localStorage.getItem(BEST_TIME_STORAGE_KEY + raceId);
      const val = raw ? parseFloat(raw) : NaN;
      return Number.isFinite(val) && val > 0 ? val : null;
    } catch {
      return null;
    }
  }

  saveBestTime(raceId, timeSec) {
    const prev = this.loadBestTime(raceId);
    if (prev === null || timeSec < prev) {
      try {
        window.localStorage.setItem(BEST_TIME_STORAGE_KEY + raceId, timeSec.toFixed(2));
      } catch {
        // Ignore storage errors in strict privacy browsers.
      }
      return timeSec;
    }
    return prev;
  }

  loadUnlockedIndex() {
    try {
      const raw = window.localStorage.getItem(UNLOCKED_RACE_STORAGE_KEY);
      const val = raw ? parseInt(raw, 10) : 0;
      return Number.isFinite(val) ? Math.max(0, Math.min(RACES.length - 1, val)) : 0;
    } catch {
      return 0;
    }
  }

  saveUnlockedIndex(index) {
    const clamped = Math.max(this.unlockedMaxIndex, Math.min(RACES.length - 1, index));
    this.unlockedMaxIndex = clamped;
    try {
      window.localStorage.setItem(UNLOCKED_RACE_STORAGE_KEY, String(clamped));
    } catch {
      // Ignore storage restrictions.
    }
  }

  loadBestPlace(raceId) {
    try {
      const raw = window.localStorage.getItem(BEST_PLACE_STORAGE_KEY + raceId);
      const val = raw ? parseInt(raw, 10) : NaN;
      return Number.isFinite(val) && val >= 1 ? val : null;
    } catch {
      return null;
    }
  }

  saveBestPlace(raceId, placement) {
    const prev = this.loadBestPlace(raceId);
    if (prev === null || placement < prev) {
      try {
        window.localStorage.setItem(BEST_PLACE_STORAGE_KEY + raceId, String(placement));
      } catch {
        // Ignore storage restrictions.
      }
      return placement;
    }
    return prev;
  }

  selectRace(index) {
    if (index < 0 || index >= RACES.length) return;
    if (index > this.unlockedMaxIndex) return;
    this.raceIndex = index;
    this.raceConfig = RACES[this.raceIndex];
    this.resetWorld();
    this.refreshMenuUI();
  }

  unlockAllRaces() {
    this.saveUnlockedIndex(RACES.length - 1);
    this.refreshMenuUI();
  }

  startNextRace() {
    if (this.raceIndex + 1 < RACES.length && this.raceIndex + 1 <= this.unlockedMaxIndex) {
      this.raceIndex++;
      this.raceConfig = RACES[this.raceIndex];
      this.startRace();
    }
  }

  refreshMenuUI() {
    const bestTimes = RACES.map((r) => this.loadBestTime(r.id));
    const bestPlaces = RACES.map((r) => this.loadBestPlace(r.id));
    this.ui.updateRaceSelector({
      races: RACES,
      selectedIndex: this.raceIndex,
      unlockedMaxIndex: this.unlockedMaxIndex,
      bestTimes,
      bestPlaces,
    });
    this.ui.setMenuBestTime(bestTimes[this.raceIndex], this.raceConfig.id);
  }

  // ---- Screen / State Transitions ----

  showMenu() {
    this.phase = 'menu';
    this.rhythm.stop();
    this.audio.setCrowdIntensity(0.0);
    this.refreshMenuUI();
    this.ui.showMenu();
  }

  showTutorial() {
    this.phase = 'tutorial';
    this.ui.showTutorial();
  }

  startRace() {
    this.audio.unlock();
    this.resetWorld();
    this.phase = 'countdown';
    this.countdownTimer = 2.75;
    this.lastCountdownDigit = 4;
    this.audio.setCrowdIntensity(0.28);
    this.ui.showCountdown('3', 'Listen to the Chenda…');
  }

  resetWorld() {
    this.rhythm.configure(this.raceConfig.bpm);
    this.player.baseSpeed = this.raceConfig.playerBaseSpeed;
    this.player.maxSpeed = this.raceConfig.playerMaxSpeed;
    this.player.reset(0);
    this.rivals = createRivals(this.raceConfig);
    this.obstacles = generateObstacles(this.raceConfig);
    this.splashParticles = [];
    this.callouts = [];
    this.confetti = [];
    this.lastPlacement = 2;
    this.shake = 0;
    this.steerLeft = false;
    this.steerRight = false;
  }

  togglePause() {
    const now = this.audio.getClockTime();
    if (this.phase === 'racing') {
      this.phase = 'paused';
      this.rhythm.pause(now);
      this.audio.setCrowdIntensity(0.08);
      this.steerLeft = false;
      this.steerRight = false;
      this.ui.showPaused();
    } else if (this.phase === 'paused') {
      this.phase = 'racing';
      this.rhythm.resume(now);
      this.audio.setCrowdIntensity(this.player.isBoosting() ? 0.95 : 0.35);
      this.ui.showRacing();
    }
  }

  toggleMute() {
    this.audio.unlock();
    const muted = this.audio.toggleMute();
    this.ui.setMutedState(muted);
  }

  // ---- Input Handlers ----

  setSteerLeft(pressed) {
    this.steerLeft = Boolean(pressed);
  }

  setSteerRight(pressed) {
    this.steerRight = Boolean(pressed);
  }

  /**
   * Called on Spacebar or tapping the Row button / game canvas during racing.
   */
  onBeatInput() {
    this.audio.unlock();
    if (this.phase !== 'racing') return;

    const now = this.audio.getClockTime();
    const result = this.rhythm.judgeInput(now);
    if (!result) return;

    this.player.applyJudgment(result.kind);
    this.audio.playJudgment(result.kind, result.streak);

    // Emit water spray particles from the oars on every valid stroke
    if (result.kind === 'perfect' || result.kind === 'good') {
      this.spawnOarSpray(result.kind === 'perfect' ? 12 : 6, result.kind === 'perfect' ? '#ffe58f' : '#e8fff7');
    }

    if (result.triggerBoost) {
      this.player.triggerBoost();
      this.audio.playBoostStart();
      this.audio.setCrowdIntensity(1.0);
      this.shake = Math.max(this.shake, 7);
      this.spawnOarSpray(22, '#ffe58f');
      this.pushCallout('CHUNDAN SURGE! ×10', '#ffe58f');
    }
  }

  // ---- Simulation Tick ----

  update(dt) {
    this.ambientTime += dt;
    this.shake = Math.max(0, this.shake - dt * 18);
    this.updateParticles(dt);
    this.updateCallouts(dt);
    this.updateConfetti(dt);

    // Gentle living river glide behind the start menu & tutorial
    if (this.phase === 'menu' || this.phase === 'tutorial') {
      const idlePhase = (this.ambientTime * (this.raceConfig.bpm / 60)) % 1;
      this.player.distance = (this.ambientTime * 85) % (this.raceConfig.length - 1200);
      this.player.oarPhase = idlePhase;
      this.rivals.forEach((r, i) => {
        r.distance = this.player.distance + (i === 0 ? 115 : -85) + Math.sin(this.ambientTime * 0.8 + i) * 30;
        r.oarPhase = (idlePhase + (i === 0 ? 0.05 : 0.95)) % 1;
      });
      return;
    }

    if (this.phase === 'paused') return;

    const clockTime = this.audio.getClockTime();

    if (this.phase === 'countdown') {
      this.countdownTimer -= dt;
      const digit = Math.ceil(this.countdownTimer / 0.85);
      if (digit < this.lastCountdownDigit && digit >= 1) {
        this.lastCountdownDigit = digit;
        this.audio.triggerCountdownTick(false);
        this.ui.showCountdown(String(digit), digit === 1 ? 'Oars Ready!' : 'Listen to the Chenda…');
      }

      const idlePhase = (this.ambientTime * (this.raceConfig.bpm / 60)) % 1;
      this.player.oarPhase = idlePhase;
      this.rivals.forEach((r) => (r.oarPhase = idlePhase));

      if (this.countdownTimer <= 0) {
        this.audio.triggerCountdownTick(true);
        this.phase = 'racing';
        this.rhythm.start(clockTime);
        this.ui.showRacing();
        this.audio.setCrowdIntensity(0.35);
      }
      return;
    }

    if (this.phase === 'racing') {
      // 1. Update rhythm scheduler (uses AudioContext.currentTime!) & auto-miss check
      this.rhythm.update(clockTime, dt, this.audio, this.player.isBoosting(), () => {
        this.player.applyJudgment('miss');
      });

      const elapsed = this.rhythm.getElapsed(clockTime);
      const beatPhase = this.rhythm.getBeatPhase(clockTime);
      const steerInput = (this.steerRight ? 1 : 0) - (this.steerLeft ? 1 : 0);

      // 2. Update player & AI rivals
      const playerFinishedNow = this.player.update(dt, steerInput, beatPhase, this.raceConfig.length, elapsed);
      updateRivals(this.rivals, this.obstacles, dt, beatPhase, this.raceConfig.length, elapsed);

      // 5. Gentle boat-to-boat separation so all 3 snake boats stay visually crisp
    const allBoats = [this.player, ...this.rivals];
    for (let i = 0; i < allBoats.length; i++) {
      for (let j = i + 1; j < allBoats.length; j++) {
        const a = allBoats[i];
        const b = allBoats[j];
        if (Math.abs(a.distance - b.distance) < 120) {
          const dx = a.laneX - b.laneX;
          const minGap = 0.34;
          if (Math.abs(dx) < minGap) {
            const sign = dx >= 0 ? 1 : -1;
            const push = (minGap - Math.abs(dx)) * 0.5;
            a.laneX = Math.max(-0.86, Math.min(0.86, a.laneX + sign * push));
            b.laneX = Math.max(-0.86, Math.min(0.86, b.laneX - sign * push));
          }
        }
      }
    }

    // 6. Check obstacle collisions (logs & cross-waves)
      const impact = resolveObstacleCollisions([this.player, ...this.rivals], this.obstacles);
      if (impact) {
        this.audio.playObstacleHit(impact.kind);
        this.shake = Math.max(this.shake, impact.kind === 'log' ? 8.5 : 4);
        this.spawnOarSpray(impact.kind === 'log' ? 16 : 10, impact.kind === 'log' ? '#fff8ea' : '#c8f6ff');
      }

      // 4. Dynamic crowd excitement & overtake celebration callout
      const placementNow = this.getPlayerPlacement();
      if (placementNow < this.lastPlacement && elapsed > 2.5) {
        this.pushCallout(placementNow === 1 ? 'TAKING THE LEAD!' : 'OVERTAKE!', '#7ef5c0');
        this.audio.playCrowdCheerBurst(0.6);
      }
      this.lastPlacement = placementNow;

      const racePct = this.player.distance / this.raceConfig.length;
      const crowdTarget = this.player.isBoosting() ? 0.95 : racePct > 0.8 ? 0.72 : 0.34;
      this.audio.setCrowdIntensity(crowdTarget);

      // 5. Update minimal HUD
      this.ui.updateHud({
        position: placementNow,
        sync: this.player.sync,
        elapsed,
        streak: this.rhythm.perfectStreak,
        isBoosting: this.player.isBoosting(),
      });

      // 6. Finish line detection
      if (playerFinishedNow) {
        this.finishRace(elapsed);
      }
      return;
    }

    if (this.phase === 'finished') {
      const idlePhase = (this.ambientTime * (this.raceConfig.bpm / 60)) % 1;
      this.player.update(dt, 0, idlePhase, this.raceConfig.length, this.player.finishTime ?? 0);
      updateRivals(this.rivals, this.obstacles, dt, idlePhase, this.raceConfig.length, this.ambientTime);
    }
  }

  getPlayerPlacement() {
    let place = 1;
    for (const r of this.rivals) {
      if (r.finished && this.player.finished) {
        if ((r.finishTime ?? Infinity) < (this.player.finishTime ?? Infinity)) place++;
      } else if (r.distance > this.player.distance) {
        place++;
      }
    }
    return place;
  }

  finishRace(elapsed) {
    this.phase = 'finished';
    this.rhythm.stop();
    const placement = this.getPlayerPlacement();
    const bestTime = this.saveBestTime(this.raceConfig.id, elapsed);
    this.saveBestPlace(this.raceConfig.id, placement);
    const accuracy = this.rhythm.getAccuracyPercent();

    // Unlock the next race automatically upon finishing the current race!
    let newlyUnlockedRace = null;
    if (this.raceIndex + 1 < RACES.length && this.unlockedMaxIndex < this.raceIndex + 1) {
      this.saveUnlockedIndex(this.raceIndex + 1);
      newlyUnlockedRace = RACES[this.raceIndex + 1];
    }

    this.audio.playFinishFanfare(placement === 1);
    this.audio.setCrowdIntensity(0.85);
    this.spawnFinishConfetti(placement === 1 ? 65 : 32);

    const pookalamCanvas = document.getElementById('pookalam-canvas');
    if (pookalamCanvas) drawPookalam(pookalamCanvas, this.raceConfig.theme);

    this.ui.showResults({
      raceId: this.raceConfig.id,
      raceName: this.raceConfig.name,
      hasNextRace: this.raceIndex + 1 < RACES.length,
      nextRaceName: this.raceIndex + 1 < RACES.length ? RACES[this.raceIndex + 1].name : null,
      newlyUnlockedRaceName: newlyUnlockedRace ? newlyUnlockedRace.name : null,
      placement,
      timeSec: elapsed,
      bestTimeSec: bestTime,
      accuracy,
      maxStreak: this.rhythm.maxStreak,
      perfect: this.rhythm.perfectCount,
      good: this.rhythm.goodCount,
      miss: this.rhythm.missCount,
    });
  }

  spawnOarSpray(count, color) {
    const bounds = this.renderer.getRiverBounds();
    const px = this.renderer.laneToScreenX(this.player.laneX, bounds);
    const py = this.renderer.height * 0.62;
    for (let i = 0; i < count; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      this.splashParticles.push({
        x: px + side * (18 + Math.random() * 14),
        y: py + (Math.random() - 0.5) * 90,
        vx: side * (35 + Math.random() * 95),
        vy: 60 + Math.random() * 140,
        size: 3 + Math.random() * 4.5,
        color,
        life: 0,
        maxLife: 0.4 + Math.random() * 0.35,
      });
    }
  }

  updateParticles(dt) {
    for (let i = this.splashParticles.length - 1; i >= 0; i--) {
      const p = this.splashParticles[i];
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.life >= p.maxLife) {
        this.splashParticles.splice(i, 1);
      }
    }
  }

  pushCallout(text, color = '#ffe58f') {
    this.callouts.push({
      text,
      color,
      y: this.renderer.height * 0.36,
      life: 0,
      maxLife: 1.15,
    });
  }

  updateCallouts(dt) {
    for (let i = this.callouts.length - 1; i >= 0; i--) {
      this.callouts[i].life += dt;
      if (this.callouts[i].life >= this.callouts[i].maxLife) {
        this.callouts.splice(i, 1);
      }
    }
  }

  spawnFinishConfetti(count) {
    const colors = ['#f4c95d', '#f08a24', '#d94646', '#fff8ea', '#ff6b9e', '#4ce0a0'];
    for (let i = 0; i < count; i++) {
      this.confetti.push({
        x: Math.random() * this.renderer.width,
        y: -20 - Math.random() * 240,
        vx: (Math.random() - 0.5) * 70,
        vy: 90 + Math.random() * 140,
        size: 5 + Math.random() * 6,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 5,
        color: colors[i % colors.length],
      });
    }
  }

  updateConfetti(dt) {
    for (let i = this.confetti.length - 1; i >= 0; i--) {
      const p = this.confetti[i];
      p.x += p.vx * dt + Math.sin(this.ambientTime * 3 + i) * 18 * dt;
      p.y += p.vy * dt;
      p.rot += p.vRot * dt;
      if (p.y > this.renderer.height + 40) {
        this.confetti.splice(i, 1);
      }
    }
  }

  render() {
    const clockTime = this.phase === 'racing' || this.phase === 'paused'
      ? this.audio.getClockTime()
      : this.ambientTime;

    this.renderer.render({
      player: this.player,
      rivals: this.rivals,
      obstacles: this.obstacles,
      rhythm: this.rhythm,
      raceConfig: this.raceConfig,
      clockTime,
      shake: this.shake,
      splashParticles: this.splashParticles,
      callouts: this.callouts,
      confetti: this.confetti,
      phase: this.phase,
    });
  }
}
