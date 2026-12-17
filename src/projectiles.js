import { GROUND_Y } from './constants.js';
import { createRandom, doRectsOverlap, isDefined } from './util.js';
import { damageEnemy, getHurtbox, hurtPlayer } from './combat.js';
import { spawnBurst, spawnEffect } from './particles.js';
import { drawSprite, pickFrame } from './assets/sprite.js';

/**
 * Creates a projectile. Player projectiles damage enemies; enemy ones damage the player.
 * @param {object} spec kind, owner, position, velocity, radius, damage and optional behaviour flags
 * @returns {object} projectile
 */
export function createProjectile(spec) {
  return {
    gravity: 0,
    life: 3,
    pierce: false,
    bounces: 0,
    destructible: false,
    hit: new Set(),
    age: 0,
    ...spec,
  };
}

function updateBloodWall(world, projectile) {
  if (Math.random() < 0.7) {
    spawnBurst(world, { x: projectile.x + (Math.random() - 0.5) * projectile.r * 2, y: GROUND_Y - Math.random() * projectile.h, color: Math.random() < 0.7 ? '#8a0a10' : '#d81e2a', count: 2, speed: 260, size: 6, life: 0.7, gravity: 900 });
  }
  if (Math.random() < 0.35) spawnBurst(world, { x: projectile.x - Math.sign(projectile.vx) * 30, y: GROUND_Y - 2, color: '#4a0006', count: 1, speed: 40, size: 9, life: 1.4, gravity: 0 });
}

function spawnHitGore(world, { projectile, target }) {
  const box = getHurtbox(target);
  const center = { x: box.x + box.w / 2, y: box.y + box.h * 0.45 };
  if (projectile.kind === 'bloodWall') {
    spawnBurst(world, { ...center, color: '#b0101a', count: 18, speed: 380, size: 7, life: 0.9, gravity: 1100 });
    spawnBurst(world, { ...center, color: '#e8dcc0', count: 4, speed: 300, size: 5, life: 0.9, gravity: 1100 });
  } else if (projectile.kind === 'soulSkull') {
    spawnEffect(world, { sheet: 'darkBolt', frames: [4, 5, 6, 7, 8, 9, 10], fps: 20, x: center.x, y: center.y + 44, scale: 1.4, additive: true });
    spawnBurst(world, { ...center, color: '#7a3aff', count: 10, speed: 220, size: 5, gravity: -200, glow: true });
  }
}

export function updateProjectiles(world, dt) {
  const targets = [...world.enemies, ...(isDefined(world.boss) ? world.boss.getTargets() : [])];
  for (const projectile of world.projectiles) {
    // Enemy shots are slowed on easier difficulties, both in flight and in lifetime.
    const step = projectile.owner === 'enemy' ? dt * world.difficulty.projectileSpeed : dt;
    projectile.age += step;
    projectile.life -= step;
    projectile.vy += projectile.gravity * step;
    projectile.x += projectile.vx * step;
    projectile.y += projectile.vy * step;
    projectile.update?.(world, step);
    if (projectile.kind === 'bloodWall') updateBloodWall(world, projectile);
    if (projectile.kind === 'soulSkull') {
      projectile.trail.unshift({ x: projectile.x, y: projectile.y });
      projectile.trail.length = Math.min(projectile.trail.length, 14);
    }

    if (projectile.y + projectile.r > GROUND_Y && projectile.vy > 0) {
      if (projectile.bounces > 0) {
        projectile.bounces--;
        projectile.y = GROUND_Y - projectile.r;
        projectile.vy *= -0.7;
      } else if (projectile.gravity > 0) {
        projectile.life = 0;
        spawnBurst(world, { x: projectile.x, y: GROUND_Y, color: projectile.color ?? '#fa0', count: 6 });
      }
    }

    // Tall attacks (the Hell Beast's blood wall) use their own height instead of a square around the centre.
    const halfHeight = isDefined(projectile.h) ? projectile.h / 2 : projectile.r;
    const box = { x: projectile.x - projectile.r, y: projectile.y - halfHeight, w: projectile.r * 2, h: halfHeight * 2 };
    if (projectile.owner === 'player') {
      for (const target of targets) {
        if (projectile.hit.has(target) || target.dead || !doRectsOverlap(box, getHurtbox(target))) continue;
        projectile.hit.add(target);
        // Stone Golem breath petrifies ordinary enemies in one hit, but only chips bosses.
        const landed = damageEnemy(world, { target, damage: projectile.petrifies && !target.isBoss ? target.hp : projectile.damage, fromX: projectile.x - projectile.vx });
        if (landed) spawnHitGore(world, { projectile, target });
        if (!projectile.pierce) projectile.life = 0;
      }
      for (const other of world.projectiles) {
        if (other.owner === 'enemy' && other.destructible && other.life > 0 && doRectsOverlap(box, { x: other.x - other.r, y: other.y - other.r, w: other.r * 2, h: other.r * 2 })) {
          other.life = 0;
          spawnBurst(world, { x: other.x, y: other.y, color: other.color ?? '#fff', count: 10 });
        }
      }
    } else if (doRectsOverlap(box, getHurtbox(world.player)) && !world.player.dead) {
      if (hurtPlayer(world, { damage: projectile.damage, fromX: projectile.x - projectile.vx })) {
        if (!projectile.pierce) projectile.life = 0;
      }
    }
  }
  world.projectiles = world.projectiles.filter((projectile) => projectile.life > 0 && projectile.x > world.cameraX - 300 && projectile.x < world.cameraX + 1300);
}

