// LOOP//ZERO — ghosts: finished loops that replay their recording every loop.
// A ghost is translucent, colour-coded by its loop number, and leaves a fading trail.
// Ghosts press plates and flip switches by standing on them, exactly like the player did.

import { COLORS, PLAYER_RADIUS_TILES } from './config.js';

export class Ghost {
  constructor(recording, loopNumber) {
    this.recording = recording;
    this.loopNumber = loopNumber;
    this.color = COLORS.ghostColors[(loopNumber - 1) % COLORS.ghostColors.length];
    this.x = recording.startX;
    this.y = recording.startY;
    this.tick = 0;
    this.trail = [];
    this.currentTile = { x: Math.floor(this.x), y: Math.floor(this.y) };
    this.helpedThisLevel = false; // pressed a plate or switch at least once
  }

  /** Advance one tick: apply the recorded input for this tick, like a player would. */
  step(moveEntity) {
    const input = this.recording.inputAt(this.tick);
    moveEntity(this, input.mx, input.my);
    this.tick += 1;
    this.trail.push({ x: this.x, y: this.y, life: 1 });
    if (this.trail.length > 40) this.trail.shift();
    for (const p of this.trail) p.life -= 0.03;
    this.trail = this.trail.filter((p) => p.life > 0);
    this.currentTile = { x: Math.floor(this.x), y: Math.floor(this.y) };
    return input;
  }

  /** Reset to the start of the loop so the replay begins again. */
  rewind() {
    this.x = this.recording.startX;
    this.y = this.recording.startY;
    this.tick = 0;
    this.trail = [];
    this.currentTile = { x: Math.floor(this.x), y: Math.floor(this.y) };
  }

  get radiusTiles() {
    return PLAYER_RADIUS_TILES;
  }
}

/** Tile distance between two tile-space positions. */
export function tileDistance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}
