// Ember Clash — the match: the two fighters, the screen state machine
// (title, intro, fight, round end, match end), the timer, starting
// rounds, ending rounds and matches, the push-apart that keeps the
// fighters from standing inside each other, the effects object
// (hit-stop, sparks, numbers, shake, sound), particles, rising embers,
// and the ghost health bars. One step is one frame; a hit-stop freezes
// everything except particle ageing.
import {
  VIEW_W, VIEW_H, FLOOR_Y, ROUND_SECONDS, INTRO_FRAMES,
  FIGHT_BANNER_FRAMES, ROUND_END_FRAMES, ROUNDS_TO_WIN, FIGHTERS,
  EMBERS_MAX, SPARK_LIFE, NUMBER_LIFE,
} from './config.js';
import { Fighter, STATES } from './fighters.js';
import { resolveHit } from './combat.js';
import { mulberry32, range } from './random.js';

// A per-player view of the keyboard: held actions, fresh presses, the
// buffered move, and arming the buffer.
function playerControls(input, player) {
  return {
    held: () => input.heldActions(player),
    pressedHas: (action) => input.pressedActions(player).has(action),
    requestedMove: () => input.requestedMove(player),
    freshMove: () => input.freshMove(player),
    armBuffer: (move) => input.armBuffer(player, move),
  };
}

export class World {
  constructor(seed) {
    this.seed = seed;
    this.rnd = mulberry32(seed);
    this.fighters = [
      new Fighter(FIGHTERS.bara, 300, 1),
      new Fighter(FIGHTERS.kira, 604, -1),
    ];
    this.screen = 'title';
    this.round = 1;
    this.wins = [0, 0];
    this.timer = ROUND_SECONDS * 60;
    this.frame = 0;
    this.roundFrame = 0;
    this.fightFrames = 0;
    this.hitstop = 0;
    this.shake = 0;
    this.sparks = [];
    this.numbers = [];
    this.embers = [];
    this.events = [];
    this.soundEvents = [];
    this.roundWinner = null;
    this.roundEndKind = null;
  }

  startMatch() {
    this.round = 1;
    this.wins = [0, 0];
    this.events = [];
    this.startRound();
  }

  startRound() {
    this.fighters[0].resetForRound(300, 1);
    this.fighters[1].resetForRound(604, -1);
    this.timer = ROUND_SECONDS * 60;
    this.roundFrame = 0;
    this.fightFrames = 0;
    this.roundWinner = null;
    this.roundEndKind = null;
    this.sparks = [];
    this.numbers = [];
    this.screen = 'intro';
  }

  toTitle() {
    this.screen = 'title';
    this.fighters[0].resetForRound(280, 1);
    this.fighters[1].resetForRound(680, -1);
    this.timer = ROUND_SECONDS * 60;
    this.roundFrame = 0;
  }

  addHitstop(frames) {
    this.hitstop = Math.max(this.hitstop, frames);
  }

