import { GROUND_Y } from '../constants.js';
import { createProjectile } from '../projectiles.js';
import { applyBossFlash, createBossBase, hurtPlayerOnTouch } from './base.js';

/** Huge snail that hides in its shell (invulnerable) then lunges and spits slime. */
export function createMoldySnail({ arenaX }) {
  const homeX = arenaX + 760;
  return createBossBase({
    name: 'Moldy Snail',
    hp: 55,
    x: arenaX + 1100,
    y: GROUND_Y,
    w: 80,
    h: 90,
    state: 'crawl',
    stateTimer: 2.5,
    extend: 1,
    spitTimer: 1,
    invulnerable() {
      return this.extend < 0.5;
    },
    update(world, dt) {
      if (this.entering) {
        this.x -= 120 * dt;
        if (this.x <= homeX) this.entering = false;
        return;
      }
      const rage = 1 - this.hp / this.maxHp;
      this.stateTimer -= dt;
      if (this.state === 'crawl') {
        this.extend = Math.min(1, this.extend + dt * 3);
        this.x = homeX + Math.sin(this.t * 0.7) * 120 - 60;
        this.spitTimer -= dt;
        if (this.spitTimer <= 0) {
          this.spitTimer = 1.3 - rage * 0.6;
          const player = world.player;
          world.projectiles.push(createProjectile({ kind: 'slime', owner: 'enemy', x: this.x - 70, y: this.y - 110, vx: (player.x - this.x + 70) / 0.9, vy: -420, gravity: 900, r: 11, damage: 1, destructible: true }));
        }
        if (this.stateTimer <= 0) {
          this.state = 'hide';
          this.stateTimer = 1.6;
        }
      } else if (this.state === 'hide') {
        this.extend = Math.max(0, this.extend - dt * 4);
        if (this.stateTimer <= 0) {
          this.state = 'roll';
          this.stateTimer = 2.2;
          world.audio.play('roar');
        }
      } else if (this.state === 'roll') {
        const progress = 1 - this.stateTimer / 2.2;
        this.x = homeX - 60 - Math.sin(progress * Math.PI) * (520 + rage * 120);
        if (this.stateTimer <= 0) {
          this.state = 'crawl';
          this.stateTimer = 3;
        }
      }
      hurtPlayerOnTouch(world, { box: { x: this.x - 70, y: this.y - 150, w: 170, h: 150 }, fromX: this.x });
    },
    draw(ctx) {
      ctx.save();
      applyBossFlash(ctx, this);
      const shellX = this.x + 30;
      const shellY = this.y - 85;
      if (this.extend > 0.05) {
        ctx.fillStyle = '#8aa070';
        ctx.beginPath();
        ctx.moveTo(shellX + 60, this.y);
        ctx.lineTo(shellX - 40 - 70 * this.extend, this.y);
        ctx.quadraticCurveTo(shellX - 60 - 80 * this.extend, this.y - 40 - 70 * this.extend, shellX - 40 - 50 * this.extend, this.y - 110 * this.extend);
        ctx.lineTo(shellX - 20, this.y - 60);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#8aa070';
        ctx.lineWidth = 5;
        const headX = shellX - 40 - 50 * this.extend;
        const headY = this.y - 110 * this.extend;
        [-10, 8].forEach((offset, index) => {
          const stalkX = headX + offset;
          const stalkY = headY - 30 - Math.sin(this.t * 3 + index) * 6;
          ctx.beginPath();
          ctx.moveTo(headX, headY);
          ctx.lineTo(stalkX, stalkY);
          ctx.stroke();
          ctx.fillStyle = '#fff';
          ctx.beginPath();
          ctx.arc(stalkX, stalkY, 7, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#d02020';
          ctx.beginPath();
          ctx.arc(stalkX - 2, stalkY, 3, 0, Math.PI * 2);
          ctx.fill();
        });
      }
      ctx.save();
      ctx.translate(shellX, shellY);
      if (this.state === 'roll') ctx.rotate(-this.t * 10);
      const gradient = ctx.createRadialGradient(-10, -10, 10, 0, 0, 85);
      gradient.addColorStop(0, '#b89a6a');
      gradient.addColorStop(1, '#5a4024');
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(0, 0, 85, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#3a2a14';
      ctx.lineWidth = 6;
      ctx.beginPath();
      for (let angle = 0; angle < Math.PI * 6; angle += 0.1) {
        const radius = 80 - angle * 4;
        ctx.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
      }
      ctx.stroke();
      ctx.fillStyle = 'rgba(120,200,80,0.6)';
      [[-40, -50, 14], [30, -60, 10], [50, 20, 16], [-50, 30, 12]].forEach(([mx, my, mr]) => {
        ctx.beginPath();
        ctx.arc(mx, my, mr, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
      ctx.restore();
    },
  });
}
