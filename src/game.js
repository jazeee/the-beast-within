import { GROUND_Y, WIDTH } from './constants.js';
import { bossFactories } from './bosses/index.js';
import { spawnEnemies, updateEnemies } from './enemies/manage.js';
import { spawnBurst, updateParticles } from './particles.js';
import { updatePickups } from './pickups.js';
import { updatePlayer } from './player/update.js';
import { updateProjectiles } from './projectiles.js';
import { forms } from './player/forms.js';
import { updateTransform } from './transform.js';
import { isDefined } from './util.js';

function setPhase(world, phase) {
  world.phase = phase;
  world.phaseTimer = 0;
}

function updateCamera(world, dt) {
  const { player, stage } = world;
  if (isDefined(world.arenaX)) {
    world.cameraX += (world.arenaX - world.cameraX) * Math.min(1, dt * 4);
    return;
  }
  const target = Math.min(player.x - WIDTH * 0.4, stage.length);
  world.cameraX = Math.max(world.cameraX, target);
}

function startBossSequence(world) {
  world.arenaX = world.stage.length;
  world.controlsLocked = true;
  setPhase(world, 'neff');
  world.enemies.forEach((enemy) => {
    enemy.dead = true;
    spawnBurst(world, { x: enemy.x, y: enemy.y - enemy.h / 2, color: '#a050ff', count: 10 });
  });
  world.projectiles = [];
  world.audio.setSong(undefined);
  world.audio.say('Welcome to your doom!', { pitch: 0.1, rate: 0.75 });
}

function updateBossFight(world, dt) {
  const boss = world.boss;
  boss.t += dt;
  boss.hitFlash = Math.max(0, boss.hitFlash - dt);
  if (!boss.dead) {
    boss.update(world, dt);
    return;
  }
  if (world.phase === 'boss') {
    setPhase(world, 'bossDefeated');
    world.audio.play('explode');
    world.projectiles = [];
    world.controlsLocked = true;
  }
}

function runTimers(world, dt) {
  for (const timer of world.timers) {
    timer.delay -= dt;
    if (timer.delay <= 0) timer.run();
  }
  world.timers = world.timers.filter((timer) => timer.delay > 0);
}

/**
 * Advances one stage's simulation.
 * @param {object} world
 * @param {number} dt seconds
 * @returns {'stageClear' | 'victory' | 'playerDied' | undefined} an outcome the shell must act on
 */
export function updateWorld(world, dt) {
  world.time += dt;
  world.phaseTimer += dt;
  world.shake = Math.max(0, world.shake - dt * 30);
  world.flash = Math.max(0, world.flash - dt * 2);
  updateParticles(world, dt);

  if (isDefined(world.transform)) {
    updateTransform(world, dt);
    return undefined;
  }
  if (world.hitStop > 0) {
    world.hitStop -= dt;
    return undefined;
  }

  const { player, stage } = world;
  switch (world.phase) {
    case 'intro':
      if (world.stageIndex === 0) player.riseProgress = Math.min(1, world.phaseTimer / 1.6);
      if (world.phaseTimer > 2.2) {
        world.controlsLocked = false;
        player.riseProgress = 1;
        world.audio.setSong(stage.song);
        setPhase(world, 'walk');
      }
      break;
    case 'walk':
      if (world.cameraX >= stage.length - 1) startBossSequence(world);
      break;
    case 'neff':
      player.vx = 0;
      if (world.phaseTimer > 3.2) {
        world.boss = bossFactories[stage.boss]({ arenaX: world.arenaX });
        world.flash = 0.8;
        world.audio.play('roar');
        world.audio.setSong({ ...stage.song, tempo: stage.song.tempo + 20 });
        world.controlsLocked = false;
        setPhase(world, 'boss');
      }
      break;
    case 'bossDefeated': {
      const boss = world.boss;
      if (world.phaseTimer < 2 && Math.random() < 0.5) {
        spawnBurst(world, { x: boss.x + (Math.random() - 0.5) * 140, y: boss.y - Math.random() * boss.h, color: Math.random() < 0.5 ? '#ffb040' : '#fff', count: 12, speed: 260, glow: true });
        world.shake = 6;
      }
      if (world.phaseTimer > 2.2 && world.phaseTimer - dt <= 2.2) {
        world.audio.setSong(undefined);
        world.audio.play('stageClear');
        world.audio.say(world.stageIndex === 4 ? 'Noooo!' : 'Ha ha ha ha!', { pitch: 0.1, rate: 0.7 });
        player.form = 'human';
        player.power = 0;
        player.isFlying = false;
        world.flash = 0.6;
      }
      if (world.phaseTimer > 5) return world.stageIndex === 4 ? 'victory' : 'stageClear';
      break;
    }
    default:
      break;
  }

  updatePlayer(world, dt);
  updateCamera(world, dt);
  spawnEnemies(world, dt);
  updateEnemies(world, dt);
  if (isDefined(world.boss)) updateBossFight(world, dt);
  runTimers(world, dt);
  updateProjectiles(world, dt);
  updatePickups(world, dt);

  if (player.dead) {
    world.deathTimer = (world.deathTimer ?? 0) + dt;
    if (world.deathTimer > 1.6) {
      world.deathTimer = 0;
      return 'playerDied';
    }
  }
  return undefined;
}

export function respawnPlayer(world) {
  const player = world.player;
  player.lives--;
  player.dead = false;
  player.hp = player.maxHp;
  player.invulnTimer = 2.5;
  player.hurtTimer = 0;
  player.vx = 0;
  player.vy = 0;
  player.special = undefined;
  player.attack = undefined;
  player.x = world.cameraX + 200;
  player.y = forms[player.form].canFly ? GROUND_Y - 120 : GROUND_Y - 200;
  world.projectiles = world.projectiles.filter((projectile) => projectile.owner === 'player');
}
