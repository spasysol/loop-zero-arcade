// LOOP//ZERO — deterministic screenshot presets. `?shot=start|play|ghosts|gameover`
// jumps straight to a staged state so screenshots are repeatable: the world is
// frozen (no timer, no movement) and every number on screen is fixed.

import { World } from './world.js';
import { LoopRecorder } from './loop.js';
import { Ghost } from './ghost.js';
import { LEVELS } from './levels.js';
import { emptyInput } from './loop.js';

export const SHOT_MODES = ['start', 'play', 'ghosts', 'gameover'];

/** Read ?shot= from the URL; null when absent or unknown. */
export function readShotMode() {
  try {
    const mode = new URLSearchParams(window.location.search).get('shot');
    return SHOT_MODES.includes(mode) ? mode : null;
  } catch {
    return null;
  }
}

/**
 * Build the frozen state for a shot mode. Returns { screen, levelIndex, score,
 * lives, best, world, panelLines, frozen } — the same shape main.js renders.
 */
export function buildShotState(mode) {
  if (mode === 'start') {
    return { screen: 'menu', levelIndex: 0, score: 0, lives: 3, best: 2840, world: null, panelLines: [], frozen: true };
  }
  if (mode === 'play') {
    // Level 6 (SENTINEL): live play with an enemy on screen.
    const world = new World(5, LEVELS[5]);
    world.player.x = 8.5;
    world.player.y = 7.5;
    world.timer.ticksLeft = Math.round(14.3 * 60);
    world.loopsUsed = 1;
    return {
      screen: 'playing', levelIndex: 5, score: 1250, lives: 3, best: 2840,
      world, panelLines: [], frozen: true,
    };
  }
  if (mode === 'ghosts') {
    const world = new World(3, LEVELS[3]);
    // A ghost that walked to the plate and stood there: replay inputs that walk
    // from spawn (1.5, 1.5) to the plate (3.5, 3.5), then stand still.
    const recorder = new LoopRecorder(1.5, 1.5);
    const walkRight = { mx: 1, my: 0, act: false };
    const walkDown = { mx: 0, my: 1, act: false };
    const stand = emptyInput();
    for (let i = 0; i < 30; i++) recorder.record(walkRight);
    for (let i = 0; i < 30; i++) recorder.record(walkDown);
    for (let i = 0; i < 600; i++) recorder.record(stand);
    const ghost = new Ghost(recorder, 1);
    ghost.x = 3.5;
    ghost.y = 3.5;
    ghost.tick = 660;
    ghost.helpedThisLevel = true;
    ghost.currentTile = { x: 3, y: 3 };
    world.ghosts.push(ghost);
    world.plates[0].pressed = true;
    world.plateDoors[0].open = true;
    world.player.x = 4.5;
    world.player.y = 8.5;
    world.timer.ticksLeft = Math.round(9.6 * 60);
    world.loopsUsed = 2;
    world.paradox.value = 12;
    return {
      screen: 'playing', levelIndex: 3, score: 2100, lives: 3, best: 2840,
      world, panelLines: [], frozen: true,
    };
  }
  // gameover
  return {
    screen: 'gameover', levelIndex: 5, score: 2840, lives: 0, best: 2840,
    world: new World(5, LEVELS[5]),
    panelLines: [
      'FINAL SCORE  2840',
      'BEST  2840  —  NEW BEST!',
      'Reached LEVEL 6 of 12  •  4 ghosts used  •  2 deaths',
      'The timeline collapsed one time too many.',
    ],
    frozen: true,
  };
}
