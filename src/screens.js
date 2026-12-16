import { HEIGHT, WIDTH, GROUND_Y } from './constants.js';
import { backgroundPainters } from './background.js';
import { drawPanelText } from './hud.js';
import { drawNeff } from './neff.js';
import { drawPlayer } from './player/draw.js';
import { createPlayer } from './player/create.js';

const titleHero = createPlayer({ x: 300 });

export function drawTitle(ctx, { time }) {
  backgroundPainters.graveyard(ctx, { cameraX: time * 30, time });
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  titleHero.animTime = time;
  titleHero.form = Math.floor(time / 2.5) % 2 === 0 ? 'human' : 'werewolf';
  drawPlayer(ctx, titleHero);
  drawNeff(ctx, { x: 680, y: GROUND_Y, t: time, scale: 1.3 });

  const pulse = 1 + Math.sin(time * 2) * 0.03;
  ctx.save();
  ctx.translate(WIDTH / 2, 130);
  ctx.scale(pulse, pulse);
  ctx.shadowColor = '#b050ff';
  ctx.shadowBlur = 30;
  drawPanelText(ctx, { text: 'ALTERED STATES', x: 0, y: 0, size: 72, align: 'center', color: '#ffd76a' });
  ctx.restore();
  drawPanelText(ctx, { text: 'Zeus commands you: rescue his daughter Athena from the sorcerer Neff', x: WIDTH / 2, y: 185, size: 17, align: 'center', color: '#e0d0f0' });
  if (time % 1.2 < 0.8) drawPanelText(ctx, { text: 'PRESS ENTER TO RISE', x: WIDTH / 2, y: 250, size: 28, align: 'center' });
  drawPanelText(ctx, { text: 'Defeat the white wolves to claim Spirit Balls. Three will unleash the beast within.', x: WIDTH / 2, y: 505, size: 15, align: 'center', color: '#bdf' });
}

export function drawGameOver(ctx, { time, score }) {
  ctx.fillStyle = 'rgba(0,0,0,0.75)';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  drawPanelText(ctx, { text: 'GAME OVER', x: WIDTH / 2, y: 220, size: 64, align: 'center', color: '#ff5050' });
  drawPanelText(ctx, { text: `Final score ${score}`, x: WIDTH / 2, y: 270, size: 22, align: 'center' });
  if (time % 1.2 < 0.8) drawPanelText(ctx, { text: 'Press Enter to return from the grave', x: WIDTH / 2, y: 330, size: 20, align: 'center', color: '#ffd76a' });
}

export function drawVictory(ctx, { time, score }) {
  const gradient = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  gradient.addColorStop(0, '#2a4a8a');
  gradient.addColorStop(0.6, '#e0a060');
  gradient.addColorStop(1, '#f0d090');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  for (let i = 0; i < 40; i++) {
    const x = (i * 131 + time * 40) % WIDTH;
    const y = (i * 71 + time * (30 + (i % 5) * 10)) % HEIGHT;
    ctx.fillStyle = `hsla(${(i * 40 + time * 60) % 360},90%,70%,0.8)`;
    ctx.fillRect(x, y, 4, 8);
  }
  ctx.fillStyle = '#c8b890';
  ctx.fillRect(0, GROUND_Y, WIDTH, HEIGHT - GROUND_Y);
  titleHero.form = 'human';
  titleHero.x = 420;
  titleHero.animTime = time;
  drawPlayer(ctx, titleHero);
  ctx.save();
  ctx.translate(540, GROUND_Y);
  ctx.fillStyle = '#f0f0ff';
  ctx.beginPath();
  ctx.moveTo(-20, 0);
  ctx.lineTo(-12, -70);
  ctx.lineTo(12, -70);
  ctx.lineTo(20, 0);
  ctx.fill();
  ctx.fillStyle = '#e8b890';
  ctx.beginPath();
  ctx.arc(0, -84, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f0c040';
  ctx.beginPath();
  ctx.arc(2, -90, 12, Math.PI, Math.PI * 2.1);
  ctx.fill();
  ctx.fillRect(-12, -90, 6, 26);
  ctx.restore();
  drawPanelText(ctx, { text: 'ATHENA IS FREE!', x: WIDTH / 2, y: 130, size: 56, align: 'center', color: '#ffd76a' });
  drawPanelText(ctx, { text: 'Zeus restores you to life. Your legend is eternal.', x: WIDTH / 2, y: 180, size: 20, align: 'center' });
  drawPanelText(ctx, { text: `Final score ${score}`, x: WIDTH / 2, y: 220, size: 22, align: 'center', color: '#fff' });
  if (time % 1.2 < 0.8) drawPanelText(ctx, { text: 'Press Enter to play again', x: WIDTH / 2, y: 260, size: 18, align: 'center', color: '#fff' });
}
