import { drawSpriteGlow } from '../assets/glow.js';
import { GRAVITY, GROUND_Y } from '../constants.js';
import { drawSprite, pickFrame } from '../assets/sprite.js';
import { createEnemyBase } from './base.js';

const looks = {
  hellGato: { sheet: 'hellGato', frames: [0, 1, 2, 3], fps: 10, speed: 200, hp: 2, scale: 1.8, w: 100, h: 60 },
  hellhound: { sheet: 'hellHound', frames: [0, 1, 2, 3, 4], fps: 12, speed: 250, hp: 3, scale: 2.2, w: 90, h: 56 },
};

export function createWolf({ x, variant = 'hellhound' }) {
  const look = looks[variant];
  return createEnemyBase({
    type: 'wolf',
    x,
    w: look.w,
    h: look.h,
    hp: look.hp,
    score: 150,
    bloodColor: '#7a0a0a',
    leapTimer: 1.2 + Math.random(),
    update(world, dt) {
      const distance = world.player.x - this.x;
      if (this.carriesLife === true) {
        if (this.huntTime > 7) {
          this.facing = -1;
          this.vx = -440;
          return;
        }
        this.facing = Math.sign(distance) || this.facing;
        const gap = Math.max(world.cameraX + 48, world.player.x - 115) - this.x;
        this.vx = Math.max(-95, Math.min(560, gap / dt));
        return;
      }
      if (this.y >= GROUND_Y) {
        this.y = GROUND_Y;
        this.vy = 0;
        this.facing = Math.sign(distance) || this.facing;
        this.vx += (this.facing * look.speed - this.vx) * Math.min(1, dt * 4);
        this.leapTimer -= dt;
        if (this.leapTimer <= 0 && Math.abs(distance) < 260) {
          this.vy = -520;
          this.vx = this.facing * (look.speed + 60);
          this.leapTimer = 1.6 + Math.random();
        }
      } else {
        this.vy += GRAVITY * dt;
      }
      this.y = Math.min(GROUND_Y, this.y + this.vy * dt);
    },
    draw(ctx) {
      drawSprite(ctx, { sheet: look.sheet, frame: pickFrame({ frames: look.frames, fps: look.fps, time: this.animTime }), x: this.x, y: this.y, facing: this.facing, scale: look.scale, flash: this.hitFlash > 0.06 });
    },
  });
}

/** The glowing white wolf carrying a Spirit Ball. It keeps its distance instead of attacking. */
export function createOrbCarrier({ x, fromLeft = false }) {
  return createEnemyBase({
    type: 'orbCarrier',
    x,
    w: 90,
    h: 60,
    hp: 2,
    score: 500,
    contactDamage: 0,
    bloodColor: '#ffffff',
    carriesOrb: true,
    update(world, dt) {
      const player = world.player;
      if (fromLeft) {
        // Match scrolling speed even on Easy, where the enemy timestep is shorter.
        const target = Math.max(world.cameraX + 55, player.x - 110);
        const gap = target - this.x;
        this.vx = Math.max(-240, Math.min(540, gap / dt));
        this.facing = player.x < this.x ? -1 : 1;
        return;
      }
      const distance = Math.abs(player.x - this.x);
      const desired = distance < 140 ? Math.sign(this.x - player.x) * 70 : Math.sign(player.x - this.x) * 120;
      this.vx += (desired - this.vx) * Math.min(1, dt * 3);
      this.facing = Math.sign(this.vx) || this.facing;
    },
    draw(ctx) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      drawSpriteGlow(ctx, { x: this.x, y: this.y - 30, innerRadius: 4, radius: 70, color: 'rgba(150,210,255,0.55)' });
      ctx.restore();
      drawSprite(ctx, { sheet: 'whiteWolf', frame: pickFrame({ frames: [0, 1, 2, 3], fps: 10, time: this.animTime }), x: this.x, y: this.y, facing: this.facing, scale: 2.4, flash: this.hitFlash > 0.06 });
      drawSprite(ctx, { sheet: 'orb', frame: pickFrame({ frames: [0, 1, 2, 3, 4, 5, 6], fps: 10, time: this.animTime }), x: this.x, y: this.y - 82 + Math.sin(this.animTime * 4) * 4, scale: 2 });
    },
  });
}
