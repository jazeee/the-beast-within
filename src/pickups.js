import { GROUND_Y } from './constants.js';
import { getHurtbox } from './combat.js';
import { drawSprite, pickFrame } from './assets/sprite.js';
import { spawnBurst, spawnEffect, spawnText } from './particles.js';
import { doRectsOverlap } from './util.js';
import { MAX_POWER } from './player/forms.js';
import { beginTransform } from './transform.js';

function collectOrb(world, pickup) {
  const player = world.player;
  player.power = Math.min(MAX_POWER, player.power + 1);
  player.pumpTimer = 0.6;
  player.hp = Math.min(player.maxHp, player.hp + 2);
  world.score += 1000;
  world.audio.play(player.power === MAX_POWER ? 'powerUp' : 'orb');
  spawnEffect(world, { sheet: 'spark', frames: [0, 1, 2, 3, 4, 5, 6], fps: 16, x: pickup.x, y: pickup.y, scale: 4, additive: true });
  spawnText(world, { x: pickup.x, y: pickup.y - 40, text: player.power === MAX_POWER ? 'BEAST TRANSFORMATION!' : 'POWER UP!', color: '#bdf', size: 22 });
  if (player.power === MAX_POWER) beginTransform(world);
  else world.audio.say('powerUp');
}

/** A Spirit Ball caught while already transformed: heals, scores and grants Beast Fury instead of powering up. */
function collectOrbAsBeast(world, pickup) {
  const player = world.player;
  player.hp = Math.min(player.maxHp, player.hp + 3);
  player.furyTimer = 10;
  world.score += 2000;
  world.audio.play('powerUp');
  world.audio.say('fury');
  spawnEffect(world, { sheet: 'spark', frames: [0, 1, 2, 3, 4, 5, 6], fps: 16, x: pickup.x, y: pickup.y, scale: 5, additive: true });
  spawnText(world, { x: pickup.x, y: pickup.y - 40, text: 'BEAST FURY! x2 DAMAGE', color: '#ff7a3a', size: 22 });
}

function collectHeart(world, pickup) {
  const player = world.player;
  player.hp = Math.min(player.maxHp, player.hp + 2);
  world.audio.play('orb');
  spawnBurst(world, { x: pickup.x, y: pickup.y, color: '#ff6080', count: 14, gravity: -120 });
  spawnText(world, { x: pickup.x, y: pickup.y - 30, text: '+HEALTH', color: '#ff9aa8', size: 16 });
}

export function updatePickups(world, dt) {
  const player = world.player;
  for (const pickup of world.pickups) {
    pickup.age += dt;
    pickup.vy = Math.min(pickup.vy + 600 * dt, 160);
    pickup.y = Math.min(pickup.y + pickup.vy * dt, GROUND_Y - (pickup.kind === 'orb' ? 50 : 20));
    // Orbs drift toward the player so they are hard to miss.
    if (pickup.kind === 'orb' && pickup.age > 0.5) pickup.x += Math.sign(player.x - pickup.x) * Math.min(Math.abs(player.x - pickup.x), 140 * dt);
    const box = { x: pickup.x - 24, y: pickup.y - 30, w: 48, h: 60 };
    if (!player.dead && doRectsOverlap(box, getHurtbox(player))) {
      pickup.collected = true;
      if (pickup.kind === 'life') {
        player.lives++;
        world.audio.play('powerUp');
        spawnBurst(world, { x: pickup.x, y: pickup.y, color: '#89ff94', count: 22, glow: true });
        spawnText(world, { x: player.x, y: player.y - 135, text: '+1 LIFE', color: '#89ff94', size: 20 });
      } else if (pickup.kind === 'heart') collectHeart(world, pickup);
      else if (player.form === 'human') collectOrb(world, pickup);
      else collectOrbAsBeast(world, pickup);
    }
  }
  world.pickups = world.pickups.filter((pickup) => !pickup.collected && (pickup.kind === 'orb' || pickup.age < 10));
}

function drawHeart(ctx, { x, y, size }) {
  ctx.fillStyle = '#ff3050';
  ctx.strokeStyle = '#3a0010';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, y + size * 0.6);
  ctx.bezierCurveTo(x - size * 1.2, y - size * 0.2, x - size * 0.5, y - size, x, y - size * 0.35);
  ctx.bezierCurveTo(x + size * 0.5, y - size, x + size * 1.2, y - size * 0.2, x, y + size * 0.6);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffb0c0';
  ctx.fillRect(x - size * 0.5, y - size * 0.45, 3, 3);
}

export function drawPickups(ctx, world) {
  for (const pickup of world.pickups) {
    if (pickup.kind === 'life') {
      if (pickup.age > 7 && Math.floor(pickup.age * 8) % 2 === 0) continue;
      ctx.save();
      ctx.font = '20px Silkscreen, monospace';
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#071708';
      ctx.fillStyle = '#89ff94';
      const y = pickup.y + Math.sin(pickup.age * 5) * 4;
      ctx.strokeText('1UP', pickup.x, y);
      ctx.fillText('1UP', pickup.x, y);
      ctx.restore();
      continue;
    }
    if (pickup.kind === 'heart') {
      if (pickup.age > 7 && Math.floor(pickup.age * 8) % 2 === 0) continue;
      drawHeart(ctx, { x: pickup.x, y: pickup.y + Math.sin(pickup.age * 5) * 3, size: 12 });
      continue;
    }
    const bob = Math.sin(pickup.age * 4) * 5;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const gradient = ctx.createRadialGradient(pickup.x, pickup.y + bob, 2, pickup.x, pickup.y + bob, 46);
    gradient.addColorStop(0, 'rgba(255,160,255,0.8)');
    gradient.addColorStop(1, 'rgba(120,40,255,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(pickup.x - 50, pickup.y + bob - 50, 100, 100);
    ctx.restore();
    drawSprite(ctx, { sheet: 'orb', frame: pickFrame({ frames: [0, 1, 2, 3, 4, 5, 6], fps: 10, time: pickup.age }), x: pickup.x, y: pickup.y + bob, scale: 3 });
  }
}
