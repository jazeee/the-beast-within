import { GROUND_Y, HEIGHT, WIDTH } from './constants.js';
import { drawParallax, drawProp, getImage } from './assets/sprite.js';
import { createRandom } from './util.js';

/**
 * Calls `paint` for every tile of a parallax layer that is on screen, with a stable per-tile random source.
 * @param {{ cameraX: number, parallax: number, tileWidth: number, seed: number, paint: (tile: { x: number, random: () => number }) => void }} options
 */
function forEachTile({ cameraX, parallax, tileWidth, seed, paint }) {
  const offset = cameraX * parallax;
  const first = Math.floor(offset / tileWidth) - 1;
  const last = Math.ceil((offset + WIDTH) / tileWidth) + 1;
  for (let index = first; index <= last; index++) paint({ x: Math.round(index * tileWidth - offset), random: createRandom(index * 7919 + seed) });
}

function fillGround(ctx, { image, cameraX, scale, y = GROUND_Y }) {
  const tile = getImage(image);
  const height = HEIGHT - y;
  const pattern = ctx.createPattern(tile, 'repeat');
  ctx.save();
  ctx.translate(-Math.round(cameraX) % Math.round(tile.width * scale), y);
  ctx.scale(scale, scale);
  ctx.fillStyle = pattern;
  ctx.fillRect(0, 0, (WIDTH + tile.width * scale * 2) / scale, height / scale + 1);
  ctx.restore();
}

function paintGraveyard(ctx, { cameraX }) {
  ctx.fillStyle = '#1a0a24';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  drawParallax(ctx, { image: 'graveyardBackground', cameraX, parallax: 0.05, y: 0, scale: 2.5, width: WIDTH });
  drawParallax(ctx, { image: 'graveyardMountains', cameraX, parallax: 0.15, y: GROUND_Y - 179 * 2.2 + 40, scale: 2.2, width: WIDTH });
  drawParallax(ctx, { image: 'graveyardHills', cameraX, parallax: 0.4, y: GROUND_Y - 123 * 2.5 + 40, scale: 2.5, width: WIDTH });
  forEachTile({
    cameraX,
    parallax: 0.75,
    tileWidth: 420,
    seed: 5,
    paint: ({ x, random }) => {
      if (random() < 0.5) drawProp(ctx, { image: random() < 0.5 ? 'graveyardTree1' : 'graveyardTree3', x: x + random() * 200, y: GROUND_Y + 6, scale: 2, facing: random() < 0.5 ? -1 : 1 });
    },
  });
  fillGround(ctx, { image: 'graveyardGround', cameraX, scale: 2.5 });
  forEachTile({
    cameraX,
    parallax: 1,
    tileWidth: 220,
    seed: 17,
    paint: ({ x, random }) => {
      const roll = random();
      const propX = x + random() * 160;
      if (roll < 0.45) drawProp(ctx, { image: ['graveyardStone1', 'graveyardStone2', 'graveyardStone3', 'graveyardStone4'][Math.floor(random() * 4)], x: propX, y: GROUND_Y + 8, scale: 2.4 });
      else if (roll < 0.6) drawProp(ctx, { image: 'graveyardStatue', x: propX, y: GROUND_Y + 8, scale: 2.4 });
      else if (roll < 0.8) drawProp(ctx, { image: random() < 0.5 ? 'graveyardBushLarge' : 'graveyardBushSmall', x: propX, y: GROUND_Y + 10, scale: 2.4 });
    },
  });
}

function paintCaverns(ctx, { cameraX }) {
  ctx.fillStyle = '#2a0a3a';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  drawParallax(ctx, { image: 'cavernsBackground', cameraX, parallax: 0.1, y: -10, scale: 3.1, width: WIDTH });
  drawParallax(ctx, { image: 'cavernsMiddle', cameraX, parallax: 0.35, y: -20, scale: 3.1, width: WIDTH });
  fillGround(ctx, { image: 'cavernsGround', cameraX, scale: 2.4 });
  ctx.fillStyle = 'rgba(20,0,40,0.35)';
  ctx.fillRect(0, GROUND_Y + 20, WIDTH, HEIGHT - GROUND_Y);
}

