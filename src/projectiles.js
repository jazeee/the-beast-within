import { GROUND_Y } from './constants.js';
import { doRectsOverlap, isDefined } from './util.js';
import { damageEnemy, getHurtbox, hurtPlayer } from './combat.js';
import { spawnBurst } from './particles.js';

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

export function updateProjectiles(world, dt) {
  const targets = [...world.enemies, ...(isDefined(world.boss) ? world.boss.getTargets() : [])];
  for (const projectile of world.projectiles) {
    projectile.age += dt;
    projectile.life -= dt;
    projectile.vy += projectile.gravity * dt;
    projectile.x += projectile.vx * dt;
    projectile.y += projectile.vy * dt;
    projectile.update?.(world, dt);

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

    const box = { x: projectile.x - projectile.r, y: projectile.y - projectile.r, w: projectile.r * 2, h: projectile.r * 2 };
    if (projectile.owner === 'player') {
      for (const target of targets) {
        if (projectile.hit.has(target) || target.dead || !doRectsOverlap(box, getHurtbox(target))) continue;
        projectile.hit.add(target);
        // Werebear breath turns ordinary enemies to stone in one hit, but only chips bosses.
        damageEnemy(world, { target, damage: projectile.petrifies && !target.isBoss ? target.hp : projectile.damage, fromX: projectile.x - projectile.vx });
        projectile.onHit?.(world, target);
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
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, r * 1.8);
  gradient.addColorStop(0, inner);
  gradient.addColorStop(0.45, outer);
  gradient.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(x, y, r * 1.8, 0, Math.PI * 2);
  ctx.fill();
}

export function drawProjectiles(ctx, world) {
  for (const projectile of world.projectiles) {
    const { x, y, r, age } = projectile;
    switch (projectile.kind) {
      case 'fireball':
        drawGlowBall(ctx, { x, y, r: r * (1 + Math.sin(age * 30) * 0.1), inner: '#fff8c0', outer: projectile.color ?? '#ff7a10' });
        break;
      case 'bolt': {
        ctx.strokeStyle = '#d8f4ff';
        ctx.shadowColor = '#6cf';
        ctx.shadowBlur = 14;
        ctx.lineWidth = 3;
        ctx.beginPath();
        const direction = Math.sign(projectile.vx) || 1;
        ctx.moveTo(x - direction * 40, y);
        for (let i = 1; i <= 6; i++) ctx.lineTo(x - direction * 40 + direction * i * 10, y + (Math.random() - 0.5) * 16);
        ctx.stroke();
        ctx.shadowBlur = 0;
        break;
      }
      case 'breath':
        ctx.globalAlpha = Math.max(0, projectile.life / 0.6) * 0.6;
        ctx.fillStyle = '#c9d6c0';
        ctx.beginPath();
        ctx.arc(x, y, r * (1 + age * 2), 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        break;
      case 'pillar': {
        const height = Math.min(1, age * 6) * 110;
        ctx.globalAlpha = Math.min(1, projectile.life * 3);
        const gradient = ctx.createLinearGradient(0, GROUND_Y - height, 0, GROUND_Y);
        gradient.addColorStop(0, 'rgba(255,240,120,0)');
        gradient.addColorStop(0.4, '#ff9a20');
        gradient.addColorStop(1, '#ff3000');
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.moveTo(x - r, GROUND_Y);
        ctx.quadraticCurveTo(x + Math.sin(age * 40) * 8, GROUND_Y - height * 1.2, x + r, GROUND_Y);
        ctx.fill();
        ctx.globalAlpha = 1;
        break;
      }
      case 'bone':
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(age * 12);
        ctx.fillStyle = projectile.color ?? '#eee';
        ctx.fillRect(-10, -2, 20, 4);
        ctx.beginPath();
        ctx.arc(-10, -2, 3, 0, Math.PI * 2);
        ctx.arc(-10, 2, 3, 0, Math.PI * 2);
        ctx.arc(10, -2, 3, 0, Math.PI * 2);
        ctx.arc(10, 2, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        break;
      case 'water':
        drawGlowBall(ctx, { x, y, r, inner: '#e0ffff', outer: '#3cb4d8' });
        break;
      case 'slime':
        ctx.fillStyle = '#9adb3c';
        ctx.beginPath();
        ctx.ellipse(x, y, r * 1.3, r * 0.9, Math.atan2(projectile.vy, projectile.vx), 0, Math.PI * 2);
        ctx.fill();
        break;
      case 'head':
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(age * 6);
        ctx.fillStyle = '#9b8a6a';
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ff2a2a';
        ctx.fillRect(-8, -4, 5, 4);
        ctx.fillRect(3, -4, 5, 4);
        ctx.fillStyle = '#2a1a10';
        ctx.fillRect(-7, 6, 14, 4);
        ctx.restore();
        break;
      case 'eyeball':
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#c01818';
        ctx.beginPath();
        ctx.arc(x + Math.sign(projectile.vx) * r * 0.35, y + Math.sign(projectile.vy) * r * 0.2, r * 0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#000';
        ctx.beginPath();
        ctx.arc(x + Math.sign(projectile.vx) * r * 0.45, y + Math.sign(projectile.vy) * r * 0.25, r * 0.22, 0, Math.PI * 2);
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
