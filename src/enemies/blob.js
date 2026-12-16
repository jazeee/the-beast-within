import { GRAVITY, GROUND_Y } from '../constants.js';
import { applyFlash, createEnemyBase } from './base.js';

export function createBlob({ x, size = 1 }) {
  return createEnemyBase({
    type: 'blob',
    x,
    w: 50 * size,
    h: 40 * size,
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
          this.hopTimer = 0.7 + Math.random() * 0.4;
          this.vy = -420 - Math.random() * 120;
          this.vx = this.facing * 150;
        }
      } else {
        this.vy += GRAVITY * dt;
      }
      this.y = Math.min(GROUND_Y, this.y + this.vy * dt);
    },
    onDeath(world) {
      if (this.size < 0.7) return;
      [-1, 1].forEach((direction) => {
        const child = createBlob({ x: this.x + direction * 20, size: this.size * 0.55 });
        child.vy = -380;
        child.vx = direction * 160;
        child.y = this.y - 5;
        world.enemies.push(child);
      });
    },
    draw(ctx) {
      ctx.save();
      applyFlash(ctx, this);
      const squash = this.y >= GROUND_Y ? 1 + Math.max(0, 0.2 - this.hopTimer) * 1.5 : 0.85;
      ctx.translate(this.x, this.y);
      ctx.scale(this.size * squash, this.size / squash);
      const gradient = ctx.createRadialGradient(-8, -30, 4, 0, -20, 34);
      gradient.addColorStop(0, '#d0ff80');
      gradient.addColorStop(1, '#4a8a10');
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.moveTo(-26, 0);
      ctx.quadraticCurveTo(-30, -44, 0, -44);
      ctx.quadraticCurveTo(30, -44, 26, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(this.facing * 6 - 6, -28, 6, 0, Math.PI * 2);
      ctx.arc(this.facing * 6 + 8, -28, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#000';
      ctx.fillRect(this.facing * 8 - 7, -29, 3, 3);
      ctx.fillRect(this.facing * 8 + 7, -29, 3, 3);
      ctx.restore();
    },
  });
}
