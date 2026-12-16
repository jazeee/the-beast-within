import { GRAVITY, GROUND_Y } from '../constants.js';
import { drawSprite, pickFrame } from '../assets/sprite.js';
import { createEnemyBase } from './base.js';

/** Hopping tentacled octopod; the big ones split in two when killed. */
export function createBlob({ x, size = 1 }) {
  return createEnemyBase({
    type: 'blob',
    x,
    w: 50 * size,
    h: 70 * size,
    hp: Math.ceil(3 * size),
    score: Math.round(150 * size),
    size,
    bloodColor: '#90e040',
    hopTimer: Math.random(),
    update(world, dt) {
      this.facing = world.player.x < this.x ? -1 : 1;
      if (this.y >= GROUND_Y) {
        this.y = GROUND_Y;
        this.vy = 0;
        this.vx *= 0.8;
        this.hopTimer -= dt;
        if (this.hopTimer <= 0) {
          this.hopTimer = 0.9 + Math.random() * 0.5;
          this.vy = -420 - Math.random() * 100;
          this.vx = this.facing * 140;
        }
      } else {
        this.vy += GRAVITY * dt;
      }
      this.y = Math.min(GROUND_Y, this.y + this.vy * dt);
    },
    onDeath(world) {
      if (this.size < 0.7) return;
      [-1, 1].forEach((direction) => {
        const child = createBlob({ x: this.x + direction * 20, size: this.size * 0.6 });
        child.vy = -380;
        child.vx = direction * 160;
        child.y = this.y - 5;
        world.enemies.push(child);
      });
    },
    draw(ctx) {
      drawSprite(ctx, { sheet: 'octopus', frame: pickFrame({ frames: [0, 1, 2, 3], fps: 8, time: this.animTime }), x: this.x, y: this.y + 8 * this.size, facing: this.facing, scale: 2.4 * this.size, flash: this.hitFlash > 0.06 });
    },
  });
}
