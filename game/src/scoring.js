// LOOP//ZERO — scoring. A level pays for speed, for solving it in few loops,
// for ghosts that actually helped, and charges for paradox and deaths.
// The best score of the run survives in localStorage.

import { BEST_KEY } from './config.js';

const BASE_POINTS = 1000;
const TIME_POINT_PER_SECOND = 15;
const LOOP_BONUS_PER_SPARE_LOOP = 200;
const GHOST_HELP_POINTS = 150;
const PARADOX_POINT_EACH = 3;
const DEATH_POINTS = 100;

/** Points for completing one level. */
export function scoreLevelComplete({ secondsLeft, loopsUsed, ghostsHelped, paradox, deaths }) {
  const timeBonus = Math.round(secondsLeft) * TIME_POINT_PER_SECOND;
  const loopBonus = Math.max(0, 3 - loopsUsed) * LOOP_BONUS_PER_SPARE_LOOP;
  const ghostBonus = ghostsHelped * GHOST_HELP_POINTS;
  const paradoxPenalty = Math.round(paradox) * PARADOX_POINT_EACH;
  const deathPenalty = deaths * DEATH_POINTS;
  const total = BASE_POINTS + timeBonus + loopBonus + ghostBonus - paradoxPenalty - deathPenalty;
  return {
    total: Math.max(100, total),
    breakdown: { base: BASE_POINTS, timeBonus, loopBonus, ghostBonus, paradoxPenalty, deathPenalty },
  };
}

/** Read the saved best score (0 when nothing is saved or storage is unavailable). */
export function readBestScore() {
  try {
    return Number(window.localStorage.getItem(BEST_KEY) || 0) || 0;
  } catch {
    return 0;
  }
}

/** Save a new best score. Returns true when it beat the old best. */
export function saveBestScore(score) {
  const best = readBestScore();
  if (score <= best) return false;
  try {
    window.localStorage.setItem(BEST_KEY, String(score));
  } catch {
    // Storage may be unavailable in a sandboxed frame; the run still counts.
  }
  return true;
}
