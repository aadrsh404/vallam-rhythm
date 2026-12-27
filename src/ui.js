/**
 * ui.js — Lightweight DOM UI controller for Vallam Rhythm menus, HUD, and results.
 */

export class GameUI {
  constructor() {
    this.hud = document.getElementById('race-hud');
    this.touchControls = document.getElementById('touch-controls');
    this.menuOverlay = document.getElementById('menu-overlay');
    this.tutorialOverlay = document.getElementById('tutorial-overlay');
    this.pauseOverlay = document.getElementById('pause-overlay');
    this.resultsOverlay = document.getElementById('results-overlay');
    this.countdownOverlay = document.getElementById('countdown-overlay');

    this.elPos = document.getElementById('hud-position');
    this.elSyncVal = document.getElementById('hud-sync-val');
    this.elSyncFill = document.getElementById('hud-sync-fill');
    this.elTimer = document.getElementById('hud-timer');
    this.elStreak = document.getElementById('hud-streak');
    this.elBoost = document.getElementById('hud-boost-banner');

    this.elCountdownNum = document.getElementById('countdown-number');
    this.elCountdownSub = document.getElementById('countdown-sub');

    this.elMute = document.getElementById('btn-mute');
    this.elMenuMute = document.getElementById('btn-menu-mute');
    this.elMenuBest = document.getElementById('menu-best-time');
    this.elStartBtn = document.getElementById('btn-start');
    this.elRaceSelector = document.getElementById('race-selector');
    this.elNextRaceBtn = document.getElementById('btn-next-race');

    this.elResEyebrow = document.getElementById('results-eyebrow');
    this.elResTitle = document.getElementById('results-title');
    this.elResSub = document.getElementById('results-subtitle');
    this.elResTime = document.getElementById('res-time');
    this.elResBest = document.getElementById('res-best');
    this.elResAcc = document.getElementById('res-accuracy');
    this.elResStreak = document.getElementById('res-streak');
    this.elResBreakdown = document.getElementById('res-breakdown');
  }

  hideAllOverlays() {
    this.menuOverlay.classList.add('hidden');
    this.tutorialOverlay.classList.add('hidden');
    this.pauseOverlay.classList.add('hidden');
    this.resultsOverlay.classList.add('hidden');
    this.countdownOverlay.classList.add('hidden');
  }

  showMenu() {
    this.hideAllOverlays();
    this.hud.classList.add('hidden');
    this.touchControls.classList.add('hidden');
    this.menuOverlay.classList.remove('hidden');
  }

  showTutorial() {
    this.hideAllOverlays();
    this.hud.classList.add('hidden');
    this.touchControls.classList.add('hidden');
    this.tutorialOverlay.classList.remove('hidden');
  }

  showCountdown(numberText, subtitle) {
    this.hideAllOverlays();
    this.hud.classList.remove('hidden');
    this.touchControls.classList.remove('hidden');
    this.elCountdownNum.textContent = numberText;
    this.elCountdownSub.textContent = subtitle;
    this.countdownOverlay.classList.remove('hidden');
  }

  showRacing() {
    this.hideAllOverlays();
    this.hud.classList.remove('hidden');
    this.touchControls.classList.remove('hidden');
  }

  showPaused() {
    this.hideAllOverlays();
    this.hud.classList.remove('hidden');
    this.touchControls.classList.add('hidden');
    this.pauseOverlay.classList.remove('hidden');
  }

