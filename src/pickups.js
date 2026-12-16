import { GROUND_Y } from './constants.js';
import { getHurtbox } from './combat.js';
import { spawnBurst, spawnText } from './particles.js';
import { doRectsOverlap } from './util.js';
import { MAX_POWER } from './player/forms.js';
import { beginTransform } from './transform.js';

export function updatePickups(world, dt) {
  const player = world.player;
  for (const pickup of world.pickups) {
    pickup.age += dt;
    pickup.vy = Math.min(pickup.vy + 500 * dt, 120);
    pickup.y = Math.min(pickup.y + pickup.vy * dt, GROUND_Y - 70);
    const box = { x: pickup.x - 16, y: pickup.y - 16, w: 32, h: 32 };
    if (player.form === 'human' && !player.dead && doRectsOverlap(box, getHurtbox(player))) {
      pickup.collected = true;
      player.power = Math.min(MAX_POWER, player.power + 1);
      player.pumpTimer = 0.6;
      player.hp = Math.min(player.maxHp, player.hp + 1);
      world.score += 1000;
      world.audio.play(player.power === MAX_POWER ? 'powerUp' : 'orb');
      spawnBurst(world, { x: pickup.x, y: pickup.y, color: '#9cf', count: 24, glow: true, gravity: -100 });
      spawnText(world, { x: pickup.x, y: pickup.y - 30, text: player.power === MAX_POWER ? 'BEAST TRANSFORMATION!' : 'POWER UP!', color: '#bdf', size: 22 });
      if (player.power === MAX_POWER) beginTransform(world);
      else world.audio.say('Power up!', { pitch: 0.6, rate: 0.9 });
    }
  }
  world.pickups = world.pickups.filter((pickup) => !pickup.collected && pickup.age < 12);
}

export function drawPickups(ctx, world) {
  for (const pickup of world.pickups) {
    if (pickup.age > 9 && Math.floor(pickup.age * 8) % 2 === 0) continue;
    const pulse = 1 + Math.sin(pickup.age * 8) * 0.12;
    const gradient = ctx.createRadialGradient(pickup.x, pickup.y, 2, pickup.x, pickup.y, 24 * pulse);
    gradient.addColorStop(0, '#ffffff');
    gradient.addColorStop(0.35, '#8cd4ff');
    gradient.addColorStop(1, 'rgba(40,100,255,0)');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(pickup.x, pickup.y, 24 * pulse, 0, Math.PI * 2);
    ctx.fill();
  }
}
