import { spawnBurst, spawnText } from './particles.js';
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
export function damageEnemy(world, { target, damage, knockback = 160, fromX }) {
  if (target.dead || target.invulnerable?.() || target.hitFlash > 0.05) return false;
  target.hp -= damage;
  target.hitFlash = 0.15;
  const direction = Math.sign(target.x - fromX) || 1;
  if (!target.isBoss) target.vx = direction * knockback;
  const box = getHurtbox(target);
  spawnBurst(world, { x: box.x + box.w / 2, y: box.y + box.h * 0.4, color: target.bloodColor ?? '#ffe08a', count: 8, speed: 200 });
  world.audio.play(target.isBoss ? 'bossHit' : 'hit');
  world.shake = Math.max(world.shake, target.isBoss ? 4 : 2);
  world.hitStop = Math.max(world.hitStop, 0.04);
  if (target.hp <= 0) {
    target.dead = true;
    target.onDeath?.(world);
    world.score += target.score;
    spawnText(world, { x: box.x + box.w / 2, y: box.y - 10, text: `${target.score}`, color: '#ffd76a' });
    if (!target.isBoss) {
      world.audio.play('enemyDie');
      spawnBurst(world, { x: box.x + box.w / 2, y: box.y + box.h / 2, color: target.bloodColor ?? '#ffe08a', count: 20, speed: 280, size: 6 });
    }
  }
  return true;
}

export function hurtPlayer(world, { damage, fromX }) {
  const player = world.player;
  if (player.invulnTimer > 0 || player.dead || isDefined(world.transform)) return false;
  player.hp -= damage;
  player.invulnTimer = 1.2;
  player.hurtTimer = 0.35;
  player.attack = undefined;
  player.vx = (Math.sign(player.x - fromX) || -player.facing) * 260;
  if (!player.isFlying) player.vy = -300;
  world.audio.play('hurt');
  world.shake = Math.max(world.shake, 6);
  spawnBurst(world, { x: player.x, y: player.y - 60, color: '#ff4040', count: 14 });
  if (player.hp <= 0) player.dead = true;
  return true;
}
