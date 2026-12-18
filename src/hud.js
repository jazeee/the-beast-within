import { WIDTH, HEIGHT } from './constants.js';
import { drawSprite, pickFrame } from './assets/sprite.js';
import { forms, MAX_POWER } from './player/forms.js';
import { isDefined } from './util.js';

export const TITLE_FONT = '"Pirata One", Georgia, serif';
export const PIXEL_FONT = 'Silkscreen, monospace';

export function drawPanelText(ctx, { text, x, y, size = 16, color = '#fff', align = 'left', font = PIXEL_FONT }) {
  ctx.font = `${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(3, size / 5);
  ctx.strokeStyle = '#000';
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

function drawBar(ctx, { x, y, width, height, ratio, color, back = '#200' }) {
  ctx.fillStyle = '#000';
  ctx.fillRect(x - 2, y - 2, width + 4, height + 4);
  ctx.fillStyle = back;
  ctx.fillRect(x, y, width, height);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, Math.round(width * Math.max(0, Math.min(1, ratio))), height);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(x, y, Math.round(width * Math.max(0, Math.min(1, ratio))), Math.max(1, Math.floor(height / 3)));
}

export function drawHud(ctx, world) {
  const { player, stage } = world;
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(0, 0, WIDTH, 64);

  drawPanelText(ctx, { text: `${String(world.score).padStart(7, '0')}`, x: 20, y: 26, size: 18, color: '#ffd76a' });
  drawBar(ctx, { x: 20, y: 36, width: 180, height: 12, ratio: player.hp / player.maxHp, color: player.hp / player.maxHp < 0.3 ? '#ff3030' : '#3fd04a' });

  drawPanelText(ctx, { text: player.form === 'human' ? 'SPIRIT' : forms[player.form].label.toUpperCase(), x: 220, y: 26, size: 12, color: '#bdf' });
  for (let i = 0; i < MAX_POWER; i++) {
    const filled = player.form !== 'human' || i < player.power;
    ctx.globalAlpha = filled ? 1 : 0.25;
    drawSprite(ctx, { sheet: 'orb', frame: filled ? pickFrame({ frames: [0, 1, 2, 3, 4, 5, 6], fps: 8, time: world.time + i * 0.3 }) : 4, x: 232 + i * 28, y: 44, scale: 1.4 });
    ctx.globalAlpha = 1;
  }

  if (player.furyTimer > 0) {
    drawPanelText(ctx, { text: `FURY ${Math.ceil(player.furyTimer)}`, x: 320, y: 50, size: 12, color: Math.floor(world.time * 6) % 2 ? '#ff7a3a' : '#ffd76a' });
  }

  drawPanelText(ctx, { text: `STAGE ${world.stageIndex + 1}`, x: WIDTH / 2, y: 26, size: 16, align: 'center' });
  if (!isDefined(world.arenaX)) {
    drawBar(ctx, { x: WIDTH / 2 - 90, y: 36, width: 180, height: 6, ratio: world.cameraX / stage.length, color: '#a080ff', back: '#1a1030' });
  }

  drawPanelText(ctx, { text: `LIVES x${Math.max(0, player.lives)}`, x: WIDTH - 20, y: 26, size: 16, align: 'right', color: '#ff8a8a' });
  drawPanelText(ctx, { text: world.difficulty.label.toUpperCase(), x: WIDTH - 20, y: 48, size: 11, align: 'right', color: '#999' });

  const combo = player.combo;
  if (combo.hits >= 2) {
    const pop = 1 + Math.max(0, combo.hitTimer - 1) * 2;
    ctx.save();
    ctx.translate(WIDTH - 40, 130);
    ctx.scale(pop, pop);
    drawPanelText(ctx, { text: `${combo.hits} HITS`, x: 0, y: 0, size: 26, align: 'right', color: combo.hits >= 5 ? '#ff7a3a' : '#ffd76a' });
    ctx.restore();
  }

  const boss = world.boss;
  if (isDefined(boss) && !boss.dead && !boss.entering) {
    const isEnraged = boss.phase >= 2 || boss.reviving > 0;
    drawPanelText(ctx, { text: isEnraged ? `${boss.name.toUpperCase()} · ENRAGED` : boss.name.toUpperCase(), x: WIDTH / 2, y: HEIGHT - 32, size: 14, align: 'center', color: isEnraged ? '#ff4040' : '#ff9090' });
    drawBar(ctx, { x: WIDTH / 2 - 200, y: HEIGHT - 24, width: 400, height: 10, ratio: boss.hp / boss.maxHp, color: isEnraged ? '#ff2a10' : '#c02020' });
    // Two pips show how many forms the boss has left.
    [0, 1].forEach((index) => {
      ctx.fillStyle = '#000';
      ctx.fillRect(WIDTH / 2 + 210 + index * 16, HEIGHT - 26, 12, 14);
      ctx.fillStyle = index === 0 ? (boss.phase >= 2 ? '#401010' : '#c02020') : '#c02020';
      ctx.fillRect(WIDTH / 2 + 212 + index * 16, HEIGHT - 24, 8, 10);
    });
  }

  if (player.form !== 'human' && world.time - (world.transformedAt ?? -99) < 6 && world.time % 1 < 0.75) {
    const canSwitch = world.stageIndex > 0;
    drawPanelText(ctx, { text: `CTRL: POWER SHOT (↑ TO AIM UP)   SHIFT: BEAST MOVE${canSwitch ? '   B: SWITCH' : ''}`, x: WIDTH / 2, y: 100, size: 14, align: 'center', color: '#ffd76a' });
  }
}
