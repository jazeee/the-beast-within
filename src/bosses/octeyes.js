import { GROUND_Y } from '../constants.js';
import { drawSprite, pickFrame } from '../assets/sprite.js';
import { createProjectile } from '../projectiles.js';
import { createBossBase, drawEnragedAura, getFormLook, hurtPlayerOnTouch } from './base.js';

/** Octeyes, a writhing mass of tentacles that fires fans of eyeballs. */
export function createOcteyes({ arenaX }) {
  const centerX = arenaX + 780;
  return createBossBase({
    name: 'Octeyes',
    hp: 44,
    x: centerX,
    facing: -1,
    y: GROUND_Y + 300,
    w: 110,
    h: 220,
    targetY: GROUND_Y - 40,
    shootTimer: 2,
    charging: 0,
    update(world, dt) {
      this.facing = Math.sign(world.player.x - this.x) || this.facing;
      if (this.entering) {
        this.y -= 140 * dt;
        if (this.y <= this.targetY) {
          this.y = this.targetY;
          this.entering = false;
        }
        return;
      }
      this.y = this.targetY + Math.sin(this.t * 1.1) * 50;
      this.x = centerX + Math.sin(this.t * 0.5) * (this.phase >= 2 ? 180 : 60);
      const rage = 1 - this.hp / this.maxHp;
      this.shootTimer -= dt;
      if (this.charging > 0) {
        this.charging -= dt;
        if (this.charging <= 0) {
          const count = 4 + Math.round(rage * 3);
          const fan = (speed, offset) => {
            for (let i = 0; i < count; i++) {
              const angle = Math.PI * 0.6 + ((i + offset) / (count - 1)) * Math.PI * 0.8;
              world.projectiles.push(createProjectile({ kind: 'eyeball', owner: 'enemy', x: this.x, y: this.y - 130, vx: -this.facing * Math.cos(angle) * speed, vy: -Math.sin(angle) * speed + 50, r: 10, damage: 1, destructible: true, life: 4 }));
            }
          };
          fan(210, 0);
          if (this.phase >= 2) {
            // Enraged: a second, offset fan fills the gaps, and an aimed eye seeks the player.
            world.timers.push({ delay: 0.35, run: () => fan(250, 0.5) });
            const player = world.player;
            const angle = Math.atan2(player.y - 60 - (this.y - 130), player.x - this.x);
            world.projectiles.push(createProjectile({ kind: 'eyeball', owner: 'enemy', x: this.x, y: this.y - 130, vx: Math.cos(angle) * 300, vy: Math.sin(angle) * 300, r: 12, damage: 1, destructible: true, life: 4 }));
          }
          world.audio.play('zap');
        }
      } else if (this.shootTimer <= 0) {
        this.shootTimer = 2.6 - rage;
        this.charging = 0.6;
      }
      hurtPlayerOnTouch(world, { box: { x: this.x - 55, y: this.y - 220, w: 110, h: 220 }, fromX: this.x });
    },
    draw(ctx) {
      drawEnragedAura(ctx, this);
      const charging = this.charging > 0;
      drawSprite(ctx, {
        sheet: 'andromalius',
        frame: charging ? pickFrame({ frames: [20, 21, 22, 23], fps: 12, time: this.t }) : pickFrame({ frames: [0, 1, 2, 3, 4, 5, 6, 7], fps: 8, time: this.t }),
        x: this.x,
        y: this.y,
        facing: this.facing,
        flash: this.hitFlash > 0.06,
        ...getFormLook(this, { scale: 2.6, tint: charging ? 'hue-rotate(160deg) brightness(1.3)' : undefined }),
      });
    },
  });
}
