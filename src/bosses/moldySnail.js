import { GROUND_Y } from '../constants.js';
import { drawSprite, pickFrame } from '../assets/sprite.js';
import { createProjectile } from '../projectiles.js';
import { createBossBase, drawEnragedAura, drawWarning, getFormLook, hurtPlayerOnTouch } from './base.js';

/** Moldy Snail: spits slime, hides in its shell (invulnerable, crackling with electricity), then charges. */
export function createMoldySnail({ arenaX }) {
  const homeX = arenaX + 760;
  return createBossBase({
    name: 'Moldy Snail',
    hp: 50,
    x: arenaX + 1100,
    y: GROUND_Y,
    w: 150,
    h: 140,
    state: 'crawl',
    stateTimer: 3,
    spitTimer: 1.2,
    spitting: 0,
    invulnerable() {
      return this.state === 'hide';
    },
    update(world, dt) {
      if (this.entering) {
        this.x -= 120 * dt;
        if (this.x <= homeX) this.entering = false;
        return;
      }
      const rage = 1 - this.hp / this.maxHp;
      this.stateTimer -= dt;
      this.spitting = Math.max(0, this.spitting - dt);
      if (this.state === 'crawl') {
        this.x = homeX + Math.sin(this.t * 0.6) * 100;
        this.spitTimer -= dt;
        if (this.spitTimer <= 0) {
          this.spitTimer = 1.8 - rage * 0.6;
          this.spitting = 0.4;
          const player = world.player;
          // Enraged: a three-way spread instead of a single glob.
          const spread = this.phase >= 2 ? [-120, 0, 120] : [0];
          spread.forEach((offset) => world.projectiles.push(createProjectile({ kind: 'slime', owner: 'enemy', x: this.x - 70, y: this.y - 90, vx: (player.x + offset - this.x + 70) / 1, vy: -420, gravity: 840, r: 12, damage: 1, destructible: true })));
        }
        if (this.stateTimer <= 0) {
          this.state = 'hide';
          this.stateTimer = 1.4;
        }
      } else if (this.state === 'hide') {
        if (this.stateTimer <= 0) {
          this.state = 'charge';
          this.stateTimer = 2.4;
          this.chargeFrom = this.x;
          world.audio.play('roar');
        }
      } else if (this.state === 'charge') {
        const progress = 1 - this.stateTimer / 2.4;
        this.x = this.chargeFrom - Math.sin(progress * Math.PI) * (480 + rage * 100);
        if (this.stateTimer <= 0) {
          // Enraged: after the first charge it immediately charges again.
          this.charges = (this.charges ?? 0) + 1;
          if (this.phase >= 2 && this.charges % 2 === 1) {
            this.state = 'hide';
            this.stateTimer = 0.6;
          } else {
            this.state = 'crawl';
            this.stateTimer = this.phase >= 2 ? 2.5 : 3.5;
          }
        }
      }
      hurtPlayerOnTouch(world, { box: { x: this.x - 75, y: this.y - 130, w: 150, h: 130 }, fromX: this.x });
    },
    draw(ctx) {
      drawEnragedAura(ctx, this);
      const hiding = this.state === 'hide';
      const frames = hiding ? [8, 9] : this.spitting > 0 ? [14, 15, 16, 17, 18] : [0, 1, 2, 3];
      drawSprite(ctx, { sheet: 'spitsnail', frame: pickFrame({ frames, fps: hiding ? 16 : 6, time: this.t }), x: this.x, y: this.y, facing: -1, flash: this.hitFlash > 0.06, ...getFormLook(this, { scale: 5 }) });
      if (hiding) drawWarning(ctx, { x: this.x, y: this.y - 170, t: this.t });
    },
  });
}
