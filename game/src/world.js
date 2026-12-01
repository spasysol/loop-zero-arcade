// LOOP//ZERO — the world: one level's live state. Pure logic, no DOM, so it can be
// stepped in tests. Owns the player, the ghosts, the enemies, the timer, the paradox
// meter, and every tile device (switches, doors, keys, hazards, lasers, gates).
// Fixed timestep: the game calls step() exactly 60 times a second.

import {
  COLS, ROWS, TICKS_PER_SECOND, PLAYER_SPEED_TILES, PLAYER_RADIUS_TILES,
  ENEMY_TOUCH_TILES, MAX_GHOSTS, DOOR_GRACE_TICKS,
} from './config.js';
import { parseLevel, levelLoopTicks } from './levels.js';
import { LoopRecorder, LoopTimer } from './loop.js';
import { Ghost } from './ghost.js';
import { Sentinel, Hunter, TimeEater } from './enemies.js';
import { ParadoxMeter } from './paradox.js';

const LASER_PERIOD_TICKS = 180; // 3s cycle: 1.5s lit, 1.5s dark
const GATE_PERIOD_TICKS = 240; // 4s cycle: 2s shut, 2s open

export class World {
  constructor(levelIndex, def) {
    this.levelIndex = levelIndex;
    this.def = def;
    const parsed = parseLevel(def);
    this.tiles = parsed.tiles;
    this.spawn = parsed.spawn;
    this.exit = parsed.exit;
    this.toggles = parsed.toggles;
    this.plates = parsed.plates;
    this.doors = parsed.doors;
    this.plateDoors = parsed.plateDoors;
    this.key = parsed.key;
    this.keyDoors = parsed.keyDoors;
    this.hazards = parsed.hazards;
    this.lasers = parsed.lasers;
    this.gates = parsed.gates;

    this.sentinels = (def.sentinels || []).map((s) => new Sentinel(s.path, s.speedTiles));
    this.hunters = (def.hunters || []).map((h) => new Hunter(h.x, h.y, h.speedTiles));
    this.eaters = (def.eaters || []).map((e) => new TimeEater(e.x, e.y));

    // Fast lookup of a dynamic device by tile coordinate.
    this.doorAt = new Map();
    for (const d of this.doors) this.doorAt.set(`${d.x},${d.y}`, d);
    this.plateDoorAt = new Map();
    for (const d of this.plateDoors) this.plateDoorAt.set(`${d.x},${d.y}`, d);
    this.keyDoorAt = new Map();
    for (const d of this.keyDoors) this.keyDoorAt.set(`${d.x},${d.y}`, d);
    this.gateAt = new Map();
    for (const g of this.gates) this.gateAt.set(`${g.x},${g.y}`, g);
    this.toggleAt = new Map();
    for (const t of this.toggles) this.toggleAt.set(`${t.x},${t.y}`, t);
    this.plateAt = new Map();
    for (const p of this.plates) this.plateAt.set(`${p.x},${p.y}`, p);

    this.player = {
      x: this.spawn.x, y: this.spawn.y,
      radiusTiles: PLAYER_RADIUS_TILES,
      onToggle: null,
    };
    this.ghosts = [];
    this.recorder = new LoopRecorder(this.spawn.x, this.spawn.y);
    this.timer = new LoopTimer(def.loopSeconds || 20);
    this.paradox = new ParadoxMeter();
    this.paradoxGraceTicks = 90;
    this.loopTick = 0;
    this.loopsUsed = 1;
    this.deaths = 0;
    this.hasKey = false;
    this.eaterNear = false;
  }

  // ---- tiles ----

  tileChar(tx, ty) {
    if (tx < 0 || ty < 0 || tx >= COLS || ty >= ROWS) return '#';
    return this.tiles[ty][tx];
  }

  gateOpen(gate) {
    const phase = (this.loopTick + gate.phase * 120) % GATE_PERIOD_TICKS;
    return phase >= 120; // shut 2s, open 2s
  }

  laserLit(laser) {
    const phase = (this.loopTick + laser.phase * 45) % LASER_PERIOD_TICKS;
    return phase < 90; // lit 1.5s, dark 1.5s
  }

