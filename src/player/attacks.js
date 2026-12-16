import { GROUND_Y } from '../constants.js';
import { damageEnemy, getHurtbox } from '../combat.js';
import { createProjectile } from '../projectiles.js';
import { spawnBurst, spawnRing } from '../particles.js';
import { doRectsOverlap, isDefined } from '../util.js';

// Hitboxes are generous on purpose: the Altered Beast feel is about crowds of enemies being bashed aside.
const meleeMoves = {
  punch: { duration: 0.3, active: [0.06, 0.2], box: { x: 6, y: -110, w: 96, h: 56 } },
  kick: { duration: 0.36, active: [0.08, 0.26], box: { x: 4, y: -96, w: 104, h: 70 } },
  crouchKick: { duration: 0.32, active: [0.06, 0.24], box: { x: 4, y: -54, w: 104, h: 54 } },
  jumpKick: { duration: 0.55, active: [0.04, 0.5], box: { x: -10, y: -90, w: 100, h: 90 } },
};

function getMeleeDamage(player) {
  return player.form === 'human' ? 1 + player.power * 0.6 : 3;
}

export function getAllTargets(world) {
  return [...world.enemies, ...(isDefined(world.boss) ? world.boss.getTargets() : [])];
}

export function startMelee(world, name) {
  world.player.attack = { name, timer: 0, hit: new Set(), ...meleeMoves[name] };
  world.audio.play('swing');
}

export function updateMelee(world, dt) {
  const player = world.player;
  const attack = player.attack;
  if (!isDefined(attack)) return;
  attack.timer += dt;
  if (attack.timer >= attack.duration || (attack.name === 'jumpKick' && player.onGround)) {
    player.attack = undefined;
    return;
  }
  if (attack.timer < attack.active[0] || attack.timer > attack.active[1]) return;
  const box = {
    x: player.facing === 1 ? player.x + attack.box.x : player.x - (attack.box.x + attack.box.w),
    y: player.y + attack.box.y,
    w: attack.box.w,
    h: attack.box.h,
  };
  for (const target of getAllTargets(world)) {
    if (attack.hit.has(target) || !doRectsOverlap(box, getHurtbox(target))) continue;
    attack.hit.add(target);
    damageEnemy(world, { target, damage: getMeleeDamage(player), fromX: player.x });
  }
}

function launchFireball(world, { vy = 0, damage }) {
  const player = world.player;
  world.projectiles.push(
    createProjectile({ kind: 'fireball', owner: 'player', x: player.x + player.facing * 40, y: player.y - 80, vx: player.facing * 640, vy, r: 18, damage, tint: player.form === 'goldenWerewolf' ? 'hue-rotate(30deg) brightness(1.4)' : undefined }),
  );
}

/** Special abilities for each beast. `ranged` maps to punch, `movement` maps to kick. */
const beastSpecials = {
  werewolf: {
    ranged: (world) => {
      launchFireball(world, { damage: 3 });
      world.audio.play('fire');
      return 0.38;
    },
    movement: (world) => startDash(world, { damage: 3 }),
  },
  goldenWerewolf: {
    ranged: (world) => {
      [-160, 0, 160].forEach((vy) => launchFireball(world, { vy, damage: 3 }));
      world.audio.play('fire');
      return 0.42;
    },
    movement: (world) => startDash(world, { damage: 5 }),
  },
  weredragon: {
    ranged: (world) => {
      const player = world.player;
      world.projectiles.push(createProjectile({ kind: 'bolt', owner: 'player', x: player.x + player.facing * 80, y: player.y - 30, vx: player.facing * 850, vy: 0, r: 14, damage: 2.5, pierce: true, life: 1.2 }));
      world.audio.play('zap');
      return 0.28;
    },
    movement: (world) => {
      world.player.special = { name: 'aura', timer: 0.8, damage: 2, hit: new Set(), tick: 0 };
      world.audio.play('zap');
      return 0.9;
    },
  },
  stoneGolem: {
    ranged: (world) => {
      const player = world.player;
      [-40, 0, 40].forEach((vy, index) => {
        world.projectiles.push(
          createProjectile({
            kind: 'breath',
            owner: 'player',
            x: player.x + player.facing * 50,
            y: player.y - 100,
            vx: player.facing * (300 + index * 30),
            vy,
            r: 14,
            damage: 2,
            petrifies: true,
            pierce: true,
            life: 0.6,
          }),
        );
      });
      world.audio.play('fire');
      return 0.5;
    },
    movement: (world) => {
      const player = world.player;
      player.vy = -640;
      player.vx = player.facing * 380;
      player.onGround = false;
      player.special = { name: 'spin', timer: 2, damage: 4, hit: new Set() };
      world.audio.play('jump');
      return 0.3;
    },
  },
  hellBeast: {
    ranged: (world) => {
      const player = world.player;
      const originX = player.x;
      const facing = player.facing;
      [80, 155, 230, 305].forEach((offset, index) => {
        world.timers.push({
          delay: index * 0.09,
          run: () => {
            world.projectiles.push(createProjectile({ kind: 'pillar', owner: 'player', x: originX + facing * offset, y: GROUND_Y - 70, vx: 0, vy: 0, r: 26, h: 140, damage: 3, pierce: true, life: 0.55 }));
            world.audio.play('fire');
          },
        });
      });
      return 0.6;
    },
    movement: (world) => {
      const player = world.player;
      player.vy = -880;
      player.vx = player.facing * 240;
      player.onGround = false;
      player.special = { name: 'uppercut', timer: 2, damage: 4, hit: new Set() };
      world.audio.play('fire');
      return 0.3;
    },
  },
};

function startDash(world, { damage }) {
  world.player.special = { name: 'dash', timer: 0.42, damage, hit: new Set() };
  world.audio.play('fire');
  return 0.55;
}

export function useBeastSpecial(world, kind) {
  const player = world.player;
  if (player.cooldown > 0 || isDefined(player.special)) return;
  player.cooldown = beastSpecials[player.form][kind](world);
  player.castTimer = 0.25;
}

export function updateSpecial(world, dt) {
  const player = world.player;
  const special = player.special;
  if (!isDefined(special)) return;
  special.timer -= dt;
  let box = getHurtbox(player);
  if (special.name === 'dash') {
    player.vx = player.facing * 760;
    if (Math.random() < 0.8) spawnBurst(world, { x: player.x - player.facing * 20, y: player.y - 60, color: player.form === 'goldenWerewolf' ? '#ffe060' : '#ff8020', count: 2, speed: 80, gravity: -200, glow: true });
  } else if (special.name === 'aura') {
    box = { x: player.x - 110, y: player.y - 110, w: 220, h: 160 };
    special.tick -= dt;
    if (special.tick <= 0) {
      special.tick = 0.22;
      special.hit.clear();
      spawnRing(world, { x: player.x, y: player.y - 30, color: '#8ef', radius: 110, life: 0.25 });
    }
  } else if (special.name === 'spin' || special.name === 'uppercut') {
    if (special.name === 'uppercut') spawnBurst(world, { x: player.x, y: player.y - 50, color: '#ff6010', count: 2, speed: 60, gravity: -100, glow: true });
    if (player.onGround && special.timer < 1.9) special.timer = 0;
  }
  for (const target of getAllTargets(world)) {
    if (special.hit.has(target) || !doRectsOverlap(box, getHurtbox(target))) continue;
    special.hit.add(target);
    damageEnemy(world, { target, damage: special.damage, fromX: player.x, knockback: 320 });
  }
  if (special.timer <= 0) player.special = undefined;
}
