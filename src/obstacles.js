/**
 * obstacles.js — Deterministic obstacle generator & collision checker for logs and cross-waves.
 *
 * Uses a seeded PRNG so players can learn the river layout and chase faster Best Times.
 * Every spawned row guarantees a wide clear lane so races are always fair.
 */

function createRng(seed) {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function generateObstacles(raceConfig) {
  const rng = createRng(raceConfig.seed ?? 2026);
  const obstacles = [];
  let cursor = 520; // Safe clear opening stretch so players lock into the beat first
  let id = 1;

  while (cursor < raceConfig.length - 480) {
    const gap = raceConfig.obstacleSpacing * (0.85 + rng() * 0.38);
    const kind = rng() < raceConfig.logRatio ? 'log' : 'wave';

    // Pick one of 3 clear lanes to leave open, place obstacle in another
    const lanes = [-0.62, 0.0, 0.62];
    const openIdx = Math.floor(rng() * lanes.length);
    const candidates = lanes.filter((_, i) => i !== openIdx);
    const chosenLane = candidates[Math.floor(rng() * candidates.length)] + (rng() - 0.5) * 0.14;

    obstacles.push({
      id: id++,
      kind,
      distance: cursor,
      laneX: Math.max(-0.78, Math.min(0.78, chosenLane)),
      halfLaneWidth: kind === 'log' ? 0.17 : 0.24,
      length: kind === 'log' ? 30 : 38,
      phase: rng() * Math.PI * 2,
      hitBy: new Set(),
    });

    cursor += gap;
  }

  return obstacles;
}

/**
 * Checks whether a snake boat intersects any obstacle and triggers penalties.
 * Returns `{ kind, laneX }` on player impact for audio/screen-shake feedback.
 */
export function resolveObstacleCollisions(boats, obstacles) {
  let playerImpact = null;

  for (const boat of boats) {
    if (boat.finished) continue;
    const box = boat.getCollisionBox();

    for (const obs of obstacles) {
      if (obs.hitBy.has(boat.id)) continue;

      const distDiff = obs.distance - boat.distance;
      // Check longitudinal overlap against boat bow-to-mid hull
      if (distDiff < -box.backOffset * 0.45 || distDiff > box.frontOffset + obs.length * 0.5) {
        continue;
      }

      const laneDiff = Math.abs(obs.laneX - boat.laneX);
      if (laneDiff <= box.halfLaneWidth + obs.halfLaneWidth * 0.85) {
        const pushDir = boat.laneX >= obs.laneX ? 1 : -1;
        const applied = boat.applyObstacleHit(obs.kind, pushDir);
        if (applied) {
          obs.hitBy.add(boat.id);
          if (boat.isPlayer) {
            playerImpact = { kind: obs.kind, laneX: obs.laneX, distance: obs.distance };
          }
        }
      }
    }
  }

  return playerImpact;
}