  addSparks(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + 0.3;
      const speed = range(2, 4.5, this.rnd);
      this.sparks.push({
        x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
        life: SPARK_LIFE, maxLife: SPARK_LIFE, color,
      });
    }
  }

  addNumber(x, y, text, color) {
    this.numbers.push({ x, y, text, color, life: NUMBER_LIFE, maxLife: NUMBER_LIFE });
  }

  addShake(mag) {
    this.shake = Math.max(this.shake, mag);
  }

  queueSound(name) {
    this.soundEvents.push(name);
  }

  // One frame.
  step(input) {
    this.frame += 1;
    // A hit-stop freezes everything except particle ageing.
    if (this.hitstop > 0) {
      this.hitstop -= 1;
      this.ageParticles();
      this.updateGhostBars();
      this.shake *= 0.86;
      if (this.shake < 0.1) this.shake = 0;
      return;
    }

    if (this.screen === 'title' || this.screen === 'matchend') {
      this.ageParticles();
      this.updateEmbers();
      this.updateGhostBars();
      return;
    }

    if (this.screen === 'intro') {
      this.roundFrame += 1;
      if (this.roundFrame >= INTRO_FRAMES) {
        this.screen = 'fight';
        this.roundFrame = 0;
        this.queueSound('bell');
      }
      this.ageParticles();
      this.updateEmbers();
      return;
    }

    if (this.screen === 'fight') {
      this.roundFrame += 1;
      this.fightFrames += 1;
      this.timer -= 1;
      const c0 = playerControls(input, 0);
      const c1 = playerControls(input, 1);
      this.fighters[0].update(c0, this.fighters[1]);
      this.fighters[1].update(c1, this.fighters[0]);
      this.pushApart();
      resolveHit(this.fighters[0], this.fighters[1], this);
      resolveHit(this.fighters[1], this.fighters[0], this);
      // The round ends at once on a knockout, or on the timer.
      const a = this.fighters[0];
      const b = this.fighters[1];
      if (a.health <= 0 || b.health <= 0) {
        this.endRound('ko', a.health <= 0 ? 1 : 0);
      } else if (this.timer <= 0) {
        if (a.health === b.health) this.endRound('draw', null);
        else this.endRound('time', a.health > b.health ? 0 : 1);
      }
      this.ageParticles();
      this.updateEmbers();
      this.updateGhostBars();
      this.shake *= 0.86;
      if (this.shake < 0.1) this.shake = 0;
      return;
    }

    if (this.screen === 'roundend') {
      this.roundFrame += 1;
      if (this.roundFrame >= ROUND_END_FRAMES) {
        if (this.roundWinner !== null && this.wins[this.roundWinner] >= ROUNDS_TO_WIN) {
          this.screen = 'matchend';
          this.fighters[this.roundWinner].state = STATES.WIN;
        } else {
          this.round += 1;
          this.startRound();
        }
      }
      this.ageParticles();
      this.updateEmbers();
      this.updateGhostBars();
      return;
    }
  }

  endRound(kind, winner) {
    if (kind === 'draw') {
      this.roundWinner = null;
      this.roundEndKind = 'draw';
    } else {
      this.wins[winner] += 1;
      this.roundWinner = winner;
      this.roundEndKind = kind;
      this.fighters[winner].state = STATES.WIN;
    }
    this.screen = 'roundend';
    this.roundFrame = 0;
  }

  // Keep the fighters from standing inside each other.
  pushApart() {
    const [a, b] = this.fighters;
    if (!a.grounded || !b.grounded) return;
    if (a.state === STATES.DOWN || a.state === STATES.KO) return;
    if (b.state === STATES.DOWN || b.state === STATES.KO) return;
    const overlap = (a.width + b.width) / 2 - Math.abs(a.x - b.x);
    if (overlap > 0) {
      const push = overlap / 2 + 0.5;
      if (a.x < b.x) {
        a.x -= push;
        b.x += push;
      } else {
        a.x += push;
        b.x -= push;
      }
    }
  }

  ageParticles() {
    for (const s of this.sparks) {
      s.x += s.vx;
      s.y += s.vy;
      s.vy += 0.1;
      s.life -= 1;
    }
    this.sparks = this.sparks.filter((s) => s.life > 0);
    for (const n of this.numbers) {
      n.y -= 0.8;
      n.life -= 1;
    }
    this.numbers = this.numbers.filter((n) => n.life > 0);
  }

  updateEmbers() {
    if (this.embers.length < EMBERS_MAX && this.frame % 5 === 0) {
      this.embers.push({
        x: range(0, VIEW_W, this.rnd), y: VIEW_H + 8,
        vy: range(0.2, 0.7, this.rnd), phase: range(0, Math.PI * 2, this.rnd),
        size: range(1, 3, this.rnd),
      });
    }
    for (const e of this.embers) {
      e.y -= e.vy;
      e.x += Math.sin(this.frame * 0.01 + e.phase) * 0.25;
    }
    this.embers = this.embers.filter((e) => e.y > -12);
  }

  updateGhostBars() {
    for (const f of this.fighters) {
      if (f.ghostHealth > f.health) {
        f.ghostHealth = Math.max(f.health, f.ghostHealth - 0.35);
      } else {
        f.ghostHealth = f.health;
      }
    }
  }
}
