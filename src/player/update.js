import { GRAVITY, GROUND_Y } from '../constants.js';
import { clamp, isDefined } from '../util.js';
import { forms } from './forms.js';
import { pressMelee, updateMelee, updateSpecial, useBeastSpecial } from './attacks.js';
import { switchBeast } from '../transform.js';

export function updatePlayer(world, dt) {
  const { player, input } = world;
  const canControl = player.hurtTimer <= 0 && !player.dead && !world.controlsLocked;
  if (canControl && input.wasPressed('switchBeast')) switchBeast(world);
  const form = forms[player.form];
  player.animTime += dt;
  player.invulnTimer = Math.max(0, player.invulnTimer - dt);
  player.hurtTimer = Math.max(0, player.hurtTimer - dt);
  player.cooldown = Math.max(0, player.cooldown - dt);
  player.castTimer = Math.max(0, (player.castTimer ?? 0) - dt);
  player.pumpTimer = Math.max(0, player.pumpTimer - dt);
  player.furyTimer = Math.max(0, (player.furyTimer ?? 0) - dt);
  player.crouchTime = player.crouching ? (player.crouchTime ?? 0) + dt : 0;
  player.isFlying = Boolean(form.canFly);
  player.h = player.crouching ? form.body.crouchH : form.body.h;
  player.w = form.body.w;

  const attack = player.attack;
  // During a swing's wind-up and hit frames the player keeps facing the target; once it recovers they may turn freely.
  const isSwinging = isDefined(attack) && attack.timer <= attack.active[1] && attack.name !== 'jumpKick';
  const isDashing = player.special?.name === 'dash';
  let moveX = 0;
  if (canControl) moveX = (input.isDown('right') ? 1 : 0) - (input.isDown('left') ? 1 : 0);

  if (player.isFlying) {
    const moveY = canControl ? (input.isDown('down') ? 1 : 0) - (input.isDown('up') ? 1 : 0) : 0;
    if (moveX !== 0 && !isDashing) player.facing = moveX;
    if (player.hurtTimer <= 0) {
      player.vx = moveX * form.speed;
      player.vy = moveY * form.speed * 0.85;
    } else {
      player.vx *= 0.9;
      player.vy *= 0.9;
    }
    player.crouching = false;
    player.onGround = false;
    if (canControl && input.wasPressed('punch')) useBeastSpecial(world, 'ranged');
    if (canControl && input.wasPressed('kick')) useBeastSpecial(world, 'movement');
    player.x += player.vx * dt;
    player.y = clamp(player.y + player.vy * dt, 160, GROUND_Y - 20);
  } else {
    player.crouching = canControl && player.onGround && input.isDown('down') && !isDashing;
    if (canControl && !isDashing) {
      if (moveX !== 0 && !isSwinging) player.facing = moveX;
      if (player.hurtTimer <= 0) {
        const target = player.crouching ? 0 : moveX * form.speed * (isSwinging ? 0.55 : 1);
        player.vx = player.onGround ? target : player.vx + (target - player.vx) * Math.min(1, dt * 6);
      }
      // Up doubles as the aim-up modifier: it jumps after a brief hold or on release, unless an attack claimed it first.
      if (input.wasPressed('up')) player.upHold = { time: 0, used: false };
      if (isDefined(player.upHold)) {
        player.upHold.time += dt;
        if (input.wasPressed('punch') || input.wasPressed('kick')) player.upHold.used = true;
      }
      const isUpJump = isDefined(player.upHold) && !player.upHold.used && (input.wasReleased('up') || player.upHold.time >= 0.12);
      if (isUpJump || !input.isDown('up')) player.upHold = isUpJump ? { ...player.upHold, used: true } : undefined;
      if ((input.wasPressed('jump') || isUpJump) && player.onGround && !input.isDown('down')) {
        player.vy = -form.jump;
        player.onGround = false;
        world.audio.play('jump');
      }
    } else if (player.onGround && player.hurtTimer <= 0 && !isDashing) {
      player.vx *= 0.7;
    }

    if (canControl) {
      if (player.form === 'human') {
        if (input.wasPressed('punch')) pressMelee(world, { button: 'punch', direction: moveX });
        else if (input.wasPressed('kick')) pressMelee(world, { button: 'kick', direction: moveX });
      } else {
        if (input.wasPressed('punch')) useBeastSpecial(world, 'ranged');
        if (input.wasPressed('kick')) useBeastSpecial(world, 'movement');
      }
    }

    player.vy += GRAVITY * dt;
    player.x += player.vx * dt;
    player.y += player.vy * dt;
    if (player.y >= GROUND_Y) {
      player.y = GROUND_Y;
      player.vy = 0;
      player.onGround = true;
    } else {
      player.onGround = false;
    }
  }

  player.x = clamp(player.x, world.cameraX + 30, world.cameraX + 930);
  if (player.form === 'hellBeast' && player.onGround) {
    player.stride = ((player.stride ?? 0) + Math.abs(player.vx) * dt / 162) % 1;
  }
  updateMelee(world, dt);
  updateSpecial(world, dt);
}