  showResults(data) {
    this.hideAllOverlays();
    this.hud.classList.add('hidden');
    this.touchControls.classList.add('hidden');

    const ordinal = formatOrdinal(data.placement);
    this.elResEyebrow.textContent = data.newlyUnlockedRaceName
      ? `UNLOCKED: ${data.newlyUnlockedRaceName.toUpperCase()}!`
      : `RACE ${data.raceId} · ${data.raceName.toUpperCase()}`;
    this.elResTitle.textContent = `${ordinal} Place!`;
    this.elResSub.textContent = data.newlyUnlockedRaceName
      ? `Next race unlocked — ready to row faster?`
      : data.placement === 1
        ? 'The backwaters roar with joy — your crew ruled the river!'
        : data.placement === 2
          ? 'So close to the trophy! Lock in 10 Perfects for the Surge boost.'
          : 'Stay on the Chenda beat and steer clear of the floating teak logs!';

    if (this.elNextRaceBtn) {
      if (data.hasNextRace) {
        this.elNextRaceBtn.classList.remove('hidden');
        this.elNextRaceBtn.textContent = `Next: ${data.nextRaceName} →`;
      } else {
        this.elNextRaceBtn.classList.add('hidden');
      }
    }

    this.elResTime.textContent = `${data.timeSec.toFixed(1)}s`;
    this.elResBest.textContent = `${data.bestTimeSec.toFixed(1)}s`;
    this.elResAcc.textContent = `${data.accuracy}%`;
    this.elResStreak.textContent = `${data.maxStreak}`;
    this.elResBreakdown.textContent = `Perfect: ${data.perfect} · Good: ${data.good} · Miss: ${data.miss}`;

    this.resultsOverlay.classList.remove('hidden');
  }

  updateHud({ position, sync, elapsed, streak, isBoosting }) {
    this.elPos.textContent = formatOrdinal(position);
    const roundedSync = Math.round(sync);
    this.elSyncVal.textContent = `${roundedSync}%`;
    this.elSyncFill.style.width = `${roundedSync}%`;
    this.elTimer.textContent = `${elapsed.toFixed(1)}s`;
    this.elStreak.textContent = `${streak}×`;
    this.elBoost.classList.toggle('hidden', !isBoosting);
  }

  setMutedState(muted) {
    this.elMute.textContent = muted ? '🔇' : '🔊';
    this.elMenuMute.textContent = muted ? 'Sound: Off' : 'Sound: On';
  }

  updateRaceSelector({ races, selectedIndex, unlockedMaxIndex, bestTimes, bestPlaces }) {
    if (!this.elRaceSelector) return;
    const buttons = this.elRaceSelector.querySelectorAll('[data-race-index]');
    buttons.forEach((btn) => {
      const idx = Number(btn.dataset.raceIndex);
      const race = races[idx];
      if (!race) return;
      const unlocked = idx <= unlockedMaxIndex;
      const selected = idx === selectedIndex;
      const bestPlace = bestPlaces[idx];
      const bestTime = bestTimes[idx];

      btn.disabled = !unlocked;
      btn.classList.toggle('active', selected);
      btn.classList.toggle('locked', !unlocked);

      const numEl = btn.querySelector('.race-num');
      const bpmEl = btn.querySelector('.race-bpm');
      if (numEl) {
        const crown = bestPlace === 1 ? ' 🏆' : bestPlace ? ` · ${formatOrdinal(bestPlace)}` : '';
        numEl.textContent = `RACE ${race.id}${crown}`;
      }
      if (bpmEl) {
        bpmEl.textContent = unlocked
          ? bestTime !== null
            ? `${race.bpm} BPM · ${bestTime.toFixed(1)}s`
            : `${race.bpm} BPM · Ready`
          : `🔒 Finish Race ${race.id - 1}`;
      }
    });

    if (this.elStartBtn && races[selectedIndex]) {
      this.elStartBtn.textContent = `Start Race ${races[selectedIndex].id}`;
    }
  }

  setMenuBestTime(bestSec, raceId = 1) {
    this.elMenuBest.textContent =
      bestSec !== null ? `Race ${raceId} Best Time: ${bestSec.toFixed(1)}s` : `Race ${raceId} Best Time: —`;
  }
}

function formatOrdinal(n) {
  if (n === 1) return '1st';
  if (n === 2) return '2nd';
  if (n === 3) return '3rd';
  return `${n}th`;
}
