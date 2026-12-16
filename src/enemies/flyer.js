import { GROUND_Y } from '../constants.js';
import { applyFlash, createEnemyBase } from './base.js';
import { createProjectile } from '../projectiles.js';

const looks = {
  crow: { body: '#1a1a24', wing: '#2a2a3a', eye: '#ff3030', speed: 170, shoots: false },
  bat: { body: '#3a1a4a', wing: '#5a2a6a', eye: '#ffde40', speed: 200, shoots: false },
  jelly: { body: 'rgba(160,120,255,0.7)', wing: 'rgba(200,170,255,0.5)', eye: '#fff', speed: 90, shoots: true },
  fire: { body: '#ff7a10', wing: '#ffd040', eye: '#fff', speed: 160, shoots: true },
};

export function createFlyer({ x, variant = 'crow' }) {
  const look = looks[variant];
  return createEnemyBase({
    type: 'flyer',
    x,
    y: GROUND_Y - 180 - Math.random() * 120,
    baseY: GROUND_Y - 160 - Math.random() * 140,
    w: 40,
    h: 30,
    hp: 1,
    score: 120,
    bloodColor: variant === 'fire' ? '#ffb040' : '#4a2a6a',
    swoopTimer: 1.5 + Math.random() * 2,
    shootTimer: 2 + Math.random() * 2,
    swooping: false,
    update(world, dt) {
      const player = world.player;
      this.facing = player.x < this.x ? -1 : 1;
      if (Math.abs(this.vx) > look.speed + 10) this.vx *= 0.9;
      else this.vx = this.facing * look.speed;
      if (this.swooping) {
        const targetY = player.y - 70;
        this.y += Math.sign(targetY - this.y) * Math.min(Math.abs(targetY - this.y), 320 * dt);
        if (Math.abs(targetY - this.y) < 6) this.swooping = false;
      } else {
        this.y += (this.baseY + Math.sin(this.animTime * 3) * 20 - this.y) * Math.min(1, dt * 2);
        this.swoopTimer -= dt;
        if (this.swoopTimer <= 0 && Math.abs(player.x - this.x) < 300) {
          this.swooping = true;
          this.swoopTimer = 3 + Math.random() * 2;
        }
      }
      if (look.shoots) {
        this.shootTimer -= dt;
        if (this.shootTimer <= 0) {
          this.shootTimer = 2.5 + Math.random() * 1.5;
          const angle = Math.atan2(player.y - 60 - this.y, player.x - this.x);
          world.projectiles.push(createProjectile({ kind: 'fireball', owner: 'enemy', x: this.x, y: this.y, vx: Math.cos(angle) * 220, vy: Math.sin(angle) * 220, r: 8, damage: 1, color: variant === 'jelly' ? '#a080ff' : '#ff6010', destructible: true }));
        }
      }
    },
    draw(ctx) {
      ctx.save();
      applyFlash(ctx, this);
      ctx.translate(this.x, this.y - this.h / 2);
      ctx.scale(this.facing, 1);
      if (variant === 'jelly') {
        ctx.fillStyle = look.body;
        ctx.beginPath();
        ctx.arc(0, 0, 18, Math.PI, 0);
        ctx.lineTo(18, 4);
        ctx.lineTo(-18, 4);
        ctx.fill();
        ctx.strokeStyle = look.wing;
        ctx.lineWidth = 3;
        for (let i = -2; i <= 2; i++) {
          ctx.beginPath();
          ctx.moveTo(i * 7, 4);
          ctx.quadraticCurveTo(i * 7 + Math.sin(this.animTime * 5 + i) * 6, 18, i * 7, 30);
          ctx.stroke();
        }
      } else {
        const flap = Math.sin(this.animTime * 18);
        if (variant === 'fire') {
          ctx.shadowColor = '#ff8020';
          ctx.shadowBlur = 16;
        }
        ctx.fillStyle = look.wing;
        ctx.beginPath();
        ctx.moveTo(-4, 0);
        ctx.lineTo(-24, -14 * flap - 6);
        ctx.lineTo(-10, 4);
        ctx.lineTo(10, 4);
        ctx.lineTo(24, -14 * flap - 6);
        ctx.lineTo(4, 0);
        ctx.fill();
        ctx.fillStyle = look.body;
        ctx.beginPath();
        ctx.ellipse(0, 2, 12, 8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(10, -2, 6, 0, Math.PI * 2);
        ctx.fill();
        if (variant === 'crow') {
          ctx.fillStyle = '#d0a020';
          ctx.beginPath();
          ctx.moveTo(14, -3);
          ctx.lineTo(22, 0);
          ctx.lineTo(14, 1);
          ctx.fill();
        }
      }
      ctx.fillStyle = look.eye;
      ctx.fillRect(variant === 'jelly' ? 4 : 10, variant === 'jelly' ? -6 : -4, 3, 3);
      ctx.restore();
    },
  });
}
