// Ember Clash — every tuning number in one place.
// Bara hits harder and reaches further but recovers slower; Kira is
// quicker on foot and out of her moves. All moves run at 60 frames a second.
export const VIEW_W = 960;
export const VIEW_H = 540;
export const FLOOR_Y = 452;
export const GRAVITY = 0.8;
export const ROUND_SECONDS = 60;
export const INTRO_FRAMES = 70;
export const FIGHT_BANNER_FRAMES = 30;
export const ROUND_END_FRAMES = 110;
export const DOWN_FRAMES = 45;
export const KO_HITSTOP = 12;
export const BUFFER_FRAMES = 6;
export const MAX_HEALTH = 100;
export const ROUNDS_TO_WIN = 2;
export const EMBERS_MAX = 26;
export const SPARK_LIFE = 12;
export const NUMBER_LIFE = 30;

// One move: startup, active and recovery frames, reach in pixels from the
// fighter's front edge, height of the hitbox, damage, stun on hit and on
// block, knockback in pixels per frame, and the hit-stop it causes.
export const MOVES = {
  jab: { startup: 4, active: 3, recovery: 7, reach: 54, height: 34, damage: 4, hitstun: 10, blockstun: 6, knockback: 1.5, hitstop: 3 },
  cross: { startup: 8, active: 3, recovery: 12, reach: 80, height: 34, damage: 7, hitstun: 14, blockstun: 9, knockback: 3, hitstop: 4 },
  sweep: { startup: 14, active: 4, recovery: 18, reach: 98, height: 22, damage: 9, hitstun: 16, blockstun: 10, knockback: 5, hitstop: 5, effect: 'knockdown' },
  uppercut: { startup: 10, active: 4, recovery: 22, reach: 50, height: 64, damage: 12, hitstun: 20, blockstun: 12, knockback: 4, hitstop: 6, effect: 'launch' },
  jumpkick: { startup: 6, active: 999, recovery: 0, reach: 62, height: 30, damage: 6, hitstun: 12, blockstun: 8, knockback: 3, hitstop: 3 },
};

export const FIGHTERS = {
  bara: {
    name: 'BARA', title: 'the Ember Brawler',
    width: 56, height: 104, walkSpeed: 2.7, jumpVel: -12.5,
    damageScale: 1.1, reachScale: 1.05, recoveryBonus: 2,
    body: '#e8541d', dark: '#a83208', trim: '#ffd23f', fist: '#ffe8c9',
  },
  kira: {
    name: 'KIRA', title: 'the Gale Swift',
    width: 48, height: 96, walkSpeed: 3.5, jumpVel: -13.5,
    damageScale: 0.95, reachScale: 1.0, recoveryBonus: -2,
    body: '#17b8a6', dark: '#0b7a6e', trim: '#c8f04a', fist: '#e6fffb',
  },
};

export const STAGE = {
  skyTop: '#241040', skyMid: '#5c2350', horizon: '#e8762a',
  wall: '#4a2c33', mortar: '#33202a',
  floor: '#1c1418', floorEdge: '#f0a04a',
  furnace: '#ffb347', furnaceCore: '#fff3c4',
  anvil: '#120d12', chain: '#2e2226',
};
