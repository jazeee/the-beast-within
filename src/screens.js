import { GROUND_Y, HEIGHT, WIDTH } from './constants.js';
import { backgroundPainters } from './background.js';
import { drawSprite, pickFrame } from './assets/sprite.js';
import { difficulties } from './difficulty.js';
import { drawPanelText, TITLE_FONT } from './hud.js';

function drawTitleLogo(ctx, { time, y }) {
  const pulse = 1 + Math.sin(time * 2) * 0.02;
  ctx.save();
  ctx.translate(WIDTH / 2, y);
  ctx.scale(pulse, pulse);
  ctx.shadowColor = '#b050ff';
  ctx.shadowBlur = 30;
  drawPanelText(ctx, { text: 'The Beast Within', x: 0, y: 0, size: 104, align: 'center', color: '#ffd76a', font: TITLE_FONT });
  ctx.restore();
}

/**
 * Draws the title screen, including the difficulty picker.
 * @param {CanvasRenderingContext2D} ctx
 * @param {{ time: number, difficultyIndex: number, highScore: number, loading: number | undefined }} state
 */
export function drawTitle(ctx, { time, difficultyIndex, highScore, loading }) {
  backgroundPainters.graveyard(ctx, { cameraX: time * 40, time });
  ctx.fillStyle = 'rgba(10,0,20,0.45)';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  const isWolf = Math.floor(time / 3) % 2 === 1;
  drawSprite(ctx, { sheet: isWolf ? 'wartaur' : 'hero', frame: isWolf ? pickFrame({ frames: [0, 1, 2, 3], fps: 6, time }) : pickFrame({ frames: [20, 21, 22, 23], fps: 7, time }), x: 250, y: GROUND_Y, facing: 1, scale: isWolf ? 2.6 : 2.8 });
  drawSprite(ctx, { sheet: 'wizard', frame: pickFrame({ frames: [0, 1, 2, 3, 4], fps: 7, time }), x: 720, y: GROUND_Y, facing: -1, scale: 2.8 });

  drawTitleLogo(ctx, { time, y: 150 });
  drawPanelText(ctx, { text: 'ZEUS COMMANDS YOU: RESCUE ATHENA FROM THE SORCERER NEFF', x: WIDTH / 2, y: 196, size: 13, align: 'center', color: '#e0d0f0' });

  if (typeof loading === 'number') {
    drawPanelText(ctx, { text: `LOADING ${Math.round(loading * 100)}%`, x: WIDTH / 2, y: 290, size: 18, align: 'center' });
    return;
  }
  drawPanelText(ctx, { text: 'CHOOSE YOUR FATE', x: WIDTH / 2, y: 262, size: 14, align: 'center', color: '#bdf' });
  difficulties.forEach((difficulty, index) => {
    const selected = index === difficultyIndex;
    const x = WIDTH / 2 + (index - 1) * 170;
    if (selected) {
      ctx.fillStyle = 'rgba(255,215,106,0.15)';
      ctx.fillRect(x - 70, 274, 140, 40);
      ctx.strokeStyle = '#ffd76a';
      ctx.lineWidth = 2;
      ctx.strokeRect(x - 70, 274, 140, 40);
    }
    drawPanelText(ctx, { text: difficulty.label.toUpperCase(), x, y: 301, size: 18, align: 'center', color: selected ? '#ffd76a' : '#888' });
  });
  const chosen = difficulties[difficultyIndex];
  drawPanelText(ctx, { text: `${chosen.lives} LIVES · ${chosen.maxHp} HEALTH`, x: WIDTH / 2, y: 336, size: 12, align: 'center', color: '#bbb' });
  if (time % 1.2 < 0.8) drawPanelText(ctx, { text: '◀ ▶ TO CHOOSE · ENTER TO RISE', x: WIDTH / 2, y: 372, size: 16, align: 'center' });
  if (highScore > 0) drawPanelText(ctx, { text: `HIGH SCORE ${highScore}`, x: WIDTH / 2, y: 530, size: 11, align: 'center', color: '#ffd76a' });
}

export function drawGameOver(ctx, { time, score }) {
  ctx.fillStyle = 'rgba(0,0,0,0.75)';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  drawPanelText(ctx, { text: 'Game Over', x: WIDTH / 2, y: 230, size: 96, align: 'center', color: '#ff5050', font: TITLE_FONT });
  drawPanelText(ctx, { text: `FINAL SCORE ${score}`, x: WIDTH / 2, y: 280, size: 18, align: 'center' });
  if (time % 1.2 < 0.8) drawPanelText(ctx, { text: 'ENTER: CONTINUE FROM THIS STAGE   ESC: TITLE', x: WIDTH / 2, y: 340, size: 14, align: 'center', color: '#ffd76a' });
}

export function drawVictory(ctx, { time, score }) {
  backgroundPainters.palace(ctx, { cameraX: time * 20, time });
  ctx.fillStyle = 'rgba(255,220,160,0.25)';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  for (let i = 0; i < 40; i++) {
    const x = (i * 131 + time * 40) % WIDTH;
    const y = (i * 71 + time * (30 + (i % 5) * 10)) % HEIGHT;
    ctx.fillStyle = `hsla(${(i * 40 + time * 60) % 360},90%,70%,0.85)`;
    ctx.fillRect(Math.round(x), Math.round(y), 4, 8);
  }
  drawSprite(ctx, { sheet: 'hero', frame: pickFrame({ frames: [20, 21, 22, 23], fps: 7, time }), x: 400, y: GROUND_Y, facing: 1, scale: 2.8 });
  drawSprite(ctx, { sheet: 'angel', frame: pickFrame({ frames: [3, 4, 5, 6, 7, 8, 9, 10], fps: 8, time }), x: 580, y: GROUND_Y - 20 + Math.sin(time * 2) * 6, facing: -1, scale: 2 });
  drawPanelText(ctx, { text: 'Athena is Free!', x: WIDTH / 2, y: 140, size: 88, align: 'center', color: '#ffd76a', font: TITLE_FONT });
  drawPanelText(ctx, { text: 'ZEUS RESTORES YOU TO LIFE. YOUR LEGEND IS ETERNAL.', x: WIDTH / 2, y: 186, size: 14, align: 'center' });
  drawPanelText(ctx, { text: `FINAL SCORE ${score}`, x: WIDTH / 2, y: 222, size: 18, align: 'center' });
  if (time % 1.2 < 0.8) drawPanelText(ctx, { text: 'PRESS ENTER', x: WIDTH / 2, y: 258, size: 14, align: 'center' });
}
