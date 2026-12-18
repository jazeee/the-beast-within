import { GROUND_Y } from './constants.js';
import { createRandom } from './util.js';

export function updateBloodWave(world, wave) {
  const progress = wave.age / (wave.age + wave.life);
  const swell = Math.max(0, Math.sin(progress * Math.PI));
  wave.h = 14 * (1 - progress) + 104 * swell;
  wave.y = GROUND_Y - wave.h / 2;
  wave.r = 34 + 34 * swell + 14 * progress;
  if (Math.random() < 0.55 * swell) {
    const chunk = Math.random() < 0.12;
    world.particles.push({
      kind: chunk ? 'chunk' : 'blood',
      x: wave.x + Math.sign(wave.vx) * wave.r * 0.55,
      y: GROUND_Y - wave.h * 0.9,
      vx: wave.vx * (0.35 + Math.random() * 0.85),
      vy: -Math.random() * 165 * swell,
      gravity: 1250,
      angle: 0,
      spin: Math.random() * 20 - 10,
      size: chunk ? 7 : 2 + Math.random() * 3,
      color: chunk ? '#b84242' : '#ce1229',
      life: 1.5,
      maxLife: 1.5,
    });
  }
}

export function drawBloodWave(ctx, { x, age, life, seed, vx, r, h }) {
  const random = createRandom(Math.floor(seed));
  const curl = Math.sin(age * 14 + seed) * 0.06;
  ctx.save();
  ctx.translate(x, GROUND_Y + 2);
  ctx.scale(Math.sign(vx), 1);
  ctx.globalAlpha *= Math.min(1, life * 9);
  const blood = ctx.createLinearGradient(0, -h, 0, 0);
  blood.addColorStop(0, '#fe4750');
  blood.addColorStop(0.18, '#c60b27');
  blood.addColorStop(0.7, '#79051a');
  blood.addColorStop(1, '#370415');
  ctx.fillStyle = blood;
  ctx.beginPath();
  ctx.moveTo(-1.55 * r, 0);
  ctx.bezierCurveTo(-0.46 * r, -0.08 * h, -0.45 * r, -h, 0.44 * r, -h);
  ctx.bezierCurveTo(0.85 * r, -h, 1.08 * r, -0.79 * h, 0.87 * r, (-0.53 + curl) * h);
  ctx.bezierCurveTo(0.86 * r, -0.88 * h, 0.31 * r, -0.78 * h, 0.34 * r, -0.46 * h);
  ctx.quadraticCurveTo(0.38 * r, -0.1 * h, 1.24 * r, 0);
  ctx.closePath();
  ctx.fill();
  ctx.clip();
  for (let i = 0; i < 16; i++) {
    const t = (age * 1.8 + random()) % 1;
    ctx.strokeStyle = i % 3 ? '#47001566' : '#ff626666';
    ctx.lineWidth = 1 + random() * 4;
    ctx.beginPath();
    ctx.moveTo(-r * (1.6 - t), 0);
    ctx.bezierCurveTo(-0.3 * r, -0.08 * h, -0.4 * r, -h * t, r, -h * (0.2 + t));
    ctx.stroke();
  }
  for (let i = 0; i < 65; i++) {
    const angle = random() * Math.PI * 2 + age * 5;
    const dx = (random() * 1.9 - 1 + 0.18 * Math.cos(angle)) * r;
    const dy = (-random() + 0.12 * Math.sin(angle)) * h;
    const size = i < 10 ? 4 + random() * 4 : 1 + random() * 2;
    ctx.save();
    ctx.translate(dx, dy);
    ctx.rotate(angle);
    ctx.fillStyle = i < 10 ? '#48071a' : '#ff667588';
    ctx.fillRect(-size, -size / 2, size * 2, size);
    if (i < 10) {
      ctx.fillStyle = i % 3 ? '#c6484e' : '#e0b68f';
      ctx.fillRect(-size, -size / 2, size * 1.6, size * 0.6);
      ctx.fillStyle = '#f79884';
      ctx.fillRect(-size / 2, -size * 0.65, size, 2);
    }
    ctx.restore();
  }
  ctx.restore();
}
