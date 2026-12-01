// LOOP//ZERO — input: keyboard (WASD / arrows, E or Space to bank the loop early,
// M to mute, Enter to confirm) plus a touch joystick and an action button for mobile.
// Each tick the game reads one snapshot: movement -1/0/1 per axis and an interact edge.

export class InputState {
  constructor() {
    this.keys = new Set();
    this.joyX = 0; // -1..1 from the touch joystick
    this.joyY = 0;
    this.joyActive = false;
    this.actQueued = false; // E / Space / touch ACT, consumed once per press
    this.confirmQueued = false; // Enter / click confirm
    this.muteQueued = false; // M
    this.anyKeyQueued = false; // any key, to unlock audio on first gesture
    this.onFirstGesture = null;
    this._gestureFired = false;
  }

  attach() {
    window.addEventListener('keydown', (event) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
        event.preventDefault();
      }
      this.keys.add(event.code);
      this._noteGesture();
      if (event.repeat) return;
      if (event.code === 'KeyE' || event.code === 'Space') this.actQueued = true;
      if (event.code === 'Enter') this.confirmQueued = true;
      if (event.code === 'KeyM') this.muteQueued = true;
    });
    window.addEventListener('keyup', (event) => {
      this.keys.delete(event.code);
    });
    window.addEventListener('blur', () => this.keys.clear());
    window.addEventListener('pointerdown', () => this._noteGesture(), { passive: true });
  }

  _noteGesture() {
    this.anyKeyQueued = true;
    if (!this._gestureFired) {
      this._gestureFired = true;
      if (this.onFirstGesture) this.onFirstGesture();
    }
  }

  /** Touch joystick vector, set by the on-screen joystick element. */
  setJoystick(x, y, active) {
    this.joyX = x;
    this.joyY = y;
    this.joyActive = active;
    if (active) this._noteGesture();
  }

  queueAct() {
    this.actQueued = true;
    this._noteGesture();
  }

  queueConfirm() {
    this.confirmQueued = true;
    this._noteGesture();
  }

  /** The movement snapshot for this tick: keyboard wins, joystick fills in. */
  movement() {
    let mx = 0;
    let my = 0;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) mx -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) mx += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) my -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) my += 1;
    if (mx === 0 && my === 0 && this.joyActive) {
      mx = Math.abs(this.joyX) > 0.35 ? Math.sign(this.joyX) : 0;
      my = Math.abs(this.joyY) > 0.35 ? Math.sign(this.joyY) : 0;
    }
    return { mx, my };
  }

  /** The input snapshot for one fixed tick; edges are consumed once. */
  tickInput() {
    const { mx, my } = this.movement();
    const input = { mx, my, act: this.actQueued };
    this.actQueued = false;
    return input;
  }

  consumeConfirm() {
    const value = this.confirmQueued;
    this.confirmQueued = false;
    return value;
  }

  consumeMute() {
    const value = this.muteQueued;
    this.muteQueued = false;
    return value;
  }
}
