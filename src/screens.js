import { GROUND_Y, HEIGHT, WIDTH } from './constants.js';
import { backgroundPainters } from './background.js';
import { drawSprite, pickFrame } from './assets/sprite.js';
import { difficulties } from './difficulty.js';
import { titleHeroes, titleModes, titleStart } from './title/controls.js';
import { drawPanelText, TITLE_FONT } from './hud.js';
import { HERO_ANIMATIONS, heroes } from './player/heroes.js';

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

function drawChoiceBox(ctx, { x, y, w, h, selected }) {
  ctx.fillStyle = selected ? 'rgba(255,215,106,0.16)' : 'rgba(0,0,0,0.35)';
  ctx.fillRect(x - w / 2, y, w, h);
  ctx.strokeStyle = selected ? '#ffd76a' : 'rgba(255,255,255,0.15)';
  ctx.lineWidth = 2;
  ctx.strokeRect(x - w / 2, y, w, h);
}

/**
 * Draws the title screen: a row of four selectable heroes, then the difficulty picker.
 * @param {CanvasRenderingContext2D} ctx
 * @param {{ time: number, heroIndex: number, difficultyIndex: number, step: 'hero' | 'difficulty', highScore: number, loading: number | undefined }} state
 */
export function drawTitle(ctx, { time, heroIndex, difficultyIndex, step, highScore, loading }) {
  backgroundPainters.graveyard(ctx, { cameraX: time * 40, time });
  ctx.fillStyle = 'rgba(10,0,20,0.5)';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  drawTitleLogo(ctx, { time, y: 118 });
  drawPanelText(ctx, { text: 'ZEUS COMMANDS YOU: RESCUE ATHENA FROM THE SORCERER NEFF', x: WIDTH / 2, y: 160, size: 13, align: 'center', color: '#e0d0f0' });

  if (typeof loading === 'number') {
    drawPanelText(ctx, { text: `LOADING ${Math.round(loading * 100)}%`, x: WIDTH / 2, y: 290, size: 18, align: 'center' });
    return;
  }

  drawPanelText(ctx, { text: step === 'hero' ? 'CHOOSE YOUR HERO' : 'CHOOSE YOUR FATE', x: WIDTH / 2, y: 196, size: 14, align: 'center', color: '#bdf' });
  heroes.forEach((hero, index) => {
    const selected = index === heroIndex;
    const { x } = titleHeroes[index];
    drawChoiceBox(ctx, { ...titleHeroes[index], selected });
    const action = selected ? (Math.floor(time / 1.6) % 3 === 2 ? 'kick' : Math.floor(time / 1.6) % 3 === 1 ? 'punch' : 'idle') : 'idle';
    const frames = HERO_ANIMATIONS[action];
    drawSprite(ctx, { sheet: hero.sheet, frame: pickFrame({ frames, fps: action === 'idle' ? 8 : 12, time: selected ? time : time + index }), x: x - 10, y: 392, facing: 1, scale: 1.4, alpha: selected ? 1 : 0.55 });
    drawPanelText(ctx, { text: hero.name.toUpperCase(), x, y: 412, size: 16, align: 'center', color: selected ? '#ffd76a' : '#999' });
    drawPanelText(ctx, { text: hero.title.toUpperCase(), x, y: 427, size: 10, align: 'center', color: selected ? '#e0d0f0' : '#777' });
  });

  difficulties.forEach((difficulty, index) => {
    const selected = index === difficultyIndex;
    const { x } = titleModes[index];
    drawChoiceBox(ctx, { ...titleModes[index], selected });
    drawPanelText(ctx, { text: difficulty.label.toUpperCase(), x, y: 468, size: 16, align: 'center', color: selected ? (step === 'difficulty' ? '#ffd76a' : '#ccc') : '#666' });
  });
  const chosen = difficulties[difficultyIndex];
  drawPanelText(ctx, { text: `${chosen.lives} LIVES · ${chosen.maxHp} HEALTH`, x: 205, y: 504, size: 12, align: 'center' });
  drawPanelText(ctx, { text: '1–5: JUMP TO STAGE', x: 205, y: 523, size: 12, align: 'center', color: '#bdf' });
  drawChoiceBox(ctx, { ...titleStart, selected: true });
  drawPanelText(ctx, { text: 'START GAME', x: titleStart.x, y: 515, size: 18, align: 'center', color: '#ffd76a' });
  drawPanelText(ctx, { text: step === 'hero' ? '◀ ▶ HERO · ENTER CONFIRM' : '◀ ▶ MODE · ENTER START · ESC BACK', x: 760, y: 513, size: 12, align: 'center' });
  if (highScore > 0) drawPanelText(ctx, { text: `HIGH SCORE ${highScore}`, x: WIDTH - 16, y: 24, size: 11, align: 'right', color: '#ffd76a' });
}

export function drawGameOver(ctx, { time, score }) {
  ctx.fillStyle = 'rgba(0,0,0,0.75)';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  drawPanelText(ctx, { text: 'Game Over', x: WIDTH / 2, y: 230, size: 96, align: 'center', color: '#ff5050', font: TITLE_FONT });
  drawPanelText(ctx, { text: `FINAL SCORE ${score}`, x: WIDTH / 2, y: 280, size: 18, align: 'center' });
  if (time % 1.2 < 0.8) drawPanelText(ctx, { text: 'ENTER: CONTINUE FROM THIS STAGE   ESC: TITLE', x: WIDTH / 2, y: 340, size: 14, align: 'center', color: '#ffd76a' });
}

export function drawVictory(ctx, { time, score, heroIndex }) {
  backgroundPainters.palace(ctx, { cameraX: time * 20, time });
  ctx.fillStyle = 'rgba(255,220,160,0.25)';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  for (let i = 0; i < 40; i++) {
    const x = (i * 131 + time * 40) % WIDTH;
    const y = (i * 71 + time * (30 + (i % 5) * 10)) % HEIGHT;
    ctx.fillStyle = `hsla(${(i * 40 + time * 60) % 360},90%,70%,0.85)`;
    ctx.fillRect(Math.round(x), Math.round(y), 4, 8);
  }
  drawSprite(ctx, { sheet: heroes[heroIndex].sheet, frame: pickFrame({ frames: HERO_ANIMATIONS.idle, fps: 8, time }), x: 400, y: GROUND_Y, facing: 1, scale: 1.4 });
  drawSprite(ctx, { sheet: 'angel', frame: pickFrame({ frames: [3, 4, 5, 6, 7, 8, 9, 10], fps: 8, time }), x: 580, y: GROUND_Y - 20 + Math.sin(time * 2) * 6, facing: -1, scale: 2 });
  drawPanelText(ctx, { text: 'Athena is Free!', x: WIDTH / 2, y: 140, size: 88, align: 'center', color: '#ffd76a', font: TITLE_FONT });
  drawPanelText(ctx, { text: 'ZEUS RESTORES YOU TO LIFE. YOUR LEGEND IS ETERNAL.', x: WIDTH / 2, y: 186, size: 14, align: 'center' });
  drawPanelText(ctx, { text: `FINAL SCORE ${score}`, x: WIDTH / 2, y: 222, size: 18, align: 'center' });
  if (time % 1.2 < 0.8) drawPanelText(ctx, { text: 'PRESS ENTER', x: WIDTH / 2, y: 258, size: 14, align: 'center' });
}