function drawGlowBall(ctx, { x, y, r, inner, outer }) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, r * 1.8);
  gradient.addColorStop(0, inner);
  gradient.addColorStop(0.45, outer);
  gradient.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(x, y, r * 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** A shrieking skull wreathed in violet soul-fire, trailing the ghosts of the dead. */
function drawSoulSkull(ctx, projectile) {
  const { x, y, age, trail } = projectile;
  const facing = Math.sign(projectile.vx) || 1;
  // A trail of black smoke and wailing wisps, drawn normally so it stays dark against bright stages.
  trail.forEach((point, index) => {
    const fade = 1 - index / trail.length;
    const wobble = Math.sin(age * 30 + index) * 8 * (1 - fade);
    ctx.fillStyle = `rgba(${20 + index * 3},0,${35 + index * 2},${0.75 * fade})`;
    ctx.beginPath();
    ctx.ellipse(point.x, point.y + wobble, 22 * fade + 4, 15 * fade + 3, 0, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  trail.forEach((point, index) => {
    if (index % 3 !== 1) return;
    ctx.fillStyle = `rgba(120,255,140,${0.25 * (1 - index / trail.length)})`;
    ctx.beginPath();
    ctx.arc(point.x, point.y + Math.sin(age * 20 + index) * 10, 4, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();
  drawGlowBall(ctx, { x, y, r: 26 + Math.sin(age * 25) * 4, inner: 'rgba(110,40,160,0.5)', outer: 'rgba(40,0,70,0.35)' });
  const jaw = Math.abs(Math.sin(age * 22)) * 0.25;
  drawSprite(ctx, { sheet: 'skull', frame: 0, x, y, facing: -facing, scale: 0.85, tint: 'grayscale(1) sepia(1) hue-rotate(220deg) saturate(4) brightness(0.6) contrast(1.3)', rotation: facing * (0.15 + jaw) });
  // Burning green eye sockets.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = 'rgba(120,255,120,0.9)';
  ctx.fillRect(Math.round(x + facing * 4 - 4), Math.round(y - 6), 4, 4);
  ctx.fillRect(Math.round(x + facing * 14 - 2), Math.round(y - 6), 4, 4);
  ctx.restore();
}

/** A rolling wall of blood, bone and torn flesh that surges along the ground. */
function drawBloodWall(ctx, projectile) {
  const { x, age, seed, r, h } = projectile;
  const facing = Math.sign(projectile.vx) || 1;
  const rise = Math.min(1, age * 7) * Math.min(1, projectile.life * 2.5);
  const height = h * rise;
  const random = createRandom(Math.floor(seed));
  ctx.save();
  // Dark core with a ragged, surging crest.
  const gradient = ctx.createLinearGradient(0, GROUND_Y - height, 0, GROUND_Y);
  gradient.addColorStop(0, 'rgba(220,30,40,0.95)');
  gradient.addColorStop(0.35, 'rgba(140,8,18,0.98)');
  gradient.addColorStop(1, 'rgba(50,0,6,1)');
  ctx.fillStyle = gradient;
  ctx.beginPath();
  // A near-vertical wall: it climbs fast from the trailing edge, stays tall, then curls over at the front.
  ctx.moveTo(x - facing * r * 1.5, GROUND_Y);
  const steps = 12;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const px = x - facing * r * 1.5 + facing * t * r * 2.5;
    const profile = Math.min(1, t * 3) * (t > 0.85 ? 1 - (t - 0.85) * 2.5 : 1);
    const crest = profile * height * (0.82 + 0.18 * Math.sin(age * 18 + i * 1.7 + seed));
    ctx.lineTo(px, GROUND_Y - crest - (i % 2) * 10);
  }
  ctx.lineTo(x + facing * r, GROUND_Y);
  ctx.closePath();
  ctx.fill();
  // Leading edge curling forward like a breaking wave.
  ctx.fillStyle = 'rgba(255,60,60,0.85)';
  ctx.beginPath();
  ctx.ellipse(x + facing * r * 0.7, GROUND_Y - height * 0.85, 16, 10 + Math.sin(age * 20) * 3, facing * 0.6, 0, Math.PI * 2);
  ctx.fill();
  // Bones and skulls churned up inside the wave.
  for (let i = 0; i < 5; i++) {
    const bx = x + facing * (random() - 0.4) * r * 1.6;
    const by = GROUND_Y - (0.2 + random() * 0.6) * height;
    const spin = age * (6 + random() * 6) + random() * 6;
    if (i === 0) {
      drawSprite(ctx, { sheet: 'skull', frame: Math.floor(age * 10) % 4, x: bx, y: by, facing, scale: 0.45, rotation: Math.sin(spin) * 0.5, tint: 'sepia(0.8) saturate(2) hue-rotate(-30deg) brightness(0.8)' });
      continue;
    }
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(spin);
    ctx.fillStyle = '#e8dcc0';
    ctx.strokeStyle = '#3a0004';
    ctx.lineWidth = 2;
    ctx.fillRect(-10, -2, 20, 4);
    ctx.strokeRect(-10, -2, 20, 4);
    [-10, 10].forEach((end) => {
      ctx.beginPath();
      ctx.arc(end, -2, 3, 0, Math.PI * 2);
      ctx.arc(end, 2, 3, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }
  // Spurting jets of gore above the crest.
  ctx.fillStyle = 'rgba(200,16,30,0.9)';
  for (let i = 0; i < 4; i++) {
    const jx = x + facing * (i - 1.5) * r * 0.45;
    const jet = height * (0.15 + 0.2 * Math.abs(Math.sin(age * 14 + i * 2.1 + seed)));
    ctx.beginPath();
    ctx.ellipse(jx, GROUND_Y - height * 0.8 - jet, 5, jet * 0.6, Math.sin(i + age * 6) * 0.3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawProjectiles(ctx, world) {
  for (const projectile of world.projectiles) {
    const { x, y, r, age } = projectile;
    const facing = Math.sign(projectile.vx) || 1;
    switch (projectile.kind) {
      case 'fireball':
        drawGlowBall(ctx, { x, y, r: r * 1.2, inner: 'rgba(255,240,180,0.6)', outer: 'rgba(255,120,20,0.35)' });
        drawSprite(ctx, { sheet: 'fireball', frame: pickFrame({ frames: [0, 1, 2], fps: 14, time: age }), x, y, facing, scale: 2.4, tint: projectile.tint });
        break;
      case 'enemyFireball':
        drawGlowBall(ctx, { x, y, r: r * 1.3, inner: 'rgba(255,200,120,0.5)', outer: 'rgba(255,60,10,0.3)' });
        drawSprite(ctx, { sheet: 'enemyFireball', frame: pickFrame({ frames: [0, 1, 2], fps: 12, time: age }), x, y, facing, scale: 2.2, rotation: projectile.gravity > 0 ? Math.atan2(projectile.vy, Math.abs(projectile.vx)) * facing : 0 });
        break;
      case 'soulSkull':
        drawSoulSkull(ctx, projectile);
        break;
      case 'breath':
        drawSprite(ctx, { sheet: 'breathFire', frame: Math.min(4, Math.floor(age * 9)), x, y, facing, scale: 1, alpha: 0.9, tint: 'grayscale(1) brightness(1.4)' });
        break;
      case 'bloodWall':
        drawBloodWall(ctx, projectile);
        break;
      case 'head':
        drawSprite(ctx, { sheet: 'skull', frame: pickFrame({ frames: [0, 1, 2, 3], fps: 10, time: age }), x, y, facing, scale: 0.75 });
        break;
      case 'water':
        drawGlowBall(ctx, { x, y, r, inner: '#e0ffff', outer: '#3cb4d8' });
        break;
      case 'slime':
        ctx.fillStyle = '#9adb3c';
        ctx.strokeStyle = '#2a4a10';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(x, y, r * 1.3, r * 0.9, Math.atan2(projectile.vy, projectile.vx), 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        break;
      case 'eyeball':
        ctx.fillStyle = '#f4eee0';
        ctx.strokeStyle = '#300';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#c01818';
        ctx.beginPath();
        ctx.arc(x + Math.sign(projectile.vx) * r * 0.35, y + Math.sign(projectile.vy) * r * 0.2, r * 0.5, 0, Math.PI * 2);
        ctx.fill();
        break;
      case 'darkOrb':
        drawGlowBall(ctx, { x, y, r: r * (1 + Math.sin(age * 20) * 0.15), inner: '#ffffff', outer: '#a040ff' });
        break;
      default:
        drawGlowBall(ctx, { x, y, r, inner: '#fff', outer: projectile.color ?? '#f60' });
    }
  }
}
