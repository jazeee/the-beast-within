import { GRAVITY, GROUND_Y } from '../constants.js';
import { drawSprite, pickFrame } from '../assets/sprite.js';
import { createEnemyBase } from './base.js';

/** Horned minotaur brute that charges and leaps at the player. */
export function createDemon({ x }) {
  return createEnemyBase({
    type: 'demon',
    x,
    w: 60,
    h: 100,
    hp: 4,
    score: 250,
    bloodColor: '#300',
    jumpTimer: 1.5 + Math.random() * 2,
    update(world, dt) {
      const player = world.player;
      if (this.y >= GROUND_Y) {
        this.y = GROUND_Y;
        this.vy = 0;
        this.facing = player.x < this.x ? -1 : 1;
        if (Math.abs(this.vx) > 110) this.vx *= 0.88;
        else this.vx = this.facing * 100;
        this.jumpTimer -= dt;
        if (this.jumpTimer <= 0) {
          this.jumpTimer = 2 + Math.random() * 2;
          this.vy = -620;
          this.vx = this.facing * 200;
        }
      } else {
        this.vy += GRAVITY * dt;
      }
      this.y = Math.min(GROUND_Y, this.y + this.vy * dt);
    },
    draw(ctx) {
      const airborne = this.y < GROUND_Y;
      drawSprite(ctx, { sheet: 'minotaur', frame: airborne ? 35 : pickFrame({ frames: [20, 21, 22, 23, 24, 25, 26, 27, 28, 29], fps: 12, time: this.animTime }), x: this.x, y: this.y, facing: this.facing, scale: 2.6, flash: this.hitFlash > 0.06 });
    },
  });
}
