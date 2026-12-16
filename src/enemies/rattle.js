import { GROUND_Y } from '../constants.js';
import { applyFlash, createEnemyBase } from './base.js';
import { createProjectile } from '../projectiles.js';

const looks = {
  rattle: { shell: '#c8c0a8', dark: '#8a8270', eye: '#ff3030', projectile: 'bone', color: '#eee' },
  lava: { shell: '#5a2a1a', dark: '#2a1008', eye: '#ffb020', projectile: 'fireball', color: '#ff6010' },
};

/** Squat headless beast that stays in place and hurls objects in an arc. */
export function createRattle({ x, variant = 'rattle' }) {
  const look = looks[variant];
  return createEnemyBase({
    type: 'rattle',
    x,
    w: 50,
    h: 56,
    hp: 3,
    score: 200,
    bloodColor: variant === 'lava' ? '#ff8020' : '#d8d0b0',
    throwTimer: 1 + Math.random(),
    windup: 0,
    update(world, dt) {
      const player = world.player;
      this.facing = player.x < this.x ? -1 : 1;
      const distance = Math.abs(player.x - this.x);
      if (Math.abs(this.vx) > 40) this.vx *= 0.88;
      else this.vx = distance > 380 ? this.facing * 50 : 0;
      this.throwTimer -= dt;
      this.windup = Math.max(0, this.windup - dt);
      if (this.throwTimer <= 0 && distance < 600) {
        this.throwTimer = 1.8 + Math.random();
        this.windup = 0.3;
        const flightTime = 0.9;
        world.projectiles.push(
          createProjectile({ kind: look.projectile, owner: 'enemy', x: this.x, y: this.y - 50, vx: (player.x - this.x) / flightTime, vy: -450, gravity: 900, r: 9, damage: 1, color: look.color, destructible: true }),
        );
      }
    },
    draw(ctx) {
      ctx.save();
      applyFlash(ctx, this);
      ctx.translate(this.x, this.y);
      ctx.scale(this.facing, 1);
      const bob = this.windup > 0 ? -6 : Math.sin(this.animTime * 4) * 2;
      ctx.strokeStyle = look.dark;
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      [-14, 14].forEach((legX) => {
        ctx.beginPath();
        ctx.moveTo(legX, -20);
        ctx.lineTo(legX + 4, 0);
        ctx.stroke();
      });
      ctx.fillStyle = look.shell;
      ctx.beginPath();
      ctx.ellipse(0, -34 + bob, 28, 24, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = look.dark;
      for (let i = -2; i <= 2; i++) ctx.fillRect(i * 9 - 2, -56 + bob, 4, 8);
      ctx.fillStyle = '#000';
      ctx.beginPath();
      ctx.ellipse(12, -30 + bob, 9, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      for (let i = 0; i < 3; i++) ctx.fillRect(6 + i * 4, -34 + bob, 2, 4);
      ctx.fillStyle = look.eye;
      ctx.fillRect(6, -44 + bob, 4, 4);
      ctx.fillRect(16, -44 + bob, 4, 4);
      ctx.strokeStyle = look.dark;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(18, -36 + bob);
      ctx.lineTo(this.windup > 0 ? 10 : 30, this.windup > 0 ? -66 : -22);
      ctx.stroke();
      ctx.restore();
    },
  });
}