  isSolidTile(tx, ty) {
    const c = this.tileChar(tx, ty);
    if (c === '#') return true;
    if (c === 'D') {
      const door = this.doorAt.get(`${tx},${ty}`);
      return !(door && this.toggles[door.switchIndex] && this.toggles[door.switchIndex].on);
    }
    if (c === 'd') {
      const door = this.plateDoorAt.get(`${tx},${ty}`);
      return !(door && door.open);
    }
    if (c === 'k') {
      const door = this.keyDoorAt.get(`${tx},${ty}`);
      return !(door && door.open);
    }
    if (c === 'G') {
      const gate = this.gateAt.get(`${tx},${ty}`);
      return gate ? !this.gateOpen(gate) : true;
    }
    return false;
  }

  circleHitsSolid(cx, cy, r) {
    const minTx = Math.floor(cx - r);
    const maxTx = Math.floor(cx + r);
    const minTy = Math.floor(cy - r);
    const maxTy = Math.floor(cy + r);
    for (let ty = minTy; ty <= maxTy; ty++) {
      for (let tx = minTx; tx <= maxTx; tx++) {
        if (!this.isSolidTile(tx, ty)) continue;
        const closestX = Math.max(tx, Math.min(cx, tx + 1));
        const closestY = Math.max(ty, Math.min(cy, ty + 1));
        if (Math.hypot(cx - closestX, cy - closestY) < r) return true;
      }
    }
    return false;
  }

  /** Move an entity by a -1/0/1 input vector, sliding along walls axis by axis. */
  moveEntity(entity, mx, my) {
    const speed = PLAYER_SPEED_TILES / TICKS_PER_SECOND;
    let dx = mx * speed;
    let dy = my * speed;
    if (dx !== 0 && dy !== 0) {
      dx *= Math.SQRT1_2;
      dy *= Math.SQRT1_2;
    }
    const r = entity.radiusTiles;
    if (dx !== 0 && !this.circleHitsSolid(entity.x + dx, entity.y, r)) entity.x += dx;
    if (dy !== 0 && !this.circleHitsSolid(entity.x, entity.y + dy, r)) entity.y += dy;
  }

  // ---- devices ----

  /** Edge-trigger toggle switches for one entity standing on a tile. */
  updateToggleFor(entity) {
    const tx = Math.floor(entity.x);
    const ty = Math.floor(entity.y);
    const toggle = this.toggleAt.get(`${tx},${ty}`) || null;
    if (toggle && entity.onToggle !== toggle) {
      toggle.on = !toggle.on;
      entity.onToggle = toggle;
      return toggle;
    }
    if (!toggle) entity.onToggle = null;
    return null;
  }

  updatePlatesAndDoors() {
    const standers = [this.player, ...this.ghosts];
    for (const plate of this.plates) {
      plate.pressed = standers.some(
        (e) => Math.floor(e.x) === plate.x && Math.floor(e.y) === plate.y,
      );
    }
    for (const door of this.plateDoors) {
      const plate = this.plates[door.plateIndex];
      if (plate && plate.pressed) {
        door.open = true;
        door.grace = DOOR_GRACE_TICKS;
      } else if (door.grace > 0) {
        door.grace -= 1;
        door.open = true;
      } else {
        door.open = false;
      }
    }
    for (const door of this.keyDoors) door.open = this.hasKey;
  }

  /** A ghost (or the player) standing on a plate or switch counts as helping. */
  markGhostHelp() {
    for (const ghost of this.ghosts) {
      const tx = Math.floor(ghost.x);
      const ty = Math.floor(ghost.y);
      if (this.plateAt.has(`${tx},${ty}`) || this.toggleAt.has(`${tx},${ty}`)) {
        ghost.helpedThisLevel = true;
      }
    }
  }

  get ghostsHelpedCount() {
    return this.ghosts.filter((g) => g.helpedThisLevel).length;
  }

  // ---- loop lifecycle ----

  /** Bank the finished loop as a ghost, then reset the world for a fresh loop. */
  endLoop() {
    const ghost = new Ghost(this.recorder, this.loopsUsed);
    this.ghosts.push(ghost);
    if (this.ghosts.length > MAX_GHOSTS) this.ghosts.shift();
    this.loopsUsed += 1;
    this.resetLoopState();
  }

