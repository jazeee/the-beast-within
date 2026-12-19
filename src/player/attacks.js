import { GRAVITY, GROUND_Y } from '../constants.js';
import { damageEnemy, getHurtbox } from '../combat.js';
import { createProjectile } from '../projectiles.js';
import { spawnBurst, spawnEffect, spawnRing } from '../particles.js';
import { doRectsOverlap, isDefined } from '../util.js';

// Hitboxes are generous on purpose: the genre is about crowds of enemies being bashed aside.
// `effect` is a slash sprite played when the move becomes active; `rise` launches the player upward.
const meleeMoves = {
  punch: { duration: 0.28, active: [0.05, 0.18], box: { x: 6, y: -110, w: 96, h: 56 }, damage: 1 },
  cross: { duration: 0.28, active: [0.05, 0.18], box: { x: 6, y: -110, w: 104, h: 56 }, damage: 1.2, effect: 'side' },
  thunderFist: { duration: 0.48, active: [0.12, 0.3], box: { x: 0, y: -124, w: 140, h: 84 }, damage: 2.6, knockback: 560, effect: 'smash' },
  kick: { duration: 0.36, active: [0.08, 0.26], box: { x: 4, y: -96, w: 104, h: 70 }, damage: 1 },
  whirlwind: { duration: 0.48, active: [0.08, 0.38], box: { x: -100, y: -116, w: 210, h: 96 }, damage: 1.6, knockback: 380, effect: 'circle', spin: true },
  uppercut: { duration: 0.34, active: [0.05, 0.24], box: { x: -14, y: -270, w: 100, h: 210 }, damage: 1.4, effect: 'up' },
  highKick: { duration: 0.38, active: [0.08, 0.28], box: { x: -24, y: -250, w: 130, h: 180 }, damage: 1.3, effect: 'up' },
  risingDragon: { duration: 0.6, active: [0.04, 0.5], box: { x: -40, y: -220, w: 140, h: 220 }, damage: 2, knockback: 320, effect: 'up', rise: 760 },
  crouchKick: { duration: 0.32, active: [0.06, 0.24], box: { x: 4, y: -54, w: 104, h: 54 }, damage: 1 },
  jumpKick: { duration: 0.55, active: [0.04, 0.5], box: { x: -10, y: -90, w: 100, h: 90 }, damage: 1 },
};

/** Combo chains: the previous moves in the chain plus the button pressed pick the next move. */
const comboChains = [
  { after: ['punch', 'cross'], button: 'punch', move: 'thunderFist' },
  { after: ['punch', 'cross'], button: 'kick', move: 'risingDragon' },
  { after: ['punch'], button: 'punch', move: 'cross' },
  { after: ['kick'], button: 'kick', move: 'whirlwind' },
];

function getMeleeDamage(player) {
  return player.form === 'human' ? 1 + player.power * 0.6 : 3;
}

export function getAllTargets(world) {
  return [...world.enemies, ...(isDefined(world.boss) ? world.boss.getTargets() : [])];
}

/**
 * Picks the move for a punch or kick press from stance, the Up modifier and the current combo chain.
 * @param {object} world
 * @param {{ button: 'punch' | 'kick', up: boolean }} press
 * @returns {string} move name
 */
function chooseMelee(world, { button, up }) {
  const { player } = world;
  if (up) return button === 'punch' ? 'uppercut' : 'highKick';
  if (!player.onGround) return button === 'kick' ? 'jumpKick' : 'uppercut';
  if (player.crouching) return button === 'kick' ? 'crouchKick' : 'punch';
  const chain = player.combo.chain;
  const link = comboChains.find((candidate) => candidate.button === button && candidate.after.length === chain.length && candidate.after.every((move, index) => chain[index] === move));
  return link?.move ?? button;
}

