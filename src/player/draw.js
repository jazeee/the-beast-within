import { GROUND_Y } from '../constants.js';
import { drawSpriteGlow } from '../assets/glow.js';
import { drawSprite, pickFrame } from '../assets/sprite.js';
import { isDefined } from '../util.js';
import { forms } from './forms.js';
import { HERO_ANIMATIONS, heroes } from './heroes.js';

const A = HERO_ANIMATIONS;
const heroAnimations = {
  idle: { frames: A.idle, fps: 8 },
  run: { frames: A.run, fps: 13 },
  jump: { frames: A.jump, fps: 10, loop: false },
  fall: { frames: A.fall, fps: 10, loop: false },
  crouch: { frames: A.crouch, fps: 12, loop: false },
  punch: { frames: A.punch },
  cross: { frames: A.cross },
  thunderFist: { frames: [A.cross[0], A.cross[0], ...A.cross] },
  kick: { frames: A.kick },
  whirlwind: { frames: A.whirlwind },
  uppercut: { frames: A.uppercut },
  highKick: { frames: A.highKick },
  risingDragon: { frames: [...A.uppercut.slice(0, 3), ...A.jumpKick.slice(0, 3)] },
  crouchKick: { frames: A.crouchKick },
  jumpKick: { frames: A.jumpKick, fps: 14, loop: false },
  hurt: { frames: A.hurt, fps: 16, loop: false },
};

/** Per-beast sheets and frames. `attack` plays while a special is active or a cast just fired. */
const beastLooks = {
  werewolf: { sheet: 'wartaur', idle: [0, 1, 2, 3], walk: [0, 1, 2, 3], attack: [4, 5, 6, 7], hurt: [9] },
  goldenWerewolf: { sheet: 'wartaur', idle: [0, 1, 2, 3], walk: [0, 1, 2, 3], attack: [4, 5, 6, 7], hurt: [9], tint: 'sepia(1) saturate(4) hue-rotate(5deg) brightness(1.35)' },
  stoneGolem: { sheet: 'golem', idle: [0, 2], walk: [6, 7, 8, 9, 10, 11], attack: [12, 13, 14, 15], hurt: [16] },
  hellBeast: { sheet: 'hellBeastIdle', idle: [0, 1, 2, 3, 4, 5], walk: [0, 1, 2, 3, 4, 5], attack: [0, 1, 2, 3], attackSheet: 'hellBeastBreath', hurt: [3] },
};

function getHeroFrame(player) {
  if (player.hurtTimer > 0) return pickFrame({ ...heroAnimations.hurt, time: 0.35 - player.hurtTimer });
  if (isDefined(player.attack)) {
    const { frames } = heroAnimations[player.attack.name];
    return frames[Math.min(frames.length - 1, Math.floor((player.attack.timer / player.attack.duration) * frames.length))];
  }
  if (player.crouching) return pickFrame({ ...heroAnimations.crouch, time: player.crouchTime ?? 1 });
  if (!player.onGround) return player.vy < 0 ? pickFrame({ ...heroAnimations.jump, time: player.animTime }) : pickFrame({ ...heroAnimations.fall, time: player.animTime });
  if (Math.abs(player.vx) > 10) return pickFrame({ ...heroAnimations.run, time: player.animTime });
  return pickFrame({ ...heroAnimations.idle, time: player.animTime });
}

