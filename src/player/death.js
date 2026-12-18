import { GRAVITY, GROUND_Y, WIDTH } from '../constants.js';
import { spawnGore } from '../particles.js';
import { clamp } from '../util.js';

export function updateDyingPlayer(world, dt) {
  const player = world.player;
  player.vy += GRAVITY * dt;
  player.y = Math.min(GROUND_Y, player.y + player.vy * dt);
  player.x = clamp(player.x + player.vx * dt, world.cameraX + 45, world.cameraX + WIDTH - 45);
  if (player.y < GROUND_Y) return;
  if (player.vy > 300) world.shake = 8;
  player.vy = 0;
  player.vx *= 0.85;
  player.deathTime += dt;
  player.bloodPool = Math.min(1, player.deathTime / 1.65);
  if (player.bloodPool < 1 && Math.random() < 0.32) {
    const x = player.x + (Math.random() - 0.5) * (24 + player.bloodPool * 70);
    const y = GROUND_Y - player.h * (1 - player.bloodPool) * Math.random();
    spawnGore(world, { x, y, amount: 0.12, bone: false });
  }
}