function startMove(world, { name, direction }) {
  const player = world.player;
  const move = meleeMoves[name];
  if (direction !== 0) player.facing = direction;
  player.attack = { name, timer: 0, hit: new Set(), effectPlayed: false, ...move };
  const isChainable = comboChains.some((link) => link.move === name || link.after[0] === name);
  player.combo.chain = isChainable ? [...player.combo.chain, name].slice(-2) : [];
  if (isDefined(move.rise)) {
    player.vy = -move.rise;
    player.onGround = false;
  }
  world.audio.play(name === 'thunderFist' || name === 'risingDragon' || name === 'whirlwind' ? 'fire' : 'swing', { rate: name === 'cross' ? 1.15 : 1 });
}

/**
 * Handles a punch/kick press. It starts at once if idle or the current move is recovering (cancelling it),
 * otherwise it is buffered. The direction held at press time decides which way the move is thrown.
 * @param {object} world
 * @param {{ button: 'punch' | 'kick', direction: number }} press
 */
export function pressMelee(world, { button, direction }) {
  const { player, input } = world;
  const attack = player.attack;
  const press = { button, direction, up: input.isDown('up') };
  const isRecovering = isDefined(attack) && attack.timer > attack.active[1];
  if (isDefined(attack) && !isRecovering) {
    if (player.combo.queued.length < 2) player.combo.queued.push(press);
    return;
  }
  startMove(world, { name: chooseMelee(world, press), direction });
}

function playMoveEffect(world, attack) {
  const player = world.player;
  const facing = player.facing;
  if (attack.effect === 'up') {
    spawnEffect(world, { sheet: 'slashUp', frames: [0, 1, 2, 3, 4], fps: 22, x: player.x + facing * 30, y: player.y - 110, facing, scale: 3.4, additive: true });
  } else if (attack.effect === 'side') {
    spawnEffect(world, { sheet: 'slashSide', frames: [0, 1, 2, 3, 4], fps: 26, x: player.x + facing * 20, y: player.y - 86, facing, scale: 2.4, additive: true });
  } else if (attack.effect === 'smash') {
    spawnEffect(world, { sheet: 'slashSide', frames: [0, 1, 2, 3, 4], fps: 20, x: player.x + facing * 10, y: player.y - 88, facing, scale: 3.6, additive: true });
    world.shake = Math.max(world.shake, 6);
  } else if (attack.effect === 'circle') {
    spawnEffect(world, { sheet: 'slashCircle', frames: [0, 1, 2, 3, 4, 5], fps: 18, x: player.x, y: player.y - 70, scale: 4.4, additive: true });
  }
}

export function updateMelee(world, dt) {
  const player = world.player;
  const combo = player.combo;
  combo.window = Math.max(0, combo.window - dt);
  combo.hitTimer = Math.max(0, combo.hitTimer - dt);
  if (combo.hitTimer <= 0) combo.hits = 0;
  if (combo.window <= 0 && !isDefined(player.attack)) combo.chain = [];
  const attack = player.attack;
  if (!isDefined(attack)) return;
  attack.timer += dt;
  const queued = combo.queued[0];
  // A buffered press fires as soon as the hit frames finish, rather than waiting out the recovery.
  const isDone = attack.timer >= attack.duration || (attack.name === 'jumpKick' && player.onGround);
  if (isDone || (isDefined(queued) && attack.timer > attack.active[1])) {
    player.attack = undefined;
    combo.window = 0.4;
    combo.queued.shift();
    if (isDefined(queued)) startMove(world, { name: chooseMelee(world, queued), direction: queued.direction });
    return;
  }
  if (attack.timer < attack.active[0] || attack.timer > attack.active[1]) return;
  if (!attack.effectPlayed) {
    attack.effectPlayed = true;
    playMoveEffect(world, attack);
  }
  const box = {
    x: player.facing === 1 ? player.x + attack.box.x : player.x - (attack.box.x + attack.box.w),
    y: player.y + attack.box.y,
    w: attack.box.w,
    h: attack.box.h,
  };
  for (const target of getAllTargets(world)) {
    if (attack.hit.has(target) || !doRectsOverlap(box, getHurtbox(target))) continue;
    attack.hit.add(target);
    const landed = damageEnemy(world, { target, damage: getMeleeDamage(player) * attack.damage, fromX: player.x, knockback: attack.knockback });
    if (landed && attack.effect === 'smash') {
      const hurtbox = getHurtbox(target);
      spawnEffect(world, { sheet: 'energySmack', frames: [0, 1, 2, 3, 4, 5, 6, 7], fps: 24, x: hurtbox.x + hurtbox.w / 2, y: hurtbox.y + hurtbox.h * 0.45, scale: 2, additive: true });
    }
  }
}

