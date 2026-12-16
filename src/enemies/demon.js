import { GRAVITY, GROUND_Y } from '../constants.js';
import { buildPose, drawFigure } from '../rig.js';
import { applyFlash, createEnemyBase } from './base.js';

export function createDemon({ x }) {
  return createEnemyBase({
    type: 'demon',
    x,
    hp: 4,
    score: 250,
    bloodColor: '#300',
    jumpTimer: 1 + Math.random() * 2,
    update(world, dt) {
      const player = world.player;
      if (this.y >= GROUND_Y) {
        this.y = GROUND_Y;
        this.vy = 0;
        this.facing = player.x < this.x ? -1 : 1;
        if (Math.abs(this.vx) > 120) this.vx *= 0.88;
        else this.vx = this.facing * 110;
        this.jumpTimer -= dt;
        if (this.jumpTimer <= 0) {
          this.jumpTimer = 1.5 + Math.random() * 2;
          this.vy = -650;
          this.vx = this.facing * 220;
        }
      } else {
        this.vy += GRAVITY * dt;
      }
      this.y = Math.min(GROUND_Y, this.y + this.vy * dt);
    },
    draw(ctx) {
      ctx.save();
      applyFlash(ctx, this);
      drawFigure(ctx, {
        x: this.x,
        y: this.y,
        facing: this.facing,
        pose: buildPose({ name: this.y < GROUND_Y ? 'jump' : 'walk', t: this.animTime * 0.8 }),
        skin: '#8a1a1a',
        skinDark: '#5a0a0a',
        limbWidth: 10,
        shoulderWidth: 32,
        paintBehind: (c, { shoulder }) => {
          c.fillStyle = '#3a0505';
          const flap = Math.sin(this.animTime * 10) * 10;
          c.beginPath();
          c.moveTo(shoulder.x - 4, shoulder.y + 4);
          c.lineTo(shoulder.x - 40, shoulder.y - 30 - flap);
          c.lineTo(shoulder.x - 30, shoulder.y + 10);
          c.lineTo(shoulder.x - 36, shoulder.y + 30 - flap * 0.5);
          c.closePath();
          c.fill();
        },
        paintHead: (c) => {
          c.fillStyle = '#8a1a1a';
          c.beginPath();
          c.ellipse(2, 0, 11, 12, 0, 0, Math.PI * 2);
          c.fill();
          c.fillStyle = '#e8d8b0';
          c.beginPath();
          c.moveTo(-6, -8);
          c.quadraticCurveTo(-12, -22, -2, -26);
          c.lineTo(-2, -10);
          c.fill();
          c.beginPath();
          c.moveTo(6, -8);
          c.quadraticCurveTo(10, -22, 18, -22);
          c.lineTo(10, -8);
          c.fill();
          c.fillStyle = '#ffde40';
          c.fillRect(5, -3, 5, 3);
        },
      });
      ctx.restore();
    },
  });
}
