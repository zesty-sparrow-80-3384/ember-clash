// Ember Clash — the four deterministic screenshot scenes and the
// seeded autopilot that plays both fighters: walk in when far, attack
// when in reach (a weighted choice among the four moves), sometimes
// block when the opponent winds up, sometimes hop. Attack keys are
// tapped for exactly one frame — a held attack key never presses twice.
import { World } from './world.js';
import { Input } from './input.js';
import { mulberry32 } from './random.js';

export const SHOT_NAMES = ['fight', 'ko', 'sweep', 'title'];

class Autopilot {
  constructor(seed) {
    this.rnd = mulberry32(seed);
    this.blockHold = [0, 0];
    this.hopCooldown = [0, 0];
  }

  // One frame of scripted input for both players, rebuilt from scratch
  // each frame so a tap stays a tap.
  frame(world) {
    const out = [];
    for (let p = 0; p < 2; p++) {
      const me = world.fighters[p];
      const opp = world.fighters[1 - p];
      const held = new Set();
      const pressed = new Set();
      const dist = Math.abs(me.x - opp.x);
      const oppWinding = opp.state === 'attack' && opp.attackFrame < 8;
      if (this.blockHold[p] > 0) {
        this.blockHold[p] -= 1;
        held.add('block');
      } else if (oppWinding && this.rnd() < 0.35) {
        this.blockHold[p] = 12;
        held.add('block');
      } else if (dist > 100) {
        held.add(me.x < opp.x ? 'right' : 'left');
      } else if (me.grounded && me.state !== 'attack') {
        const r = this.rnd();
        const move = r < 0.3 ? 'jab' : r < 0.6 ? 'cross' : r < 0.75 ? 'sweep' : 'uppercut';
        pressed.add(move);
      }
      if (this.hopCooldown[p] > 0) {
        this.hopCooldown[p] -= 1;
      } else if (this.rnd() < 0.03 && me.grounded) {
        pressed.add('jump');
        this.hopCooldown[p] = 90;
      }
      out.push({ held, pressed });
    }
    return out;
  }
}

function stepWorld(world, input, auto) {
  const [p1, p2] = auto.frame(world);
  input.setScripted(p1, p2);
  world.step(input);
  input.endFrame();
}

// Stage one scene and return the frozen world. Every scene is fully
// deterministic for its seed: the same seed stages the same frame.
export function stageShot(name, seed = 1) {
  if (name === 'title') {
    const world = new World(seed);
    const input = new Input();
    world.toTitle();
    // 75 frames: embers have risen and the blinking prompt is on
    // (visible while floor(frame / 30) is even).
    for (let i = 0; i < 75; i++) {
      world.step(input);
      input.endFrame();
    }
    return world;
  }

  if (name === 'fight') {
    // Freeze on the first real hit (not a block) after four seconds of
    // round 1, two frames into its hit-stop. If round 1 ends before
    // that hit, restart the match and try again, up to three matches.
    for (let attempt = 0; attempt < 3; attempt++) {
      const world = new World(seed + attempt);
      const input = new Input();
      const auto = new Autopilot(seed * 7 + attempt * 13 + 5);
      world.startMatch();
      let frames = 0;
      while (frames < 60 * 30) {
        const before = world.events.length;
        stepWorld(world, input, auto);
        frames += 1;
        if (world.screen === 'roundend') break;
        if (world.screen === 'fight' && world.fightFrames > 240) {
          const hit = world.events.slice(before).find(
            (e) => e.type === 'hit' || e.type === 'knockdown' || e.type === 'launch' || e.type === 'ko',
          );
          if (hit) {
            for (let k = 0; k < 2; k++) stepWorld(world, input, auto);
            return world;
          }
        }
      }
    }
    // Fallback: a mid-fight frame from a fresh match.
    const world = new World(seed);
    const input = new Input();
    const auto = new Autopilot(seed * 7 + 5);
    world.startMatch();
    for (let i = 0; i < 60 * 6; i++) stepWorld(world, input, auto);
    return world;
  }

  if (name === 'ko') {
    // Play until a round ends by knockout and hold the round-end frame.
    // If no knockout comes, soften one fighter's health and keep playing.
    for (let attempt = 0; attempt < 3; attempt++) {
      const world = new World(seed + attempt * 3);
      const input = new Input();
      const auto = new Autopilot(seed * 11 + attempt * 7 + 3);
      world.startMatch();
      if (attempt > 0) world.fighters[1].health = 8;
      let frames = 0;
      while (frames < 60 * 60) {
        stepWorld(world, input, auto);
        frames += 1;
        if (world.screen === 'roundend') {
          if (world.roundEndKind === 'ko') return world;
          break;
        }
      }
    }
    // Fallback: force the knockout directly.
    const world = new World(seed + 99);
    const input = new Input();
    const auto = new Autopilot(seed * 11 + 3);
    world.startMatch();
    world.fighters[1].health = 1;
    let frames = 0;
    while (frames < 60 * 30 && world.screen !== 'roundend') {
      stepWorld(world, input, auto);
      frames += 1;
    }
    return world;
  }

  if (name === 'sweep') {
    // Play until a fighter is knocked down after four seconds. If none
    // comes, stage one directly: the fighters close together, the
    // defender standing idle, the attacker sweeping every 40 frames
    // until the defender goes down.
    for (let attempt = 0; attempt < 2; attempt++) {
      const world = new World(seed + attempt);
      const input = new Input();
      const auto = new Autopilot(seed * 5 + attempt * 17 + 2);
      world.startMatch();
      let frames = 0;
      while (frames < 60 * 30) {
        const before = world.events.length;
        stepWorld(world, input, auto);
        frames += 1;
        if (world.screen === 'roundend') break;
        if (world.screen === 'fight' && world.fightFrames > 240) {
          const down = world.events.slice(before).find((e) => e.type === 'knockdown');
          if (down) return world;
        }
      }
    }
    const world = new World(seed + 99);
    const input = new Input();
    world.startMatch();
    world.screen = 'fight';
    world.roundFrame = 0;
    world.fighters[0].x = 430;
    world.fighters[0].facing = 1;
    world.fighters[1].x = 520;
    world.fighters[1].facing = -1;
    let frames = 0;
    while (frames < 60 * 10) {
      const pressed = new Set();
      if (frames % 40 === 0) pressed.add('sweep');
      input.setScripted({ held: new Set(), pressed }, { held: new Set(), pressed: new Set() });
      world.step(input);
      input.endFrame();
      frames += 1;
      if (world.fighters[1].state === 'down') return world;
      if (world.screen === 'roundend') break;
    }
    return world;
  }

  throw new Error(`unknown shot: ${name}`);
}