function drawHero(ctx, player, { flash }) {
  const scale = forms.human.scale * (1 + player.power * 0.06);
  const pump = player.pumpTimer > 0 ? 1 + Math.sin(player.pumpTimer * 40) * 0.04 : 1;
  // Spirit balls visibly empower the hero: a growing aura behind him.
  if (player.power > 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.18 + player.power * 0.08 + Math.sin(player.animTime * 6) * 0.05;
    drawSpriteGlow(ctx, { x: player.x, y: player.y - 60, innerRadius: 4, radius: 50 + player.power * 14, color: '#9fe6ff' });
    ctx.restore();
  }
  const attack = player.attack;
  const spin = attack?.spin ? Math.sin((attack.timer / attack.duration) * Math.PI * 2) : 1;
  // Whirlwind flips the sprite back and forth so the kick reads as a full spin.
  const facing = spin < 0 ? -player.facing : player.facing;
  if (attack?.name === 'thunderFist' || attack?.name === 'risingDragon') {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.5;
    const glow = ctx.createRadialGradient(player.x, player.y - 70, 4, player.x, player.y - 70, 90);
    glow.addColorStop(0, '#9fe6ff');
    glow.addColorStop(1, 'rgba(60,140,255,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(player.x - 100, player.y - 170, 200, 200);
    ctx.restore();
  }
  drawSprite(ctx, { sheet: heroes[player.heroIndex ?? 0].sheet, frame: getHeroFrame(player), x: player.x, y: player.y, facing, scale: scale * pump, flash, tint: player.power >= 2 ? 'saturate(1.3) brightness(1.1)' : undefined });
}

function drawBeast(ctx, player, { flash }) {
  const form = forms[player.form];
  const look = beastLooks[player.form];
  const isAttacking = player.castTimer > 0 || isDefined(player.special);
  let sheet = look.sheet;
  let frame;
  if (player.hurtTimer > 0) {
    frame = look.hurt[0];
  } else if (isAttacking) {
    sheet = look.attackSheet ?? sheet;
    frame = pickFrame({ frames: look.attack, fps: 14, time: player.animTime });
  } else if (player.form === 'hellBeast' && player.onGround && Math.abs(player.vx) > 10) {
    sheet = 'hellBeastRun';
    frame = Math.floor(player.stride * 12);
  } else if (Math.abs(player.vx) > 10) {
    frame = pickFrame({ frames: look.walk, fps: 10, time: player.animTime });
  } else {
    frame = pickFrame({ frames: look.idle, fps: 6, time: player.animTime });
  }
  const special = player.special;
  ctx.save();
  if (special?.name === 'spin') {
    const progress = 1 - special.timer / special.flightTime;
    const angle = progress * progress * (3 - 2 * progress) * 4 * Math.PI;
    ctx.translate(player.x, player.y - 70);
    ctx.rotate(angle * special.direction);
    ctx.imageSmoothingEnabled = true;
    drawSprite(ctx, { sheet, frame: look.idle[0], x: 0, y: 70, facing: special.direction, scale: form.scale, flash });
    ctx.restore();
    return;
  }
  if (special?.name === 'dash' || special?.name === 'uppercut') {
    for (let trail = 3; trail >= 1; trail--) {
      drawSprite(ctx, { sheet, frame, x: player.x - player.facing * trail * 22, y: player.y + (special.name === 'uppercut' ? trail * 16 : 0), facing: player.facing, scale: form.scale, alpha: 0.12 * (4 - trail), tint: look.tint });
    }
  }
  drawSprite(ctx, { sheet, frame, x: player.x, y: player.y, facing: player.facing, scale: form.scale, flash, tint: look.tint });
  ctx.restore();
}

function drawDragon(ctx, player, { flash }) {
  drawSprite(ctx, { sheet: 'dragon', frame: pickFrame({ frames: [0, 1, 2, 3, 4, 5, 6, 7, 8], fps: 12, time: player.animTime }), x: player.x, y: player.y - 30, facing: player.facing, scale: forms.weredragon.scale, flash });
  if (player.special?.name === 'aura') {
    // A storm of shrieking skulls circling the dragon.
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const glow = ctx.createRadialGradient(player.x, player.y - 30, 10, player.x, player.y - 30, 130);
    glow.addColorStop(0, 'rgba(90,20,140,0.4)');
    glow.addColorStop(1, 'rgba(30,0,60,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(player.x - 130, player.y - 160, 260, 260);
    ctx.restore();
    for (let i = 0; i < 6; i++) {
      const angle = player.animTime * 7 + (i / 6) * Math.PI * 2;
      drawSprite(ctx, { sheet: 'skull', frame: i % 4, x: player.x + Math.cos(angle) * 100, y: player.y - 30 + Math.sin(angle) * 60, facing: Math.sin(angle) > 0 ? 1 : -1, scale: 0.5, alpha: 0.85, tint: 'grayscale(1) sepia(1) hue-rotate(220deg) saturate(4) brightness(0.6) contrast(1.3)' });
    }
  }
}

let meltCanvas;

export function drawPlayer(ctx, player) {
  const form = forms[player.form];
  if (player.dead) {
    const progress = player.bloodPool ?? 0;
    if (progress >= 1) return;
    meltCanvas ??= document.createElement('canvas');
    if (meltCanvas.width !== 240) {
      meltCanvas.width = 240;
      meltCanvas.height = 200;
    }
    const paint = meltCanvas.getContext('2d');
    paint.clearRect(0, 0, 240, 200);
    paint.imageSmoothingEnabled = false;
    const pose = { ...player, x: 120, y: 180, hurtTimer: 0.2, animTime: 0 };
    if (player.form === 'human') drawSprite(paint, { sheet: heroes[player.heroIndex].sheet, frame: A.hurt[2], x: 120, y: 180, facing: player.facing, scale: form.scale });
    else if (player.isFlying) drawDragon(paint, pose, { flash: false });
    else drawBeast(paint, pose, { flash: false });
    paint.globalCompositeOperation = 'source-atop';
    paint.fillStyle = `rgba(145, 0, 12, ${Math.min(0.96, progress * 2)})`;
    paint.fillRect(0, 0, 240, 200);
    paint.globalCompositeOperation = 'source-over';
    ctx.save();
    ctx.beginPath();
    ctx.rect(player.x - 140, player.y - 180, 280, 185);
    ctx.clip();
    for (let x = 0; x < 240; x += 3) {
      const flow = progress * (1.25 + 0.23 * Math.sin(x * 3.7) + 0.13 * Math.sin(x * 0.23));
      const height = Math.round(200 * Math.max(0, 1 - flow * 0.76));
      const y = player.y - height * 0.9 + flow * 65;
      ctx.drawImage(meltCanvas, x, 0, 3, 200, Math.round(player.x + x - 120), Math.round(y), 3, height);
    }
    ctx.restore();
    return;
  }
  if (player.riseProgress === 1 && player.invulnTimer > 0 && Math.floor(player.invulnTimer * 16) % 2 === 0) return;
  const shadowScale = Math.max(0.3, 1 - (GROUND_Y - player.y) / 400);
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath();
  ctx.ellipse(player.x, GROUND_Y + 2, (form.body.w * 0.7 + 10) * shadowScale, 6 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();
  const flash = player.hurtTimer > 0.25;
  if (player.furyTimer > 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = Math.min(1, player.furyTimer) * (0.5 + Math.sin(player.animTime * 14) * 0.15);
    drawSpriteGlow(ctx, { x: player.x, y: player.y - 60, innerRadius: 6, radius: 110, color: 'rgba(255,120,40,0.7)' });
    ctx.restore();
  }
  if (player.form === 'human') drawHero(ctx, player, { flash });
  else if (player.form === 'weredragon') drawDragon(ctx, player, { flash });
  else drawBeast(ctx, player, { flash });
}
