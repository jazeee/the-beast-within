import { getHurtbox, hurtPlayer } from '../combat.js';
import { doRectsOverlap } from '../util.js';

/**
 * Creates the fields every boss shares. The boss itself is the hittable target; x/y are its weak point's bottom centre.
 * @param {object} spec boss-specific fields (name, hp, update, draw...)
 * @returns {object} boss
 */
export function createBossBase(spec) {
  return {
    isBoss: true,
    dead: false,
    hitFlash: 0,
    score: 10000,
    t: 0,
    entering: true,
    bloodColor: '#ffe080',
    getTargets() {
      return this.dead || this.entering ? [] : [this];
    },
    ...spec,
    maxHp: spec.hp,
  };
}

export function hurtPlayerOnTouch(world, { box, damage = 1, fromX }) {
  if (doRectsOverlap(box, getHurtbox(world.player))) hurtPlayer(world, { damage, fromX });
}

export function applyBossFlash(ctx, boss) {
  if (boss.hitFlash > 0) ctx.filter = 'brightness(2.5) saturate(0.3)';
}