function throwAxe(world) {
  const { player, input } = world;
  const golden = player.form === 'goldenWerewolf';
  const shot = {
    owner: 'player', x: player.x + player.facing * 40, y: player.y - 52,
    vx: player.facing * (input.isDown('up') ? 560 : 640), vy: input.isDown('up') ? -380 : 0,
    r: 22, h: 64, damage: 3,
  };
  if (golden) {
    for (const side of [-1, 1]) {
      world.projectiles.push(createProjectile({
        ...shot, kind: 'fireball', y: shot.y - 28 + side * 32, vy: shot.vy - 70 + side * 70,
        tint: 'hue-rotate(30deg) brightness(1.4)',
      }));
    }
    world.audio.play('fire');
  }
  world.projectiles.push(createProjectile({ ...shot, kind: golden ? 'goldAxe' : 'axe', y: shot.y - (golden ? 28 : 0), vy: shot.vy - (golden ? 70 : 0) }));
  world.audio.play('swing', { rate: 0.75 });
}

/** Special abilities for each beast. `ranged` maps to punch, `movement` maps to kick. */
const beastSpecials = {
  werewolf: {
    ranged: (world) => {
      throwAxe(world);
      return 0.38;
    },
    movement: (world) => startDash(world, { damage: 3 }),
  },
  goldenWerewolf: {
    ranged: (world) => {
      throwAxe(world);
      return 0.42;
    },
    movement: (world) => startDash(world, { damage: 5 }),
  },
  weredragon: {
    ranged: (world) => {
      const player = world.player;
      const aim = world.input.isDown('up') ? -300 : world.input.isDown('down') ? 300 : 0;
      world.projectiles.push(createProjectile({ kind: 'soulSkull', owner: 'player', x: player.x + player.facing * 80, y: player.y - 30, vx: player.facing * 720, vy: aim, r: 20, damage: 2.5, pierce: true, life: 1.3, trail: [] }));
      world.audio.play('zap', { rate: 0.6 });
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
      world.projectiles.push(createProjectile({
        kind: 'rock', owner: 'player', x: player.x + player.facing * 48, y: player.y - 48,
        vx: player.facing * 530, vy: world.input.isDown('up') ? -405 : -50,
        gravity: 410, bounces: 1, r: 25, damage: 4, pierce: true, color: '#a89787',
      }));
      world.audio.play('bossHit', { rate: 0.7 });
      return 0.5;
    },
    movement: (world) => {
      const player = world.player;
      player.vy = -640;
      player.vx = player.facing * 380;
      player.onGround = false;
      const flightTime = (-player.vy + Math.sqrt(player.vy ** 2 + 2 * GRAVITY * (GROUND_Y - player.y))) / GRAVITY;
      player.special = { name: 'spin', timer: flightTime, flightTime, direction: player.facing, damage: 4, hit: new Set() };
      world.audio.play('jump');
      return 0.3;
    },
  },
  hellBeast: {
    ranged: (world) => {
      const player = world.player;
      world.projectiles.push(createProjectile({ kind: 'bloodWave', owner: 'player', x: player.x + player.facing * 60, y: GROUND_Y - 7, vx: player.facing * 460, vy: 0, r: 34, h: 14, damage: 3, pierce: true, life: 1.1, seed: Math.random() * 1000 }));
      world.audio.play('explode', { volume: 0.7, rate: 1.6 });
      world.audio.play('roar', { volume: 0.5, rate: 0.8 });
      world.shake = Math.max(world.shake, 5);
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
      spawnRing(world, { x: player.x, y: player.y - 30, color: '#9a50ff', radius: 120, life: 0.3 });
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
