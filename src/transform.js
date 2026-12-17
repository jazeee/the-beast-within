import { GROUND_Y } from './constants.js';
import { spawnBurst, spawnEffect, spawnRing, spawnText } from './particles.js';
import { forms } from './player/forms.js';
import { stages } from './stages.js';

export function beginTransform(world) {
  world.transform = { timer: 0, done: false };
  world.enemies.forEach((enemy) => {
    enemy.vx = Math.sign(enemy.x - world.player.x) * 400;
  });
  world.projectiles = world.projectiles.filter((projectile) => projectile.owner === 'player');
  world.audio.play('transform');
  world.audio.say('transform');
}

/**
 * Cycles to the next beast form unlocked so far (one per stage reached).
 * @param {object} world
 */
export function switchBeast(world) {
  const player = world.player;
  const unlocked = stages.slice(0, world.stageIndex + 1).map((stage) => stage.beast);
  if (player.form === 'human' || unlocked.length < 2) {
    spawnText(world, { x: player.x, y: player.y - 150, text: player.form === 'human' ? 'TRANSFORM FIRST' : 'NO OTHER BEASTS YET', color: '#bbb', size: 14 });
    return;
  }
  const wasFlying = Boolean(forms[player.form].canFly);
  player.form = unlocked[(unlocked.indexOf(player.form) + 1) % unlocked.length];
  player.special = undefined;
  player.attack = undefined;
  player.combo.queued = [];
  player.cooldown = 0.3;
  if (forms[player.form].canFly && !wasFlying) player.y = GROUND_Y - 120;
  if (!forms[player.form].canFly && wasFlying) player.vy = 0;
  world.transformedAt = world.time;
  world.flash = 0.35;
  spawnRing(world, { x: player.x, y: player.y - 60, color: '#bdf', radius: 120, life: 0.4 });
  spawnText(world, { x: player.x, y: player.y - 160, text: forms[player.form].label.toUpperCase(), color: '#ffd76a', size: 22 });
  world.audio.play('transform', { volume: 0.6, rate: 1.4 });
  world.audio.say(player.form);
}

export function updateTransform(world, dt) {
  const transform = world.transform;
  const player = world.player;
  transform.timer += dt;
  player.animTime += dt;
  if (transform.timer > 0.4 && transform.timer < 2 && Math.random() < 0.6) {
    spawnBurst(world, { x: player.x + (Math.random() - 0.5) * 80, y: player.y - Math.random() * 120, color: Math.random() < 0.5 ? '#9cf' : '#fff', count: 1, speed: 60, gravity: -300, glow: true });
  }
  if (transform.timer >= 2 && !transform.done) {
    transform.done = true;
    player.form = world.stage.beast;
    world.transformedAt = world.time;
    player.hp = player.maxHp;
    player.invulnTimer = 1.5;
    player.attack = undefined;
    world.flash = 1;
    world.shake = 14;
    spawnRing(world, { x: player.x, y: player.y - 60, color: '#fff', radius: 200, life: 0.6 });
    spawnEffect(world, { sheet: 'lightning', frames: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10], fps: 18, x: player.x, y: GROUND_Y, scale: 3, additive: true });
    spawnText(world, { x: player.x, y: player.y - 160, text: forms[player.form].label.toUpperCase(), color: '#ffd76a', size: 28 });
    if (forms[player.form].canFly) player.y = GROUND_Y - 120;
    world.audio.play('roar');
    world.audio.say(player.form);
  }
  if (transform.timer >= 3) world.transform = undefined;
}
