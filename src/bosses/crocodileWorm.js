import { GROUND_Y } from '../constants.js';
import { createProjectile } from '../projectiles.js';
import { spawnBurst } from '../particles.js';
import { applyBossFlash, createBossBase, hurtPlayerOnTouch } from './base.js';

/** Burrowing worm that erupts beneath the player, then breathes fire while exposed. */
export function createCrocodileWorm({ arenaX }) {
  return createBossBase({
    name: 'Crocodile Worm',
    hp: 60,
    x: arenaX + 700,
    y: GROUND_Y,
    w: 70,
    h: 150,
    state: 'burrowed',
    stateTimer: 1.5,
    rise: 0,
    facing: -1,
    fireTimer: 0,
    entering: false,
    invulnerable() {
      return this.rise < 0.6;
    },
    getTargets() {
      return this.dead || this.rise < 0.6 ? [] : [this];
    },
    update(world, dt) {
      const player = world.player;
      const rage = 1 - this.hp / this.maxHp;
      this.stateTimer -= dt;
      if (this.state === 'burrowed') {
        this.rise = Math.max(0, this.rise - dt * 3);
        this.x += (player.x - this.x) * Math.min(1, dt * 1.5);
        if (Math.random() < 0.4) spawnBurst(world, { x: this.x + (Math.random() - 0.5) * 60, y: GROUND_Y, color: '#6a3a1a', count: 1, speed: 120 });
        if (this.stateTimer <= 0) {
          this.state = 'erupt';
          this.stateTimer = 0.5;
          world.audio.play('roar');
        }
      } else if (this.state === 'erupt') {
        if (this.stateTimer <= 0) {
          this.state = 'exposed';
          this.stateTimer = 3 - rage;
          this.fireTimer = 0.6;
          this.facing = player.x < this.x ? -1 : 1;
          spawnBurst(world, { x: this.x, y: GROUND_Y, color: '#a05a2a', count: 30, speed: 400 });
          world.shake = 10;
        }
      } else if (this.state === 'exposed') {
        this.rise = Math.min(1, this.rise + dt * 5);
        this.facing = player.x < this.x ? -1 : 1;
        this.fireTimer -= dt;
        if (this.fireTimer <= 0) {
          this.fireTimer = 0.9 - rage * 0.4;
          world.projectiles.push(createProjectile({ kind: 'fireball', owner: 'enemy', x: this.x + this.facing * 50, y: this.y - 150, vx: this.facing * 340, vy: 140, gravity: 120, r: 13, damage: 1, bounces: 1, color: '#ff5010' }));
          world.audio.play('fire');
        }
        if (this.stateTimer <= 0) {
          this.state = 'burrowed';
          this.stateTimer = 2 - rage * 0.8;
        }
      }
      if (this.rise > 0.3) hurtPlayerOnTouch(world, { box: { x: this.x - 40, y: this.y - 170 * this.rise, w: 80, h: 170 * this.rise }, fromX: this.x });
    },
    draw(ctx) {
      if (this.state === 'erupt') {
        ctx.fillStyle = `rgba(255,${80 + Math.random() * 60},20,0.6)`;
        ctx.beginPath();
        ctx.ellipse(this.x, GROUND_Y + 2, 60, 10, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      if (this.rise <= 0.02) return;
      ctx.save();
      applyBossFlash(ctx, this);
      ctx.beginPath();
      ctx.rect(this.x - 200, 0, 400, GROUND_Y + 2);
      ctx.clip();
      const height = 180 * this.rise;
      for (let segment = 0; segment < 7; segment++) {
        const segmentY = this.y - (segment / 7) * height;
        const sway = Math.sin(this.t * 3 - segment * 0.5) * 6 * segment;
        ctx.fillStyle = segment % 2 ? '#6a4a1a' : '#8a6a2a';
        ctx.beginPath();
        ctx.ellipse(this.x + sway, segmentY, 40 - segment * 1.5, 18, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      const headY = this.y - height;
      const headX = this.x + Math.sin(this.t * 3 - 3.5) * 40;
      ctx.translate(headX, headY);
      ctx.scale(this.facing, 1);
      ctx.fillStyle = '#4a6a2a';
      ctx.beginPath();
      ctx.moveTo(-26, 10);
      ctx.lineTo(-20, -24);
      ctx.lineTo(70, -14);
      ctx.lineTo(74, -2);
      ctx.lineTo(10, 4);
      ctx.fill();
      const jaw = this.state === 'exposed' ? 10 + Math.sin(this.t * 10) * 6 : 2;
      ctx.beginPath();
      ctx.moveTo(-26, 10);
      ctx.lineTo(70, jaw);
      ctx.lineTo(64, jaw + 10);
      ctx.lineTo(-20, 22);
      ctx.fill();
      ctx.fillStyle = '#fff';
      for (let tooth = 0; tooth < 6; tooth++) {
        ctx.beginPath();
        ctx.moveTo(10 + tooth * 10, -2);
        ctx.lineTo(14 + tooth * 10, 6);
        ctx.lineTo(18 + tooth * 10, -2);
        ctx.fill();
      }
      ctx.fillStyle = '#ffde00';
      ctx.beginPath();
      ctx.arc(0, -16, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#000';
      ctx.fillRect(-1, -21, 3, 10);
      ctx.restore();
    },
  });
}
