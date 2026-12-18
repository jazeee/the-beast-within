import { GROUND_Y, WIDTH } from '../constants.js';
import { getHurtbox, hurtPlayer } from '../combat.js';
import { spawnEffect, spawnText } from '../particles.js';
import { doRectsOverlap, isDefined, pickWeighted } from '../util.js';
import { createBlob, createDemon, createFishman, createFlyer, createOrbCarrier, createRattle, createWolf, createZombie } from './index.js';

const factories = {
  zombie: createZombie,
  wolf: createWolf,
  flyer: createFlyer,
  rattle: createRattle,
  fishman: createFishman,
  blob: createBlob,
  demon: createDemon,
};

function addEnemy(world, enemy) {
  enemy.hp = Math.max(1, Math.round(enemy.hp * world.difficulty.enemyHp));
  world.enemies.push(enemy);
}

/** A pair of hardened stage enemies charging in from both sides. */
function spawnAmbush(world) {
  [world.cameraX + WIDTH + 40, world.cameraX - 40].forEach((x) => {
    const entry = pickWeighted(world.stage.enemies);
    const enemy = factories[entry.type]({ x, variant: entry.variant });
    enemy.hp *= 2;
    enemy.score *= 2;
    enemy.elite = true;
    addEnemy(world, enemy);
  });
  spawnText(world, { x: world.player.x, y: world.player.y - 170, text: 'AMBUSH!', color: '#ff5050', size: 22 });
}

export function spawnEnemies(world, dt) {
  const { stage, player, difficulty } = world;
  if (world.phase !== 'walk') return;

  for (const orbX of stage.orbCarrierXs) {
    if (world.spawnedOrbs.has(orbX) || world.cameraX + WIDTH < orbX) continue;
    world.spawnedOrbs.add(orbX);
    // Once transformed, a carrier would only offer Beast Fury; every other one becomes a tougher ambush instead.
    if (player.form !== 'human' && world.spawnedOrbs.size % 2 === 0) spawnAmbush(world);
    else world.enemies.push(createOrbCarrier({ x: world.cameraX + WIDTH + 40 }));
  }
  // A missed Spirit Ball would make the boss far harder, so keep offering carriers until the player has transformed.
  const isCarrierPresent = world.enemies.some((enemy) => enemy.carriesOrb) || world.pickups.some((pickup) => pickup.kind === 'orb');
  if (world.spawnedOrbs.size === stage.orbCarrierXs.length && player.form === 'human' && !isCarrierPresent) {
    world.extraCarrierTimer = (world.extraCarrierTimer ?? 6) - dt;
    if (world.extraCarrierTimer <= 0) {
      world.extraCarrierTimer = 8;
      world.enemies.push(createOrbCarrier({ x: world.cameraX + WIDTH + 40 }));
    }
  }

  world.spawnTimer -= dt;
  const maxEnemies = Math.max(2, stage.maxEnemies + difficulty.maxEnemiesDelta);
  if (world.spawnTimer > 0 || world.enemies.length >= maxEnemies) return;
  world.spawnTimer = stage.spawnInterval * difficulty.spawnInterval * (0.6 + Math.random() * 0.8);
  const entry = pickWeighted(stage.enemies);
  const fromRight = Math.random() < 0.75 || player.x - world.cameraX < 200;
  const x = entry.type === 'zombie' ? player.x + (fromRight ? 1 : -1) * (200 + Math.random() * 220) : fromRight ? world.cameraX + WIDTH + 40 : world.cameraX - 40;
  addEnemy(world, factories[entry.type]({ x, variant: entry.variant }));
}

export function updateEnemies(world, dt) {
  const player = world.player;
  const enemyDt = dt * world.difficulty.tempo;
  for (const enemy of world.enemies) {
    enemy.animTime += enemyDt;
    enemy.hitFlash = Math.max(0, enemy.hitFlash - dt);
    enemy.update(world, enemyDt);
    enemy.x += enemy.vx * enemyDt;
    if (enemy.y > GROUND_Y) enemy.y = GROUND_Y;
    const isHarmless = enemy.contactDamage === 0 || enemy.isHarmless?.();
    if (!isHarmless && !enemy.dead && doRectsOverlap(getHurtbox(enemy), getHurtbox(player))) {
      hurtPlayer(world, { damage: enemy.contactDamage, fromX: enemy.x });
    }
  }
  for (const enemy of world.enemies) {
    if (!enemy.dead) continue;
    spawnEffect(world, { sheet: 'death', frames: [0, 1, 2, 3, 4, 5, 6, 7, 8], fps: 18, x: enemy.x, y: enemy.y - enemy.h * 0.2, scale: Math.max(1.2, enemy.h / 60) });
    if (enemy.carriesOrb) world.pickups.push({ kind: 'orb', x: enemy.x, y: enemy.y - 60, vy: -260, age: 0 });
    else if (Math.random() < world.difficulty.heartChance) world.pickups.push({ kind: 'heart', x: enemy.x, y: enemy.y - 40, vy: -200, age: 0 });
  }
  world.enemies = world.enemies.filter((enemy) => !enemy.dead && enemy.x > world.cameraX - 400 && enemy.x < world.cameraX + WIDTH + 400);
}

export function drawEnemies(ctx, world) {
  for (const enemy of world.enemies) {
    const isFlying = enemy.type === 'flyer';
    if (!isFlying) {
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.ellipse(enemy.x, GROUND_Y + 2, enemy.w * 0.55, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    if (enemy.elite) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const box = getHurtbox(enemy);
      const glow = ctx.createRadialGradient(enemy.x, box.y + box.h / 2, 4, enemy.x, box.y + box.h / 2, Math.max(box.w, box.h));
      glow.addColorStop(0, 'rgba(255,40,40,0.45)');
      glow.addColorStop(1, 'rgba(255,0,0,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(enemy.x - box.w * 1.2, box.y - box.h * 0.3, box.w * 2.4, box.h * 1.6);
      ctx.restore();
    }
    enemy.draw(ctx);
    if (isDefined(world.debug)) {
      const box = getHurtbox(enemy);
      ctx.strokeStyle = '#0f0';
      ctx.strokeRect(box.x, box.y, box.w, box.h);
    }
  }
}
