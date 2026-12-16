import { GROUND_Y } from './constants.js';
import { doRectsOverlap, isDefined } from './util.js';
import { damageEnemy, getHurtbox, hurtPlayer } from './combat.js';
import { spawnBurst } from './particles.js';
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
        // Stone Golem breath petrifies ordinary enemies in one hit, but only chips bosses.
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
      case 'bolt':
        drawSprite(ctx, { sheet: 'darkBolt', frame: pickFrame({ frames: [0, 1, 2, 3], fps: 16, time: age }), x, y: y + 40, scale: 1.6, rotation: (facing * Math.PI) / 2, tint: 'hue-rotate(-90deg) brightness(1.3)' });
        break;
      case 'breath':
        drawSprite(ctx, { sheet: 'breathFire', frame: Math.min(4, Math.floor(age * 9)), x, y, facing, scale: 1, alpha: 0.9, tint: 'grayscale(1) brightness(1.4)' });
        break;
      case 'pillar':
        drawSprite(ctx, { sheet: 'hellBurn', frame: age < 0.15 ? 4 : 5, x, y: GROUND_Y, scale: 1, alpha: Math.min(1, projectile.life * 4) });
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
