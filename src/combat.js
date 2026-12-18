import { spawnBurst, spawnEffect, spawnGore, spawnText } from './particles.js';
import { isDefined } from './util.js';

export function getHurtbox(entity) {
  return { x: entity.x - entity.w / 2, y: entity.y - entity.h, w: entity.w, h: entity.h };
}

/**
 * Applies damage to an enemy or boss and handles death rewards.
 * @param {object} world
 * @param {{ target: object, damage: number, knockback?: number, fromX: number }} hit
 * @returns {boolean} whether the hit landed
 */
export function damageEnemy(world, { target, damage, knockback = 220, fromX }) {
  if (target.dead || target.invulnerable?.() || target.hitFlash > 0.05) return false;
  // Spirit Balls collected as a beast grant a timed fury that doubles all damage.
  target.hp -= world.player.furyTimer > 0 ? damage * 2 : damage;
  target.hitFlash = 0.12;
  const direction = Math.sign(target.x - fromX) || 1;
  if (!target.isBoss) target.vx = direction * knockback;
  const box = getHurtbox(target);
  const hitX = box.x + box.w / 2 - direction * box.w * 0.3;
  spawnEffect(world, { sheet: 'impact', frames: [0, 1, 2, 3], fps: 20, x: hitX, y: box.y + box.h * 0.4, scale: 4, additive: true });
  spawnBurst(world, { x: hitX, y: box.y + box.h * 0.4, color: target.bloodColor ?? '#ffe08a', count: 6, speed: 200, size: 5 });
  spawnGore(world, { x: hitX, y: box.y + box.h * 0.4, amount: target.isBoss ? 0.6 : 0.35, direction, bone: false });
  world.audio.play(target.isBoss ? 'bossHit' : 'punch');
  world.shake = Math.max(world.shake, target.isBoss ? 4 : 3);
  world.hitStop = Math.max(world.hitStop, 0.05);
  const combo = world.player.combo;
  combo.hits = combo.hitTimer > 0 ? combo.hits + 1 : 1;
  combo.hitTimer = 1.2;
  // Combos pay off: every hit beyond the second adds a growing score bonus.
  if (combo.hits >= 3) world.score += (combo.hits - 2) * 20;
  if (target.hp <= 0 && target.isBoss && target.phase === 1) {
    // Bosses rise once more as an enraged second form instead of dying.
    target.hp = 0;
    target.reviving = 2.2;
    return true;
  }
  if (target.hp <= 0) {
    target.dead = true;
    target.onDeath?.(world);
    world.score += target.score;
    spawnText(world, { x: box.x + box.w / 2, y: box.y - 10, text: `${target.score}`, color: '#ffd76a', size: 16 });
    if (!target.isBoss) {
      world.audio.play('enemyDie');
      spawnGore(world, { x: box.x + box.w / 2, y: box.y + box.h * 0.45, amount: Math.max(1, box.h / 80), direction });
    }
  }
  return true;
}

/** Starts the player's death: a fatal knockback, a burst of gore and the dying-scream. */
function killPlayer(world, { fromX }) {
  const player = world.player;
  player.dead = true;
  player.deathTime = 0;
  player.hurtTimer = 0;
  player.attack = undefined;
  player.special = undefined;
  player.castTimer = 0;
  player.cooldown = 0;
  player.furyTimer = 0;
  player.upHold = undefined;
  player.crouching = false;
  player.vx = (Math.sign(player.x - fromX) || -player.facing) * 110;
  player.vy = 0;
  player.facing = -Math.sign(player.vx) || player.facing;
  world.shake = Math.max(world.shake, 16);
  world.hitStop = 0.08;
  world.flash = 0.35;
  world.audio.play('roar', { rate: 1.6, volume: 0.8 });
  world.audio.play('explode', { rate: 1.4, volume: 0.5 });
  spawnGore(world, { x: player.x, y: player.y - 70, amount: 3, direction: Math.sign(player.vx) });
}

export function hurtPlayer(world, { damage, fromX }) {
  const player = world.player;
  if (player.invulnTimer > 0 || player.dead || isDefined(world.transform) || isDefined(world.resurrection) || world.controlsLocked) return false;
  player.hp -= damage;
  player.combo.hits = 0;
  player.combo.queued = [];
  player.combo.chain = [];
  player.invulnTimer = world.difficulty.invuln;
  player.hurtTimer = 0.35;
  player.attack = undefined;
  player.vx = (Math.sign(player.x - fromX) || -player.facing) * 260;
  if (!player.isFlying) player.vy = -300;
  world.audio.play('hurt');
  world.shake = Math.max(world.shake, 7);
  spawnBurst(world, { x: player.x, y: player.y - 60, color: '#ff4040', count: 12, size: 5 });
  if (player.hp <= 0) killPlayer(world, { fromX });
  return true;
}
