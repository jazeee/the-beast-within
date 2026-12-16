import { buildPose, drawFigure } from '../rig.js';
import { GROUND_Y } from '../constants.js';
import { applyFlash, createEnemyBase } from './base.js';

const looks = {
  zombie: { skin: '#7c9a6a', skinDark: '#56704a', cloth: '#4a3a2a', speed: 55, hp: 3 },
  ghoul: { skin: '#9a8ab0', skinDark: '#6a5a80', cloth: '#2a1a3a', speed: 75, hp: 4 },
};

export function createZombie({ x, variant = 'zombie' }) {
  const look = looks[variant];
  return createEnemyBase({
    type: 'zombie',
    x,
    y: GROUND_Y,
    hp: look.hp,
    score: 100,
    rise: 0,
    bloodColor: '#4a6a2a',
    update(world, dt) {
      this.rise = Math.min(1, this.rise + dt * 1.2);
      if (this.rise < 1) return;
      this.facing = world.player.x < this.x ? -1 : 1;
      if (Math.abs(this.vx) > look.speed + 5) this.vx *= 0.88;
      else this.vx = this.facing * look.speed;
    },
    draw(ctx) {
      ctx.save();
      applyFlash(ctx, this);
      if (this.rise < 1) {
        ctx.beginPath();
        ctx.rect(this.x - 80, 0, 160, GROUND_Y);
        ctx.clip();
      }
      const pose = buildPose({ name: 'walk', t: this.animTime * 0.45 });
      Object.assign(pose, { frontUpper: 1.5 + Math.sin(this.animTime * 3) * 0.1, frontFore: 1.6, backUpper: 1.3, backFore: 1.5, lean: 0.2 });
      drawFigure(ctx, {
        x: this.x,
        y: this.y + (1 - this.rise) * 110,
        facing: this.facing,
        pose,
        skin: look.skin,
        skinDark: look.skinDark,
        paintHead: (c) => {
          c.fillStyle = look.skin;
          c.beginPath();
          c.ellipse(2, 0, 10, 12, 0, 0, Math.PI * 2);
          c.fill();
          c.fillStyle = '#ff3a3a';
          c.fillRect(5, -3, 3, 3);
          c.fillStyle = '#222';
          c.fillRect(3, 5, 7, 2);
        },
        paintHips: (c, { hip }) => {
          c.fillStyle = look.cloth;
          c.fillRect(hip.x - 10, hip.y - 6, 20, 16);
        },
      });
      ctx.restore();
    },
  });
}
