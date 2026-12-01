// LOOP//ZERO — the time loop recorder. Records the player's input once per tick
// and plays it back verbatim, so a ghost repeats exactly what the player did.

/** One tick of input: -1/0/1 movement on each axis plus the interact edge. */
export function emptyInput() {
  return { mx: 0, my: 0, act: false };
}

/** A recording of one finished loop: where the player started and what they did each tick. */
export class LoopRecorder {
  constructor(startX, startY) {
    this.startX = startX;
    this.startY = startY;
    this.inputs = [];
  }

  record(input) {
    this.inputs.push({ mx: input.mx, my: input.my, act: input.act });
  }

  get length() {
    return this.inputs.length;
  }

  /** The input this recording holds for tick t; after the recording ends, stillness. */
  inputAt(tick) {
    if (tick < 0 || tick >= this.inputs.length) return emptyInput();
    return this.inputs[tick];
  }
}

/** The loop timer: counts down in ticks, reports when the loop ends. */
export class LoopTimer {
  constructor(loopSeconds) {
    this.totalTicks = Math.round(loopSeconds * 60);
    this.ticksLeft = this.totalTicks;
    this.drainMultiplier = 1;
  }

  reset(loopSeconds) {
    this.totalTicks = Math.round(loopSeconds * 60);
    this.ticksLeft = this.totalTicks;
    this.drainMultiplier = 1;
  }

  /** Advance one tick. Returns true when the loop just ended. */
  tick() {
    this.ticksLeft -= this.drainMultiplier;
    if (this.ticksLeft <= 0) {
      this.ticksLeft = 0;
      return true;
    }
    return false;
  }

  /** Seconds left, for the HUD and the score. */
  get secondsLeft() {
    return Math.max(0, this.ticksLeft / 60);
  }

  get fractionLeft() {
    return this.totalTicks === 0 ? 0 : this.ticksLeft / this.totalTicks;
  }

  /** The TIME EATER steals seconds straight off the clock. */
  stealSeconds(seconds) {
    this.ticksLeft = Math.max(0, this.ticksLeft - Math.round(seconds * 60));
  }
}
