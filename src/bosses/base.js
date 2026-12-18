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
    phase: 1,
    entering: true,
    bloodColor: '#ffe080',
    reviving: 0,
    getTargets() {
      return this.dead || this.entering || this.reviving > 0 ? [] : [this];
    },
    ...spec,
  };
}

const ENRAGED_TINT = 'sepia(0.7) saturate(3) hue-rotate(-35deg) brightness(0.95) contrast(1.2)';

/**
 * Adjusts a boss's sprite for its current form: the enraged second form is blood-red and 15% larger.
 * @param {object} boss
 * @param {{ scale: number, tint?: string }} look the first form's scale and optional tint
 * @returns {{ scale: number, tint?: string }} sprite options to spread into drawSprite
 */
export function getFormLook(boss, { scale, tint }) {
  return boss.phase >= 2 ? { scale: scale * 1.15, tint: ENRAGED_TINT } : { scale, tint };
}

/** Draws the blood-red aura bosses wear once they have risen into their second form. */
export function drawEnragedAura(ctx, boss) {
  if (boss.phase < 2) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = 0.55 + Math.sin(boss.t * 9) * 0.15;
  const centerY = boss.y - boss.h / 2;
  const glow = ctx.createRadialGradient(boss.x, centerY, 10, boss.x, centerY, Math.max(boss.w, boss.h));
  glow.addColorStop(0, 'rgba(255,30,30,0.55)');
  glow.addColorStop(1, 'rgba(120,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(boss.x - boss.h, centerY - boss.h, boss.h * 2, boss.h * 2);
  ctx.restore();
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
