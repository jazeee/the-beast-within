import { drawSprite } from './assets/sprite.js';
import { randomBetween } from './util.js';

export function spawnBurst(world, { x, y, color, count = 12, speed = 220, size = 4, life = 0.6, gravity = 500, glow = false }) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const velocity = randomBetween(speed * 0.3, speed);
    world.particles.push({
      kind: 'dot',
      x,
      y,
      vx: Math.cos(angle) * velocity,
      vy: Math.sin(angle) * velocity - speed * 0.3,
      size: randomBetween(size * 0.5, size),
      life: randomBetween(life * 0.5, life),
      maxLife: life,
      color,
      gravity,
      glow,
    });
  }
}

export function spawnText(world, { x, y, text, color = '#fff', size = 18 }) {
  world.particles.push({ kind: 'text', x, y, vx: 0, vy: -50, life: 1.1, maxLife: 1.1, text, color, size, gravity: 0 });
}

export function spawnRing(world, { x, y, color, radius = 60, life = 0.4 }) {
  world.particles.push({ kind: 'ring', x, y, vx: 0, vy: 0, life, maxLife: life, color, radius, gravity: 0 });
}

/**
 * Plays a one-shot sprite-sheet animation in world space.
 * @param {object} world
 * @param {{ sheet: string, frames: number[], fps: number, x: number, y: number, scale?: number, facing?: number, additive?: boolean }} spec
 */
export function spawnEffect(world, { sheet, frames, fps, x, y, scale = 2, facing = 1, additive = false }) {
  const life = frames.length / fps;
  world.particles.push({ kind: 'sprite', sheet, frames, fps, x, y, vx: 0, vy: 0, life, maxLife: life, scale, facing, additive, gravity: 0 });
}

export function updateParticles(world, dt) {
  for (const particle of world.particles) {
    particle.vy += particle.gravity * dt;
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.life -= dt;
  }
  world.particles = world.particles.filter((particle) => particle.life > 0);
}

export function drawParticles(ctx, world) {
  for (const particle of world.particles) {
    const alpha = Math.max(0, particle.life / particle.maxLife);
    ctx.globalAlpha = alpha;
    if (particle.kind === 'sprite') {
      ctx.globalAlpha = 1;
      if (particle.additive) ctx.globalCompositeOperation = 'lighter';
      const index = Math.min(particle.frames.length - 1, Math.floor((particle.maxLife - particle.life) * particle.fps));
      drawSprite(ctx, { sheet: particle.sheet, frame: particle.frames[index], x: particle.x, y: particle.y, scale: particle.scale, facing: particle.facing });
      ctx.globalCompositeOperation = 'source-over';
    } else if (particle.kind === 'text') {
      ctx.fillStyle = particle.color;
      ctx.font = `${particle.size}px Silkscreen, monospace`;
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 3;
      ctx.strokeText(particle.text, particle.x, particle.y);
      ctx.fillText(particle.text, particle.x, particle.y);
    } else if (particle.kind === 'ring') {
      ctx.strokeStyle = particle.color;
      ctx.lineWidth = 4 * alpha + 1;
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, particle.radius * (1 - alpha * 0.8), 0, Math.PI * 2);
      ctx.stroke();
    } else {
      if (particle.glow) {
        ctx.shadowColor = particle.color;
        ctx.shadowBlur = 10;
      }
      ctx.fillStyle = particle.color;
      ctx.fillRect(Math.round(particle.x - particle.size / 2), Math.round(particle.y - particle.size / 2), Math.ceil(particle.size), Math.ceil(particle.size));
      ctx.shadowBlur = 0;
    }
  }
  ctx.globalAlpha = 1;
}