function paintPalace(ctx, { cameraX, time }) {
  drawParallax(ctx, { image: 'palaceBackground', cameraX, parallax: 0.04, y: 0, scale: 2.2, width: WIDTH });
  drawParallax(ctx, { image: 'palaceBack', cameraX, parallax: 0.15, y: -60, scale: 2.2, width: WIDTH });
  drawParallax(ctx, { image: 'palaceMiddle', cameraX, parallax: 0.4, y: -40, scale: 2.2, width: WIDTH });
  // The sandy front layer's surface sits ~182px down the 256px art; align it with the floor.
  ctx.fillStyle = '#6f6683';
  ctx.fillRect(0, GROUND_Y + 40, WIDTH, HEIGHT - GROUND_Y);
  drawParallax(ctx, { image: 'palaceFront', cameraX, parallax: 1, y: GROUND_Y - 186 * 2.2, scale: 2.2, width: WIDTH });
  // Shimmering caustics sell the underwater setting.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 6; i++) {
    const beamX = ((i * 210 - cameraX * 0.2 + Math.sin(time * 0.5 + i) * 30) % (WIDTH + 200)) - 100;
    const gradient = ctx.createLinearGradient(beamX, 0, beamX + 80, HEIGHT);
    gradient.addColorStop(0, 'rgba(120,220,255,0.12)');
    gradient.addColorStop(1, 'rgba(120,220,255,0)');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.moveTo(beamX, 0);
    ctx.lineTo(beamX + 50, 0);
    ctx.lineTo(beamX + 160, HEIGHT);
    ctx.lineTo(beamX + 90, HEIGHT);
    ctx.fill();
  }
  ctx.restore();
  for (let i = 0; i < 18; i++) {
    const bubbleX = (((i * 137 - cameraX * 0.6) % WIDTH) + WIDTH) % WIDTH;
    const bubbleY = HEIGHT - ((time * (30 + (i % 5) * 12) + i * 71) % HEIGHT);
    ctx.strokeStyle = 'rgba(200,250,255,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(bubbleX + Math.sin(time * 2 + i) * 6, bubbleY, 2 + (i % 3), 0, Math.PI * 2);
    ctx.stroke();
  }
}

function paintUnderworld(ctx, { cameraX, time }) {
  drawParallax(ctx, { image: 'underworldBackground', cameraX, parallax: 0.12, y: 0, scale: 2.25, width: WIDTH });
  forEachTile({
    cameraX,
    parallax: 0.45,
    tileWidth: 700,
    seed: 3,
    paint: ({ x, random }) => drawProp(ctx, { image: 'underworldRocks', x: x + random() * 300, y: GROUND_Y + 10, scale: 2.1, facing: random() < 0.5 ? 1 : -1 }),
  });
  fillGround(ctx, { image: 'underworldLava', cameraX, scale: 2, y: GROUND_Y - 6 });
  ctx.fillStyle = `rgba(255,${120 + Math.sin(time * 3) * 30},20,0.25)`;
  ctx.fillRect(0, GROUND_Y - 6, WIDTH, 6);
  for (let i = 0; i < 30; i++) {
    const emberX = (((i * 97 + time * 30 * (1 + (i % 3)) - cameraX * 0.3) % WIDTH) + WIDTH) % WIDTH;
    const emberY = HEIGHT - ((time * 40 * (1 + (i % 4)) + i * 53) % HEIGHT);
    ctx.fillStyle = `rgba(255,${120 + (i % 5) * 25},40,0.85)`;
    ctx.fillRect(Math.round(emberX), Math.round(emberY), 3, 3);
  }
}

function paintDomain(ctx, { cameraX, time }) {
  ctx.fillStyle = '#0c1a1c';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  drawParallax(ctx, { image: 'domainBackground', cameraX, parallax: 0.4, y: GROUND_Y - 304 * 1.75 + 40, scale: 1.75, width: WIDTH });
  fillGround(ctx, { image: 'domainGround', cameraX, scale: 2, y: GROUND_Y - 12 });
  forEachTile({
    cameraX,
    parallax: 1,
    tileWidth: 480,
    seed: 77,
    paint: ({ x, random }) => {
      if (random() < 0.6) drawProp(ctx, { image: 'domainBalustrade', x: x + 200, y: GROUND_Y - 4, scale: 2 });
    },
  });
  // Rare lightning flash outside the stained glass.
  if (Math.sin(time * 0.7) > 0.985) {
    ctx.fillStyle = 'rgba(220,240,255,0.18)';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
  }
}

export const backgroundPainters = {
  graveyard: paintGraveyard,
  caverns: paintCaverns,
  palace: paintPalace,
  underworld: paintUnderworld,
  domain: paintDomain,
};
