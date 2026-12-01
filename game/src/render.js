// LOOP//ZERO — rendering: everything the player sees is drawn on one canvas.
// Layout (960x640): HUD strip on top (lives top-left, score top-centre, level
// top-right), the 640x480 playfield centred, side panels for loops/ghosts/paradox,
// and full-screen panels for the menu, level-complete, game-over and victory screens.

import { TILE, COLS, ROWS, PLAY_W, PLAY_H, COLORS } from './config.js';

export const CANVAS_W = 960;
export const CANVAS_H = 640;
export const FIELD_X = 160;
export const FIELD_Y = 100;

const FONT = '"Cascadia Mono", "SF Mono", Menlo, Consolas, monospace';

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

/** Small particle system for bursts: switch flips, deaths, loop resets, wins. */
export class ParticleSystem {
  constructor() {
    this.particles = [];
  }

  burst(x, y, color, count = 18, speed = 3) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const velocity = (0.4 + Math.random() * 0.6) * speed;
      this.particles.push({
        x, y, color,
        vx: Math.cos(angle) * velocity,
        vy: Math.sin(angle) * velocity,
        life: 1,
        size: 2 + Math.random() * 3,
      });
    }
  }

  update() {
    for (const p of this.particles) {
      p.x += p.vx;
      p.y += p.vy;
      p.vx *= 0.96;
      p.vy *= 0.96;
      p.life -= 0.03;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
  }

  draw(ctx) {
    for (const p of this.particles) {
      ctx.globalAlpha = clamp(p.life, 0, 1);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;
  }
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.canvas.width = CANVAS_W;
    this.canvas.height = CANVAS_H;
    this.ctx = canvas.getContext('2d');
    this.particles = new ParticleSystem();
    this.shake = 0;
    this.flash = null; // { text, subtext, color, until }
  }

  addShake(amount) {
    this.shake = Math.max(this.shake, amount);
  }

  showFlash(text, subtext, color) {
    this.flash = { text, subtext, color, until: performance.now() + 1400 };
  }

  tileToScreen(tx, ty) {
    return { x: FIELD_X + tx * TILE, y: FIELD_Y + ty * TILE };
  }

  // ---- background and playfield ----

  drawBackground() {
    const { ctx } = this;
    ctx.fillStyle = COLORS.background;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.strokeStyle = COLORS.gridLine;
    ctx.lineWidth = 1;
    for (let x = 0; x <= CANVAS_W; x += 40) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, CANVAS_H); ctx.stroke();
    }
    for (let y = 0; y <= CANVAS_H; y += 40) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(CANVAS_W, y); ctx.stroke();
    }
  }

  drawTiles(world) {
    const { ctx } = this;
    ctx.save();
    ctx.translate(FIELD_X, FIELD_Y);
    // Floor.
    ctx.fillStyle = COLORS.floor;
    ctx.fillRect(0, 0, PLAY_W, PLAY_H);
    for (let ty = 0; ty < ROWS; ty++) {
      for (let tx = 0; tx < COLS; tx++) {
        const c = world.tiles[ty][tx];
        const px = tx * TILE;
        const py = ty * TILE;
        if (c === '#') {
          ctx.fillStyle = COLORS.wall;
          ctx.fillRect(px, py, TILE, TILE);
          ctx.strokeStyle = COLORS.wallEdge;
          ctx.globalAlpha = 0.35;
          ctx.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
          ctx.globalAlpha = 1;
        }
      }
    }
    // Exit pad: a glowing green square with an arrow.
    const ex = world.exit;
    ctx.fillStyle = COLORS.exitGlow;
    ctx.fillRect((ex.x - 0.5) * TILE, (ex.y - 0.5) * TILE, TILE, TILE);
    ctx.fillStyle = COLORS.exit;
    ctx.font = `bold 22px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('EXIT', ex.x * TILE, ex.y * TILE);
    // Switches, plates, doors, key, hazards, lasers, gates.
    for (const t of world.toggles) this.drawToggle(t);
    for (const p of world.plates) this.drawPlate(p);
    for (const d of world.doors) this.drawToggleDoor(d, world);
    for (const d of world.plateDoors) this.drawPlateDoor(d);
    for (const d of world.keyDoors) this.drawKeyDoor(d);
    if (world.key && !world.key.taken) this.drawKey(world.key);
    for (const h of world.hazards) this.drawHazard(h);
    for (const laser of world.lasers) this.drawLaser(laser, world.laserLit(laser));
    for (const gate of world.gates) this.drawGate(gate, world.gateOpen(gate));
    ctx.restore();
  }

  drawToggle(t) {
    const { ctx } = this;
    const px = t.x * TILE;
    const py = t.y * TILE;
    ctx.fillStyle = t.on ? COLORS.switchToggle : 'rgba(250, 204, 21, 0.25)';
    ctx.beginPath();
    ctx.arc(px + TILE / 2, py + TILE / 2, t.on ? 13 : 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0b1026';
    ctx.font = `bold 13px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('S', px + TILE / 2, py + TILE / 2 + 0.5);
  }

  drawPlate(p) {
    const { ctx } = this;
    const px = p.x * TILE;
    const py = p.y * TILE;
    ctx.fillStyle = p.pressed ? COLORS.plate : 'rgba(251, 146, 60, 0.3)';
    ctx.fillRect(px + 6, py + 6, TILE - 12, TILE - 12);
    ctx.strokeStyle = COLORS.plate;
    ctx.lineWidth = 2;
    ctx.strokeRect(px + 6, py + 6, TILE - 12, TILE - 12);
  }

  drawToggleDoor(d, world) {
    const { ctx } = this;
    const toggle = world.toggles[d.switchIndex];
    const open = toggle && toggle.on;
    this.drawDoorRect(d.x, d.y, open, COLORS.door, 'D');
  }

  drawPlateDoor(d) {
    this.drawDoorRect(d.x, d.y, d.open, COLORS.door, 'd');
  }

  drawKeyDoor(d) {
    this.drawDoorRect(d.x, d.y, d.open, COLORS.keyDoor, 'K');
  }

  drawDoorRect(tx, ty, open, color, label) {
    const { ctx } = this;
    const px = tx * TILE;
    const py = ty * TILE;
    if (open) {
      ctx.fillStyle = 'rgba(74, 222, 128, 0.25)';
      ctx.fillRect(px + 4, py + 4, TILE - 8, TILE - 8);
      ctx.strokeStyle = COLORS.exit;
      ctx.lineWidth = 1;
      ctx.strokeRect(px + 4, py + 4, TILE - 8, TILE - 8);
      return;
    }
    ctx.fillStyle = color;
    ctx.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
    ctx.fillStyle = '#0b1026';
    ctx.font = `bold 15px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, px + TILE / 2, py + TILE / 2 + 0.5);
  }

  drawKey(key) {
    const { ctx } = this;
    const px = key.x * TILE + TILE / 2;
    const py = key.y * TILE + TILE / 2;
    const bob = Math.sin(performance.now() / 300) * 3;
    ctx.fillStyle = COLORS.key;
    ctx.font = `bold 24px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('⚿', px, py + bob);
  }

  drawHazard(h) {
    const { ctx } = this;
    const px = h.x * TILE;
    const py = h.y * TILE;
    ctx.fillStyle = 'rgba(239, 68, 68, 0.35)';
    ctx.fillRect(px, py, TILE, TILE);
    ctx.fillStyle = COLORS.hazard;
    for (let i = 0; i < 4; i++) {
      const cx = px + 6 + i * 9;
      ctx.beginPath();
      ctx.moveTo(cx, py + TILE - 6);
      ctx.lineTo(cx + 4.5, py + 8);
      ctx.lineTo(cx + 9, py + TILE - 6);
      ctx.closePath();
      ctx.fill();
    }
  }

  drawLaser(laser, lit) {
    const { ctx } = this;
    const px = laser.x * TILE;
    const py = laser.y * TILE;
    if (lit) {
      ctx.fillStyle = 'rgba(244, 63, 94, 0.3)';
      ctx.fillRect(px, py, TILE, TILE);
      ctx.fillStyle = COLORS.laserOn;
      ctx.fillRect(px + 4, py + TILE / 2 - 3, TILE - 8, 6);
      ctx.fillStyle = '#fff1f2';
      ctx.fillRect(px + 4, py + TILE / 2 - 1, TILE - 8, 2);
    } else {
      ctx.fillStyle = COLORS.laserOff;
      ctx.fillRect(px, py, TILE, TILE);
      ctx.fillStyle = 'rgba(244, 63, 94, 0.5)';
      ctx.font = `bold 11px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('···', px + TILE / 2, py + TILE / 2);
    }
  }

  drawGate(gate, open) {
    const { ctx } = this;
    const px = gate.x * TILE;
    const py = gate.y * TILE;
    if (open) {
      ctx.fillStyle = 'rgba(56, 189, 248, 0.2)';
      ctx.fillRect(px + 4, py + 4, TILE - 8, TILE - 8);
      ctx.strokeStyle = COLORS.gate;
      ctx.lineWidth = 1;
      ctx.strokeRect(px + 4, py + 4, TILE - 8, TILE - 8);
      return;
    }
    ctx.fillStyle = COLORS.gate;
    ctx.globalAlpha = 0.85;
    ctx.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#0b1026';
    ctx.font = `bold 15px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('G', px + TILE / 2, py + TILE / 2 + 0.5);
  }

  // ---- entities ----

  drawGhostTrail(ghost) {
    const { ctx } = this;
    for (const p of ghost.trail) {
      ctx.globalAlpha = clamp(p.life, 0, 1) * 0.25;
      ctx.fillStyle = ghost.color;
      ctx.beginPath();
      ctx.arc(FIELD_X + p.x * TILE, FIELD_Y + p.y * TILE, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawGhost(ghost) {
    const { ctx } = this;
    const cx = FIELD_X + ghost.x * TILE;
    const cy = FIELD_Y + ghost.y * TILE;
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = ghost.color;
    ctx.beginPath();
    ctx.arc(cx, cy, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.9;
    ctx.strokeStyle = ghost.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 13, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#0b1026';
    ctx.font = `bold 12px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`G${ghost.loopNumber}`, cx, cy + 0.5);
    ctx.globalAlpha = 1;
  }

  drawPlayer(player, timeMs) {
    const { ctx } = this;
    const cx = FIELD_X + player.x * TILE;
    const cy = FIELD_Y + player.y * TILE;
    const pulse = 1 + Math.sin(timeMs / 180) * 0.06;
    ctx.save();
    ctx.shadowColor = COLORS.player;
    ctx.shadowBlur = 14;
    ctx.fillStyle = COLORS.player;
    ctx.beginPath();
    ctx.arc(cx, cy, 13 * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = COLORS.playerCore;
    ctx.beginPath();
    ctx.arc(cx, cy, 5, 0, Math.PI * 2);
    ctx.fill();
    // Direction eyes: two small dots facing the last move is overkill; a visor line reads better.
    ctx.strokeStyle = '#0b1026';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 6, cy - 2);
    ctx.lineTo(cx + 6, cy - 2);
    ctx.stroke();
  }

  drawSentinel(sentinel) {
    const { ctx } = this;
    const cx = FIELD_X + sentinel.x * TILE;
    const cy = FIELD_Y + sentinel.y * TILE;
    ctx.save();
    ctx.shadowColor = COLORS.sentinel;
    ctx.shadowBlur = 10;
    ctx.fillStyle = COLORS.sentinel;
    ctx.beginPath();
    ctx.arc(cx, cy, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = '#0b1026';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#0b1026';
    ctx.beginPath();
    ctx.arc(cx, cy, 3, 0, Math.PI * 2);
    ctx.fill();
    // Patrol path dots, faint, so the pattern reads before the player moves.
    ctx.globalAlpha = 0.25;
    ctx.fillStyle = COLORS.sentinel;
    for (const [tx, ty] of sentinel.path) {
      ctx.beginPath();
      ctx.arc(FIELD_X + (tx + 0.5) * TILE, FIELD_Y + (ty + 0.5) * TILE, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawHunter(hunter) {
    const { ctx } = this;
    const cx = FIELD_X + hunter.x * TILE;
    const cy = FIELD_Y + hunter.y * TILE;
    const wobble = Math.sin(performance.now() / 90) * 2;
    ctx.save();
    ctx.shadowColor = COLORS.hunter;
    ctx.shadowBlur = 12;
    ctx.fillStyle = COLORS.hunter;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 15 + wobble);
    ctx.lineTo(cx + 13, cy + 10);
    ctx.lineTo(cx - 13, cy + 10);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#fff1f2';
    ctx.beginPath();
    ctx.arc(cx - 4, cy - 2, 2.5, 0, Math.PI * 2);
    ctx.arc(cx + 4, cy - 2, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  drawTimeEater(eater) {
    const { ctx } = this;
    const cx = FIELD_X + eater.x * TILE;
    const cy = FIELD_Y + eater.y * TILE;
    const r = 13 + Math.sin(performance.now() / 200) * 2;
    ctx.save();
    ctx.shadowColor = COLORS.timeEater;
    ctx.shadowBlur = 12;
    ctx.fillStyle = COLORS.timeEater;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = '#0b1026';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx, cy - 4);
    ctx.lineTo(cx, cy + 3);
    ctx.moveTo(cx - 3.5, cy);
    ctx.lineTo(cx + 3.5, cy);
    ctx.stroke();
  }

  // ---- HUD ----

  drawHud(state) {
    const { ctx } = this;
    const { world, score, lives, levelIndex, best } = state;
    // Top strip: lives top-left, score top-centre, level top-right.
    ctx.fillStyle = 'rgba(11, 16, 38, 0.85)';
    ctx.fillRect(0, 0, CANVAS_W, 56);
    ctx.strokeStyle = COLORS.gridLine;
    ctx.beginPath(); ctx.moveTo(0, 56); ctx.lineTo(CANVAS_W, 56); ctx.stroke();
    ctx.textBaseline = 'middle';
    // Lives: hearts in the top-left corner.
    ctx.textAlign = 'left';
    ctx.font = `bold 22px ${FONT}`;
    let hearts = '';
    for (let i = 0; i < 3; i++) hearts += i < lives ? '♥' : '♡';
    ctx.fillStyle = lives === 1 ? COLORS.hazard : COLORS.hazard;
    ctx.fillText(hearts, 16, 29);
    ctx.font = `12px ${FONT}`;
    ctx.fillStyle = COLORS.muted;
    ctx.fillText('LIVES', 16, 48);
    // Score top-centre.
    ctx.textAlign = 'center';
    ctx.font = `bold 26px ${FONT}`;
    ctx.fillStyle = COLORS.text;
    ctx.fillText(`SCORE ${String(score).padStart(6, '0')}`, CANVAS_W / 2, 26);
    ctx.font = `12px ${FONT}`;
    ctx.fillStyle = COLORS.muted;
    ctx.fillText(`BEST ${String(best).padStart(6, '0')}`, CANVAS_W / 2, 46);
    // Level as the round number, top-right.
    ctx.textAlign = 'right';
    ctx.font = `bold 22px ${FONT}`;
    ctx.fillStyle = COLORS.accent;
    ctx.fillText(`LEVEL ${levelIndex + 1}/12`, CANVAS_W - 16, 26);
    ctx.font = `12px ${FONT}`;
    ctx.fillStyle = COLORS.muted;
    ctx.fillText(`ROUND ${levelIndex + 1}`, CANVAS_W - 16, 46);
    // Loop timer bar, second strip.
    const barY = 62;
    const barW = CANVAS_W - 32;
    const frac = world.timer.fractionLeft;
    ctx.fillStyle = 'rgba(148, 163, 184, 0.2)';
    ctx.fillRect(16, barY, barW, 10);
    ctx.fillStyle = frac > 0.5 ? COLORS.accent : frac > 0.25 ? COLORS.gold : COLORS.hazard;
    ctx.fillRect(16, barY, barW * frac, 10);
    // Paradox bar on its own row, left; loop time right; eater warning centre.
    const paradoxColor = world.paradox.value > 70 ? COLORS.hazard : COLORS.paradox;
    ctx.fillStyle = 'rgba(148, 163, 184, 0.2)';
    ctx.fillRect(16, barY + 14, 200, 10);
    ctx.fillStyle = paradoxColor;
    ctx.fillRect(16, barY + 14, 200 * world.paradox.fraction, 10);
    ctx.font = `bold 13px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillStyle = paradoxColor;
    ctx.fillText(`PARADOX ${Math.round(world.paradox.value)}%`, 224, barY + 22);
    ctx.textAlign = 'right';
    ctx.fillStyle = COLORS.text;
    ctx.fillText(`LOOP ${world.timer.secondsLeft.toFixed(1)}s`, CANVAS_W - 16, barY + 22);
    // Time eater warning.
    if (world.eaterNear) {
      ctx.textAlign = 'center';
      ctx.font = `bold 13px ${FONT}`;
      ctx.fillStyle = COLORS.timeEater;
      ctx.fillText('⚠ TIME EATER IS DRAINING THE LOOP ⚠', CANVAS_W / 2, barY + 22);
    }
    // Side panels: left = level info, right = run stats.
    this.drawSidePanels(state);
  }

  drawSidePanels(state) {
    const { ctx } = this;
    const { world, levelIndex } = state;
    const def = world.def;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    // Left panel.
    ctx.fillStyle = COLORS.muted;
    ctx.font = `bold 13px ${FONT}`;
    ctx.fillText(`LEVEL ${levelIndex + 1}`, 16, 130);
    ctx.fillStyle = COLORS.text;
    ctx.font = `bold 15px ${FONT}`;
    ctx.fillText(def.name, 16, 152);
    ctx.fillStyle = COLORS.muted;
    ctx.font = `12px ${FONT}`;
    this.wrapText(def.hint, 16, 172, 128, 16);
    ctx.fillStyle = COLORS.muted;
    ctx.font = `11px ${FONT}`;
    ctx.fillText('WASD / ARROWS', 16, 420);
    ctx.fillText('MOVE', 16, 436);
    ctx.fillText('E / SPACE', 16, 462);
    ctx.fillText('BANK LOOP', 16, 478);
    ctx.fillText('M — MUTE', 16, 504);
    ctx.fillText('R — RESTART', 16, 530);
    // Right panel: loops, ghosts, deaths.
    const rx = CANVAS_W - 144;
    ctx.fillStyle = COLORS.muted;
    ctx.font = `bold 13px ${FONT}`;
    ctx.fillText('RUN', rx, 130);
    ctx.fillStyle = COLORS.text;
    ctx.font = `bold 15px ${FONT}`;
    ctx.fillText(`LOOPS ${world.loopsUsed}`, rx, 152);
    ctx.fillText(`GHOSTS ${world.ghosts.length}`, rx, 176);
    ctx.fillText(`DEATHS ${world.deaths}`, rx, 200);
    ctx.fillStyle = COLORS.muted;
    ctx.font = `12px ${FONT}`;
    this.wrapText('Ghosts replay your past loops. Stand on a plate and bank the loop with E.', rx, 224, 128, 16);
    // Bottom hint line.
    ctx.textAlign = 'center';
    ctx.font = `12px ${FONT}`;
    ctx.fillStyle = COLORS.muted;
    ctx.fillText('E banks the loop early — your ghost repeats exactly what you did.', CANVAS_W / 2, 622);
  }

  wrapText(text, x, y, maxWidth, lineHeight) {
    const { ctx } = this;
    const words = text.split(' ');
    let line = '';
    let cy = y;
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > maxWidth && line) {
        ctx.fillText(line, x, cy);
        line = word;
        cy += lineHeight;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, x, cy);
  }

  // ---- full-screen panels ----

  dimScreen() {
    const { ctx } = this;
    ctx.fillStyle = 'rgba(5, 5, 16, 0.82)';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  }

  drawTitle(best) {
    const { ctx } = this;
    this.drawBackground();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    // Big glowing title.
    ctx.save();
    ctx.shadowColor = COLORS.accent;
    ctx.shadowBlur = 24;
    ctx.fillStyle = COLORS.accent;
    ctx.font = `bold 84px ${FONT}`;
    ctx.fillText('LOOP//ZERO', CANVAS_W / 2, 170);
    ctx.restore();
    ctx.fillStyle = COLORS.text;
    ctx.font = `20px ${FONT}`;
    ctx.fillText('Every loop makes you stronger. Every mistake stays.', CANVAS_W / 2, 232);
    ctx.fillStyle = COLORS.gold;
    ctx.font = `bold 18px ${FONT}`;
    ctx.fillText('12 levels  •  20-second loops  •  3 enemy types  •  paradox system', CANVAS_W / 2, 276);
    // Menu buttons (hit-tested by main.js).
    this.drawButton('▶  PLAY', CANVAS_W / 2, 360, 260, 56, COLORS.accent);
    this.drawButton('HOW TO PLAY', CANVAS_W / 2, 436, 260, 48, COLORS.muted);
    if (best > 0) {
      ctx.fillStyle = COLORS.gold;
      ctx.font = `bold 16px ${FONT}`;
      ctx.fillText(`BEST SCORE  ${best}`, CANVAS_W / 2, 516);
    }
    ctx.fillStyle = COLORS.muted;
    ctx.font = `13px ${FONT}`;
    ctx.fillText('WASD / arrows to move  •  E banks the loop early  •  M mutes  •  touch joystick on mobile', CANVAS_W / 2, 580);
  }

  drawHowTo() {
    const { ctx } = this;
    this.drawBackground();
    this.dimScreen();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = COLORS.accent;
    ctx.font = `bold 40px ${FONT}`;
    ctx.fillText('HOW TO PLAY', CANVAS_W / 2, 90);
    const lines = [
      ['THE LOOP', 'Every level runs on a 20-second loop. When time hits zero the world resets —'],
      ['', 'and your last loop becomes a GHOST that repeats exactly what you did.'],
      ['GHOSTS', 'Stand on a plate, then bank the loop with E. Your ghost holds the plate'],
      ['', 'while you walk through the door it opens. Never walk through a ghost!'],
      ['PARADOX', 'Sharing a tile with a ghost feeds the PARADOX meter. At 100% the timeline'],
      ['', 'collapses and the level restarts.'],
      ['ENEMIES', 'SENTINEL patrols a fixed path. HUNTER chases only you. TIME EATER drains'],
      ['', 'your loop clock when it gets close — and steals 3 seconds on a touch.'],
      ['WIN', 'Reach the green EXIT. Faster, fewer loops, more ghost help = more points.'],
      ['', '3 lives per run. Death restarts the loop; losing all 3 ends the run.'],
    ];
    ctx.font = `15px ${FONT}`;
    let y = 150;
    for (const [head, body] of lines) {
      if (head) {
        ctx.fillStyle = COLORS.gold;
        ctx.font = `bold 15px ${FONT}`;
        ctx.textAlign = 'left';
        ctx.fillText(head, 150, y);
        ctx.fillStyle = COLORS.text;
        ctx.font = `15px ${FONT}`;
        ctx.textAlign = 'left';
        ctx.fillText(body, 280, y);
      } else {
        ctx.fillStyle = COLORS.text;
        ctx.textAlign = 'left';
        ctx.fillText(body, 280, y);
      }
      y += 30;
    }
    this.drawButton('◀  BACK', CANVAS_W / 2, 540, 220, 48, COLORS.muted);
  }

  drawButton(label, cx, cy, w, h, color) {
    const { ctx } = this;
    const x = cx - w / 2;
    const y = cy - h / 2;
    ctx.fillStyle = 'rgba(11, 16, 38, 0.9)';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);
    ctx.fillStyle = color;
    ctx.font = `bold ${h > 50 ? 22 : 18}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, cx, cy + 1);
  }

  drawCenterPanel(title, titleColor, lines, buttons) {
    const { ctx } = this;
    this.dimScreen();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = titleColor;
    ctx.font = `bold 44px ${FONT}`;
    ctx.fillText(title, CANVAS_W / 2, 150);
    ctx.font = `17px ${FONT}`;
    ctx.fillStyle = COLORS.text;
    let y = 220;
    for (const line of lines) {
      ctx.fillText(line, CANVAS_W / 2, y);
      y += 30;
    }
    let by = y + 40;
    for (const [label, w, color] of buttons) {
      this.drawButton(label, CANVAS_W / 2, by, w, 48, color);
      by += 62;
    }
  }

  // ---- frame ----

  /** Draw one frame. `view` carries everything the screen needs. */
  render(view) {
    const { ctx } = this;
    ctx.save();
    if (this.shake > 0.3) {
      const sx = (Math.random() - 0.5) * this.shake;
      const sy = (Math.random() - 0.5) * this.shake;
      ctx.translate(sx, sy);
      this.shake *= 0.88;
    } else {
      this.shake = 0;
    }
    this.drawBackground();
    if (view.screen === 'menu') {
      this.drawTitle(view.best);
    } else if (view.screen === 'howto') {
      this.drawHowTo();
    } else if (view.world) {
      this.drawTiles(view.world);
      for (const ghost of view.world.ghosts) this.drawGhostTrail(ghost);
      for (const ghost of view.world.ghosts) this.drawGhost(ghost);
      for (const s of view.world.sentinels) this.drawSentinel(s);
      for (const h of view.world.hunters) this.drawHunter(h);
      for (const e of view.world.eaters) this.drawTimeEater(e);
      if (view.screen === 'playing') this.drawPlayer(view.world.player, view.timeMs);
      this.drawHud(view);
      this.particles.update();
      this.particles.draw(ctx);
      if (this.flash && performance.now() < this.flash.until) {
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = `bold 34px ${FONT}`;
        ctx.fillStyle = this.flash.color;
        ctx.fillText(this.flash.text, CANVAS_W / 2, 300);
        if (this.flash.subtext) {
          ctx.font = `17px ${FONT}`;
          ctx.fillStyle = COLORS.text;
          ctx.fillText(this.flash.subtext, CANVAS_W / 2, 340);
        }
      } else {
        this.flash = null;
      }
      if (view.screen === 'levelComplete') {
        this.drawCenterPanel('LEVEL CLEAR!', COLORS.exit, view.panelLines, [
          ['NEXT LEVEL  ▶', 260, COLORS.accent],
        ]);
      } else if (view.screen === 'gameover') {
        this.drawCenterPanel('GAME OVER', COLORS.hazard, view.panelLines, [
          ['↻  RETRY RUN', 260, COLORS.accent],
          ['MENU', 260, COLORS.muted],
        ]);
      } else if (view.screen === 'victory') {
        this.drawCenterPanel('ZERO HOUR CLEARED!', COLORS.gold, view.panelLines, [
          ['↻  PLAY AGAIN', 260, COLORS.accent],
          ['MENU', 260, COLORS.muted],
        ]);
      }
    }
    ctx.restore();
  }
}
