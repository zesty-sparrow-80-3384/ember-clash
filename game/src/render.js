// Ember Clash — everything drawn: the stage, the fighter poses, the
// HUD, the banners, the title screen, the particles and the damage
// numbers. It also exports the three screen-name constants the
// screenshot scenes stage.
import {
  VIEW_W, VIEW_H, FLOOR_Y, MAX_HEALTH, INTRO_FRAMES,
  FIGHT_BANNER_FRAMES, ROUND_END_FRAMES, STAGE, MOVES,
} from './config.js';
import { STATES } from './fighters.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_FIGHT = 'fight';
export const SCREEN_KO = 'ko';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawWorld(ctx, world) {
  ctx.save();
  // Screen shake comes from the frame count, never from an unseeded
  // source, or the screenshots would not be reproducible.
  if (world.shake > 0.1) {
    const ox = world.shake * Math.sin(world.frame * 0.9);
    const oy = world.shake * Math.cos(world.frame * 1.13);
    ctx.translate(ox, oy);
  }
  drawStage(ctx, world);
  drawEmbers(ctx, world);
  const fighters = [...world.fighters].sort((a, b) => b.y - a.y);
  for (const f of fighters) drawFighter(ctx, f, world.frame);
  drawSparks(ctx, world);
  drawNumbers(ctx, world);
  ctx.restore();
  drawHud(ctx, world);
  if (world.screen === 'title') drawTitle(ctx, world);
  else if (world.screen === 'intro') drawBanner(ctx, `ROUND ${world.round}`, '#ffffff');
  else if (world.screen === 'fight' && world.roundFrame < FIGHT_BANNER_FRAMES) drawBanner(ctx, 'FIGHT!', '#ffd23f');
  else if (world.screen === 'roundend') drawRoundEnd(ctx, world);
  else if (world.screen === 'matchend') drawMatchEnd(ctx, world);
}

