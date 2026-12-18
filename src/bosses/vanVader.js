import { GRAVITY, GROUND_Y } from '../constants.js';
import { drawSprite, pickFrame } from '../assets/sprite.js';
import { createProjectile } from '../projectiles.js';
import { spawnEffect } from '../particles.js';
import { createBossBase, drawEnragedAura, drawWarning, getFormLook, hurtPlayerOnTouch } from './base.js';

/** Neff transformed into a winged demon: swoops, slams down and hurls dark orbs. */
export function createVanVader({ arenaX }) {
  const left = arenaX + 140;
  const right = arenaX + 820;
  return createBossBase({
    name: 'Van Vader',
    hp: 70,
    x: arenaX + 780,
    y: GROUND_Y,
    vy: 0,
    w: 110,
    h: 180,
    facing: -1,
    state: 'transform',
    stateTimer: 2.5,
    entering: true,
    update(world, dt) {
      const player = world.player;
      const rage = 1 - this.hp / this.maxHp;
      this.stateTimer -= dt;
      if (this.entering) {
        if (this.stateTimer <= 0) {
          this.entering = false;
          this.state = 'idle';
          this.stateTimer = 1.2;
          spawnEffect(world, { sheet: 'explosionBig', frames: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], fps: 16, x: this.x, y: GROUND_Y, scale: 2.4, additive: true });
          world.audio.play('roar');
          world.shake = 12;
        }
        return;
      }
      if (this.state === 'idle') {
        this.facing = player.x < this.x ? -1 : 1;
        if (this.stateTimer <= 0) {
          const roll = Math.random();
          if (roll < 0.35) {
            this.state = 'chargeWarn';
            this.stateTimer = 0.7;
          } else if (roll < 0.65) {
            this.state = 'leap';
            this.vy = -880;
            this.leapVx = (player.x - this.x) / 1.05;
            // Enraged: chains three leaps in a row.
            this.leapsLeft = this.phase >= 2 ? 2 : 0;
          } else {
            this.state = 'cast';
            this.stateTimer = 1.1;
            const count = 3 + Math.round(rage * 2) + (this.phase >= 2 ? 3 : 0);
            for (let i = 0; i < count; i++) {
              world.timers.push({
                delay: 0.3 + i * 0.22,
                run: () => {
                  const angle = Math.atan2(player.y - 70 - (this.y - 120), player.x - this.x);
                  // Roll once per orb so overlapping fireballs cannot retry the block every frame.
                  world.projectiles.push(createProjectile({
                    kind: 'darkOrb', owner: 'enemy', x: this.x + this.facing * 60, y: this.y - 120,
                    vx: Math.cos(angle) * 280, vy: Math.sin(angle) * 280, r: 12, damage: 1,
                    destructible: Math.random() < 0.5,
                  }));
                  world.audio.play('zap');
                },
              });
            }
          }
        }
      } else if (this.state === 'chargeWarn') {
        if (this.stateTimer <= 0) {
          this.state = 'charge';
          this.stateTimer = 1.6;
          world.audio.play('roar');
        }
      } else if (this.state === 'charge') {
        this.x += this.facing * (420 + rage * 160) * dt;
        if (this.x < left || this.x > right || this.stateTimer <= 0) {
          this.x = Math.max(left, Math.min(right, this.x));
          this.state = 'idle';
          this.stateTimer = 1.4 - rage * 0.5;
          world.shake = 8;
        }
      } else if (this.state === 'leap') {
        this.vy += GRAVITY * dt;
        this.y += this.vy * dt;
        this.x = Math.max(left, Math.min(right, this.x + this.leapVx * dt));
        if (this.y >= GROUND_Y) {
          this.y = GROUND_Y;
          if (this.leapsLeft > 0) {
            this.leapsLeft--;
            this.vy = -760;
            this.leapVx = (player.x - this.x) / 0.9;
          } else {
            this.state = 'idle';
          }
          this.stateTimer = 1.2 - rage * 0.4;
          world.shake = 14;
          world.audio.play('explode');
          spawnEffect(world, { sheet: 'explosion', frames: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], fps: 20, x: this.x, y: GROUND_Y, scale: 1.6, additive: true });
          [-1, 1].forEach((direction) => world.projectiles.push(createProjectile({ kind: 'darkOrb', owner: 'enemy', x: this.x + direction * 50, y: GROUND_Y - 14, vx: direction * 300, vy: 0, r: 12, damage: 1 })));
        }
      } else if (this.state === 'cast' && this.stateTimer <= 0) {
        this.state = 'idle';
        this.stateTimer = 1.4 - rage * 0.5;
      }
      hurtPlayerOnTouch(world, { box: { x: this.x - 55, y: this.y - 180, w: 110, h: 180 }, fromX: this.x });
    },
    draw(ctx) {
      if (this.entering) {
        const flicker = Math.random() < this.stateTimer / 2.5;
        if (flicker) {
          drawSprite(ctx, { sheet: 'wizard', frame: pickFrame({ frames: [0, 1, 2, 3, 4], fps: 8, time: this.t }), x: this.x, y: GROUND_Y, facing: -1, scale: 2.6 });
          return;
        }
      }
      drawEnragedAura(ctx, this);
      const attacking = this.state === 'cast' || this.state === 'charge' || this.state === 'leap';
      drawSprite(ctx, {
        sheet: attacking ? 'demonAttack' : 'demonIdle',
        frame: attacking ? pickFrame({ frames: [0, 1, 2, 3, 4, 5, 6, 7], fps: 12, time: this.t }) : pickFrame({ frames: [0, 1, 2, 3, 4, 5], fps: 8, time: this.t }),
        x: this.x,
        y: this.y,
        facing: this.facing,
        flash: this.hitFlash > 0.06,
        ...getFormLook(this, { scale: 1.6 }),
      });
      if (this.state === 'chargeWarn') drawWarning(ctx, { x: this.x, y: this.y - 220, t: this.t });
    },
  });
}
