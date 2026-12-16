import { GROUND_Y, HEIGHT, WIDTH } from './constants.js';
import { backgroundPainters } from './background.js';
import { drawEnemies } from './enemies/manage.js';
import { drawHud, drawPanelText } from './hud.js';
import { drawNeff } from './neff.js';
import { drawParticles } from './particles.js';
import { drawPickups } from './pickups.js';
import { drawPlayer } from './player/draw.js';
import { drawProjectiles } from './projectiles.js';
import { isDefined } from './util.js';

function drawRisingPlayer(ctx, world) {
  const player = world.player;
  const rise = player.riseProgress ?? 1;
  if (rise >= 1) {
    drawPlayer(ctx, player);
    return;
  }
  ctx.fillStyle = '#2a1a10';
  ctx.beginPath();
  ctx.ellipse(player.x, GROUND_Y + 4, 50, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.rect(player.x - 100, 0, 200, GROUND_Y + 2);
  ctx.clip();
  drawPlayer(ctx, { ...player, y: GROUND_Y + (1 - rise) * 120 });
  ctx.restore();
  if (Math.random() < 0.5) {
    ctx.fillStyle = '#5a3a20';
    ctx.fillRect(player.x + (Math.random() - 0.5) * 70, GROUND_Y - Math.random() * 20, 4, 4);
  }
}

function drawNeffCutscene(ctx, world) {
  const t = world.phaseTimer;
  const neffX = world.arenaX + 720;
  const alpha = t < 0.6 ? t / 0.6 : t > 2.6 ? Math.max(0, (3.2 - t) / 0.6) : 1;
  ctx.fillStyle = `rgba(160,60,255,${0.25 * alpha})`;
  ctx.beginPath();
  ctx.ellipse(neffX, GROUND_Y, 60, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  drawNeff(ctx, { x: neffX, y: GROUND_Y, t: world.time, scale: 1.2, alpha });
}

/**
 * Renders the in-stage scene with world-space camera, then the HUD and overlays.
 * @param {CanvasRenderingContext2D} ctx
 * @param {object} world
 */
export function renderWorld(ctx, world) {
  const shakeX = (Math.random() - 0.5) * world.shake;
  const shakeY = (Math.random() - 0.5) * world.shake;
  ctx.save();
  ctx.translate(shakeX, shakeY);
  backgroundPainters[world.stage.background](ctx, { cameraX: world.cameraX, time: world.time });

  ctx.save();
  ctx.translate(-world.cameraX, 0);
  if (world.phase === 'neff') drawNeffCutscene(ctx, world);
  if (isDefined(world.boss)) world.boss.draw(ctx);
  drawEnemies(ctx, world);
  drawPickups(ctx, world);
  drawRisingPlayer(ctx, world);
  drawProjectiles(ctx, world);
  drawParticles(ctx, world);
  ctx.restore();

  if (isDefined(world.transform)) {
    const t = world.transform.timer;
    const darkness = t < 0.5 ? t * 1.4 : t < 2 ? 0.7 : Math.max(0, 0.7 - (t - 2) * 0.7);
    ctx.fillStyle = `rgba(0,0,20,${darkness})`;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    const px = world.player.x - world.cameraX;
    const py = world.player.y - 60;
    const radius = 40 + Math.sin(t * 20) * 10 + t * 40;
    const gradient = ctx.createRadialGradient(px, py, 0, px, py, radius * 2);
    gradient.addColorStop(0, `rgba(180,220,255,${Math.min(1, t)})`);
    gradient.addColorStop(1, 'rgba(80,120,255,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.save();
    ctx.translate(-world.cameraX, 0);
    drawPlayer(ctx, world.player);
    ctx.restore();
  }
  ctx.restore();

  if (world.flash > 0) {
    ctx.fillStyle = `rgba(255,255,255,${world.flash})`;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
  }

  drawHud(ctx, world);

  if (world.phase === 'intro') {
    const alpha = Math.min(1, world.phaseTimer * 2, (2.2 - world.phaseTimer) * 2);
    ctx.globalAlpha = Math.max(0, alpha);
    drawPanelText(ctx, { text: world.stageIndex === 0 ? 'RISE FROM YOUR GRAVE!' : `STAGE ${world.stageIndex + 1}`, x: WIDTH / 2, y: 210, size: 40, align: 'center', color: '#ffd76a' });
    drawPanelText(ctx, { text: world.stage.name, x: WIDTH / 2, y: 250, size: 22, align: 'center' });
    ctx.globalAlpha = 1;
  }
  if (world.phase === 'neff' && world.phaseTimer > 0.5 && world.phaseTimer < 3) {
    drawPanelText(ctx, { text: 'WELCOME TO YOUR DOOM!', x: WIDTH / 2, y: 180, size: 32, align: 'center', color: '#d090ff' });
  }
  if (world.phase === 'bossDefeated' && world.phaseTimer > 2.2) {
    drawPanelText(ctx, { text: world.stageIndex === 4 ? 'NEFF IS DEFEATED!' : 'STAGE CLEAR', x: WIDTH / 2, y: 210, size: 40, align: 'center', color: '#ffd76a' });
    if (world.stageIndex < 4) drawPanelText(ctx, { text: 'Neff escapes to his next lair...', x: WIDTH / 2, y: 250, size: 20, align: 'center' });
  }
}
