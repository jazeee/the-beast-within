import { drawSprite } from './assets/sprite.js';
import { GROUND_Y } from './constants.js';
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

const BLOOD = ['#5a0006', '#7a0008', '#9a0c14', '#c0141e'];

/**
 * Sprays blood: droplets and streaks that splat into lingering pools where they land, plus chunks of flesh and bone.
 * @param {object} world
 * @param {{ x: number, y: number, amount?: number, direction?: number, bone?: boolean }} spec amount scales everything; direction biases the spray
 */
export function spawnGore(world, { x, y, amount = 1, direction = 0, bone = true }) {
  const droplets = Math.round(26 * amount);
  for (let i = 0; i < droplets; i++) {
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.4 + direction * 0.6;
    const speed = randomBetween(120, 460) * Math.sqrt(amount);
    world.particles.push({ kind: 'blood', x, y, vx: Math.cos(angle) * speed + direction * 120, vy: Math.sin(angle) * speed, size: randomBetween(3, 7), life: 2, maxLife: 2, color: BLOOD[Math.floor(Math.random() * BLOOD.length)], gravity: 1200 });
  }
  const chunks = Math.round(5 * amount);
  for (let i = 0; i < chunks; i++) {
    const isBone = bone && Math.random() < 0.35;
    world.particles.push({ kind: 'chunk', x, y, vx: randomBetween(-260, 260) + direction * 160, vy: randomBetween(-560, -220), size: randomBetween(6, 11), life: 3, maxLife: 3, color: isBone ? '#e8dcc0' : BLOOD[Math.floor(Math.random() * 2)], spin: randomBetween(-14, 14), angle: 0, gravity: 1300 });
  }
}

/**
 * A round, bloody blast: a fiery core inside an expanding sphere of blood, with a shock ring and gore.
 * @param {object} world
 * @param {{ x: number, y: number, radius?: number, gore?: number }} spec
 */
export function spawnBloodBlast(world, { x, y, radius = 60, gore = 1 }) {
  world.particles.push({ kind: 'blast', x, y, vx: 0, vy: 0, life: 0.55, maxLife: 0.55, radius, gravity: 0, seed: Math.random() * 100 });
  spawnRing(world, { x, y, color: '#ff3020', radius: radius * 1.6, life: 0.35 });
  spawnGore(world, { x, y, amount: gore, direction: 0 });
}

const MAX_DECALS = 160;

export function updateParticles(world, dt) {
  world.decals ??= [];
  for (const particle of world.particles) {
    particle.vy += particle.gravity * dt;
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.life -= dt;
    if (particle.kind === 'chunk') particle.angle += particle.spin * dt;
    // Blood and flesh hitting the ground leave a splat that stays on the floor.
    if ((particle.kind === 'blood' || particle.kind === 'chunk') && particle.y >= GROUND_Y + 2 && particle.vy > 0) {
      if (particle.kind === 'chunk' && Math.abs(particle.vy) > 260) {
        particle.vy *= -0.3;
        particle.vx *= 0.6;
        particle.spin *= 0.5;
        particle.y = GROUND_Y + 2;
        continue;
      }
      world.decals.push({ x: particle.x, y: GROUND_Y + 2 + Math.random() * 8, w: particle.kind === 'chunk' ? particle.size * 1.4 : particle.size * randomBetween(1.5, 3.5), color: particle.color, chunk: particle.kind === 'chunk', age: 0 });
      particle.life = 0;
    }
  }
  for (const decal of world.decals) decal.age += dt;
  if (world.decals.length > MAX_DECALS) world.decals.splice(0, world.decals.length - MAX_DECALS);
  world.particles = world.particles.filter((particle) => particle.life > 0);
}

/** Draws ground splatter; the oldest fade away after half a minute. */
export function drawDecals(ctx, world) {
  for (const decal of world.decals ?? []) {
    ctx.globalAlpha = Math.max(0, Math.min(0.9, 1 - (decal.age - 25) / 5));
    ctx.fillStyle = decal.color;
    ctx.beginPath();
    ctx.ellipse(decal.x, decal.y, decal.w, decal.w * 0.35, 0, 0, Math.PI * 2);
    ctx.fill();
    if (decal.chunk) {
      ctx.fillStyle = decal.color === '#e8dcc0' ? '#e8dcc0' : '#3a0004';
      ctx.fillRect(Math.round(decal.x - decal.w / 2), Math.round(decal.y - decal.w * 0.4), Math.round(decal.w), Math.round(decal.w * 0.5));
    }
  }
  ctx.globalAlpha = 1;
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
    } else if (particle.kind === 'blast') {
      const progress = 1 - particle.life / particle.maxLife;
      const radius = particle.radius * (0.35 + Math.sqrt(progress) * 0.9);
      ctx.globalAlpha = Math.min(1, (1 - progress) * 1.6);
      // Lumpy blood sphere: a ring of overlapping blobs around a dark core.
      ctx.fillStyle = '#6a0008';
      for (let i = 0; i < 10; i++) {
        const angle = (i / 10) * Math.PI * 2 + particle.seed;
        const wobble = 0.75 + 0.25 * Math.sin(particle.seed * 3 + i * 2.3);
        ctx.beginPath();
        ctx.arc(particle.x + Math.cos(angle) * radius * 0.6, particle.y + Math.sin(angle) * radius * 0.6, radius * 0.45 * wobble, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#b0101a';
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, radius * 0.75, 0, Math.PI * 2);
      ctx.fill();
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const core = ctx.createRadialGradient(particle.x, particle.y, 0, particle.x, particle.y, radius * 0.8);
      core.addColorStop(0, `rgba(255,240,180,${1 - progress})`);
      core.addColorStop(0.4, `rgba(255,120,40,${0.8 * (1 - progress)})`);
      core.addColorStop(1, 'rgba(160,0,0,0)');
      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, radius * 0.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (particle.kind === 'blood') {
      // Droplets stretch along their motion so fast spray reads as streaks.
      ctx.globalAlpha = 1;
      ctx.strokeStyle = particle.color;
      ctx.lineWidth = particle.size;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(particle.x, particle.y);
      ctx.lineTo(particle.x - particle.vx * 0.025, particle.y - particle.vy * 0.025);
      ctx.stroke();
    } else if (particle.kind === 'chunk') {
      ctx.globalAlpha = 1;
      ctx.save();
      ctx.translate(Math.round(particle.x), Math.round(particle.y));
      ctx.rotate(particle.angle);
      ctx.fillStyle = particle.color;
      ctx.fillRect(-particle.size / 2, -particle.size / 3, particle.size, particle.size * 0.66);
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.fillRect(-particle.size / 2, particle.size * 0.1, particle.size, particle.size * 0.23);
      ctx.restore();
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
