import { buildPose, drawFigure } from '../rig.js';
import { applyFlash, createEnemyBase } from './base.js';
import { createProjectile } from '../projectiles.js';

export function createFishman({ x }) {
  return createEnemyBase({
    type: 'fishman',
    x,
    hp: 4,
    score: 200,
    bloodColor: '#30a0a0',
    spitTimer: 1.5 + Math.random(),
    update(world, dt) {
      const player = world.player;
      this.facing = player.x < this.x ? -1 : 1;
      const distance = Math.abs(player.x - this.x);
      if (Math.abs(this.vx) > 90) this.vx *= 0.88;
      else this.vx = distance > 200 ? this.facing * 80 : 0;
      this.spitTimer -= dt;
      if (this.spitTimer <= 0 && distance < 500) {
        this.spitTimer = 2 + Math.random();
        world.projectiles.push(createProjectile({ kind: 'water', owner: 'enemy', x: this.x + this.facing * 20, y: this.y - 92, vx: this.facing * 300, vy: 0, r: 8, damage: 1, destructible: true }));
      }
    },
    draw(ctx) {
      ctx.save();
      applyFlash(ctx, this);
      drawFigure(ctx, {
        x: this.x,
        y: this.y,
        facing: this.facing,
        pose: buildPose({ name: Math.abs(this.vx) > 5 ? 'walk' : 'idle', t: this.animTime * 0.6 }),
        skin: '#3a8a7a',
        skinDark: '#256050',
        limbWidth: 10,
        shoulderWidth: 32,
        paintBehind: (c, { shoulder }) => {
          c.fillStyle = '#c04040';
          c.beginPath();
          c.moveTo(shoulder.x - 8, shoulder.y);
          c.lineTo(shoulder.x - 22, shoulder.y + 6);
          c.lineTo(shoulder.x - 10, shoulder.y + 30);
          c.fill();
        },
        paintHead: (c) => {
          c.fillStyle = '#3a8a7a';
          c.beginPath();
          c.ellipse(4, 0, 15, 11, 0, 0, Math.PI * 2);
          c.fill();
          c.fillStyle = '#c04040';
          c.beginPath();
          c.moveTo(-10, -6);
          c.lineTo(-4, -20);
          c.lineTo(6, -9);
          c.fill();
          c.fillStyle = '#fff';
          c.beginPath();
          c.arc(10, -3, 4, 0, Math.PI * 2);
          c.fill();
          c.fillStyle = '#000';
          c.fillRect(11, -4, 2, 2);
          c.fillStyle = '#18403a';
          c.fillRect(8, 5, 11, 2);
        },
      });
      ctx.restore();
    },
  });
}
