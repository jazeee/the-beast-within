import { GROUND_Y } from '../constants.js';
import { drawSprite, pickFrame } from '../assets/sprite.js';
import { createEnemyBase } from './base.js';
import { createProjectile } from '../projectiles.js';

const looks = {
  ghost: { sheet: 'ghostHalo', frames: [0, 1, 2, 3], fps: 8, scale: 2, speed: 120, shoots: false, w: 50, h: 70 },
  bat: { sheet: 'blatty', frames: [4, 5, 6, 7], fps: 10, scale: 1.6, speed: 160, shoots: false, w: 70, h: 50 },
  fish: { sheet: 'fish', frames: [0, 1, 2, 3], fps: 8, scale: 1.6, speed: 110, shoots: true, w: 70, h: 50 },
  fire: { sheet: 'fireSkull', frames: [0, 1, 2, 3, 4, 5, 6, 7], fps: 12, scale: 0.9, speed: 130, shoots: true, w: 60, h: 60 },
};

export function createFlyer({ x, variant = 'ghost' }) {
  const look = looks[variant];
  return createEnemyBase({
    type: 'flyer',
    x,
    y: GROUND_Y - 200 - Math.random() * 80,
    baseY: GROUND_Y - 170 - Math.random() * 110,
    w: look.w,
    h: look.h,
    hp: 1,
    score: 120,
    bloodColor: variant === 'fire' ? '#ffb040' : '#4a2a6a',
    swoopTimer: 2 + Math.random() * 2,
    shootTimer: 2.5 + Math.random() * 2,
    swooping: false,
    update(world, dt) {
      const player = world.player;
      this.facing = player.x < this.x ? -1 : 1;
      if (Math.abs(this.vx) > look.speed + 10) this.vx *= 0.9;
      else this.vx = this.facing * look.speed;
      if (this.swooping) {
        const targetY = player.y - 60;
        this.y += Math.sign(targetY - this.y) * Math.min(Math.abs(targetY - this.y), 260 * dt);
        if (Math.abs(targetY - this.y) < 6) this.swooping = false;
      } else {
        this.y += (this.baseY + Math.sin(this.animTime * 3) * 20 - this.y) * Math.min(1, dt * 2);
        this.swoopTimer -= dt;
        if (this.swoopTimer <= 0 && Math.abs(player.x - this.x) < 300) {
          this.swooping = true;
          this.swoopTimer = 3.5 + Math.random() * 2;
        }
      }
      if (look.shoots) {
        this.shootTimer -= dt;
        if (this.shootTimer <= 0) {
          this.shootTimer = 3 + Math.random() * 1.5;
          const angle = Math.atan2(player.y - 60 - this.y, player.x - this.x);
          world.projectiles.push(createProjectile({ kind: variant === 'fish' ? 'water' : 'enemyFireball', owner: 'enemy', x: this.x, y: this.y - this.h / 2, vx: Math.cos(angle) * 220, vy: Math.sin(angle) * 220, r: 9, damage: 1, destructible: true }));
        }
      }
    },
    draw(ctx) {
      drawSprite(ctx, { sheet: look.sheet, frame: pickFrame({ frames: look.frames, fps: look.fps, time: this.animTime }), x: this.x, y: this.y - this.h / 2, facing: this.facing, scale: look.scale, flash: this.hitFlash > 0.06 });
    },
  });
}
