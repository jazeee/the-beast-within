import { GROUND_Y, WIDTH } from '../constants.js';
import { getHurtbox, hurtPlayer } from '../combat.js';
import { doRectsOverlap, pickWeighted } from '../util.js';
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

export function spawnEnemies(world, dt) {
  const { stage, player } = world;
  if (world.phase !== 'walk') return;

  for (const orbX of stage.orbCarrierXs) {
    if (world.spawnedOrbs.has(orbX) || world.cameraX + WIDTH < orbX) continue;
    world.spawnedOrbs.add(orbX);
    world.enemies.push(createOrbCarrier({ x: world.cameraX + WIDTH + 40 }));
  }

  world.spawnTimer -= dt;
  if (world.spawnTimer > 0 || world.enemies.length >= stage.maxEnemies) return;
  world.spawnTimer = stage.spawnInterval * (0.6 + Math.random() * 0.8);
  const entry = pickWeighted(stage.enemies);
  const fromRight = Math.random() < 0.75 || player.x - world.cameraX < 200;
  const x = entry.type === 'zombie' ? player.x + (fromRight ? 1 : -1) * (180 + Math.random() * 220) : fromRight ? world.cameraX + WIDTH + 40 : world.cameraX - 40;
  world.enemies.push(factories[entry.type]({ x, variant: entry.variant }));
}

export function updateEnemies(world, dt) {
  const player = world.player;
  for (const enemy of world.enemies) {
    enemy.animTime += dt;
    enemy.hitFlash = Math.max(0, enemy.hitFlash - dt);
    enemy.update(world, dt);
    enemy.x += enemy.vx * dt;
    if (enemy.y > GROUND_Y) enemy.y = GROUND_Y;
    const isRising = enemy.type === 'zombie' && enemy.rise < 1;
    if (!isRising && !enemy.dead && doRectsOverlap(getHurtbox(enemy), getHurtbox(player))) {
      hurtPlayer(world, { damage: enemy.contactDamage, fromX: enemy.x });
    }
  }
  for (const enemy of world.enemies) {
    if (enemy.dead && enemy.carriesOrb) world.pickups.push({ x: enemy.x, y: enemy.y - 60, vy: -200, age: 0 });
  }
  world.enemies = world.enemies.filter((enemy) => !enemy.dead && enemy.x > world.cameraX - 400 && enemy.x < world.cameraX + WIDTH + 400);
}

export function drawEnemies(ctx, world) {
  for (const enemy of world.enemies) {
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(enemy.x, GROUND_Y + 2, enemy.w * 0.6, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    enemy.draw(ctx);
  }
}
