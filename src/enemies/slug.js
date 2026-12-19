import { createEnemyBase } from './base.js';
import { GROUND_Y } from '../constants.js';

export function createSlug(x) {
  return createEnemyBase({
    type: 'slug', x, w: 42, h: 29, hp: 1, score: 80, bloodColor: '#b4d951',
    age: 0,
    update(world, dt) {
      this.age += dt;
      this.facing = Math.sign(world.player.x - this.x) || this.facing;
      this.vx = this.age < 0.45 ? 0 : this.facing * (92 + 42 * Math.sin(this.age * 9));
      this.contactDamage = this.age < 0.45 ? 0 : 1;
      if (this.age > 9) this.dead = true;
    },
    draw(ctx) {
      ctx.save();
      ctx.translate(Math.round(this.x), GROUND_Y);
      const stretch = Math.sin(this.age * 9);
      ctx.scale(this.facing * (1 + 0.13 * stretch), Math.min(1, this.age * 5) * (1 - 0.08 * stretch));
      ctx.fillStyle = '#1d1026';
      ctx.fill(new Path2D('M-27 0 L-15 -9 Q-10 -19 3 -13 L8 -24 L21 -24 L23 -7 L18 0 Z'));
      ctx.fillStyle = '#753b69';
      ctx.fill(new Path2D('M-21 -2 Q-10 -16 3 -10 L10 -22 L19 -22 L20 -7 L16 -2 Z'));
      ctx.fillStyle = '#db9292';
      ctx.fillRect(-15, -5, 32, 3);
      ctx.fillRect(9, -20, 9, 3);
      for (const hx of [10, 18]) {
        ctx.fillStyle = '#240f24';
        ctx.fillRect(hx - 2, -30, 4, 9);
        ctx.fillRect(hx - 3, -33, 7, 7);
        ctx.fillStyle = '#deff55';
        ctx.fillRect(hx, -32, 3, 4);
      }
      ctx.restore();
    },
  });
}