function drawStage(ctx, world) {
  // Dusk sky: deep purple down to burnt orange at the horizon.
  const sky = ctx.createLinearGradient(0, 0, 0, 300);
  sky.addColorStop(0, STAGE.skyTop);
  sky.addColorStop(0.6, STAGE.skyMid);
  sky.addColorStop(1, STAGE.horizon);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, 300);
  // Brick wall with mortar lines.
  ctx.fillStyle = STAGE.wall;
  ctx.fillRect(0, 180, VIEW_W, FLOOR_Y - 180);
  ctx.strokeStyle = STAGE.mortar;
  ctx.lineWidth = 2;
  for (let y = 206; y < FLOOR_Y; y += 26) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(VIEW_W, y);
    ctx.stroke();
  }
  for (let row = 0, y = 180; y < FLOOR_Y; y += 26, row++) {
    const offset = row % 2 === 0 ? 0 : 26;
    for (let x = offset; x < VIEW_W; x += 52) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, Math.min(y + 26, FLOOR_Y));
      ctx.stroke();
    }
  }
  // The furnace mouth glows behind the centre of the stage, pulsing
  // slowly with the frame count.
  const pulse = 0.55 + 0.25 * Math.sin(world.frame * 0.02);
  const glow = ctx.createRadialGradient(480, 330, 10, 480, 330, 150);
  glow.addColorStop(0, `rgba(255, 179, 71, ${pulse})`);
  glow.addColorStop(1, 'rgba(255, 179, 71, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(330, 180, 300, 300);
  ctx.fillStyle = STAGE.furnaceCore;
  ctx.beginPath();
  ctx.ellipse(480, 340, 62, 48, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = STAGE.furnace;
  ctx.beginPath();
  ctx.ellipse(480, 340, 78, 60, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = STAGE.furnaceCore;
  ctx.beginPath();
  ctx.ellipse(480, 345, 46, 34, 0, 0, Math.PI * 2);
  ctx.fill();
  // Anvil silhouette on the left, two hanging chains on the right.
  ctx.fillStyle = STAGE.anvil;
  ctx.beginPath();
  ctx.moveTo(70, FLOOR_Y);
  ctx.lineTo(70, FLOOR_Y - 46);
  ctx.lineTo(96, FLOOR_Y - 46);
  ctx.lineTo(104, FLOOR_Y - 58);
  ctx.lineTo(168, FLOOR_Y - 58);
  ctx.lineTo(176, FLOOR_Y - 46);
  ctx.lineTo(196, FLOOR_Y - 46);
  ctx.lineTo(196, FLOOR_Y - 30);
  ctx.lineTo(150, FLOOR_Y - 30);
  ctx.lineTo(150, FLOOR_Y);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = STAGE.chain;
  ctx.lineWidth = 4;
  for (const cx of [820, 862]) {
    ctx.beginPath();
    ctx.moveTo(cx, 0);
    ctx.lineTo(cx, 190);
    ctx.stroke();
    for (let y = 30; y < 190; y += 22) {
      ctx.beginPath();
      ctx.arc(cx, y, 6, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  // Dark slab floor with perspective joints and a warm edge where the
  // furnace light falls.
  ctx.fillStyle = STAGE.floor;
  ctx.fillRect(0, FLOOR_Y, VIEW_W, VIEW_H - FLOOR_Y);
  ctx.strokeStyle = '#2c2026';
  ctx.lineWidth = 2;
  for (const x of [160, 340, 480, 620, 800]) {
    ctx.beginPath();
    ctx.moveTo(x, FLOOR_Y);
    ctx.lineTo(x + (x - 480) * 0.18, VIEW_H);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(0, 500);
  ctx.lineTo(VIEW_W, 500);
  ctx.stroke();
  const edge = ctx.createLinearGradient(0, 0, VIEW_W, 0);
  edge.addColorStop(0, 'rgba(240, 160, 74, 0)');
  edge.addColorStop(0.5, 'rgba(240, 160, 74, 0.85)');
  edge.addColorStop(1, 'rgba(240, 160, 74, 0)');
  ctx.fillStyle = edge;
  ctx.fillRect(0, FLOOR_Y - 2, VIEW_W, 4);
}

function drawEmbers(ctx, world) {
  for (const e of world.embers) {
    ctx.fillStyle = `rgba(255, 170, 80, ${0.35 + 0.4 * Math.sin(world.frame * 0.05 + e.phase)})`;
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.size, 0, Math.PI * 2);
    ctx.fill();
  }
}

// One fighter, drawn as a chunky vector figure. Poses come from the
// fighter's state and frame; the fighter further back (lower on the
// screen) is drawn first, by the caller's sort.
function drawFighter(ctx, f, frame) {
  const s = f.stats;
  const fwd = f.facing;
  const x = f.x;
  const feet = f.y;
  const h = f.height;
  const headR = 13;

  // Lying flat: knocked down or knocked out.
  if (f.state === STATES.DOWN || f.state === STATES.KO) {
    ctx.save();
    ctx.translate(x, feet);
    ctx.rotate(fwd * 0.06);
    ctx.fillStyle = s.body;
    rr(ctx, -h / 2, -22, h, 20, 9);
    ctx.fill();
    ctx.fillStyle = s.trim;
    ctx.fillRect(-8, -22, 10, 20);
    ctx.fillStyle = s.body;
    ctx.beginPath();
    ctx.arc(h / 2 * fwd, -12, headR, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1c1418';
    ctx.beginPath();
    ctx.arc(h / 2 * fwd + 5 * fwd, -14, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  const bob = f.state === STATES.IDLE ? Math.sin(frame * 0.05 + x) * 2 : 0;
  const crouch = f.state === STATES.BLOCK ? 5 : f.state === STATES.ATTACK && f.attackName === 'sweep' ? 12 : 0;
  const lean = f.state === STATES.HITSTUN || f.state === STATES.BLOCKSTUN ? -0.18 * fwd : 0;
  const hipY = feet - 46 - crouch + bob * 0.3;
  const shoulderY = feet - h + 26 - crouch + bob * 0.3;
  const headY = feet - h + 12 - crouch + bob;

  ctx.save();
  ctx.translate(x, 0);
  ctx.rotate(lean);

  // Legs: thick round-capped lines from the hip.
  ctx.strokeStyle = s.dark;
  ctx.lineCap = 'round';
  ctx.lineWidth = 11;
  let legSwing = 0;
  if (f.state === STATES.WALK) legSwing = Math.sin(frame * 0.3 + x) * 9;
  if (f.state === STATES.JUMP || !f.grounded) {
    // Tucked legs while jumping.
    ctx.beginPath();
    ctx.moveTo(-6, hipY);
    ctx.lineTo(-14, hipY + 24);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(6, hipY);
    ctx.lineTo(12, hipY + 20);
    ctx.stroke();
  } else if (f.state === STATES.ATTACK && f.attackName === 'sweep') {
    // Crouched low, front leg extended along the floor.
    ctx.beginPath();
    ctx.moveTo(-8, hipY);
    ctx.lineTo(-16, feet - 4);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(4, hipY);
    ctx.lineTo(4 + 52 * fwd, feet - 6);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(-6, hipY);
    ctx.lineTo(-10 + legSwing, feet);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(6, hipY);
    ctx.lineTo(10 - legSwing, feet);
    ctx.stroke();
  }

  // Torso bar and yellow belt.
  ctx.fillStyle = s.body;
  rr(ctx, -15, shoulderY, 30, hipY - shoulderY + 6, 8);
  ctx.fill();
  ctx.fillStyle = s.trim;
  ctx.fillRect(-15, hipY - 8, 30, 7);

  // Arms.
  ctx.strokeStyle = s.body;
  ctx.lineWidth = 9;
  const armReach = attackArmReach(f);
  const winBounce = f.state === STATES.WIN ? Math.abs(Math.sin(frame * 0.1)) * -4 : 0;
  if (f.state === STATES.BLOCK) {
    // Both arms crossed in front.
    ctx.beginPath();
    ctx.moveTo(-10, shoulderY + 8);
    ctx.lineTo(14 * fwd, shoulderY + 22);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(10, shoulderY + 8);
    ctx.lineTo(16 * fwd, shoulderY + 30);
    ctx.stroke();
  } else if (f.state === STATES.ATTACK && (f.attackName === 'uppercut')) {
    // Front arm raised overhead.
    ctx.beginPath();
    ctx.moveTo(8 * fwd, shoulderY + 8);
    ctx.lineTo(16 * fwd, shoulderY - 34);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-8, shoulderY + 8);
    ctx.lineTo(-14, shoulderY + 26);
    ctx.stroke();
  } else if (f.state === STATES.WIN) {
    // Victory pose: front arm raised high, bouncing gently.
    ctx.beginPath();
    ctx.moveTo(8 * fwd, shoulderY + 8 + winBounce);
    ctx.lineTo(18 * fwd, shoulderY - 38 + winBounce);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-8, shoulderY + 8 + winBounce);
    ctx.lineTo(-16, shoulderY + 24 + winBounce);
    ctx.stroke();
  } else if (f.state === STATES.ATTACK && f.attackName === 'jumpkick') {
    // Front leg out, arms back for balance.
    ctx.beginPath();
    ctx.moveTo(6, hipY);
    ctx.lineTo(6 + 46 * fwd, hipY - 6);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-8, shoulderY + 8);
    ctx.lineTo(-20, shoulderY + 22);
    ctx.stroke();
  } else {
    // Front arm extends with the move's startup progress; back arm rests.
    const ext = 18 + armReach * 34;
    ctx.beginPath();
    ctx.moveTo(8 * fwd, shoulderY + 8);
    ctx.lineTo((8 + ext) * fwd, shoulderY + 12);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-8, shoulderY + 8);
    ctx.lineTo(-14, shoulderY + 26);
    ctx.stroke();
  }
  // Light-coloured fists at the arm ends: the raised hand for a win
  // or an uppercut, the crossed hands for a block, else the punching hand.
  ctx.fillStyle = s.fist;
  let fistX;
  let fistY;
  if (f.state === STATES.BLOCK) {
    fistX = 15 * fwd;
    fistY = shoulderY + 24;
  } else if (f.state === STATES.WIN) {
    fistX = 18 * fwd;
    fistY = shoulderY - 38 + winBounce;
  } else if (f.state === STATES.ATTACK && f.attackName === 'uppercut') {
    fistX = 16 * fwd;
    fistY = shoulderY - 34;
  } else {
    fistX = (8 + (18 + armReach * 34)) * fwd;
    fistY = shoulderY + 12;
  }
  ctx.beginPath();
  ctx.arc(fistX, fistY, 6, 0, Math.PI * 2);
  ctx.fill();

  // Round head with one dark eye.
  ctx.fillStyle = s.body;
  ctx.beginPath();
  ctx.arc(0, headY, headR, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1c1418';
  ctx.beginPath();
  ctx.arc(6 * fwd, headY - 2, 3, 0, Math.PI * 2);
  ctx.fill();

  // Bara's horns; Kira's trailing scarf, waving with the frame count.
  if (f.name === 'BARA') {
    ctx.strokeStyle = s.trim;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-8, headY - 10);
    ctx.lineTo(-13, headY - 20);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(8, headY - 10);
    ctx.lineTo(13, headY - 20);
    ctx.stroke();
  } else {
    ctx.strokeStyle = s.trim;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-4 * fwd, headY + 2);
    const wave = Math.sin(frame * 0.12 + x) * 6;
    ctx.quadraticCurveTo(-26 * fwd, headY + 6 + wave, -40 * fwd, headY + 14 + wave);
    ctx.stroke();
  }
  ctx.restore();
}

// How far the front arm extends, 0 to 1, from the move's startup
// progress (full during the active frames, retracting in recovery).
function attackArmReach(f) {
  if (f.state !== STATES.ATTACK || !f.attackName) return 0;
  if (f.attackName === 'jumpkick') return 0.7;
  const startup = MOVES[f.attackName].startup;
  if (f.attackFrame < startup) return f.attackFrame / startup;
  return 1;
}

function drawSparks(ctx, world) {
  for (const s of world.sparks) {
    const a = s.life / s.maxLife;
    ctx.strokeStyle = s.color;
    ctx.globalAlpha = a;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(s.x, s.y);
    ctx.lineTo(s.x - s.vx * 2.2, s.y - s.vy * 2.2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function drawNumbers(ctx, world) {
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'center';
  for (const n of world.numbers) {
    ctx.globalAlpha = Math.min(1, n.life / 12);
    ctx.fillStyle = n.color;
    ctx.fillText(n.text, n.x, n.y);
  }
  ctx.globalAlpha = 1;
}

function drawHud(ctx, world) {
  const [a, b] = world.fighters;
  ctx.textBaseline = 'alphabetic';
  // Left fighter: name, title, health bar draining left to right.
  ctx.textAlign = 'left';
  ctx.fillStyle = a.stats.body;
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(a.name, 24, 28);
  ctx.fillStyle = '#e8dcc8';
  ctx.font = '13px sans-serif';
  ctx.fillText(a.title, 24, 46);
  drawBar(ctx, 24, 54, 400, 18, a.health, a.ghostHealth, false);
  drawPips(ctx, 24, 84, a.wins, a.stats.body);
  // Right fighter, mirrored.
  ctx.textAlign = 'right';
  ctx.fillStyle = b.stats.body;
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(b.name, VIEW_W - 24, 28);
  ctx.fillStyle = '#e8dcc8';
  ctx.font = '13px sans-serif';
  ctx.fillText(b.title, VIEW_W - 24, 46);
  drawBar(ctx, VIEW_W - 424, 54, 400, 18, b.health, b.ghostHealth, true);
  drawPips(ctx, VIEW_W - 44, 84, b.wins, b.stats.body);
  // Circular timer in the centre, red under ten seconds.
  const seconds = Math.max(0, Math.ceil(world.timer / 60));
  ctx.beginPath();
  ctx.arc(VIEW_W / 2, 62, 26, 0, Math.PI * 2);
  ctx.fillStyle = '#120d12';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = seconds <= 10 ? '#ff4444' : '#e8dcc8';
  ctx.stroke();
  ctx.fillStyle = seconds <= 10 ? '#ff6666' : '#ffffff';
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(seconds), VIEW_W / 2, 71);
  ctx.fillStyle = '#e8dcc8';
  ctx.font = '13px sans-serif';
  ctx.fillText(`ROUND ${world.round}`, VIEW_W / 2, 104);
}

function drawBar(ctx, x, y, w, h, health, ghost, flip) {
  ctx.fillStyle = '#120d12';
  rr(ctx, x - 2, y - 2, w + 4, h + 4, 4);
  ctx.fill();
  // The trailing pale ghost bar catches up slowly.
  const gw = (ghost / MAX_HEALTH) * w;
  ctx.fillStyle = 'rgba(255, 235, 200, 0.55)';
  if (flip) ctx.fillRect(x + w - gw, y, gw, h);
  else ctx.fillRect(x, y, gw, h);
  // The live bar: green while healthy, amber low, red critical.
  const frac = health / MAX_HEALTH;
  const colour = frac > 0.5 ? '#7ddb4a' : frac > 0.25 ? '#ffb347' : '#ff4444';
  ctx.fillStyle = colour;
  const hw = frac * w;
  if (flip) ctx.fillRect(x + w - hw, y, hw, h);
  else ctx.fillRect(x, y, hw, h);
  ctx.strokeStyle = '#e8dcc8';
  ctx.lineWidth = 2;
  rr(ctx, x, y, w, h, 3);
  ctx.stroke();
}

function drawPips(ctx, x, y, wins, colour) {
  for (let i = 0; i < 2; i++) {
    ctx.beginPath();
    ctx.arc(x + i * 20, y, 7, 0, Math.PI * 2);
    ctx.fillStyle = i < wins ? colour : '#3a2c33';
    ctx.fill();
    ctx.strokeStyle = '#e8dcc8';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}

function drawBanner(ctx, text, colour) {
  ctx.font = 'bold 64px sans-serif';
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.8)';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 6;
  ctx.fillStyle = colour;
  ctx.fillText(text, VIEW_W / 2, 250);
  ctx.shadowOffsetY = 0;
}

function drawRoundEnd(ctx, world) {
  const w = world.roundWinner;
  if (world.roundEndKind === 'draw') {
    drawBanner(ctx, 'DRAW', '#ffffff');
    ctx.font = 'bold 24px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e8dcc8';
    ctx.fillText('same round again', VIEW_W / 2, 300);
    return;
  }
  const winner = world.fighters[w];
  const label = world.roundEndKind === 'ko' ? 'K.O.!' : 'TIME!';
  drawBanner(ctx, label, winner.stats.body);
  ctx.font = 'bold 28px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.8)';
  ctx.shadowOffsetY = 4;
  ctx.fillText(`${winner.name} TAKES THE ROUND`, VIEW_W / 2, 300);
  ctx.font = '20px sans-serif';
  ctx.fillStyle = '#e8dcc8';
  ctx.fillText(`${world.wins[0]} — ${world.wins[1]}`, VIEW_W / 2, 332);
  ctx.shadowOffsetY = 0;
}

function drawMatchEnd(ctx, world) {
  const winner = world.fighters[world.roundWinner];
  ctx.fillStyle = 'rgba(10, 6, 16, 0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  drawBanner(ctx, `${winner.name} WINS!`, winner.stats.body);
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e8dcc8';
  ctx.fillText('press Enter for a rematch', VIEW_W / 2, 300);
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(10, 6, 16, 0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.8)';
  ctx.shadowOffsetY = 5;
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 72px sans-serif';
  ctx.fillText('EMBER CLASH', VIEW_W / 2, 150);
  ctx.fillStyle = '#e8dcc8';
  ctx.font = '24px sans-serif';
  ctx.fillText('a two-player forge fight', VIEW_W / 2, 190);
  ctx.shadowOffsetY = 0;
  const [a, b] = world.fighters;
  ctx.font = 'bold 26px sans-serif';
  ctx.fillStyle = a.stats.body;
  ctx.fillText(`${a.name} — ${a.title}`, VIEW_W / 2, 250);
  ctx.fillStyle = b.stats.body;
  ctx.fillText(`${b.name} — ${b.title}`, VIEW_W / 2, 286);
  ctx.font = '17px sans-serif';
  ctx.fillStyle = a.stats.body;
  ctx.fillText('P1  A/D move · W jump · S block · F jab · G cross · H sweep · T uppercut', VIEW_W / 2, 340);
  ctx.fillStyle = b.stats.body;
  ctx.fillText('P2  ←/→ move · ↑ jump · ↓ block · K jab · L cross · M sweep · N uppercut', VIEW_W / 2, 368);
  // Blinking prompt.
  if (Math.floor(world.frame / 30) % 2 === 0) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('PRESS ENTER TO FIGHT', VIEW_W / 2, 430);
  }
  ctx.fillStyle = '#cbbfa8';
  ctx.font = '15px sans-serif';
  ctx.fillText('Best of 3 · 60 seconds a round · first to 2 rounds takes the forge', VIEW_W / 2, 505);
}
