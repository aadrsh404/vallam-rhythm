/**
 * main.js — Entry point & input bindings for Vallam Rhythm.
 *
 * Connects keyboard controls, desktop mouse clicks, and multi-touch mobile buttons
 * to the VallamGame simulation loop.
 */

import { VallamGame } from './game.js';
import { GameUI } from './ui.js';

function bootstrap() {
  const canvas = document.getElementById('game-canvas');
  if (!canvas) throw new Error('Missing #game-canvas element');

  const ui = new GameUI();
  const game = new VallamGame(canvas, ui);

  window.addEventListener('resize', () => game.handleResize());

  // ---- Menu & Overlay Buttons ----
  bindClick('btn-start', () => game.startRace());
  bindClick('btn-tutorial', () => game.showTutorial());
  bindClick('btn-tut-start', () => game.startRace());
  bindClick('btn-tut-back', () => game.showMenu());
  bindClick('btn-menu-mute', () => game.toggleMute());

  bindClick('btn-mute', () => game.toggleMute());
  bindClick('btn-pause', () => game.togglePause());
  bindClick('btn-resume', () => game.togglePause());
  bindClick('btn-pause-restart', () => game.startRace());
  bindClick('btn-pause-menu', () => game.showMenu());

  bindClick('btn-race-again', () => game.startRace());
  bindClick('btn-next-race', () => game.startNextRace());
  bindClick('btn-results-menu', () => game.showMenu());
  bindClick('btn-unlock-all', () => game.unlockAllRaces());

  // Race selector cards on Start Menu
  const selector = document.getElementById('race-selector');
  if (selector) {
    selector.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-race-index]');
      if (!btn || btn.disabled) return;
      game.selectRace(Number(btn.dataset.raceIndex));
    });
  }

  // ---- Mobile / Touch Controls ----
  bindHoldButton('btn-steer-left', (down) => game.setSteerLeft(down));
  bindHoldButton('btn-steer-right', (down) => game.setSteerRight(down));

  const rowBtn = document.getElementById('btn-beat-tap');
  if (rowBtn) {
    rowBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      rowBtn.classList.add('pressed');
      game.onBeatInput();
    });
    const release = () => rowBtn.classList.remove('pressed');
    rowBtn.addEventListener('pointerup', release);
    rowBtn.addEventListener('pointercancel', release);
    rowBtn.addEventListener('pointerleave', release);
  }

  // Tapping directly on the water canvas also triggers a beat stroke during racing
  canvas.addEventListener('pointerdown', (e) => {
    if (game.phase === 'racing') {
      e.preventDefault();
      game.onBeatInput();
    }
  });

  // ---- Keyboard Controls ----
  window.addEventListener('keydown', (e) => {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
      game.setSteerLeft(true);
    } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
      game.setSteerRight(true);
    } else if (e.code === 'Space') {
      e.preventDefault();
      if (!e.repeat) {
        if (game.phase === 'racing') {
          game.onBeatInput();
        } else if (game.phase === 'menu') {
          game.startRace();
        }
      }
    } else if ((e.code === 'Escape' || e.code === 'KeyP') && !e.repeat) {
      game.togglePause();
    } else if (e.code === 'KeyM' && !e.repeat) {
      game.toggleMute();
    } else if (e.code === 'KeyR' && !e.repeat && (game.phase === 'racing' || game.phase === 'paused')) {
      game.startRace();
    }
  });

  window.addEventListener('keyup', (e) => {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
      game.setSteerLeft(false);
    } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
      game.setSteerRight(false);
    }
  });

  // Safety: clear held steering if window loses focus
  window.addEventListener('blur', () => {
    game.setSteerLeft(false);
    game.setSteerRight(false);
  });

  // Small debug hook for QA
  window.__VALLAM_GAME__ = game;

  game.startLoop();
}

function bindClick(id, handler) {
  const el = document.getElementById(id);
  if (el) el.addEventListener('click', handler);
}

function bindHoldButton(id, onChange) {
  const el = document.getElementById(id);
  if (!el) return;

  const down = (e) => {
    e.preventDefault();
    el.classList.add('pressed');
    onChange(true);
  };
  const up = (e) => {
    e.preventDefault();
    el.classList.remove('pressed');
    onChange(false);
  };

  el.addEventListener('pointerdown', down);
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', up);
  el.addEventListener('pointerleave', up);
}

bootstrap();
