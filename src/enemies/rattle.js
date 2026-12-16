import { drawSprite, pickFrame } from '../assets/sprite.js';
import { createEnemyBase } from './base.js';
import { createProjectile } from '../projectiles.js';

/** A flaming-skull sorcerer that stays back and lobs fireballs in an arc. */
export function createRattle({ x }) {
  return createEnemyBase({
    type: 'rattle',
    x,
    w: 50,
    h: 100,
    hp: 3,
    score: 200,
    bloodColor: '#ff8020',
    throwTimer: 1.5 + Math.random(),
    windup: 0,
    update(world, dt) {
      const player = world.player;
      this.facing = player.x < this.x ? -1 : 1;
      const distance = Math.abs(player.x - this.x);
      if (Math.abs(this.vx) > 60) this.vx *= 0.88;
      else this.vx = distance > 420 ? this.facing * 60 : distance < 200 ? -this.facing * 50 : 0;
      this.throwTimer -= dt;
      this.windup = Math.max(0, this.windup - dt);
      if (this.throwTimer <= 0 && distance < 620) {
        this.throwTimer = 2.4 + Math.random();
        this.windup = 0.5;
        const flightTime = 1;
        world.projectiles.push(createProjectile({ kind: 'enemyFireball', owner: 'enemy', x: this.x + this.facing * 30, y: this.y - 80, vx: (player.x - this.x) / flightTime, vy: -460, gravity: 900, r: 10, damage: 1, destructible: true }));
      }
    },
    draw(ctx) {
      const casting = this.windup > 0;
      drawSprite(ctx, {
        sheet: 'burningGhoul',
        frame: casting ? pickFrame({ frames: [8, 9, 10, 11, 12, 13, 14, 15], fps: 16, time: 0.5 - this.windup }) : pickFrame({ frames: [0, 1, 2, 3, 4, 5, 6, 7], fps: 10, time: this.animTime }),
        x: this.x,
        y: this.y,
        facing: this.facing,
        scale: 2,
        flash: this.hitFlash > 0.06,
      });
    },
  });
}
