import { GROUND_Y } from '../constants.js';
import { drawSprite, pickFrame } from '../assets/sprite.js';
import { createProjectile } from '../projectiles.js';
import { spawnBurst } from '../particles.js';
import { createBossBase, drawEnragedAura, getFormLook, hurtPlayerOnTouch } from './base.js';

/** Burrowing worm that erupts beneath the player (telegraphed by churning earth), then spits fire. */
export function createCrocodileWorm({ arenaX }) {
  return createBossBase({
    name: 'Crocodile Worm',
    hp: 54,
    x: arenaX + 700,
    y: GROUND_Y,
    w: 90,
    h: 180,
    state: 'burrowed',
    stateTimer: 2,
    rise: 0,
    facing: -1,
    fireTimer: 0,
    entering: false,
    invulnerable() {
      return this.rise < 0.6;
    },
    getTargets() {
      return this.dead || this.rise < 0.6 || this.reviving > 0 ? [] : [this];
    },
    update(world, dt) {
      const player = world.player;
      const rage = 1 - this.hp / this.maxHp;
      this.stateTimer -= dt;
      if (this.state === 'burrowed') {
        this.rise = Math.max(0, this.rise - dt * 3);
        this.x += (player.x - this.x) * Math.min(1, dt * 1.2);
        if (Math.random() < 0.4) spawnBurst(world, { x: this.x + (Math.random() - 0.5) * 60, y: GROUND_Y, color: '#6a3a1a', count: 1, speed: 120 });
        if (this.stateTimer <= 0) {
          this.state = 'erupt';
          this.stateTimer = 0.9;
          world.audio.play('roar');
        }
      } else if (this.state === 'erupt') {
        if (Math.random() < 0.7) spawnBurst(world, { x: this.x + (Math.random() - 0.5) * 80, y: GROUND_Y, color: '#ff7020', count: 2, speed: 200 });
        if (this.stateTimer <= 0) {
          this.state = 'exposed';
          this.stateTimer = 3.4 - rage;
          this.fireTimer = 0.8;
          this.facing = player.x < this.x ? -1 : 1;
          spawnBurst(world, { x: this.x, y: GROUND_Y, color: '#a05a2a', count: 30, speed: 400 });
          world.shake = 10;
        }
      } else if (this.state === 'exposed') {
        this.rise = Math.min(1, this.rise + dt * 5);
        this.facing = player.x < this.x ? -1 : 1;
        this.fireTimer -= dt;
        if (this.fireTimer <= 0) {
          this.fireTimer = 1.2 - rage * 0.4;
          // Enraged: a three-way fire spray.
          const spray = this.phase >= 2 ? [-180, 120, 380] : [120];
          spray.forEach((vy) => world.projectiles.push(createProjectile({ kind: 'enemyFireball', owner: 'enemy', x: this.x + this.facing * 40, y: this.y - 160, vx: this.facing * 300, vy, gravity: 260, r: 13, damage: 1, bounces: 1 })));
          world.audio.play('fire');
        }
        if (this.stateTimer <= 0) {
          this.state = 'burrowed';
          this.stateTimer = (this.phase >= 2 ? 1.5 : 2.4) - rage * 0.8;
        }
      }
      if (this.rise > 0.3) hurtPlayerOnTouch(world, { box: { x: this.x - 45, y: this.y - 180 * this.rise, w: 90, h: 180 * this.rise }, fromX: this.x });
    },
    draw(ctx) {
      if (this.state === 'erupt' || this.state === 'burrowed') {
        ctx.fillStyle = this.state === 'erupt' ? `rgba(255,${80 + Math.random() * 60},20,0.7)` : 'rgba(60,30,10,0.6)';
        ctx.beginPath();
        ctx.ellipse(this.x, GROUND_Y + 2, this.state === 'erupt' ? 70 : 40, 10, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      if (this.rise <= 0.02) return;
      drawEnragedAura(ctx, { ...this, y: this.y, h: 180 * this.rise });
      const frame = this.rise < 1 ? Math.min(9, Math.floor(this.rise * 10)) : pickFrame({ frames: [10, 11, 12, 13, 14, 15, 14, 13, 12, 11], fps: 10, time: this.t });
      drawSprite(ctx, { sheet: 'worm', frame, x: this.x, y: this.y, facing: this.facing, flash: this.hitFlash > 0.06, ...getFormLook(this, { scale: 6, tint: 'hue-rotate(80deg) saturate(1.2)' }) });
    },
  });
}
