// LOOP//ZERO — the three enemy types. Exactly three, each with one readable job:
//   SENTINEL patrols a fixed path and never leaves it.
//   HUNTER chases the living player and ignores ghosts.
//   TIME EATER drifts near the player and drains the loop clock.

import { ENEMY_TOUCH_TILES, TIME_EATER_DRAIN_RADIUS_TILES, TIME_EATER_TOUCH_SECONDS } from './config.js';

function tileDistance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

/** Walk a waypoint path back and forth at a fixed tile speed. */
export class Sentinel {
  constructor(pathTiles, speedTiles) {
    this.path = pathTiles;
    this.speed = speedTiles / 60; // tiles per tick
    this.x = pathTiles[0][0] + 0.5;
    this.y = pathTiles[0][1] + 0.5;
    this.targetIndex = 1;
    this.forward = true;
  }

  step() {
    if (this.path.length < 2) return;
    const [tx, ty] = this.path[this.targetIndex];
    const targetX = tx + 0.5;
    const targetY = ty + 0.5;
    const dx = targetX - this.x;
    const dy = targetY - this.y;
    const dist = Math.hypot(dx, dy);
    if (dist <= this.speed) {
      this.x = targetX;
      this.y = targetY;
      if (this.forward) {
        this.targetIndex += 1;
        if (this.targetIndex >= this.path.length) {
          this.targetIndex = this.path.length - 2;
          this.forward = false;
        }
      } else {
        this.targetIndex -= 1;
        if (this.targetIndex < 0) {
          this.targetIndex = 1;
          this.forward = true;
        }
      }
    } else {
      this.x += (dx / dist) * this.speed;
      this.y += (dy / dist) * this.speed;
    }
  }

  touches(player) {
    return tileDistance(this.x, this.y, player.x, player.y) < ENEMY_TOUCH_TILES;
  }
}

/** Chase the living player at a fixed tile speed, stopping one step short of walls. */
export class Hunter {
  constructor(x, y, speedTiles) {
    this.x = x;
    this.y = y;
    this.speed = speedTiles / 60;
  }

  step(player, isSolidTile) {
    const dx = player.x - this.x;
    const dy = player.y - this.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 0.001) return;
    const stepX = (dx / dist) * this.speed;
    const stepY = (dy / dist) * this.speed;
    const nx = this.x + stepX;
    const ny = this.y + stepY;
    if (!isSolidTile(Math.floor(nx), Math.floor(this.y))) this.x = nx;
    if (!isSolidTile(Math.floor(this.x), Math.floor(ny))) this.y = ny;
  }

  touches(player) {
    return tileDistance(this.x, this.y, player.x, player.y) < ENEMY_TOUCH_TILES;
  }
}

/** Drift around its home tile; near the player it doubles the clock drain, and a
 *  touch steals seconds straight off the loop timer. */
export class TimeEater {
  constructor(x, y) {
    this.homeX = x;
    this.homeY = y;
    this.x = x;
    this.y = y;
    this.tick = 0;
    this.stealCooldown = 0;
  }

  step(player) {
    this.tick += 1;
    // A slow deterministic wander: a lissajous drift around home, no randomness.
    this.x = this.homeX + Math.sin(this.tick * 0.02) * 1.6;
    this.y = this.homeY + Math.sin(this.tick * 0.013 + 1.7) * 1.2;
    if (this.stealCooldown > 0) this.stealCooldown -= 1;
    const dist = tileDistance(this.x, this.y, player.x, player.y);
    const near = dist < TIME_EATER_DRAIN_RADIUS_TILES;
    let stole = 0;
    if (near && dist < ENEMY_TOUCH_TILES && this.stealCooldown === 0) {
      stole = TIME_EATER_TOUCH_SECONDS;
      this.stealCooldown = 60;
    }
    return { near, stole };
  }
}
