import { GROUND_Y } from '../constants.js';
import { createProjectile } from '../projectiles.js';
import { applyBossFlash, createBossBase, hurtPlayerOnTouch } from './base.js';

/** Giant plant made of eyeballs that it fires off in waves; only the core eye takes damage. */
export function createOcteyes({ arenaX }) {
  const centerX = arenaX + 790;
  return createBossBase({
    name: 'Octeyes',
    hp: 48,
    x: centerX,
    y: GROUND_Y + 300,
    w: 90,
    h: 90,
    targetY: GROUND_Y - 170,
    shootTimer: 1.5,
    burst: 0,
    update(world, dt) {
      if (this.entering) {
        this.y -= 140 * dt;
        if (this.y <= this.targetY) {
          this.y = this.targetY;
          this.entering = false;
        }
        return;
      }
      this.y = this.targetY + Math.sin(this.t * 1.3) * 60;
      this.shootTimer -= dt;
      const rage = 1 - this.hp / this.maxHp;
      if (this.shootTimer <= 0) {
        this.shootTimer = 2 - rage;
        const count = 5 + Math.round(rage * 4);
        for (let i = 0; i < count; i++) {
          const angle = Math.PI * 0.55 + (i / (count - 1)) * Math.PI * 0.9 + (Math.random() - 0.5) * 0.2;
          world.projectiles.push(createProjectile({ kind: 'eyeball', owner: 'enemy', x: this.x, y: this.y - 45, vx: Math.cos(angle) * 230, vy: -Math.sin(angle) * 230 + 40, r: 10, damage: 1, destructible: true, life: 4 }));
        }
        world.audio.play('zap');
      }
      hurtPlayerOnTouch(world, { box: { x: this.x - 50, y: this.y - 100, w: 100, h: 110 }, fromX: this.x });
    },
    draw(ctx) {
      ctx.save();
      applyBossFlash(ctx, this);
      ctx.strokeStyle = '#3a7a2a';
      ctx.lineWidth = 18;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(this.x + 30, GROUND_Y + 10);
      ctx.bezierCurveTo(this.x + 80, this.y + 120, this.x - 40, this.y + 60, this.x, this.y - 10);
      ctx.stroke();
      for (let leaf = 0; leaf < 8; leaf++) {
        const angle = (leaf / 8) * Math.PI * 2 + this.t * 0.6;
        const radius = 72 + Math.sin(this.t * 3 + leaf) * 6;
        ctx.fillStyle = leaf % 2 ? '#2a6a2a' : '#3a8a3a';
        ctx.beginPath();
        ctx.ellipse(this.x + Math.cos(angle) * radius * 0.6, this.y - 45 + Math.sin(angle) * radius * 0.6, 34, 14, angle, 0, Math.PI * 2);
        ctx.fill();
      }
      for (let i = 0; i < 8; i++) {
        const angle = (i / 8) * Math.PI * 2 - this.t * 0.4;
        const eyeX = this.x + Math.cos(angle) * 58;
        const eyeY = this.y - 45 + Math.sin(angle) * 58;
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(eyeX, eyeY, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#c01818';
        ctx.beginPath();
        ctx.arc(eyeX - 3, eyeY + 2, 6, 0, Math.PI * 2);
        ctx.fill();
      }
      const blink = Math.sin(this.t * 0.9) > 0.97 ? 0.1 : 1;
      ctx.fillStyle = '#f0e8d0';
      ctx.beginPath();
      ctx.ellipse(this.x, this.y - 45, 40, 40 * blink, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#8a1010';
      ctx.beginPath();
      ctx.ellipse(this.x - 10, this.y - 42, 20, 20 * blink, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#000';
      ctx.beginPath();
      ctx.ellipse(this.x - 14, this.y - 42, 6, 14 * blink, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    },
  });
}
