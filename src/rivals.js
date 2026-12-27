/**
 * rivals.js — AI rival snake boats with natural rhythm variance and obstacle dodging.
 */

import { SnakeBoat } from './boat.js';

export function createRivals(raceConfig) {
  return [
    new SnakeBoat({
      id: 'rival-emerald',
      name: 'Pulinkunnu Jade',
      hullColor: '#2d3a2c',
      trimColor: '#8ef0c0',
      bannerColor: '#1cb07b',
      jerseyColor: '#e9fff5',
      startLaneX: -0.58,
      baseSpeed: raceConfig.rivalBaseSpeed,
      maxSpeed: raceConfig.rivalMaxSpeed * 0.96,
      isPlayer: false,
    }),
    new SnakeBoat({
      id: 'rival-crimson',
      name: 'Champakulam Red',
      hullColor: '#3f1e22',
      trimColor: '#ff9ea6',
      bannerColor: '#d94646',
      jerseyColor: '#fff0f0',
      startLaneX: 0.58,
      baseSpeed: raceConfig.rivalBaseSpeed + 4,
      maxSpeed: raceConfig.rivalMaxSpeed,
      isPlayer: false,
    }),
  ];
}

/**
 * Updates AI rival steering, fluctuating rhythm sync, and forward speed.
 */
export function updateRivals(rivals, obstacles, dt, beatPhase, raceLength, elapsedTime) {
  rivals.forEach((rival, idx) => {
    // Organic rhythmic pacing wave so races stay thrillingly close
    const wave =
      Math.sin(elapsedTime * (0.45 + idx * 0.18) + idx * 2.1) * 14 +
      Math.cos(elapsedTime * 0.22 + idx) * 8;
    const targetSync = Math.max(44, Math.min(92, 66 + idx * 4 + wave));
    rival.sync += (targetSync - rival.sync) * Math.min(1, dt * 1.4);

    // Light rubber-band prevention stays off — pure honest rival pace!
    // Look ahead for logs or waves and steer smoothly around them
    let steerInput = 0;
    const homeLane = idx === 0 ? -0.54 : 0.54;
    let hazardAhead = null;
    let minGap = 240;

    for (const obs of obstacles) {
      const ahead = obs.distance - rival.distance;
      if (ahead > -20 && ahead < minGap) {
        const laneDiff = Math.abs(obs.laneX - rival.laneX);
        if (laneDiff < obs.halfLaneWidth + 0.18) {
          minGap = ahead;
          hazardAhead = obs;
        }
      }
    }

    if (hazardAhead) {
      // Dodge away from the obstacle toward whichever side has more space
      const dodgeDir = hazardAhead.laneX > rival.laneX ? -1 : 1;
      const room = dodgeDir < 0 ? rival.laneX + 0.85 : 0.85 - rival.laneX;
      steerInput = room > 0.28 ? dodgeDir : -dodgeDir;
    } else {
      // Gently drift back toward preferred lane
      const pull = homeLane - rival.laneX;
      steerInput = Math.max(-0.55, Math.min(0.55, pull * 1.8));
    }

    // Small phase offset per crew makes races look rich & alive
    const rivalPhase = (beatPhase + (idx === 0 ? 0.04 : 0.96)) % 1;
    rival.update(dt, steerInput, rivalPhase, raceLength, elapsedTime);
  });
}
