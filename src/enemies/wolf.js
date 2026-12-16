import { GRAVITY, GROUND_Y } from '../constants.js';
import { applyFlash, createEnemyBase } from './base.js';

const looks = {
  wolf: { fur: '#5a5a6a', dark: '#3a3a48', eye: '#ffde40', speed: 230 },
  hellhound: { fur: '#5a1a10', dark: '#2a0a06', eye: '#ffa020', speed: 270 },
  white: { fur: '#eeeef4', dark: '#b8b8cc', eye: '#ff2020', speed: 190 },
};

export function drawQuadruped(ctx, { x, y, facing, t, fur, dark, eye, heads = 1, scale = 1, airborne = false }) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing * scale, scale);
  const gait = Math.sin(t * 16);
  ctx.strokeStyle = dark;
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  const legs = [
    [16, gait],
    [-20, -gait],
    [22, -gait],
    [-14, gait],
  ];
  legs.forEach(([legX, swing], index) => {
    if (index === 2) ctx.strokeStyle = fur;
    const reach = airborne ? (legX > 0 ? 0.9 : -0.9) : swing * 0.6;
    ctx.beginPath();
    ctx.moveTo(legX, -30);
    ctx.lineTo(legX + Math.sin(reach) * 16, -15);
    ctx.lineTo(legX + Math.sin(reach) * 24, 0);
    ctx.stroke();
  });
  ctx.strokeStyle = fur;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-28, -36);
  ctx.quadraticCurveTo(-46, -44 + gait * 4, -50, -56);
  ctx.stroke();
  ctx.fillStyle = fur;
  ctx.beginPath();
  ctx.ellipse(0, -36, 32, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  for (let head = 0; head < heads; head++) {
    const headX = 30 - head * 8;
    const headY = -46 - head * 12;
    ctx.fillStyle = head === 0 ? fur : dark;
    ctx.beginPath();
    ctx.ellipse(headX, headY, 12, 10, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(headX + 4, headY - 4);
    ctx.lineTo(headX + 24, headY + 2);
    ctx.lineTo(headX + 6, headY + 8);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(headX - 6, headY - 6);
    ctx.lineTo(headX - 4, headY - 20);
    ctx.lineTo(headX + 3, headY - 8);
    ctx.fill();
    ctx.fillStyle = eye;
    ctx.fillRect(headX + 3, headY - 4, 4, 3);
  }
  ctx.restore();
}

export function createWolf({ x, variant = 'wolf' }) {
  const look = looks[variant];
  return createEnemyBase({
    type: 'wolf',
    x,
    w: 60,
    h: 50,
    hp: variant === 'hellhound' ? 3 : 2,
    score: 150,
    bloodColor: '#7a0a0a',
    leapTimer: 1 + Math.random(),
    update(world, dt) {
      const distance = world.player.x - this.x;
      if (this.y >= GROUND_Y) {
        this.y = GROUND_Y;
        this.vy = 0;
        this.facing = Math.sign(distance) || this.facing;
        this.vx += (this.facing * look.speed - this.vx) * Math.min(1, dt * 4);
        this.leapTimer -= dt;
        if (this.leapTimer <= 0 && Math.abs(distance) < 260) {
          this.vy = -560;
          this.vx = this.facing * (look.speed + 80);
          this.leapTimer = 1.4 + Math.random();
        }
      } else {
        this.vy += GRAVITY * dt;
      }
      this.y = Math.min(GROUND_Y, this.y + this.vy * dt);
    },
    draw(ctx) {
      ctx.save();
      applyFlash(ctx, this);
      drawQuadruped(ctx, { x: this.x, y: this.y, facing: this.facing, t: this.animTime, ...look, airborne: this.y < GROUND_Y });
      ctx.restore();
    },
  });
}

/** The white two-headed wolf carrying a Spirit Ball. */
export function createOrbCarrier({ x }) {
  const look = looks.white;
  return createEnemyBase({
    type: 'orbCarrier',
    x,
    w: 64,
    h: 64,
    hp: 3,
    score: 500,
    bloodColor: '#ffffff',
    carriesOrb: true,
    update(world, dt) {
      this.facing = world.player.x < this.x ? -1 : 1;
      const distance = Math.abs(world.player.x - this.x);
      const desired = distance < 120 ? -this.facing * 80 : this.facing * look.speed * 0.5;
      this.vx += (desired - this.vx) * Math.min(1, dt * 3);
      this.y = GROUND_Y - Math.abs(Math.sin(this.animTime * 5)) * 10;
    },
    draw(ctx) {
      ctx.save();
      applyFlash(ctx, this);
      ctx.shadowColor = '#9cf';
      ctx.shadowBlur = 18;
      drawQuadruped(ctx, { x: this.x, y: this.y, facing: this.facing, t: this.animTime, ...look, heads: 2, scale: 1.1 });
      ctx.restore();
      const glow = 0.6 + Math.sin(this.animTime * 6) * 0.4;
      ctx.fillStyle = `rgba(140,200,255,${glow})`;
      ctx.beginPath();
      ctx.arc(this.x - this.facing * 2, this.y - 62, 8, 0, Math.PI * 2);
      ctx.fill();
    },
  });
}
