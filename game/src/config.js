// LOOP//ZERO — shared constants: tile size, timing, colours, speeds.
// One job: every number the rest of the game agrees on lives here.

export const TILE = 40; // pixels per tile
export const COLS = 16; // level grid width in tiles
export const ROWS = 12; // level grid height in tiles
export const PLAY_W = COLS * TILE; // 640
export const PLAY_H = ROWS * TILE; // 480
export const TICKS_PER_SECOND = 60;
export const DEFAULT_LOOP_SECONDS = 20;
export const MAX_GHOSTS = 6;
export const START_LIVES = 3;
export const PLAYER_SPEED_TILES = 4.0; // tiles per second
export const PLAYER_RADIUS_TILES = 0.32;
export const ENEMY_TOUCH_TILES = 0.6; // distance that kills the player
export const GHOST_CONTACT_TILES = 0.55; // ghost this close feeds paradox
export const DOOR_GRACE_TICKS = 36; // 0.6s a pressure door stays open after release
export const PARADOX_SAME_TILE_PER_TICK = 0.15;
export const PARADOX_CONTACT_PER_TICK = 0.5;
export const TIME_EATER_DRAIN_RADIUS_TILES = 1.5;
export const TIME_EATER_TOUCH_SECONDS = 3;

export const COLORS = {
  background: '#050510',
  gridLine: 'rgba(56, 189, 248, 0.10)',
  wall: '#1e293b',
  wallEdge: '#38bdf8',
  floor: '#0b1026',
  player: '#22d3ee',
  playerCore: '#ecfeff',
  exit: '#4ade80',
  exitGlow: 'rgba(74, 222, 128, 0.35)',
  switchToggle: '#facc15',
  plate: '#fb923c',
  door: '#f59e0b',
  keyDoor: '#a78bfa',
  key: '#fde047',
  hazard: '#ef4444',
  laserOn: '#f43f5e',
  laserOff: 'rgba(244, 63, 94, 0.18)',
  gate: '#38bdf8',
  sentinel: '#fb923c',
  hunter: '#ef4444',
  timeEater: '#a3e635',
  ghostColors: ['#f472b6', '#facc15', '#34d399', '#60a5fa', '#f97316', '#e879f9'],
  paradox: '#f43f5e',
  text: '#e2e8f0',
  muted: '#94a3b8',
  accent: '#22d3ee',
  gold: '#facc15',
};

export const BEST_KEY = 'loopzero_best_score';
