// Ember Clash — resolving one hit between two fighters: check the
// attack box against the defender's hurtbox, apply the block or the
// hit, and ask the world for hit-stop, sparks, damage numbers, shake
// and sound. Returns the event (hit, block, knockdown, launch, or
// knockout) or nothing.
import { MOVES } from './config.js';

export function resolveHit(attacker, defender, world) {
  const box = attacker.attackBox();
  if (!box || attacker.attackHasHit) return null;
  const hurt = defender.hurtbox();
  const overlaps = box.x0 < hurt.x1 && box.x1 > hurt.x0 && box.y0 < hurt.y1 && box.y1 > hurt.y0;
  if (!overlaps) return null;
  attacker.attackHasHit = true;

  const move = MOVES[attacker.attackName];
  const damage = Math.max(1, Math.round(move.damage * attacker.stats.damageScale));
  const contactX = defender.facing > 0 ? hurt.x0 : hurt.x1;
  const contactY = (box.y0 + box.y1) / 2;
  const blocked = defender.isBlocking(attacker);

  if (blocked) {
    defender.takeHit(0, {
      blocked: true, blockstun: move.blockstun,
      knockback: move.knockback, fromX: attacker.x,
    });
    world.addHitstop(move.hitstop);
    world.addSparks(contactX, contactY, '#6db7ff', 5);
    world.addShake(1);
    world.queueSound('block');
    const event = { type: 'block', attacker, defender, damage: 1, x: contactX, y: contactY };
    world.events.push(event);
    return event;
  }

  const result = defender.takeHit(damage, {
    blocked: false, hitstun: move.hitstun, effect: move.effect,
    knockback: move.knockback, fromX: attacker.x,
  });
  const isKo = result === 'ko';
  world.addHitstop(isKo ? 12 : move.hitstop);
  world.addSparks(contactX, contactY, attacker.stats.trim, 10);
  world.addNumber(contactX, contactY, String(damage), attacker.stats.trim);
  world.addShake(damage >= 9 ? 5 : 2.5);
  world.queueSound(isKo ? 'ko' : damage >= 9 ? 'heavy' : 'hit');
  const event = { type: result, attacker, defender, damage, x: contactX, y: contactY };
  world.events.push(event);
  return event;
}
