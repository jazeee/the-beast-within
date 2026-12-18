import { GROUND_Y, WIDTH } from './constants.js';
import { bossFactories } from './bosses/index.js';
import { spawnEnemies, updateEnemies } from './enemies/manage.js';
import { spawnEffect, updateParticles } from './particles.js';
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
    // Banished orb carriers still pay out, so a player who never caught them can still transform.
    if (enemy.carriesOrb) world.pickups.push({ kind: 'orb', x: enemy.x, y: enemy.y - 60, vy: -260, age: 0 });
    spawnEffect(world, { sheet: 'death', frames: [0, 1, 2, 3, 4, 5, 6, 7, 8], fps: 18, x: enemy.x, y: enemy.y - enemy.h * 0.2, scale: 1.4 });
  });
  world.enemies = [];
  world.projectiles = [];
  world.audio.playMusic(undefined);
  world.audio.say('doom');
}

function reviveBoss(world, boss, dt) {
  const before = boss.reviving;
  boss.reviving -= dt;
  boss.hitFlash = Math.floor(boss.reviving * 12) % 2 ? 0.1 : 0;
  if (before === 2.2) {
    world.projectiles = world.projectiles.filter((projectile) => projectile.owner === 'player');
    world.audio.play('roar', { rate: 0.7 });
    world.audio.say('rises');
    world.shake = 10;
  }
  if (Math.random() < 0.25) {
    spawnEffect(world, { sheet: 'explosion', frames: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], fps: 20, x: boss.x + (Math.random() - 0.5) * boss.w * 1.5, y: boss.y - Math.random() * boss.h * 0.7, scale: 0.8 + Math.random() * 0.5, additive: true });
  }
  // The health bar refills over the revival as the boss gathers its rage.
  boss.hp = boss.maxHp * Math.min(1, (2.2 - boss.reviving) / 1.6);
  if (boss.reviving <= 0) {
    boss.reviving = 0;
    boss.phase = 2;
    boss.hp = boss.maxHp;
    boss.hitFlash = 0;
    world.flash = 0.7;
    world.shake = 16;
    world.audio.play('explode');
    spawnEffect(world, { sheet: 'explosionBig', frames: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], fps: 16, x: boss.x, y: boss.y, scale: 2.4, additive: true });
  }
}

function updateBossFight(world, dt) {
  const boss = world.boss;
  const bossDt = dt * world.difficulty.tempo;
  boss.t += bossDt;
  boss.hitFlash = Math.max(0, boss.hitFlash - dt);
  if (boss.reviving > 0) {
    reviveBoss(world, boss, dt);
    return;
  }
  if (!boss.dead) {
    // The enraged form moves and attacks faster on top of the difficulty tempo.
    boss.update(world, boss.phase >= 2 ? bossDt * 1.3 : bossDt);
    return;
  }
  if (world.phase === 'boss') {
    setPhase(world, 'bossDefeated');
    world.audio.play('explode');
    world.projectiles = [];
    world.controlsLocked = true;
    world.audio.playMusic(undefined);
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
    // Presses during the hit-stop freeze must survive until the player update runs again.
    world.input.holdPresses();
    return undefined;
  }

  const { player, stage } = world;
  switch (world.phase) {
    case 'intro':
      if (world.stageIndex === 0) player.riseProgress = Math.min(1, world.phaseTimer / 1.6);
      if (world.stageIndex === 0 && world.phaseTimer >= 0.3 && world.phaseTimer - dt < 0.3) world.audio.say('rise');
      if (world.phaseTimer > 2.2) {
        world.controlsLocked = false;
        player.riseProgress = 1;
        world.audio.playMusic(stage.music);
        setPhase(world, 'walk');
      }
      break;
    case 'walk':
      if (world.cameraX >= stage.length - 1) startBossSequence(world);
      break;
    case 'neff':
      player.vx = 0;
      if (world.phaseTimer > 3.2) {
        const boss = bossFactories[stage.boss]({ arenaX: world.arenaX });
        boss.hp = Math.round(boss.hp * world.difficulty.bossHp);
        boss.maxHp = boss.hp;
        world.boss = boss;
        world.flash = 0.8;
        world.audio.play('roar');
        world.audio.playMusic('boss');
        world.controlsLocked = false;
        setPhase(world, 'boss');
      }
      break;
    case 'bossDefeated': {
      const boss = world.boss;
      if (world.phaseTimer < 2 && Math.random() < 0.12) {
        spawnEffect(world, { sheet: 'explosion', frames: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], fps: 20, x: boss.x + (Math.random() - 0.5) * 140, y: boss.y - Math.random() * boss.h * 0.6, scale: 1 + Math.random() * 0.6, additive: true });
        world.audio.play('enemyDie');
        world.shake = 6;
      }
      if (world.phaseTimer > 2.2 && world.phaseTimer - dt <= 2.2) {
        world.audio.play('stageClear');
        // Neff speaks first; the announcer follows once he has finished.
        if (world.stageIndex < 4) world.timers.push({ delay: 2, run: () => world.audio.say('stageClear') });
        world.audio.say(world.stageIndex === 4 ? 'neffDefeated' : 'taunt');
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
  // Losing the beast form at the boss is what made the game feel unwinnable; restore it on respawn there.
  if (isDefined(world.boss) && player.form === 'human') {
    player.form = world.stage.beast;
    player.power = 3;
  }
}
