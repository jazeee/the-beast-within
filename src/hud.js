import { WIDTH, HEIGHT } from './constants.js';
import { forms, MAX_POWER } from './player/forms.js';
import { isDefined } from './util.js';

export function drawPanelText(ctx, { text, x, y, size = 16, color = '#fff', align = 'left' }) {
  ctx.font = `bold ${size}px Georgia, serif`;
  ctx.textAlign = align;
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#000';
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

export function drawHud(ctx, world) {
  const { player, stage } = world;
  drawPanelText(ctx, { text: `SCORE ${String(world.score).padStart(7, '0')}`, x: 20, y: 30, color: '#ffd76a' });
  drawPanelText(ctx, { text: `STAGE ${world.stageIndex + 1}`, x: WIDTH / 2, y: 30, align: 'center' });
  drawPanelText(ctx, { text: `LIVES ${'♥'.repeat(Math.max(0, player.lives))}`, x: WIDTH - 20, y: 30, align: 'right', color: '#ff8080' });

  for (let i = 0; i < player.maxHp; i++) {
    ctx.fillStyle = '#000';
    ctx.fillRect(18 + i * 26, 42, 24, 14);
    ctx.fillStyle = i < player.hp ? (player.hp <= 1 ? '#ff3030' : '#40d040') : '#331';
    ctx.fillRect(20 + i * 26, 44, 20, 10);
  }

  drawPanelText(ctx, { text: player.form === 'human' ? 'SPIRIT' : forms[player.form].label.toUpperCase(), x: 20, y: 78, size: 12, color: '#bdf' });
  for (let i = 0; i < MAX_POWER; i++) {
    const filled = player.form !== 'human' || i < player.power;
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.arc(30 + i * 24, 92, 10, 0, Math.PI * 2);
    ctx.fill();
    if (filled) {
      ctx.fillStyle = player.form === 'human' ? '#8cd4ff' : '#ffd76a';
      ctx.shadowColor = ctx.fillStyle;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(30 + i * 24, 92, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    }
  }

  if (!isDefined(world.arenaX)) {
    const progress = Math.min(1, world.cameraX / stage.length);
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(WIDTH / 2 - 100, 40, 200, 6);
    ctx.fillStyle = '#a080ff';
    ctx.fillRect(WIDTH / 2 - 100, 40, 200 * progress, 6);
  }

  const boss = world.boss;
  if (isDefined(boss) && !boss.dead) {
    const barWidth = 400;
    const ratio = Math.max(0, boss.hp / boss.maxHp);
    drawPanelText(ctx, { text: boss.name.toUpperCase(), x: WIDTH / 2, y: HEIGHT - 34, size: 14, align: 'center', color: '#ff9090' });
    ctx.fillStyle = '#000';
    ctx.fillRect(WIDTH / 2 - barWidth / 2 - 2, HEIGHT - 26, barWidth + 4, 14);
    ctx.fillStyle = '#a01818';
    ctx.fillRect(WIDTH / 2 - barWidth / 2, HEIGHT - 24, barWidth * ratio, 10);
  }

  if (player.form !== 'human' && world.time - (world.transformedAt ?? -99) < 5 && world.time % 1 < 0.75) {
    drawPanelText(ctx, { text: 'Punch: ranged power · Kick: beast move', x: WIDTH / 2, y: 120, size: 14, align: 'center', color: '#ffd76a' });
  }
}
