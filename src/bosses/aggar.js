import { GROUND_Y } from '../constants.js';
import { drawSprite, pickFrame } from '../assets/sprite.js';
import { createProjectile } from '../projectiles.js';
import { createBossBase, drawEnragedAura, drawWarning, getFormLook, hurtPlayerOnTouch } from './base.js';

/** Aggar, a headless stone colossus who tears skulls from his shoulders and hurls them. */
export function createAggar({ arenaX }) {
  const homeX = arenaX + 770;
  return createBossBase({
    name: 'Aggar',
    hp: 40,
    x: arenaX + 1050,
    y: GROUND_Y,
    w: 90,
    h: 210,
    throwTimer: 1.6,
    windup: 0,
    update(world, dt) {
      if (this.entering) {
        this.x -= 110 * dt;
        if (this.x <= homeX) this.entering = false;
        return;
      }
      const rage = 1 - this.hp / this.maxHp;
      this.throwTimer -= dt;
      if (this.windup > 0) {
        this.windup -= dt;
        if (this.windup <= 0) {
          const high = Math.random() < 0.5;
          world.projectiles.push(createProjectile({ kind: 'head', owner: 'enemy', x: this.x - 40, y: this.y - 200, vx: -(220 + rage * 100), vy: high ? -140 : 40, gravity: high ? 260 : 140, bounces: 2, r: 16, damage: 1, destructible: true, life: 5 }));
          const player = world.player;
          if (rage > 0.5 || this.phase >= 2) {
            world.projectiles.push(createProjectile({ kind: 'head', owner: 'enemy', x: this.x - 40, y: this.y - 200, vx: (player.x - this.x) / 1.2, vy: -540, gravity: 900, r: 16, damage: 1, destructible: true }));
          }
          if (this.phase >= 2) {
            // Enraged: a third skull lobbed beyond the player cuts off retreat, and every other volley shakes the ground.
            world.projectiles.push(createProjectile({ kind: 'head', owner: 'enemy', x: this.x - 40, y: this.y - 200, vx: (player.x - 160 - this.x) / 1.3, vy: -620, gravity: 900, r: 16, damage: 1, destructible: true }));
            this.volleys = (this.volleys ?? 0) + 1;
            if (this.volleys % 2 === 0) {
              world.projectiles.push(createProjectile({ kind: 'darkOrb', owner: 'enemy', x: this.x - 60, y: GROUND_Y - 14, vx: -320, vy: 0, r: 14, damage: 1 }));
              world.shake = Math.max(world.shake, 8);
            }
          }
        }
      } else if (this.throwTimer <= 0) {
        this.throwTimer = (this.phase >= 2 ? 1.5 : 2.2) - rage * 0.8;
        this.windup = 0.5;
      }
      this.x = homeX + Math.sin(this.t * 0.6) * 40;
      hurtPlayerOnTouch(world, { box: { x: this.x - 50, y: this.y - 200, w: 100, h: 200 }, fromX: this.x });
    },
    draw(ctx) {
      drawEnragedAura(ctx, this);
      const winding = this.windup > 0;
      drawSprite(ctx, {
        sheet: 'golem',
        frame: winding ? (this.windup > 0.25 ? 13 : 14) : pickFrame({ frames: [6, 7, 8, 9, 10, 11], fps: 6, time: this.t }),
        x: this.x,
        y: this.y,
        facing: -1,
        flash: this.hitFlash > 0.06,
        ...getFormLook(this, { scale: 3.2, tint: 'sepia(0.6) hue-rotate(-20deg) saturate(1.4)' }),
      });
      if (winding) drawWarning(ctx, { x: this.x, y: this.y - 240, t: this.t });
    },
  });
}
