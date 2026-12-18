import { GROUND_Y, HEIGHT, WIDTH } from './constants.js';
import { backgroundPainters } from './background.js';
import { drawSprite, pickFrame } from './assets/sprite.js';
import { drawEnemies } from './enemies/manage.js';
import { drawHud, drawPanelText, TITLE_FONT } from './hud.js';
import { drawDecals, drawParticles } from './particles.js';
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
  ctx.save();
  ctx.beginPath();
  ctx.rect(player.x - 100, 0, 200, GROUND_Y + 2);
  ctx.clip();
  drawPlayer(ctx, { ...player, y: GROUND_Y + (1 - rise) * 130 });
  ctx.restore();
  ctx.fillStyle = '#2a1a10';
  ctx.beginPath();
  ctx.ellipse(player.x, GROUND_Y + 4, 50, 8, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawBloodPool(ctx, player) {
  if (!player.bloodPool) return;
  ctx.fillStyle = 'rgba(90,0,8,0.85)';
  ctx.beginPath();
  ctx.ellipse(player.x, GROUND_Y + 4, 20 + player.bloodPool * 70, 5 + player.bloodPool * 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(170,16,26,0.6)';
  ctx.beginPath();
  ctx.ellipse(player.x - 8, GROUND_Y + 2, 10 + player.bloodPool * 40, 3 + player.bloodPool * 5, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawNeffCutscene(ctx, world) {
  const t = world.phaseTimer;
  const neffX = world.arenaX + 740;
  const alpha = t < 0.6 ? t / 0.6 : t > 2.6 ? Math.max(0, (3.2 - t) / 0.6) : 1;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.globalCompositeOperation = 'lighter';
  const glow = ctx.createRadialGradient(neffX, GROUND_Y - 80, 10, neffX, GROUND_Y - 80, 140);
  glow.addColorStop(0, 'rgba(200,80,255,0.5)');
  glow.addColorStop(1, 'rgba(120,0,200,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(neffX - 160, GROUND_Y - 240, 320, 260);
  ctx.restore();
  const casting = t > 1.4 && t < 2.6;
  drawSprite(ctx, { sheet: 'wizard', frame: casting ? pickFrame({ frames: [5, 6, 7, 8, 9, 10, 11, 12, 13, 14], fps: 10, time: t - 1.4, loop: false }) : pickFrame({ frames: [0, 1, 2, 3, 4], fps: 8, time: t }), x: neffX, y: GROUND_Y, facing: -1, scale: 2.6, alpha });
}

function drawVignette(ctx) {
  const gradient = ctx.createRadialGradient(WIDTH / 2, HEIGHT / 2, HEIGHT * 0.45, WIDTH / 2, HEIGHT / 2, HEIGHT * 0.95);
  gradient.addColorStop(0, 'rgba(0,0,0,0)');
  gradient.addColorStop(1, 'rgba(0,0,0,0.55)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
}

/**
 * Renders the in-stage scene with world-space camera, then the HUD and overlays.
 * @param {CanvasRenderingContext2D} ctx
 * @param {object} world
 */
export function renderWorld(ctx, world) {
  const shakeX = Math.round((Math.random() - 0.5) * world.shake);
  const shakeY = Math.round((Math.random() - 0.5) * world.shake);
  ctx.save();
  ctx.translate(shakeX, shakeY);
  backgroundPainters[world.stage.background](ctx, { cameraX: world.cameraX, time: world.time });

  ctx.save();
  ctx.translate(-Math.round(world.cameraX), 0);
  drawDecals(ctx, world);
  drawBloodPool(ctx, world.player);
  if (world.phase === 'neff') drawNeffCutscene(ctx, world);
  const isBossGone = world.phase === 'bossDefeated' && (world.phaseTimer > 2 || Math.floor(world.phaseTimer * 12) % 2 === 0);
  if (isDefined(world.boss) && !isBossGone) world.boss.draw(ctx);
  drawEnemies(ctx, world);
  drawPickups(ctx, world);
  if (!isDefined(world.transform)) drawRisingPlayer(ctx, world);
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
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const radius = 40 + Math.sin(t * 20) * 10 + t * 40;
    const gradient = ctx.createRadialGradient(px, py, 0, px, py, radius * 2);
    gradient.addColorStop(0, `rgba(180,220,255,${Math.min(0.9, t)})`);
    gradient.addColorStop(1, 'rgba(80,120,255,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.restore();
    ctx.save();
    ctx.translate(-Math.round(world.cameraX), 0);
    drawPlayer(ctx, world.player);
    drawParticles(ctx, world);
    ctx.restore();
  }
  ctx.restore();

  drawVignette(ctx);
  if (world.flash > 0) {
    ctx.fillStyle = `rgba(255,255,255,${world.flash})`;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
  }

  drawHud(ctx, world);

  if (world.phase === 'intro') {
    const alpha = Math.min(1, world.phaseTimer * 2, (2.2 - world.phaseTimer) * 2);
    ctx.globalAlpha = Math.max(0, alpha);
    drawPanelText(ctx, { text: world.stageIndex === 0 ? 'Rise from your grave!' : `Stage ${world.stageIndex + 1}`, x: WIDTH / 2, y: 220, size: 64, align: 'center', color: '#ffd76a', font: TITLE_FONT });
    drawPanelText(ctx, { text: world.stage.name.toUpperCase(), x: WIDTH / 2, y: 262, size: 18, align: 'center' });
    if (world.stageIndex === 0) drawPanelText(ctx, { text: 'HOLD ↑ + ATTACK TO HIT FLYERS · CHAIN ATTACKS FOR COMBOS', x: WIDTH / 2, y: 296, size: 12, align: 'center', color: '#bdf' });
    ctx.globalAlpha = 1;
  }
  if (world.phase === 'neff' && world.phaseTimer > 0.5 && world.phaseTimer < 3) {
    drawPanelText(ctx, { text: 'Welcome to your doom!', x: WIDTH / 2, y: 190, size: 56, align: 'center', color: '#d090ff', font: TITLE_FONT });
  }
  if (world.phase === 'bossDefeated' && world.phaseTimer > 2.2) {
    drawPanelText(ctx, { text: world.stageIndex === 4 ? 'Neff is defeated!' : 'Stage Clear', x: WIDTH / 2, y: 220, size: 64, align: 'center', color: '#ffd76a', font: TITLE_FONT });
    if (world.stageIndex < 4) drawPanelText(ctx, { text: 'NEFF ESCAPES TO HIS NEXT LAIR...', x: WIDTH / 2, y: 260, size: 16, align: 'center' });
  }
}
