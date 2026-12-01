// LOOP//ZERO — the game shell: fixed-timestep loop, screen state machine,
// canvas button hit-testing, touch controls, and the debug hook used by tests.
// Screens: menu, howto, playing, levelComplete, gameover, victory.

import { START_LIVES, TILE } from './config.js';
import { LEVELS } from './levels.js';
import { World } from './world.js';
import { InputState } from './input.js';
import { SoundBank } from './audio.js';
import { Renderer, FIELD_X, FIELD_Y, CANVAS_W } from './render.js';
import { scoreLevelComplete, readBestScore, saveBestScore } from './scoring.js';
import { readShotMode, buildShotState } from './shots.js';

const TICK_MS = 1000 / 60;

function centerPanelButtonRect(lineCount, index, width) {
  const cy = 220 + lineCount * 30 + 40 + index * 62;
  return { x: CANVAS_W / 2 - width / 2, y: cy - 24, w: width, h: 48 };
}

function pointInRect(px, py, rect) {
  return px >= rect.x && px <= rect.x + rect.w && py >= rect.y && py <= rect.y + rect.h;
}

export class Game {
  constructor(canvas) {
    this.renderer = new Renderer(canvas);
    this.canvas = canvas;
    this.input = new InputState();
    this.sounds = new SoundBank();
    this.screen = 'menu';
    this.score = 0;
    this.lives = START_LIVES;
    this.levelIndex = 0;
    this.best = readBestScore();
    this.world = null;
    this.panelLines = [];
    this.frozen = false;
    this.accumulator = 0;
    this.lastFrame = 0;
    this.prevHasKey = false;
    this.prevParadoxWarned = false;

    this.input.attach();
    this.input.onFirstGesture = () => this.sounds.unlock();
    canvas.addEventListener('click', (event) => this.onCanvasClick(event));
    window.addEventListener('keydown', (event) => {
      if (event.code === 'KeyR' && this.screen === 'playing' && !this.frozen) {
        this.loadLevel(this.levelIndex);
      }
    });
    this.wireTouchControls();
    this.wireMuteButton();
  }

  // ---- run lifecycle ----

  startRun() {
    this.score = 0;
    this.lives = START_LIVES;
    this.levelIndex = 0;
    this.loadLevel(0);
    this.screen = 'playing';
    this.sounds.unlock();
  }

  loadLevel(index) {
    this.levelIndex = index;
    this.world = new World(index, LEVELS[index]);
    this.prevHasKey = false;
    this.panelLines = [];
  }

  nextLevel() {
    if (this.levelIndex + 1 >= LEVELS.length) {
      this.finishVictory();
      return;
    }
    this.loadLevel(this.levelIndex + 1);
    this.screen = 'playing';
  }

  finishVictory() {
    const isNewBest = saveBestScore(this.score);
    this.best = Math.max(this.best, this.score);
    this.screen = 'victory';
    this.sounds.levelComplete();
    this.panelLines = [
      `FINAL SCORE  ${this.score}`,
      isNewBest ? 'NEW BEST!' : `BEST  ${this.best}`,
      'All 12 levels cleared. Every loop made you stronger.',
      'The timeline holds — this time.',
    ];
  }

  finishGameOver() {
    const isNewBest = saveBestScore(this.score);
    this.best = Math.max(this.best, this.score);
    this.screen = 'gameover';
    this.sounds.gameOver();
    this.panelLines = [
      `FINAL SCORE  ${this.score}`,
      isNewBest ? 'NEW BEST!' : `BEST  ${this.best}`,
      `Reached LEVEL ${this.levelIndex + 1} of 12`,
      'Out of lives. The loop resets — try again.',
    ];
  }

  loseLife(cause, headline) {
    this.lives -= 1;
    this.sounds.death();
    this.renderer.addShake(10);
    this.renderer.particles.burst(
      FIELD_X + this.world.player.x * TILE,
      FIELD_Y + this.world.player.y * TILE,
      '#ef4444', 26, 4,
    );
    if (this.lives <= 0) {
      this.finishGameOver();
      return;
    }
    this.renderer.showFlash(headline, cause, '#ef4444');
    this.world.restartAfterDeath();
    this.prevHasKey = false;
  }

  // ---- one fixed tick while playing ----

