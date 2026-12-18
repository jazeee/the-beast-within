import { GROUND_Y } from './constants.js';
import { createRandom } from './util.js';

const textures = new Map();

function drawStain(ctx, { x, y, width, height, variant, flesh = false }) {
  // Cache the grain as well as the silhouette so the texture never flickers during camera motion.
  if (!textures.has(variant)) {
    const random = createRandom(variant + 241);
    const stain = document.createElement('canvas');
    stain.width = 96;
    stain.height = 36;
    const paint = stain.getContext('2d');
    const lobes = Array.from({ length: 13 }, () => ({
      x: 26 + random() * 44, y: 14 + random() * 8, radius: 3 + random() * 6,
    }));
    for (let row = 0; row < 36; row++) {
      for (let col = 0; col < 96; col++) {
        let depth = 7 - Math.hypot((col - 48) / 3.4, row - 18);
        for (const lobe of lobes) {
          depth = Math.max(depth, lobe.radius - Math.hypot((col - lobe.x) * 0.8, row - lobe.y));
        }
        if (depth < random() * 2 - 1) continue;
        const grain = random() * 2 + Math.sin(col * 0.35 + row);
        paint.fillStyle = depth < 1 ? '#39020c' : depth + grain > 6 ? '#630414' : grain > 1.3 ? '#b21721' : '#900a1a';
        if (depth < 3 && grain > 2.7) paint.fillStyle = '#ec6252';
        paint.fillRect(col, row, 1, 1);
      }
    }
    for (let i = 0; i < 38; i++) {
      const angle = random() * Math.PI * 2;
      const distance = 0.6 + random() * 0.4;
      paint.fillStyle = random() < 0.5 ? '#780417' : '#b21923';
      paint.fillRect(Math.round(47 + Math.cos(angle) * 45 * distance), Math.round(17 + Math.sin(angle) * 16 * distance), 1 + Math.floor(random() * 4), 1 + Math.floor(random() * 2));
    }
    textures.set(variant, stain);
  }
  ctx.drawImage(textures.get(variant), Math.round(x - width / 2), Math.round(y - height / 2), width, height);
  if (flesh) {
    const random = createRandom(variant + 600);
    for (let i = 0; i < 3; i++) {
      const left = Math.round(x + random() * 10 - 6);
      const top = Math.round(y - random() * 4);
      const size = 3 + Math.floor(random() * 5);
      for (let col = 0; col < size; col++) {
        const height = Math.round(1 + random() * 2 + 3 * Math.sin(Math.PI * col / size));
        ctx.fillStyle = '#380313';
        ctx.fillRect(left + col, top - height, 1, height + 2);
        ctx.fillStyle = random() < 0.5 ? '#a22a36' : '#852031';
        ctx.fillRect(left + col, top - height, 1, height - 1);
        if (random() < 0.45) {
          ctx.fillStyle = '#e88470';
          ctx.fillRect(left + col, top - height, 1, 1);
        }
      }
    }
  }
}

export function drawFloorSplatter(ctx, world) {
  ctx.save();
  for (const decal of world.decals) {
    ctx.globalAlpha = Math.min(0.94, (30 - decal.age) / 5);
    drawStain(ctx, decal);
  }
  const { x, bloodPool = 0 } = world.player;
  if (bloodPool > 0) {
    ctx.globalAlpha = 0.94;
    drawStain(ctx, { x, y: GROUND_Y + 10, width: 52 + bloodPool * 160, height: 16 + bloodPool * 28, variant: 24 });
  }
  ctx.restore();
}
