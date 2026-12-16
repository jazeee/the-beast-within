import { GROUND_Y } from '../constants.js';
import { drawSprite, pickFrame } from '../assets/sprite.js';
import { createEnemyBase } from './base.js';

const looks = {
  zombie: { speed: 60, hp: 3, tint: undefined },
  ghoul: { speed: 80, hp: 4, tint: 'hue-rotate(200deg) saturate(1.4)' },
};

/** Rotting skeleton that claws its way out of the ground, then shambles toward the player. */
export function createZombie({ x, variant = 'zombie' }) {
  const look = looks[variant];
  return createEnemyBase({
    type: 'zombie',
    x,
    w: 44,
    h: 110,
    hp: look.hp,
    score: 100,
    rise: 0,
    bloodColor: '#6a2020',
    update(world, dt) {
      this.rise = Math.min(1, this.rise + dt * 0.9);
      if (this.rise < 1) return;
      this.facing = world.player.x < this.x ? -1 : 1;
      if (Math.abs(this.vx) > look.speed + 5) this.vx *= 0.88;
      else this.vx = this.facing * look.speed;
    },
    isHarmless() {
      return this.rise < 0.8;
    },
    draw(ctx) {
      const rising = this.rise < 1;
      drawSprite(ctx, {
        sheet: rising ? 'skeletonRise' : 'skeleton',
        frame: rising ? Math.min(5, Math.floor(this.rise * 6)) : pickFrame({ frames: [0, 1, 2, 3, 4, 5, 6, 7], fps: 8, time: this.animTime }),
        x: this.x,
        y: GROUND_Y,
        facing: this.facing,
        scale: 2.4,
        flash: this.hitFlash > 0.06,
        tint: look.tint,
      });
    },
  });
}
