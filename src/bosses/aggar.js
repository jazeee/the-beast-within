import { GROUND_Y } from '../constants.js';
import { createProjectile } from '../projectiles.js';
import { buildPose, drawFigure } from '../rig.js';
import { applyBossFlash, createBossBase, hurtPlayerOnTouch } from './base.js';

/** Headless giant who tears new heads from his neck stump and hurls them. */
export function createAggar({ arenaX }) {
  return createBossBase({
    name: 'Aggar',
    hp: 42,
    x: arenaX + 1050,
    y: GROUND_Y,
    w: 70,
    h: 230,
    throwTimer: 1.2,
    throwing: 0,
    update(world, dt) {
      if (this.entering) {
        this.x -= 120 * dt;
        if (this.x <= arenaX + 780) this.entering = false;
        return;
      }
      this.throwTimer -= dt;
      this.throwing = Math.max(0, this.throwing - dt);
      const rage = 1 - this.hp / this.maxHp;
      if (this.throwTimer <= 0) {
        this.throwTimer = 1.6 - rage * 0.7;
        this.throwing = 0.35;
        const player = world.player;
        const high = Math.random() < 0.5;
        world.projectiles.push(
          createProjectile({
            kind: 'head',
            owner: 'enemy',
            x: this.x - 20,
            y: this.y - 220,
            vx: -(260 + rage * 140) - Math.random() * 60,
            vy: high ? -120 : 60,
            gravity: high ? 250 : 120,
            bounces: 2,
            r: 15,
            damage: 1,
            destructible: true,
            life: 5,
          }),
        );
        if (Math.random() < rage) world.timers.push({ delay: 0.25, run: () => world.projectiles.push(createProjectile({ kind: 'head', owner: 'enemy', x: this.x - 20, y: this.y - 220, vx: (player.x - this.x) / 1.1, vy: -520, gravity: 900, r: 15, damage: 1, destructible: true })) });
      }
      this.x = arenaX + 780 + Math.sin(this.t * 0.8) * 30;
      hurtPlayerOnTouch(world, { box: { x: this.x - 40, y: this.y - 230, w: 80, h: 230 }, fromX: this.x });
    },
    draw(ctx) {
      ctx.save();
      applyBossFlash(ctx, this);
      const pose = buildPose({ name: 'walk', t: this.t * 0.4 });
      Object.assign(pose, this.throwing > 0 ? { frontUpper: -0.6 - this.throwing * 4, frontFore: -0.2 - this.throwing * 4 } : {});
      drawFigure(ctx, {
        x: this.x,
        y: this.y,
        facing: -1,
        pose,
        scale: 2.3,
        skin: '#8a7a5a',
        skinDark: '#5a4a34',
        limbWidth: 12,
        shoulderWidth: 40,
        hipWidth: 26,
        paintTorso: (c, { shoulder }) => {
          c.fillStyle = '#4a3010';
          c.fillRect(shoulder.x - 18, shoulder.y + 6, 36, 6);
          c.fillStyle = '#ff2a2a';
          c.beginPath();
          c.arc(shoulder.x + 2, shoulder.y + 20, 3, 0, Math.PI * 2);
          c.arc(shoulder.x + 12, shoulder.y + 20, 3, 0, Math.PI * 2);
          c.fill();
          c.fillStyle = '#2a1408';
          c.fillRect(shoulder.x, shoulder.y + 30, 14, 4);
        },
        paintHead: (c) => {
          c.fillStyle = '#6a1a1a';
          c.beginPath();
          c.ellipse(-4, 12, 9, 4, 0, 0, Math.PI * 2);
          c.fill();
          if (this.throwing <= 0) {
            c.fillStyle = '#9b8a6a';
            c.beginPath();
            c.arc(-4, 2, 9, 0, Math.PI * 2);
            c.fill();
          }
        },
        paintHips: (c, { hip }) => {
          c.fillStyle = '#3a2a10';
          c.fillRect(hip.x - 14, hip.y - 8, 28, 22);
        },
      });
      ctx.restore();
    },
  });
}