  tick() {
    if (this.screen !== 'playing' || !this.world || this.frozen) return;
    if (this.input.consumeMute()) {
      const muted = this.sounds.toggleMute();
      this.updateMuteButton(muted);
    }
    const input = this.input.tickInput();
    if (input.mx !== 0 || input.my !== 0) this.sounds.moveBlip();
    const events = this.world.step(input);
    if (this.world.hasKey && !this.prevHasKey) this.sounds.keyPickup();
    this.prevHasKey = this.world.hasKey;
    if (events.flippedToggle) {
      this.sounds.switchFlip();
      this.renderer.particles.burst(
        FIELD_X + (events.flippedToggle.x + 0.5) * TILE,
        FIELD_Y + (events.flippedToggle.y + 0.5) * TILE,
        '#facc15', 14, 2.5,
      );
    }
    if (events.timeStolen > 0) {
      this.sounds.paradoxWarning();
      this.renderer.showFlash('TIME STOLEN', `-${events.timeStolen}s off the loop`, '#a3e635');
    }
    if (this.world.paradox.value > 70 && !this.prevParadoxWarned) {
      this.sounds.paradoxWarning();
      this.prevParadoxWarned = true;
    }
    if (this.world.paradox.value < 50) this.prevParadoxWarned = false;
    if (events.died) {
      this.loseLife(events.died, 'YOU DIED');
      return;
    }
    if (events.collapseCause) {
      this.sounds.collapse();
      this.loseLife(`paradox 100% — ${events.collapseCause}`, 'TIMELINE COLLAPSED');
      return;
    }
    if (events.loopEnded) {
      this.sounds.loopReset();
      this.sounds.ghostSpawn();
      this.renderer.showFlash(
        `LOOP ${this.world.loopsUsed}`,
        events.endedEarly ? 'Banked early — your ghost repeats this loop' : 'Time ran out — your ghost repeats this loop',
        '#f472b6',
      );
    }
    if (events.levelComplete) {
      const result = scoreLevelComplete({
        secondsLeft: this.world.timer.secondsLeft,
        loopsUsed: this.world.loopsUsed,
        ghostsHelped: this.world.ghostsHelpedCount,
        paradox: this.world.paradox.value,
        deaths: this.world.deaths,
      });
      this.score += result.total;
      const isBest = this.score > this.best;
      if (isBest) {
        saveBestScore(this.score);
        this.best = this.score;
      }
      const b = result.breakdown;
      this.screen = 'levelComplete';
      this.sounds.levelComplete();
      this.renderer.particles.burst(
        FIELD_X + this.world.exit.x * TILE,
        FIELD_Y + this.world.exit.y * TILE,
        '#4ade80', 30, 4,
      );
      this.panelLines = [
        `LEVEL ${this.levelIndex + 1} CLEAR  •  +${result.total} points`,
        `Time ${b.timeBonus}  •  Loops ${b.loopBonus}  •  Ghost help ${b.ghostBonus}`,
        `Paradox -${b.paradoxPenalty}  •  Deaths -${b.deathPenalty}`,
        `TOTAL SCORE  ${this.score}${isBest ? '  —  NEW BEST!' : ''}`,
      ];
    }
  }

  // ---- frame loop ----

  frame(now) {
    if (!this.lastFrame) this.lastFrame = now;
    const elapsed = Math.min(250, now - this.lastFrame);
    this.lastFrame = now;
    this.accumulator += elapsed;
    let steps = 0;
    while (this.accumulator >= TICK_MS && steps < 5) {
      this.tick();
      this.accumulator -= TICK_MS;
      steps += 1;
    }
    if (steps === 5) this.accumulator = 0;
    // Enter / click confirm advances end screens.
    if (this.input.consumeConfirm()) this.confirm();
    this.renderer.render({
      screen: this.screen,
      world: this.world,
      score: this.score,
      lives: this.lives,
      levelIndex: this.levelIndex,
      best: this.best,
      panelLines: this.panelLines,
      timeMs: now,
    });
    requestAnimationFrame((t) => this.frame(t));
  }

  confirm() {
    if (this.frozen) return;
    if (this.screen === 'menu') this.startRun();
    else if (this.screen === 'howto') this.screen = 'menu';
    else if (this.screen === 'levelComplete') this.nextLevel();
    else if (this.screen === 'gameover') this.startRun();
    else if (this.screen === 'victory') this.startRun();
  }

