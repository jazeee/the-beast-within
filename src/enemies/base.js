import { GROUND_Y } from '../constants.js';

/**
 * Creates the fields every regular enemy shares.
 * @param {object} spec type-specific overrides (must include update and draw)
 * @returns {object} enemy
 */
export function createEnemyBase(spec) {
  return {
    y: GROUND_Y,
    vx: 0,
    vy: 0,
    w: 34,
    h: 100,
    hp: 2,
    score: 100,
    facing: -1,
    hitFlash: 0,
    dead: false,
    isBoss: false,
    contactDamage: 1,
    animTime: Math.random() * 10,
    bloodColor: '#8a1010',
    ...spec,
  };
}

export function applyFlash(ctx, enemy) {
  if (enemy.hitFlash > 0) ctx.filter = 'brightness(3) saturate(0)';
}
