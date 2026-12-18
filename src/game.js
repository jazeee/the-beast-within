import { GRAVITY, GROUND_Y, WIDTH } from './constants.js';
import { bossFactories } from './bosses/index.js';
import { spawnEnemies, updateEnemies } from './enemies/manage.js';
import { spawnBloodBlast, spawnBurst, spawnEffect, spawnGore, updateParticles } from './particles.js';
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
    spawnBloodBlast(world, { x: boss.x + (Math.random() - 0.5) * boss.w * 1.5, y: boss.y - boss.h * (0.2 + Math.random() * 0.6), radius: 30 + Math.random() * 30, gore: 0.5 });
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
    spawnBloodBlast(world, { x: boss.x, y: boss.y - boss.h / 2, radius: 120, gore: 2 });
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
        spawnBloodBlast(world, { x: boss.x + (Math.random() - 0.5) * boss.w * 1.4, y: boss.y - boss.h * (0.2 + Math.random() * 0.6), radius: 40 + Math.random() * 40, gore: 0.8 });
        world.audio.play('enemyDie');
        world.shake = 6;
      }
      if (world.phaseTimer > 2 && world.phaseTimer - dt <= 2) {
        // The boss finally bursts apart in one huge eruption of gore.
        spawnBloodBlast(world, { x: boss.x, y: boss.y - boss.h / 2, radius: Math.max(110, boss.h * 0.7), gore: 4 });
        [-1, 1].forEach((side) => spawnBloodBlast(world, { x: boss.x + side * boss.w * 0.5, y: boss.y - boss.h * 0.3, radius: 70, gore: 1.5 }));
        world.audio.play('explode', { rate: 0.8 });
        world.shake = 20;
        world.flash = 0.4;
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

  if (player.dead) updateDyingPlayer(world, dt);
  else if (isDefined(world.resurrection)) updateResurrection(world, dt);
  else updatePlayer(world, dt);
  updateCamera(world, dt);
  spawnEnemies(world, dt);
  updateEnemies(world, dt);
  if (isDefined(world.boss)) updateBossFight(world, dt);
  runTimers(world, dt);
  updateProjectiles(world, dt);
  updatePickups(world, dt);

  // The death cycle: collapse (~1.1s), lie in a spreading pool of blood, then the shell decides what happens.
  if (player.dead && player.deathTime > 3.2) return 'playerDied';
  return undefined;
}

function updateResurrection(world, dt) {
  const player = world.player;
  world.resurrection.timer += dt;
  player.animTime += dt;
  player.riseProgress = Math.min(1, world.resurrection.timer / 1.2);
  if (Math.random() < 0.5) spawnBurst(world, { x: player.x + (Math.random() - 0.5) * 70, y: GROUND_Y, color: '#5a3a20', count: 1, speed: 160, size: 4 });
  if (world.resurrection.timer >= 1.4) {
    world.resurrection = undefined;
    player.riseProgress = 1;
  }
}

function updateDyingPlayer(world, dt) {
  const player = world.player;
  player.deathTime += dt;
  player.animTime += dt;
  if (player.isFlying) {
    // Beasts that fly plummet out of the sky first.
    player.vy += GRAVITY * dt;
  } else {
    player.vy += GRAVITY * dt;
  }
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  if (player.y >= GROUND_Y) {
    if (player.vy > 300) {
      world.shake = Math.max(world.shake, 8);
      spawnGore(world, { x: player.x, y: GROUND_Y - 20, amount: 1.5, direction: Math.sign(player.vx) });
    }
    player.y = GROUND_Y;
    player.vy = 0;
    player.vx *= 0.85;
  }
  // Blood keeps pumping out of the body while it lies there.
  if (player.deathTime > 0.6 && player.deathTime < 2.6 && Math.random() < 0.3) {
    spawnBurst(world, { x: player.x + (Math.random() - 0.5) * 50, y: GROUND_Y - 10, color: Math.random() < 0.6 ? '#7a0008' : '#b0101a', count: 2, speed: 90, size: 5, life: 0.6, gravity: 700 });
  }
  player.bloodPool = Math.min(1, Math.max(0, (player.deathTime - 0.8) / 1.6));
}

export function respawnPlayer(world) {
  const player = world.player;
  player.lives--;
  player.dead = false;
  player.deathTime = 0;
  player.bloodPool = 0;
  // The hero is resurrected the way the game began: dragged up out of the earth by Zeus' lightning.
  player.riseProgress = 0;
  world.resurrection = { timer: 0 };
  world.flash = 0.8;
  world.audio.play('transform', { rate: 0.8 });
  world.audio.say('rise');
  spawnEffect(world, { sheet: 'lightning', frames: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10], fps: 18, x: world.cameraX + 200, y: GROUND_Y, scale: 3, additive: true });
  player.hp = player.maxHp;
  player.invulnTimer = 2.5;
  player.hurtTimer = 0;
  player.vx = 0;
  player.vy = 0;
  player.special = undefined;
  player.attack = undefined;
  player.x = world.cameraX + 200;
  player.y = forms[player.form].canFly ? GROUND_Y - 120 : GROUND_Y;
  world.projectiles = world.projectiles.filter((projectile) => projectile.owner === 'player');
  // Losing the beast form at the boss is what made the game feel unwinnable; restore it on respawn there.
  if (isDefined(world.boss) && player.form === 'human') {
    player.form = world.stage.beast;
    player.power = 3;
  }
}