  onCanvasClick(event) {
    if (this.frozen) return;
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = this.canvas.width / rect.width;
    const scaleY = this.canvas.height / rect.height;
    const px = (event.clientX - rect.left) * scaleX;
    const py = (event.clientY - rect.top) * scaleY;
    this.sounds.unlock();
    if (this.screen === 'menu') {
      if (pointInRect(px, py, { x: CANVAS_W / 2 - 130, y: 332, w: 260, h: 56 })) this.startRun();
      else if (pointInRect(px, py, { x: CANVAS_W / 2 - 130, y: 412, w: 260, h: 48 })) this.screen = 'howto';
    } else if (this.screen === 'howto') {
      if (pointInRect(px, py, { x: CANVAS_W / 2 - 110, y: 516, w: 220, h: 48 })) this.screen = 'menu';
    } else if (this.screen === 'levelComplete') {
      if (pointInRect(px, py, centerPanelButtonRect(this.panelLines.length, 0, 260))) this.nextLevel();
    } else if (this.screen === 'gameover') {
      if (pointInRect(px, py, centerPanelButtonRect(this.panelLines.length, 0, 260))) this.startRun();
      else if (pointInRect(px, py, centerPanelButtonRect(this.panelLines.length, 1, 260))) this.screen = 'menu';
    } else if (this.screen === 'victory') {
      if (pointInRect(px, py, centerPanelButtonRect(this.panelLines.length, 0, 260))) this.startRun();
      else if (pointInRect(px, py, centerPanelButtonRect(this.panelLines.length, 1, 260))) this.screen = 'menu';
    }
  }

  // ---- touch controls and mute ----

  wireTouchControls() {
    const joy = document.getElementById('joystick');
    const knob = document.getElementById('joyKnob');
    const act = document.getElementById('actBtn');
    if (!joy || !knob || !act) return;
    let joyId = null;
    const updateKnob = (clientX, clientY) => {
      const rect = joy.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      let dx = (clientX - cx) / (rect.width / 2);
      let dy = (clientY - cy) / (rect.height / 2);
      const len = Math.hypot(dx, dy);
      if (len > 1) { dx /= len; dy /= len; }
      knob.style.transform = `translate(${dx * 28}px, ${dy * 28}px)`;
      this.input.setJoystick(dx, dy, true);
    };
    joy.addEventListener('pointerdown', (event) => {
      joyId = event.pointerId;
      joy.setPointerCapture(joyId);
      updateKnob(event.clientX, event.clientY);
    });
    joy.addEventListener('pointermove', (event) => {
      if (event.pointerId === joyId) updateKnob(event.clientX, event.clientY);
    });
    const release = (event) => {
      if (event.pointerId !== joyId) return;
      joyId = null;
      knob.style.transform = 'translate(0, 0)';
      this.input.setJoystick(0, 0, false);
    };
    joy.addEventListener('pointerup', release);
    joy.addEventListener('pointercancel', release);
    act.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      this.input.queueAct();
    });
  }

  wireMuteButton() {
    const btn = document.getElementById('muteBtn');
    if (!btn) return;
    btn.addEventListener('click', () => {
      this.sounds.unlock();
      this.updateMuteButton(this.sounds.toggleMute());
    });
  }

  updateMuteButton(muted) {
    const btn = document.getElementById('muteBtn');
    if (btn) btn.textContent = muted ? '🔇 MUTED' : '🔊 SOUND';
  }

  // ---- boot ----

  start() {
    const shot = readShotMode();
    if (shot) {
      const state = buildShotState(shot);
      this.screen = state.screen;
      this.levelIndex = state.levelIndex;
      this.score = state.score;
      this.lives = state.lives;
      this.best = state.best;
      this.world = state.world;
      this.panelLines = state.panelLines;
      this.frozen = true;
    }
    requestAnimationFrame((t) => this.frame(t));
  }
}

// Boot the game and expose a small debug hook for automated tests.
const canvas = document.getElementById('game');
const game = new Game(canvas);
game.start();
window.LZ = {
  game,
  get screen() { return game.screen; },
  get score() { return game.score; },
  get lives() { return game.lives; },
  get levelIndex() { return game.levelIndex; },
  get world() { return game.world; },
  startRun: () => game.startRun(),
  loadLevel: (i) => game.loadLevel(i),
};
