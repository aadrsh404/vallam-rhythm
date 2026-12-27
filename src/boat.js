/**
 * boat.js — Snake Boat (Chundan Vallam) physics & state model.
 *
 * Crew Sync (0–100) drives both forward velocity and hull stability:
 * - High Sync: razor-straight glide, surging speed, unified oar sweeps.
 * - Low Sync: sluggish speed, subtle hull wobble, slightly ragged oars.
 * - 10 Perfects in a row triggers a 3.2-second "Chundan Surge" turbo boost!
 */

export const BOOST_DURATION_SEC = 3.2;

export class SnakeBoat {
  constructor(options = {}) {
    this.id = options.id ?? 'player';
    this.name = options.name ?? 'Aranmula Gold';
    this.hullColor = options.hullColor ?? '#4a2816';
    this.trimColor = options.trimColor ?? '#f4c95d';
    this.bannerColor = options.bannerColor ?? '#f08a24';
    this.jerseyColor = options.jerseyColor ?? '#fff5dc';
    this.isPlayer = Boolean(options.isPlayer);

    // Normalized river lane position (-1 = left shore, +1 = right shore)
    this.laneX = options.startLaneX ?? 0;
    this.laneVx = 0;

    // Longitudinal race progress in world pixels (0 -> raceLength)
    this.distance = 0;
    this.speed = options.baseSpeed ?? 185;
    this.baseSpeed = options.baseSpeed ?? 185;
    this.maxSpeed = options.maxSpeed ?? 395;

    // Crew Sync meter (0..100)
    this.sync = 60;
    this.wobbleAngle = 0;
    this.wobblePhase = Math.random() * Math.PI * 2;

    // Boost & obstacle feedback timers
    this.boostTimer = 0;
    this.hitTimer = 0;
    this.invulnTimer = 0;
    this.oarPowerPulse = 0;

    // Smooth visual oar angle offset updated from rhythm beat phase
    this.oarPhase = 0;
    this.finished = false;
    this.finishTime = null;
  }

  reset(startLaneX = 0) {
    this.laneX = startLaneX;
    this.laneVx = 0;
    this.distance = 0;
    this.sync = 60;
    this.speed = this.baseSpeed + 45;
    this.wobbleAngle = 0;
    this.boostTimer = 0;
    this.hitTimer = 0;
    this.invulnTimer = 0;
    this.oarPowerPulse = 0;
    this.finished = false;
    this.finishTime = null;
  }

  isBoosting() {
    return this.boostTimer > 0;
  }

  /**
   * Adjusts Crew Sync and oar flare after a rhythm input judgment.
   */
  applyJudgment(kind) {
    if (kind === 'perfect') {
      this.sync = Math.min(100, this.sync + 9);
      this.oarPowerPulse = 1.0;
    } else if (kind === 'good') {
      this.sync = Math.min(100, this.sync + 3.5);
      this.oarPowerPulse = 0.65;
    } else {
      this.sync = Math.max(6, this.sync - 11);
      this.oarPowerPulse = 0.1;
    }
  }

  triggerBoost() {
    this.boostTimer = BOOST_DURATION_SEC;
    this.sync = 100;
    this.oarPowerPulse = 1.25;
  }

  /**
   * Applies obstacle collision penalty (log hits harder than cross-waves).
   */
  applyObstacleHit(kind, pushDir = 1) {
    if (this.invulnTimer > 0) return false;
    if (kind === 'log') {
      this.sync = Math.max(8, this.sync - 24);
      this.speed *= 0.56;
      this.hitTimer = 0.55;
      this.invulnTimer = 1.05;
      this.laneVx += pushDir * 1.45;
    } else {
      // Cross-wave gently knocks sync & nudges the boat laterally
      this.sync = Math.max(12, this.sync - 12);
      this.speed *= 0.82;
      this.hitTimer = 0.35;
      this.invulnTimer = 0.7;
      this.laneVx += pushDir * 2.1;
    }
    return true;
  }

  /**
   * Advances lateral steering, Sync-driven velocity, wobble, and distance.
   */
  update(dt, steerInput, beatPhase, raceLength, elapsedTime) {
    this.boostTimer = Math.max(0, this.boostTimer - dt);
    this.hitTimer = Math.max(0, this.hitTimer - dt);
    this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    this.oarPowerPulse = Math.max(0, this.oarPowerPulse - dt * 2.4);

    // Target forward velocity scales directly with Crew Sync (+ turbo Boost!)
    const syncRatio = this.sync / 100;
    let targetSpeed = this.baseSpeed + (this.maxSpeed - this.baseSpeed) * Math.pow(syncRatio, 0.92);
    if (this.boostTimer > 0) {
      targetSpeed *= 1.38;
    }
    if (this.hitTimer > 0) {
      targetSpeed *= 0.65;
    }
    if (this.finished) {
      // Gentle triumphant glide past the finish line
      targetSpeed = this.baseSpeed * 0.45;
    }

    const accelRate = targetSpeed > this.speed ? 3.8 : 2.6;
    this.speed += (targetSpeed - this.speed) * Math.min(1, dt * accelRate);

    // Gentle passive sync drift toward equilibrium so player must keep rowing on beat
    if (!this.finished && this.boostTimer <= 0) {
      this.sync = Math.max(10, this.sync - dt * 2.2);
    }

    // Steering responsiveness increases slightly when the crew is in sync
    const steerPower = 2.05 + syncRatio * 0.85;
    const targetVx = steerInput * steerPower;
    this.laneVx += (targetVx - this.laneVx) * Math.min(1, dt * 10);
    this.laneX += this.laneVx * dt;

    // Keep boats safely inside the navigable water channel between both banks
    const maxLane = 0.86;
    if (this.laneX < -maxLane) {
      this.laneX = -maxLane;
      this.laneVx = Math.max(0, this.laneVx * -0.25);
    } else if (this.laneX > maxLane) {
      this.laneX = maxLane;
      this.laneVx = Math.min(0, this.laneVx * -0.25);
    }

    // Stability wobble: pronounced when Sync < 50%, steady when synced!
    const instability = Math.max(0, 1 - syncRatio * 1.45);
    this.wobblePhase += dt * (4.2 + instability * 5.0);
    const hitShake = this.hitTimer > 0 ? Math.sin(this.hitTimer * 48) * 0.14 : 0;
    const turnLean = this.laneVx * 0.085;
    this.wobbleAngle =
      turnLean + Math.sin(this.wobblePhase) * (0.015 + instability * 0.095) + hitShake;

    // Advance rowing oar animation directly in lockstep with audio beat phase
    this.oarPhase = beatPhase;

    // Advance down the backwaters course
    this.distance += this.speed * dt;
    if (!this.finished && this.distance >= raceLength) {
      this.finished = true;
      this.finishTime = elapsedTime;
      return true; // Newly crossed finish line!
    }
    return false;
  }

  /**
   * Returns visual hitbox dimensions inside river lane space for obstacle checks.
   */
  getCollisionBox() {
    return {
      halfLaneWidth: 0.135,
      frontOffset: 62,
      backOffset: 76,
    };
  }
}
