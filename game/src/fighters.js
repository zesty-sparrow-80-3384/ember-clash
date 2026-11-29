// Ember Clash — one fighter: its body and state, starting an attack,
// the live attack hitbox (only during active frames), the hurtbox,
// taking a hit (chip, stun, knockdown, launch), blocking, and one frame
// of movement, gravity, landing, wall clamping, and friction while stunned.
import { FLOOR_Y, GRAVITY, MAX_HEALTH, DOWN_FRAMES, MOVES, VIEW_W } from './config.js';

export const STATES = {
  IDLE: 'idle', WALK: 'walk', JUMP: 'jump', ATTACK: 'attack',
  BLOCK: 'block', BLOCKSTUN: 'blockstun', HITSTUN: 'hitstun',
  DOWN: 'down', KO: 'ko', WIN: 'win',
};

export class Fighter {
  constructor(stats, x, facing) {
    this.stats = stats;
    this.name = stats.name;
    this.title = stats.title;
    this.width = stats.width;
    this.height = stats.height;
    this.x = x;
    this.y = FLOOR_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing;
    this.health = MAX_HEALTH;
    this.ghostHealth = MAX_HEALTH;
    this.wins = 0;
    this.state = STATES.IDLE;
    this.attackName = null;
    this.attackFrame = 0;
    this.attackHasHit = false;
    this.stunTimer = 0;
    this.downTimer = 0;
    this.grounded = true;
  }

  get free() {
    return (this.state === STATES.IDLE || this.state === STATES.WALK || this.state === STATES.BLOCK) && this.grounded;
  }

  get moveTotal() {
    if (!this.attackName) return 0;
    const m = MOVES[this.attackName];
    return m.startup + m.active + m.recovery;
  }

  // Start an attack. Reach and recovery carry the fighter's own scales.
  startAttack(name) {
    this.attackName = name;
    this.attackFrame = 0;
    this.attackHasHit = false;
    this.state = STATES.ATTACK;
    if (this.grounded) this.vx = 0;
  }

  // The live attack hitbox, or null outside the active frames. A jump
  // kick stays active until the attacker lands.
  attackBox() {
    if (this.state !== STATES.ATTACK || !this.attackName) return null;
    const m = MOVES[this.attackName];
    const f = this.attackFrame;
    const active = this.attackName === 'jumpkick'
      ? f >= m.startup && !this.grounded
      : f >= m.startup && f < m.startup + m.active;
    if (!active) return null;
    const reach = m.reach * this.stats.reachScale;
    const front = this.x + this.facing * (this.width / 2);
    return {
      x0: this.facing > 0 ? front : front - reach,
      x1: this.facing > 0 ? front + reach : front,
      y0: this.y - m.height,
      y1: this.y,
    };
  }

  // The hurtbox. A down or knocked-out fighter lies flat on the floor.
  hurtbox() {
    if (this.state === STATES.DOWN || this.state === STATES.KO) {
      return { x0: this.x - this.height / 2, x1: this.x + this.height / 2, y0: this.y - 20, y1: this.y };
    }
    return { x0: this.x - this.width / 2, x1: this.x + this.width / 2, y0: this.y - this.height, y1: this.y };
  }

  // Is this fighter blocking right now against the given attacker?
  // Only grounded, free, and facing the attacker counts.
  isBlocking(attacker) {
    if (!this.grounded || !this.free) return false;
    const toward = attacker.x > this.x ? 1 : -1;
    return this.facing === toward && this.state === STATES.BLOCK;
  }

  // Take a hit. Returns 'block', 'hit', 'knockdown', 'launch' or 'ko'.
  takeHit(damage, opts) {
    if (opts.blocked) {
      // Chip damage never drops health below 1.
      this.health = Math.max(1, this.health - 1);
      this.state = STATES.BLOCKSTUN;
      this.stunTimer = opts.blockstun;
      this.vx = (opts.fromX > this.x ? -1 : 1) * opts.knockback * 0.5;
      return 'block';
    }
    this.health = Math.max(0, this.health - damage);
    if (this.health <= 0) {
      this.state = STATES.KO;
      this.vy = -6;
      this.vx = (opts.fromX > this.x ? -1 : 1) * opts.knockback;
      return 'ko';
    }
    if (opts.effect === 'launch') {
      this.state = STATES.HITSTUN;
      this.stunTimer = opts.hitstun;
      this.vy = -11;
      this.grounded = false;
      this.vx = (opts.fromX > this.x ? -1 : 1) * opts.knockback;
      return 'launch';
    }
    if (opts.effect === 'knockdown') {
      this.state = STATES.DOWN;
      this.downTimer = DOWN_FRAMES;
      this.vx = (opts.fromX > this.x ? -1 : 1) * opts.knockback;
      return 'knockdown';
    }
    this.state = STATES.HITSTUN;
    this.stunTimer = opts.hitstun;
    this.vx = (opts.fromX > this.x ? -1 : 1) * opts.knockback;
    return 'hit';
  }

