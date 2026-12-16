import { drawSprite, pickFrame } from '../assets/sprite.js';
import { createEnemyBase } from './base.js';
import { createProjectile } from '../projectiles.js';

/** Trident-wielding frogman that advances slowly and spits water. */
export function createFishman({ x }) {
  return createEnemyBase({
    type: 'fishman',
    x,
    w: 50,
    h: 96,
    hp: 4,
    score: 200,
    bloodColor: '#30a0a0',
    spitTimer: 2 + Math.random(),
    attackTimer: 0,
    update(world, dt) {
      const player = world.player;
      this.facing = player.x < this.x ? -1 : 1;
      const distance = Math.abs(player.x - this.x);
      this.attackTimer = Math.max(0, this.attackTimer - dt);
      if (Math.abs(this.vx) > 90) this.vx *= 0.88;
      else this.vx = distance > 180 ? this.facing * 70 : 0;
      this.spitTimer -= dt;
      if (this.spitTimer <= 0 && distance < 520) {
        this.spitTimer = 2.6 + Math.random();
        this.attackTimer = 0.4;
        world.projectiles.push(createProjectile({ kind: 'water', owner: 'enemy', x: this.x + this.facing * 30, y: this.y - 70, vx: this.facing * 280, vy: 0, r: 9, damage: 1, destructible: true }));
      }
    },
    draw(ctx) {
      const frames = this.attackTimer > 0 ? [12, 13, 14, 15] : Math.abs(this.vx) > 5 ? [24, 25, 26, 27] : [0, 1, 2, 3];
      drawSprite(ctx, { sheet: 'frogman', frame: pickFrame({ frames, fps: 8, time: this.animTime }), x: this.x, y: this.y, facing: this.facing, scale: 2.5, flash: this.hitFlash > 0.06 });
    },
  });
}