  /** Reset everything a loop owns; ghosts survive, the player restarts at spawn. */
  resetLoopState() {
    this.player.x = this.spawn.x;
    this.player.y = this.spawn.y;
    this.player.onToggle = null;
    for (const ghost of this.ghosts) ghost.rewind();
    for (const t of this.toggles) t.on = false;
    for (const p of this.plates) p.pressed = false;
    for (const d of this.plateDoors) { d.open = false; d.grace = 0; }
    if (this.key) this.key.taken = false;
    this.hasKey = false;
    this.loopTick = 0;
    this.timer.reset(this.def.loopSeconds || 20);
    this.paradox.reset();
    this.paradoxGraceTicks = 90; // 1.5s at the start of a loop: ghosts walk out of spawn with you
    this.recorder = new LoopRecorder(this.spawn.x, this.spawn.y);
    this.eaterNear = false;
  }

  /** A death or a collapse: lose the current attempt, keep the ghosts. */
  restartAfterDeath() {
    this.deaths += 1;
    this.resetLoopState();
  }

  // ---- one fixed tick ----

  /**
   * Step the world one tick (1/60s) with the player's input for this tick.
   * Returns events: { died, collapseCause, loopEnded, endedEarly, levelComplete,
   *   timeStolen, flippedToggle }.
   */
  step(input) {
    const events = {
      died: null, collapseCause: '', loopEnded: false, endedEarly: false,
      levelComplete: false, timeStolen: 0, flippedToggle: null,
    };
    this.loopTick += 1;
    this.recorder.record(input);

    // Player movement, then ghosts replay their recording.
    this.moveEntity(this.player, input.mx, input.my);
    for (const ghost of this.ghosts) {
      ghost.step((entity, mx, my) => this.moveEntity(entity, mx, my));
    }

    // Switches flip on entry; plates and doors follow who stands where.
    const flipped = this.updateToggleFor(this.player);
    if (flipped) events.flippedToggle = flipped;
    for (const ghost of this.ghosts) this.updateToggleFor(ghost);
    this.updatePlatesAndDoors();
    this.markGhostHelp();

    // Key pickup belongs to the living player only.
    if (this.key && !this.key.taken
      && Math.floor(this.player.x) === this.key.x
      && Math.floor(this.player.y) === this.key.y) {
      this.key.taken = true;
      this.hasKey = true;
    }

    // Enemies move; a touch kills. The time eater drains the clock nearby.
    for (const s of this.sentinels) {
      s.step();
      if (s.touches(this.player)) events.died = 'caught by a SENTINEL';
    }
    for (const h of this.hunters) {
      h.step(this.player, (tx, ty) => this.isSolidTile(tx, ty));
      if (h.touches(this.player)) events.died = 'caught by a HUNTER';
    }
    this.eaterNear = false;
    for (const e of this.eaters) {
      const { near, stole } = e.step(this.player);
      if (near) this.eaterNear = true;
      if (stole > 0) {
        this.timer.stealSeconds(stole);
        events.timeStolen += stole;
      }
    }
    this.timer.drainMultiplier = this.eaterNear ? 2 : 1;

    // Hazards and lit lasers kill on overlap.
    const ptx = Math.floor(this.player.x);
    const pty = Math.floor(this.player.y);
    if (this.hazards.some((h) => h.x === ptx && h.y === pty)) events.died = 'spikes';
    if (!events.died) {
      for (const laser of this.lasers) {
        if (laser.x === ptx && laser.y === pty && this.laserLit(laser)) {
          events.died = 'laser beam';
          break;
        }
      }
    }
    if (events.died) return events;

    // Reaching the exit completes the level — before the clock can end the loop.
    if (ptx === Math.floor(this.exit.x) && pty === Math.floor(this.exit.y)) {
      events.levelComplete = true;
      return events;
    }

    // Paradox: sharing a tile with a ghost, or touching one, feeds the meter.
    // The first 1.5s of a loop are grace: every ghost starts at spawn with you.
    if (this.paradoxGraceTicks > 0) {
      this.paradoxGraceTicks -= 1;
    } else {
      const cause = this.paradox.feed(this.player, this.ghosts);
      if (this.paradox.collapsed) {
        events.collapseCause = cause || this.paradox.lastCause || 'ghost overlap';
        return events;
      }
    }

    // E / Space banks the loop early as a ghost; otherwise the clock ends it.
    if (input.act) {
      events.loopEnded = true;
      events.endedEarly = true;
      this.endLoop();
      return events;
    }
    if (this.timer.tick()) {
      events.loopEnded = true;
      this.endLoop();
    }
    return events;
  }
}