  resetForRound(x, facing) {
    this.x = x;
    this.y = FLOOR_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing;
    this.health = MAX_HEALTH;
    this.ghostHealth = MAX_HEALTH;
    this.state = STATES.IDLE;
    this.attackName = null;
    this.attackFrame = 0;
    this.attackHasHit = false;
    this.stunTimer = 0;
    this.downTimer = 0;
    this.grounded = true;
  }

  // One frame. `controls` carries the fighter's held/pressed actions and
  // two helpers: requestedMove() and freshMove(), plus armBuffer().
  update(controls, opponent) {
    // Knocked down: rise after the timer.
    if (this.state === STATES.DOWN) {
      this.downTimer -= 1;
      this.vx *= 0.8;
      if (this.downTimer <= 0) this.state = STATES.IDLE;
      this.applyPhysics();
      return;
    }
    // Stunned: friction only, then rise out of it.
    if (this.state === STATES.HITSTUN || this.state === STATES.BLOCKSTUN) {
      this.stunTimer -= 1;
      this.vx *= 0.8;
      if (this.stunTimer <= 0 && this.grounded) this.state = STATES.IDLE;
      this.applyPhysics();
      return;
    }
    if (this.state === STATES.KO || this.state === STATES.WIN) {
      this.vx *= 0.8;
      this.applyPhysics();
      return;
    }

    // Attacking: advance the move. A jump kick ends the moment the
    // fighter lands; a grounded move ends after its recovery.
    if (this.state === STATES.ATTACK) {
      this.attackFrame += 1;
      const m = MOVES[this.attackName];
      // A fresh press in the last frames of recovery arms the buffer.
      const total = this.moveTotal;
      if (this.grounded && this.attackFrame >= total - 6) {
        const fresh = controls.freshMove();
        if (fresh) controls.armBuffer(fresh);
      }
      if (this.attackName === 'jumpkick' && this.grounded) {
        this.state = STATES.IDLE;
        this.attackName = null;
      } else if (this.grounded && this.attackFrame >= total) {
        this.state = STATES.IDLE;
        this.attackName = null;
      } else {
        this.applyPhysics();
        return;
      }
    }

    // Free and grounded: face the opponent, then walk, block, jump or attack.
    if (this.grounded) {
      this.facing = opponent.x >= this.x ? 1 : -1;
      const held = controls.held();
      if (held.has('block')) {
        this.state = STATES.BLOCK;
        this.vx = 0;
      } else if (held.has('left')) {
        this.state = STATES.WALK;
        this.vx = -this.stats.walkSpeed;
      } else if (held.has('right')) {
        this.state = STATES.WALK;
        this.vx = this.stats.walkSpeed;
      } else {
        this.state = STATES.IDLE;
        this.vx = 0;
      }
      if (controls.pressedHas('jump')) {
        this.vy = this.stats.jumpVel;
        this.grounded = false;
        this.state = STATES.JUMP;
      } else {
        const move = controls.requestedMove();
        if (move) this.startAttack(move);
      }
    } else {
      // Airborne: a fresh attack becomes the jumping kick; slight steering.
      const held = controls.held();
      if (held.has('left')) this.vx = Math.max(this.vx - 0.3, -this.stats.walkSpeed * 0.6);
      if (held.has('right')) this.vx = Math.min(this.vx + 0.3, this.stats.walkSpeed * 0.6);
      if (this.state !== STATES.ATTACK) {
        const fresh = controls.freshMove();
        if (fresh) this.startAttack('jumpkick');
      }
    }
    this.applyPhysics();
  }

  // Gravity, landing, wall clamping. A launched fighter lands hard and
  // is knocked down on landing.
  applyPhysics() {
    if (!this.grounded) {
      this.vy += GRAVITY;
      this.y += this.vy;
      if (this.y >= FLOOR_Y) {
        this.y = FLOOR_Y;
        this.vy = 0;
        this.grounded = true;
        if (this.state === STATES.HITSTUN) {
          this.state = STATES.DOWN;
          this.downTimer = DOWN_FRAMES;
        } else if (this.state === STATES.JUMP || this.state === STATES.ATTACK) {
          if (this.state === STATES.ATTACK && this.attackName === 'jumpkick') {
            this.state = STATES.IDLE;
            this.attackName = null;
          } else if (this.state === STATES.JUMP) {
            this.state = STATES.IDLE;
          }
        }
      }
    }
    this.x += this.vx;
    const margin = this.width / 2 + 16;
    if (this.x < margin) this.x = margin;
    if (this.x > VIEW_W - margin) this.x = VIEW_W - margin;
  }
}
