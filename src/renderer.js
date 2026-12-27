/**
 * renderer.js — Side-angled top-down Kerala Backwaters renderer + procedural Pookalam.
 *
 * Draws:
 * - Deep emerald backwaters with sunlit drifting ripples and shore shallows
 * - Lush riverbanks with swaying coconut palms, Kerala thatched pavilions, bunting & cheering crowds
 * - Long iconic Chundan Vallam snake boats with 16 animated oarsmen synced to the beat
 * - Floating logs, sweeping cross-waves, and checkered floral finish arch
 * - Unmistakable visual Beat Indicator (Chenda drum highway + pulsing hit ring)
 * - Right-edge race progress strip & Boost speed lines
 * - Vibrant multi-layer Onam Pookalam floral mandala for the Finish screen
 */

import { STREAK_FOR_BOOST } from './rhythm.js';

export class RaceRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = 1280;
    this.height = 720;
    this.dpr = 1;
    this.resize();
  }

  resize() {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.max(320, window.innerWidth);
    this.height = Math.max(420, window.innerHeight);
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
  }

  /**
   * Computes horizontal water channel bounds (leaves scenic room for banks & crowds).
   */
  getRiverBounds() {
    const bankWidth = Math.max(46, Math.min(200, this.width * 0.165));
    const left = bankWidth;
    const right = this.width - bankWidth;
    return {
      left,
      right,
      width: Math.max(200, right - left),
      centerX: this.width * 0.5,
      bankWidth,
    };
  }

  laneToScreenX(laneX, bounds) {
    return bounds.centerX + laneX * (bounds.width * 0.45);
  }

  /**
   * Main frame compositor.
   */
  render(state) {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const bounds = this.getRiverBounds();
    const { player, rivals, obstacles, rhythm, raceConfig, clockTime, shake, splashParticles, phase } = state;

    ctx.save();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    // Subtle camera shake on obstacle impact or boost ignition
    if (shake > 0.2) {
      const sx = (Math.random() - 0.5) * shake * 2;
      const sy = (Math.random() - 0.5) * shake * 2;
      ctx.translate(sx, sy);
    }

    const cameraDist = player.distance;
    const playerScreenY = h * 0.62;
    const distScale = Math.max(0.75, Math.min(1.15, h / 720));

    // 1. Backwater Gradient + animated sunlit ripples (unique per race time-of-day!)
    const theme = raceConfig.theme ?? 'morning';
    this.drawWater(ctx, w, h, bounds, cameraDist, clockTime, theme);

    // 1b. Decorative floating lotus clusters & drifting petals near both shores
    this.drawLotusClusters(ctx, bounds, cameraDist, clockTime, theme);

    // 2. River start & finish banners on the water surface
    this.drawCourseLine(ctx, bounds, playerScreenY, cameraDist, 0, distScale, 'START', '#fff8ea');
    this.drawFinishArch(ctx, bounds, playerScreenY, cameraDist, raceConfig.length, distScale, clockTime);

    // 3. Obstacles (floating logs & cross-waves)
    for (const obs of obstacles) {
      const sy = playerScreenY - (obs.distance - cameraDist) * distScale;
      if (sy < -120 || sy > h + 120) continue;
      this.drawObstacle(ctx, obs, bounds, sy, clockTime);
    }

    // 4. Water splash particles
    this.drawParticles(ctx, splashParticles);

    // 5. All 3 Snake Boats (depth-sorted so closer/lower boats overlap cleanly)
    const boats = [...rivals, player].sort((a, b) => b.distance - a.distance);
    for (const boat of boats) {
      const sy = playerScreenY - (boat.distance - cameraDist) * distScale;
      if (sy < -220 || sy > h + 220) continue;
      const sx = this.laneToScreenX(boat.laneX, bounds);
      this.drawSnakeBoat(ctx, boat, sx, sy, clockTime, player.isBoosting() && boat.isPlayer);
    }

    // 6. Lush Kerala riverbanks, pavilions, cheering crowd & swaying coconut palms
    this.drawBanks(ctx, w, h, bounds, cameraDist, clockTime, player.isBoosting() || phase === 'finished', theme);

    // 7. Boost speed lines across viewport edges
    if (player.isBoosting()) {
      this.drawSpeedLines(ctx, w, h, clockTime);
    }

    // 8. Right-edge race progress strip (during active race/countdown)
    if (phase === 'racing' || phase === 'countdown' || phase === 'paused') {
      this.drawProgressStrip(ctx, w, h, boats, raceConfig.length);
      this.drawBeatIndicator(ctx, w, h, rhythm, clockTime, player.isBoosting());
    }

    // 9. Floating event callouts (OVERTAKE!, CHUNDAN SURGE!, etc.)
    if (state.callouts && state.callouts.length > 0) {
      this.drawCallouts(ctx, state.callouts, w, h);
    }

    // 10. Falling marigold/hibiscus celebration petals on finish!
    if (state.confetti && state.confetti.length > 0) {
      this.drawConfetti(ctx, state.confetti);
    }

    ctx.restore();
  }

  drawLotusClusters(ctx, bounds, cameraDist, time, theme) {
    const spacing = 220;
    const offset = (cameraDist * 0.94) % spacing;
    const petalColor = theme === 'twilight' ? '#ff94c2' : theme === 'golden' ? '#ffd18a' : '#ffb2cf';

    for (let y = -spacing + offset; y < this.height + spacing; y += spacing) {
      const idx = Math.floor((cameraDist * 0.94 - y) / spacing);
      for (const side of [-1, 1]) {
        const seed = Math.abs(idx * 17 + (side > 0 ? 5 : 11));
        if (seed % 2 !== 0) continue;
        const lx = side < 0 ? bounds.left + 26 + (seed % 24) : bounds.right - 26 - (seed % 24);
        const bob = Math.sin(time * 2.2 + seed) * 2;
        ctx.save();
        ctx.translate(lx, y + bob);
        // Lily pad
        ctx.fillStyle = '#256b43';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, 14, 0.25, Math.PI * 2 - 0.25);
        ctx.closePath();
        ctx.fill();
        // Blooming lotus petals
        for (let p = 0; p < 5; p++) {
          ctx.save();
          ctx.rotate((Math.PI * 2 * p) / 5 + seed);
          ctx.fillStyle = petalColor;
          ctx.beginPath();
          ctx.ellipse(5, 0, 5.5, 2.8, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        ctx.fillStyle = '#ffe58f';
        ctx.beginPath();
        ctx.arc(0, 0, 2.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  drawCallouts(ctx, callouts, w) {
    for (const c of callouts) {
      const t = c.life / c.maxLife;
      const alpha = Math.max(0, 1 - t);
      const y = c.y - t * 44;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = '900 22px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.65)';
      ctx.lineWidth = 4;
      ctx.strokeText(c.text, w * 0.5, y);
      ctx.fillStyle = c.color;
      ctx.fillText(c.text, w * 0.5, y);
      ctx.restore();
    }
  }

  drawConfetti(ctx, confetti) {
    for (const p of confetti) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size, p.size * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  drawWater(ctx, w, h, bounds, cameraDist, time, theme = 'morning') {
    // Base backwater gradient adapting to Morning / Golden Hour / Twilight Finale
    const waterPalettes = {
      morning: ['#0f5c4e', '#14776a', '#178778', 'rgba(182, 248, 224, 0.16)'],
      golden: ['#104c52', '#176262', '#266d5e', 'rgba(255, 212, 128, 0.22)'],
      twilight: ['#0c2745', '#123a5c', '#1c445c', 'rgba(255, 168, 120, 0.2)'],
    };
    const [edgeCol, midCol, centerCol, sheenCol] = waterPalettes[theme] ?? waterPalettes.morning;

    const grad = ctx.createLinearGradient(bounds.left, 0, bounds.right, 0);
    grad.addColorStop(0, edgeCol);
    grad.addColorStop(0.18, midCol);
    grad.addColorStop(0.5, centerCol);
    grad.addColorStop(0.82, midCol);
    grad.addColorStop(1, edgeCol);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle sunlit / sunset center shimmer
    const sheen = ctx.createRadialGradient(bounds.centerX, h * 0.35, 30, bounds.centerX, h * 0.45, bounds.width * 0.65);
    sheen.addColorStop(0, sheenCol);
    sheen.addColorStop(1, 'rgba(182, 248, 224, 0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(bounds.left, 0, bounds.width, h);

    // Flowing lane guide dashes (subtle, natural water current cues)
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 250, 220, 0.12)';
    ctx.lineWidth = 2;
    ctx.setLineDash([18, 28]);
    ctx.lineDashOffset = -(cameraDist * 0.9);
    for (const lane of [-0.32, 0.32]) {
      const lx = this.laneToScreenX(lane, bounds);
      ctx.beginPath();
      ctx.moveTo(lx, 0);
      ctx.lineTo(lx, h);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // Scrolling horizontal sunlight ripples
    const rippleSpacing = 68;
    const offset = cameraDist % rippleSpacing;
    ctx.lineCap = 'round';
    for (let y = -rippleSpacing + offset; y < h + rippleSpacing; y += rippleSpacing) {
      const idx = Math.floor((cameraDist - y) / rippleSpacing);
      for (let i = 0; i < 4; i++) {
        const hash = Math.sin(idx * 12.9898 + i * 78.233) * 43758.5453;
        const frac = hash - Math.floor(hash);
        const rx = bounds.left + 26 + frac * (bounds.width - 52);
        const rw = 24 + (i % 3) * 18;
        const sway = Math.sin(time * 2 + i + idx * 0.6) * 8;
        ctx.strokeStyle = i % 2 === 0 ? 'rgba(218, 255, 240, 0.18)' : 'rgba(255, 244, 198, 0.12)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(rx + sway - rw * 0.5, y + i * 11);
        ctx.quadraticCurveTo(rx + sway, y + i * 11 - 4, rx + sway + rw * 0.5, y + i * 11);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  drawCourseLine(ctx, bounds, playerY, cameraDist, lineDist, scale, label, color) {
    const sy = playerY - (lineDist - cameraDist) * scale;
    if (sy < -60 || sy > this.height + 60) return;

    ctx.save();
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 4;
    ctx.setLineDash([12, 10]);
    ctx.beginPath();
    ctx.moveTo(bounds.left + 8, sy);
    ctx.lineTo(bounds.right - 8, sy);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = color;
    ctx.font = '800 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, bounds.centerX, sy - 10);
    ctx.restore();
  }

  drawFinishArch(ctx, bounds, playerY, cameraDist, finishDist, scale, time) {
    const sy = playerY - (finishDist - cameraDist) * scale;
    if (sy < -120 || sy > this.height + 120) return;

    ctx.save();
    // Vibrant marigold & white checkered finish ribbon across water
    const sq = 18;
    const count = Math.ceil(bounds.width / sq);
    for (let i = 0; i < count; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#fff8ea' : '#f08a24';
      ctx.fillRect(bounds.left + i * sq, sy - sq * 0.5, sq, sq * 0.5);
      ctx.fillStyle = i % 2 === 0 ? '#d94646' : '#ffe58f';
      ctx.fillRect(bounds.left + i * sq, sy, sq, sq * 0.5);
    }

    // Floating floral buoy pillars on both sides
    for (const bx of [bounds.left + 12, bounds.right - 12]) {
      ctx.fillStyle = '#f4c95d';
      ctx.beginPath();
      ctx.arc(bx, sy, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d94646';
      ctx.beginPath();
      ctx.arc(bx, sy, 7 + Math.sin(time * 6) * 1.2, 0, Math.PI * 2);
      ctx.fill();
    }

    //Overhead banner
    ctx.fillStyle = 'rgba(7, 36, 33, 0.85)';
    ctx.strokeStyle = '#f4c95d';
    ctx.lineWidth = 2;
    const bw = 138;
    ctx.fillRect(bounds.centerX - bw * 0.5, sy - 38, bw, 24);
    ctx.strokeRect(bounds.centerX - bw * 0.5, sy - 38, bw, 24);
    ctx.fillStyle = '#ffe58f';
    ctx.font = '900 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('FINISH · ONAM', bounds.centerX, sy - 26);

    ctx.restore();
  }

  drawObstacle(ctx, obs, bounds, sy, time) {
    const sx = this.laneToScreenX(obs.laneX, bounds);
    const visualHalfW = obs.halfLaneWidth * bounds.width * 0.44;
    const bob = Math.sin(time * 3.2 + obs.phase) * 2.5;

    ctx.save();
    ctx.translate(sx, sy + bob);

    if (obs.kind === 'log') {
      // Water wake around floating teak log
      ctx.strokeStyle = 'rgba(220, 255, 240, 0.42)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 2, visualHalfW + 8, 16, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Drop shadow
      ctx.fillStyle = 'rgba(4, 24, 22, 0.42)';
      ctx.beginPath();
      ctx.roundRect(-visualHalfW + 4, -8, visualHalfW * 2, 24, 10);
      ctx.fill();

      // Teak bark body
      const logGrad = ctx.createLinearGradient(0, -12, 0, 12);
      logGrad.addColorStop(0, '#784e2c');
      logGrad.addColorStop(0.5, '#59361b');
      logGrad.addColorStop(1, '#3b2210');
      ctx.fillStyle = logGrad;
      ctx.beginPath();
      ctx.roundRect(-visualHalfW, -12, visualHalfW * 2, 24, 10);
      ctx.fill();

      // Bark grain ridges
      ctx.strokeStyle = 'rgba(32, 18, 8, 0.48)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-visualHalfW + 10, -4);
      ctx.lineTo(visualHalfW - 10, -3);
      ctx.moveTo(-visualHalfW + 16, 5);
      ctx.lineTo(visualHalfW - 12, 4);
      ctx.stroke();

      // Cut ring ends + moss patch
      ctx.fillStyle = '#c49666';
      ctx.beginPath();
      ctx.ellipse(-visualHalfW + 4, 0, 4, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4c8f43';
      ctx.beginPath();
      ctx.ellipse(visualHalfW * 0.28, -9, 10, 4.5, 0.1, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Sweeping translucent white-cap cross-wave
      const shift = Math.sin(time * 4.5 + obs.phase) * 5;
      ctx.strokeStyle = 'rgba(205, 248, 255, 0.85)';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-visualHalfW, 4);
      ctx.quadraticCurveTo(-visualHalfW * 0.35 + shift, -12, 0, -2);
      ctx.quadraticCurveTo(visualHalfW * 0.35 + shift, 8, visualHalfW, -6);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-visualHalfW * 0.85, 11);
      ctx.quadraticCurveTo(0, 0, visualHalfW * 0.85, 7);
      ctx.stroke();
    }

    ctx.restore();
  }

  /**
   * Renders a lush side-angled Chundan Vallam snake boat with 16 synchronized rowers,
   * curved high stern, brass tip, golden festival parasol, helmsmen, and foamy wakes.
   */
  drawSnakeBoat(ctx, boat, sx, sy, time, isBoosted) {
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(boat.wobbleAngle);

    // Slight flash when recovering from obstacle impact
    if (boat.invulnTimer > 0 && Math.floor(time * 16) % 2 === 0) {
      ctx.globalAlpha = 0.72;
    }

    const boatLen = 166;
    const halfLen = boatLen * 0.5;
    const halfW = 14.5;

    // 1. Dynamic V-wake trail behind the stern
    const wakeLen = 58 + (boat.speed / 350) * 65;
    const wakeGrad = ctx.createLinearGradient(0, halfLen - 8, 0, halfLen + wakeLen);
    wakeGrad.addColorStop(0, isBoosted ? 'rgba(255, 224, 128, 0.68)' : 'rgba(225, 255, 245, 0.5)');
    wakeGrad.addColorStop(1, 'rgba(225, 255, 245, 0)');
    ctx.strokeStyle = wakeGrad;
    ctx.lineWidth = isBoosted ? 6 : 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-10, halfLen - 12);
    ctx.lineTo(-28 - (isBoosted ? 12 : 0), halfLen + wakeLen);
    ctx.moveTo(10, halfLen - 12);
    ctx.lineTo(28 + (isBoosted ? 12 : 0), halfLen + wakeLen);
    ctx.stroke();

    // 2. Boost golden glow aura beneath player hull
    if (isBoosted) {
      const aura = ctx.createRadialGradient(0, 0, 8, 0, 0, 95);
      aura.addColorStop(0, 'rgba(255, 224, 118, 0.45)');
      aura.addColorStop(1, 'rgba(255, 180, 64, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.ellipse(0, 0, 48, 108, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Soft water contact shadow (gives crisp side-angled 3D depth!)
    ctx.fillStyle = 'rgba(2, 22, 20, 0.42)';
    ctx.beginPath();
    ctx.moveTo(7, -halfLen - 10);
    ctx.quadraticCurveTo(halfW + 10, -25, halfW + 9, halfLen - 18);
    ctx.quadraticCurveTo(6, halfLen + 20, -4, halfLen + 14);
    ctx.quadraticCurveTo(-halfW + 6, halfLen - 18, -halfW + 6, -25);
    ctx.closePath();
    ctx.fill();

    // 4. Synchronized Animated Oars (8 pairs = 16 rowers!)
    // Sinusoidal sweep driven directly by the audio beat phase
    const syncFactor = boat.sync / 100;
    const sweepAmp = 0.42 + syncFactor * 0.28 + (isBoosted ? 0.2 : 0);
    const numPairs = 8;

    for (let i = 0; i < numPairs; i++) {
      const ry = -46 + i * 13.5;
      // When sync is low, rowers slightly drift out of unison visually!
      const desync = (1 - syncFactor) * Math.sin(i * 2.3 + time * 4) * 0.22;
      const angle = Math.sin(boat.oarPhase * Math.PI * 2 + desync) * sweepAmp;
      const splash = Math.max(0, Math.sin(boat.oarPhase * Math.PI * 2)) * (0.45 + syncFactor * 0.55);

      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(side * (halfW - 3), ry);
        ctx.rotate(side * angle);

        // Wooden paddle shaft + flat blade
        ctx.strokeStyle = '#d9b584';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(side * 22, 4);
        ctx.stroke();

        ctx.fillStyle = isBoosted ? '#ffe58f' : boat.trimColor;
        ctx.beginPath();
        ctx.ellipse(side * 24, 4.5, 5.5, 2.5, 0.2 * side, 0, Math.PI * 2);
        ctx.fill();

        // White foam splash right where each oar dips in
        if (splash > 0.52) {
          ctx.fillStyle = `rgba(255, 255, 255, ${((splash - 0.5) * 1.1).toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(side * 25, 6, 3.2 + (isBoosted ? 1.8 : 0), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }

    // 5. Sleek Wooden Chundan Vallam Hull
    ctx.fillStyle = boat.hullColor;
    ctx.strokeStyle = boat.trimColor;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(0, -halfLen - 14); // Sharp snake prow piercing forward
    ctx.quadraticCurveTo(halfW + 3, -halfLen * 0.4, halfW, halfLen * 0.2);
    ctx.quadraticCurveTo(halfW - 1, halfLen - 8, 0, halfLen + 14);
    ctx.quadraticCurveTo(-halfW + 1, halfLen - 8, -halfW, halfLen * 0.2);
    ctx.quadraticCurveTo(-halfW - 3, -halfLen * 0.4, 0, -halfLen - 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner deck recess
    ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
    ctx.beginPath();
    ctx.ellipse(0, 4, halfW * 0.66, halfLen * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();

    // Golden bow finial & team banner at front
    ctx.fillStyle = '#ffd86b';
    ctx.beginPath();
    ctx.arc(0, -halfLen - 12, 3.8, 0, Math.PI * 2);
    ctx.fill();

    // Player highlight ring around bow so player boat pops effortlessly
    if (boat.isPlayer) {
      ctx.strokeStyle = isBoosted ? '#ffe58f' : 'rgba(255, 229, 143, 0.75)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, -halfLen - 12, 9 + Math.sin(time * 8) * 1.6, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 6. Rowers' shoulders & Kasavu mundu turbans
    const leanY = Math.cos(boat.oarPhase * Math.PI * 2) * 2.2;
    for (let i = 0; i < numPairs; i++) {
      const ry = -46 + i * 13.5 + leanY;
      for (const side of [-1, 1]) {
        const rx = side * 6.2;
        ctx.fillStyle = boat.jerseyColor;
        ctx.beginPath();
        ctx.ellipse(rx, ry, 4.3, 3.4, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#3b2416';
        ctx.beginPath();
        ctx.arc(rx, ry - 0.5, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 7. Tall upturned Amarakkam stern platform + brass ornament + festive Mutthukuda parasol
    ctx.fillStyle = boat.hullColor;
    ctx.strokeStyle = boat.trimColor;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(0, halfLen - 12, 11, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Golden silk festival umbrella (Mutthukuda) standing proudly aft
    ctx.fillStyle = boat.bannerColor;
    ctx.strokeStyle = '#ffe58f';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, halfLen - 2, 10.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffe58f';
    ctx.beginPath();
    ctx.arc(0, halfLen - 2, 3, 0, Math.PI * 2);
    ctx.fill();

    // Giant rear steering oar (Adankay)
    ctx.strokeStyle = '#d9b584';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, halfLen + 8);
    ctx.lineTo(-boat.laneVx * 4, halfLen + 32);
    ctx.stroke();

    // Small crisp name tag above player & rival boats
    if (boat.isPlayer) {
      ctx.fillStyle = 'rgba(7, 36, 33, 0.85)';
      ctx.beginPath();
      ctx.roundRect(-22, -halfLen - 40, 44, 16, 8);
      ctx.fill();
      ctx.fillStyle = '#ffe58f';
      ctx.font = '900 10px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('YOU', 0, -halfLen - 32);
    } else {
      const shortName = boat.name.split(' ')[0].toUpperCase();
      ctx.fillStyle = 'rgba(7, 26, 24, 0.68)';
      ctx.beginPath();
      ctx.roundRect(-34, -halfLen - 36, 68, 14, 7);
      ctx.fill();
      ctx.fillStyle = boat.trimColor;
      ctx.font = '800 8.5px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(shortName, 0, -halfLen - 29);
    }

    ctx.restore();
  }

  /**
   * Renders lush scrolling Kerala backwaters banks with swaying palms, thatched pavilions,
   * festival bunting garlands, and animated cheering crowds.
   */
  drawBanks(ctx, w, h, bounds, cameraDist, time, excited, theme = 'morning') {
    const bw = bounds.bankWidth;
    const bankColors = {
      morning: { fill: '#1b4726', edge: '#367e36' },
      golden: { fill: '#224120', edge: '#46742d' },
      twilight: { fill: '#112a22', edge: '#244d38' },
    };
    const bc = bankColors[theme] ?? bankColors.morning;

    for (const side of ['left', 'right']) {
      const isLeft = side === 'left';
      const x0 = isLeft ? 0 : bounds.right;

      ctx.fillStyle = bc.fill;
      ctx.fillRect(x0, 0, bw, h);

      // Subtle lighter grassy edge
      ctx.fillStyle = bc.edge;
      ctx.fillRect(isLeft ? bounds.left - 14 : bounds.right, 0, 14, h);

      // Wet shoreline foam trim
      ctx.strokeStyle = 'rgba(210, 252, 232, 0.42)';
      ctx.lineWidth = 3;
      const edgeX = isLeft ? bounds.left : bounds.right;
      ctx.beginPath();
      for (let y = 0; y <= h; y += 20) {
        const wave = Math.sin((y + cameraDist) * 0.03) * 3;
        if (y === 0) ctx.moveTo(edgeX + wave, y);
        else ctx.lineTo(edgeX + wave, y);
      }
      ctx.stroke();

      // Repeating scenery tiles along banks
      const spacing = 148;
      const offset = (cameraDist * 0.92) % spacing;
      const cheerSpeed = excited ? 11 : 6.5;

      for (let y = -spacing + offset; y < h + spacing; y += spacing) {
        const idx = Math.floor((cameraDist * 0.92 - y) / spacing);
        const seed = Math.abs(idx * 37 + (isLeft ? 3 : 19));

        // 1. Cheering spectators clustered near the water's edge!
        const crowdCount = 5;
        for (let c = 0; c < crowdCount; c++) {
          const cy = y + c * 22 - 40;
          const cx = isLeft
            ? bounds.left - 24 - (c % 2) * 14
            : bounds.right + 24 + (c % 2) * 14;
          const jump = Math.abs(Math.sin(time * cheerSpeed + c * 1.1 + seed)) * (excited ? 6 : 2.8);
          const shirtColors = ['#fff5dc', '#f08a24', '#d94646', '#f4c95d', '#3bc492'];
          const color = shirtColors[(seed + c) % shirtColors.length];

          // Shoulders / Kasavu sari
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(cx, cy - jump, 6.2, 0, Math.PI * 2);
          ctx.fill();
          // Head
          ctx.fillStyle = '#3b2416';
          ctx.beginPath();
          ctx.arc(cx, cy - jump - 2, 3.6, 0, Math.PI * 2);
          ctx.fill();
          // Raised cheering hand / scarf!
          const waveX = Math.sin(time * cheerSpeed * 1.2 + c) * 4;
          ctx.strokeStyle = '#ffe58f';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(cx + (isLeft ? 4 : -4), cy - jump);
          ctx.lineTo(cx + (isLeft ? 10 : -10) + waveX, cy - jump - 9);
          ctx.stroke();
        }

        // 2. Traditional thatched Kerala viewing pavilion occasionally
        if (seed % 3 === 0 && bw > 76) {
          const px = isLeft ? bounds.left - bw * 0.56 : bounds.right + bw * 0.56;
          ctx.fillStyle = '#734a26';
          ctx.strokeStyle = '#472a12';
          ctx.lineWidth = 2;
          ctx.fillRect(px - 22, y - 34, 44, 68);
          ctx.strokeRect(px - 22, y - 34, 44, 68);
          // Thatch ridge line
          ctx.strokeStyle = '#d4a657';
          ctx.beginPath();
          ctx.moveTo(px, y - 34);
          ctx.lineTo(px, y + 34);
          ctx.stroke();
        }

        // 3. Swaying Coconut Palm Trees casting lush canopy silhouettes
        const palmX = isLeft ? Math.max(20, bounds.left - bw * 0.65) : Math.min(w - 20, bounds.right + bw * 0.65);
        this.drawPalmTree(ctx, palmX, y + 26, time + seed * 0.5, isLeft ? 1 : -1);
      }

      // 4. Festive Onam bunting flags along bank border
      const flagGap = 32;
      const fOffset = (cameraDist * 0.92) % flagGap;
      const fx = isLeft ? bounds.left - 10 : bounds.right + 10;
      for (let y = -flagGap + fOffset; y < h + flagGap; y += flagGap) {
        ctx.fillStyle = Math.floor((cameraDist * 0.92 - y) / flagGap) % 2 === 0 ? '#f4c95d' : '#f08a24';
        ctx.beginPath();
        ctx.moveTo(fx, y);
        ctx.lineTo(fx, y + 14);
        ctx.lineTo(fx + (isLeft ? 8 : -8), y + 7);
        ctx.closePath();
        ctx.fill();
      }

      // 5. Glowing brass Vilakku oil-lamp lanterns along banks during Twilight Finale (Race 3)
      if (theme === 'twilight') {
        const lampGap = 96;
        const lOffset = (cameraDist * 0.92) % lampGap;
        const lx = isLeft ? bounds.left - 18 : bounds.right + 18;
        for (let y = -lampGap + lOffset; y < h + lampGap; y += lampGap) {
          const glowR = 26 + Math.sin(time * 7 + y) * 3;
          const lg = ctx.createRadialGradient(lx, y, 2, lx, y, glowR);
          lg.addColorStop(0, 'rgba(255, 224, 130, 0.85)');
          lg.addColorStop(0.5, 'rgba(240, 138, 36, 0.25)');
          lg.addColorStop(1, 'rgba(240, 138, 36, 0)');
          ctx.fillStyle = lg;
          ctx.beginPath();
          ctx.arc(lx, y, glowR, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#fff5c0';
          ctx.beginPath();
          ctx.arc(lx, y, 4.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  drawPalmTree(ctx, x, y, phase, dir) {
    const sway = Math.sin(phase * 1.4) * 5;
    ctx.save();
    ctx.translate(x + sway * 0.4, y);

    // Subtle ground shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
    ctx.beginPath();
    ctx.ellipse(dir * 14, 12, 26, 22, 0, 0, Math.PI * 2);
    ctx.fill();

    // 7 radiating lush green fronds
    const fronds = 7;
    for (let i = 0; i < fronds; i++) {
      const a = (Math.PI * 2 * i) / fronds + Math.sin(phase * 0.9 + i) * 0.06;
      ctx.save();
      ctx.rotate(a);
      ctx.fillStyle = i % 2 === 0 ? '#2f8a36' : '#40a843';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(18, -9, 36 + sway * 0.3, 0);
      ctx.quadraticCurveTo(18, 9, 0, 0);
      ctx.fill();
      ctx.restore();
    }

    // Cluster of coconuts at crown
    ctx.fillStyle = '#5c3b1e';
    ctx.beginPath();
    ctx.arc(-2, -1, 3.8, 0, Math.PI * 2);
    ctx.arc(3, 1, 3.4, 0, Math.PI * 2);
    ctx.arc(0, 4, 3.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  drawParticles(ctx, particles) {
    for (const p of particles) {
      const alpha = Math.max(0, 1 - p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (0.5 + alpha * 0.5), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  drawSpeedLines(ctx, w, h, time) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 232, 150, 0.42)';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 14; i++) {
      const lx = (i * 97 + Math.sin(time * 20 + i) * 20) % w;
      const ly = (time * 980 + i * 113) % (h + 120) - 60;
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(lx, ly + 48 + (i % 3) * 24);
      ctx.stroke();
    }
    ctx.restore();
  }

  /**
   * Compact right-edge vertical race minimap showing player & AI rivals.
   */
  drawProgressStrip(ctx, w, h, boats, raceLength) {
    const x = w - 22;
    const top = 86;
    const bottom = h - 120;
    const trackH = Math.max(120, bottom - top);

    ctx.save();
    ctx.fillStyle = 'rgba(6, 32, 29, 0.72)';
    ctx.strokeStyle = 'rgba(244, 201, 93, 0.5)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x - 10, top - 10, 20, trackH + 20, 10);
    ctx.fill();
    ctx.stroke();

    // Finish line dot
    ctx.fillStyle = '#ffe58f';
    ctx.fillRect(x - 6, top - 2, 12, 3);

    for (const boat of boats) {
      const pct = Math.max(0, Math.min(1, boat.distance / raceLength));
      const py = bottom - pct * trackH;
      ctx.fillStyle = boat.isPlayer ? '#ffe58f' : boat.bannerColor;
      ctx.beginPath();
      ctx.arc(x, py, boat.isPlayer ? 6 : 4.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  /**
   * Crystal-clear visual Beat Indicator:
   * A horizontal Chenda drum highway near the bottom of the screen with
   * converging beat markers, a pulsing center Hit Ring, streak progress pips
   * (10 Perfects -> Boost!), and snappy PERFECT / GOOD / MISS judgment text.
   */
  drawBeatIndicator(ctx, w, h, rhythm, clockTime, isBoosting) {
    // Positioned cleanly above the bottom ROW button so 10-Perfect boost pips never overlap!
    const cy = h - (w < 640 ? 140 : 134);
    const cx = w * 0.5;
    const halfSpan = Math.min(260, w * 0.36);
    const pxPerBeat = halfSpan / 2.6;

    ctx.save();

    // Translucent dark track pill
    ctx.fillStyle = 'rgba(6, 32, 29, 0.78)';
    ctx.strokeStyle = isBoosting ? '#ffe58f' : 'rgba(244, 201, 93, 0.45)';
    ctx.lineWidth = isBoosting ? 2.5 : 1.5;
    ctx.beginPath();
    ctx.roundRect(cx - halfSpan - 18, cy - 26, (halfSpan + 18) * 2, 52, 26);
    ctx.fill();
    ctx.stroke();

    // Converging beat markers from both left & right toward center drum!
    const markers = rhythm.getVisibleBeatMarkers(clockTime, 2.7, 0.25);
    for (const m of markers) {
      if (m.offsetBeats < -0.15) continue;
      const distX = m.offsetBeats * pxPerBeat;
      if (distX > halfSpan) continue;
      const alpha = Math.max(0.15, Math.min(1, 1 - Math.abs(m.offsetBeats) / 2.8));

      for (const side of [-1, 1]) {
        const mx = cx + side * distX;
        const barH = m.isBarStart ? 28 : 20;
        ctx.fillStyle = m.isBarStart
          ? `rgba(255, 229, 143, ${alpha})`
          : `rgba(240, 138, 36, ${alpha * 0.9})`;
        ctx.beginPath();
        ctx.roundRect(mx - 4, cy - barH * 0.5, 8, barH, 4);
        ctx.fill();
      }
    }

    // Center Hit Drum Ring pulsing on every beat + tap flash
    const phase = rhythm.getBeatPhase(clockTime);
    const beatPulse = Math.pow(1 - phase, 3) * 0.24;
    const tapFlash = rhythm.lastTapFlash;
    const ringR = 23 + beatPulse * 14 + tapFlash * 8;

    ctx.fillStyle = isBoosting
      ? 'rgba(255, 213, 95, 0.4)'
      : `rgba(244, 201, 93, ${0.14 + tapFlash * 0.35})`;
    ctx.beginPath();
    ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = isBoosting ? '#fff3b0' : '#f4c95d';
    ctx.lineWidth = 3 + tapFlash * 2;
    ctx.beginPath();
    ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
    ctx.stroke();

    // Inner drum icon dot
    ctx.fillStyle = '#fff8ea';
    ctx.font = '900 10px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('HIT', cx, cy);

    // 10-Perfect Boost progress dots just beneath highway
    const dotCount = STREAK_FOR_BOOST;
    const activeDots = isBoosting ? dotCount : Math.min(dotCount, rhythm.perfectStreak % STREAK_FOR_BOOST);
    const dotGap = 14;
    const startDotX = cx - ((dotCount - 1) * dotGap) * 0.5;
    for (let i = 0; i < dotCount; i++) {
      ctx.fillStyle = i < activeDots ? '#ffe58f' : 'rgba(255, 255, 255, 0.2)';
      ctx.beginPath();
      ctx.arc(startDotX + i * dotGap, cy + 36, i < activeDots ? 4 : 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Crisp timing judgment text right above center drum
    if (rhythm.lastJudgment) {
      const j = rhythm.lastJudgment;
      const alpha = Math.max(0, 1 - j.age / 0.72);
      const lift = j.age * 34;
      const color =
        j.kind === 'perfect' ? '#ffe58f' : j.kind === 'good' ? '#7ef5c0' : '#ff8c8c';
      const text =
        j.kind === 'perfect' ? 'PERFECT!' : j.kind === 'good' ? 'GOOD' : 'MISS';

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = '900 22px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.65)';
      ctx.lineWidth = 4;
      ctx.strokeText(text, cx, cy - 42 - lift);
      ctx.fillStyle = color;
      ctx.fillText(text, cx, cy - 42 - lift);

      if (j.hint) {
        ctx.font = '800 11px system-ui, sans-serif';
        ctx.fillStyle = '#fff8ea';
        ctx.fillText(j.hint, cx, cy - 24 - lift);
      }
      ctx.restore();
    }

    ctx.restore();
  }
}

/**
 * Draws a vibrant procedural Kerala Onam Pookalam (circular floral rangoli)
 * directly onto the Finish / Results overlay canvas.
 */
export function drawPookalam(canvas, theme = 'morning') {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const size = canvas.width;
  const cx = size * 0.5;
  const cy = size * 0.5;
  const maxR = size * 0.46;

  ctx.clearRect(0, 0, size, size);

  const palettes = {
    morning: ['#2f7a38', '#d94646', '#f08a24', '#f4c95d', '#fff8ea', '#ff6b9e'],
    golden: ['#1e6b54', '#b83b5e', '#f08a24', '#ffd36b', '#fff5dc', '#f5a962'],
    twilight: ['#243b6b', '#9d2c7a', '#e85d75', '#f4c95d', '#fff8ea', '#7be3ff'],
  };
  const pal = palettes[theme] ?? palettes.morning;

  const rings = [
    { r: maxR, petals: 16, color: pal[0], shape: 'leaf' },
    { r: maxR * 0.88, petals: 20, color: pal[1], shape: 'petal' },
    { r: maxR * 0.74, petals: 16, color: pal[2], shape: 'petal' },
    { r: maxR * 0.58, petals: 16, color: pal[3], shape: 'petal' },
    { r: maxR * 0.42, petals: 12, color: pal[4], shape: 'petal' },
    { r: maxR * 0.27, petals: 10, color: pal[5], shape: 'dot' },
  ];

  for (const ring of rings) {
    // Solid floral bed backing
    ctx.fillStyle = ring.color;
    ctx.beginPath();
    ctx.arc(cx, cy, ring.r * 0.9, 0, Math.PI * 2);
    ctx.fill();

    for (let i = 0; i < ring.petals; i++) {
      const a = (Math.PI * 2 * i) / ring.petals;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(a);
      ctx.fillStyle = ring.color;

      if (ring.shape === 'leaf') {
        ctx.beginPath();
        ctx.moveTo(ring.r * 0.72, -10);
        ctx.quadraticCurveTo(ring.r * 1.05, 0, ring.r * 0.72, 10);
        ctx.closePath();
        ctx.fill();
      } else if (ring.shape === 'petal') {
        ctx.beginPath();
        ctx.ellipse(ring.r * 0.88, 0, ring.r * 0.14, ring.r * 0.18, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(ring.r * 0.78, 0, ring.r * 0.26, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  // Luminous golden center marigold bud
  ctx.fillStyle = '#ffe58f';
  ctx.beginPath();
  ctx.arc(cx, cy, maxR * 0.16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d94646';
  ctx.beginPath();
  ctx.arc(cx, cy, maxR * 0.08, 0, Math.PI * 2);
  ctx.fill();
}
