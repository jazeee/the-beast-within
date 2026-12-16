import { GROUND_Y } from './constants.js';
import { spawnBurst, spawnRing, spawnText } from './particles.js';
import { forms } from './player/forms.js';

export function beginTransform(world) {
  world.transform = { timer: 0, done: false };
  world.enemies.forEach((enemy) => {
    enemy.vx = Math.sign(enemy.x - world.player.x) * 400;
  });
  world.projectiles = world.projectiles.filter((projectile) => projectile.owner === 'player');
  world.audio.play('transform');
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
    player.attack = undefined;
    world.flash = 1;
    world.shake = 14;
    spawnRing(world, { x: player.x, y: player.y - 60, color: '#fff', radius: 200, life: 0.6 });
    spawnText(world, { x: player.x, y: player.y - 160, text: forms[player.form].label.toUpperCase(), color: '#ffd76a', size: 30 });
    if (forms[player.form].canFly) player.y = GROUND_Y - 120;
    world.audio.play('roar');
  }
  if (transform.timer >= 3) world.transform = undefined;
}
