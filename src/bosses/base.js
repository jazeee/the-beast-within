import { getHurtbox, hurtPlayer } from '../combat.js';
import { doRectsOverlap } from '../util.js';

/**
 * Creates the fields every boss shares. The boss itself is the hittable target; x/y are its bottom centre.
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
  };
}

export function hurtPlayerOnTouch(world, { box, damage = 1, fromX }) {
  if (doRectsOverlap(box, getHurtbox(world.player))) hurtPlayer(world, { damage, fromX });
}

/** Draws a pulsing warning marker so big attacks are telegraphed before they land. */
export function drawWarning(ctx, { x, y, t }) {
  ctx.save();
  ctx.globalAlpha = 0.6 + Math.sin(t * 30) * 0.4;
  ctx.fillStyle = '#ff3030';
  ctx.font = '28px Silkscreen, monospace';
  ctx.textAlign = 'center';
  ctx.strokeStyle = '#000';
  ctx.lineWidth = 4;
  ctx.strokeText('!', x, y);
  ctx.fillText('!', x, y);
  ctx.restore();
}
