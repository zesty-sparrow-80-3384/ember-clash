// Ember Clash — the keyboard: two per-player key maps, per-player held
// and pressed sets, the 6-frame input buffer, and a one-frame scripted
// input the screenshot scenes drive. Two readers: one that returns the
// move a player is asking for (a fresh press first, then the buffer) and
// one that returns only a freshly pressed move, for arming the buffer
// mid-attack. The buffer is armed only by a fresh press, never by
// itself — a self-refreshing buffer chains attacks forever.
import { BUFFER_FRAMES } from './config.js';

export const PLAYER_KEYS = [
  {
    left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS',
    jab: 'KeyF', cross: 'KeyG', sweep: 'KeyH', uppercut: 'KeyT',
  },
  {
    left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown',
    jab: 'KeyK', cross: 'KeyL', sweep: 'KeyM', uppercut: 'KeyN',
  },
];

const ATTACK_KEYS = ['jab', 'cross', 'sweep', 'uppercut'];

export class Input {
  constructor() {
    // held[i] / pressed[i] hold action names ('left', 'jab', ...) per player.
    this.held = [new Set(), new Set()];
    this.pressed = [new Set(), new Set()];
    this.buffer = [null, null];
    this.scripted = null;
  }

  keyDown(code) {
    for (let p = 0; p < 2; p++) {
      for (const [action, key] of Object.entries(PLAYER_KEYS[p])) {
        if (key !== code) continue;
        if (!this.held[p].has(action)) this.pressed[p].add(action);
        this.held[p].add(action);
      }
    }
  }

  keyUp(code) {
    for (let p = 0; p < 2; p++) {
      for (const [action, key] of Object.entries(PLAYER_KEYS[p])) {
        if (key === code) this.held[p].delete(action);
      }
    }
  }

  // The autopilot replaces the keyboard for one frame: both players get
  // fresh held and pressed sets, rebuilt from scratch each frame, so an
  // attack key held down still only presses once.
  setScripted(p1, p2) {
    this.scripted = [p1, p2];
  }

  clearScripted() {
    this.scripted = null;
  }

  heldActions(player) {
    if (this.scripted) return this.scripted[player].held;
    return this.held[player];
  }

  pressedActions(player) {
    if (this.scripted) return this.scripted[player].pressed;
    return this.pressed[player];
  }

  // A freshly pressed attack, or nothing. Used to arm the buffer.
  freshMove(player) {
    for (const action of ATTACK_KEYS) {
      if (this.pressedActions(player).has(action)) return action;
    }
    return null;
  }

  // The move a player is asking for: a fresh press first, then the
  // buffered move if it is still inside its window.
  requestedMove(player) {
    const fresh = this.freshMove(player);
    if (fresh) return fresh;
    const buffered = this.buffer[player];
    if (buffered && buffered.frames > 0) {
      this.buffer[player] = null;
      return buffered.move;
    }
    return null;
  }

  // Arm the buffer with a move for the next few frames. Only a fresh
  // press may call this; the buffer never re-arms itself.
  armBuffer(player, move) {
    this.buffer[player] = { move, frames: BUFFER_FRAMES };
  }

  // End of frame: pressed keys clear, the buffer ages by one.
  endFrame() {
    for (let p = 0; p < 2; p++) {
      this.pressed[p].clear();
      if (this.buffer[p]) {
        this.buffer[p].frames -= 1;
        if (this.buffer[p].frames <= 0) this.buffer[p] = null;
      }
    }
  }
}
