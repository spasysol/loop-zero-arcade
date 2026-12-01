// LOOP//ZERO — the paradox meter. Paradox rises when the living player overlaps
// a ghost (same tile, or touching it). At 100% the timeline collapses: the level
// resets and a life is lost. The meter always names its cause so the rule is fair.

import { PARADOX_SAME_TILE_PER_TICK, PARADOX_CONTACT_PER_TICK, GHOST_CONTACT_TILES } from './config.js';

export class ParadoxMeter {
  constructor() {
    this.value = 0; // 0..100
    this.lastCause = '';
  }

  reset() {
    this.value = 0;
    this.lastCause = '';
  }

  /** Feed one tick of player/ghost proximity. Returns the cause string when it rose. */
  feed(player, ghosts) {
    let cause = '';
    for (const ghost of ghosts) {
      const sameTile = ghost.currentTile.x === Math.floor(player.x)
        && ghost.currentTile.y === Math.floor(player.y);
      const dx = ghost.x - player.x;
      const dy = ghost.y - player.y;
      const dist = Math.hypot(dx, dy);
      if (sameTile) {
        this.value += PARADOX_SAME_TILE_PER_TICK;
        cause = 'ghost overlap';
      } else if (dist < GHOST_CONTACT_TILES) {
        this.value += PARADOX_CONTACT_PER_TICK;
        cause = 'ghost contact';
      }
    }
    if (cause) this.lastCause = cause;
    if (this.value > 100) this.value = 100;
    return cause;
  }

  get collapsed() {
    return this.value >= 100;
  }

  get fraction() {
    return this.value / 100;
  }
}
