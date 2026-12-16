import { WIDTH, HEIGHT, GROUND_Y } from './constants.js';
import { createRandom } from './util.js';

function forEachTile(ctx, { cameraX, parallax, tileWidth, seed, paint }) {
  const offset = cameraX * parallax;
  const first = Math.floor(offset / tileWidth) - 1;
  const last = Math.ceil((offset + WIDTH) / tileWidth) + 1;
  for (let index = first; index <= last; index++) {
    const random = createRandom(index * 7919 + seed);
    paint({ x: index * tileWidth - offset, random, index });
  }
}

function fillSky(ctx, stops) {
  const gradient = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  stops.forEach(([at, color]) => gradient.addColorStop(at, color));
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
}

function drawStars(ctx, { cameraX, time, color = '#fff' }) {
  forEachTile(ctx, {
    cameraX,
    parallax: 0.02,
    tileWidth: 200,
    seed: 11,
    paint: ({ x, random }) => {
      for (let i = 0; i < 6; i++) {
        const twinkle = 0.4 + 0.6 * Math.abs(Math.sin(time * (1 + random()) + i));
        ctx.globalAlpha = twinkle;
        ctx.fillStyle = color;
        ctx.fillRect(x + random() * 200, random() * 260, 2, 2);
      }
    },
  });
  ctx.globalAlpha = 1;
}

function drawGround(ctx, { cameraX, top, bottom, edge }) {
  const gradient = ctx.createLinearGradient(0, GROUND_Y, 0, HEIGHT);
  gradient.addColorStop(0, top);
  gradient.addColorStop(1, bottom);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, GROUND_Y, WIDTH, HEIGHT - GROUND_Y);
  ctx.fillStyle = edge;
  ctx.fillRect(0, GROUND_Y, WIDTH, 4);
  forEachTile(ctx, {
    cameraX,
    parallax: 1,
    tileWidth: 60,
    seed: 3,
    paint: ({ x, random }) => {
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.fillRect(x + random() * 60, GROUND_Y + 10 + random() * 50, 8 + random() * 20, 3);
    },
  });
}

function paintGraveyard(ctx, { cameraX, time }) {
  fillSky(ctx, [[0, '#120a26'], [0.55, '#3d1f4f'], [0.8, '#7a3b52']]);
  drawStars(ctx, { cameraX, time });
  const moonX = 760 - cameraX * 0.03;
  ctx.shadowColor = '#fff6d0';
  ctx.shadowBlur = 50;
  ctx.fillStyle = '#f4ecc8';
  ctx.beginPath();
  ctx.arc(moonX, 110, 50, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(200,190,150,0.35)';
  ctx.beginPath();
  ctx.arc(moonX - 15, 100, 10, 0, Math.PI * 2);
  ctx.arc(moonX + 18, 125, 7, 0, Math.PI * 2);
  ctx.fill();

  forEachTile(ctx, {
    cameraX,
    parallax: 0.15,
    tileWidth: 420,
    seed: 21,
    paint: ({ x, random }) => {
      ctx.fillStyle = '#26163a';
      const height = 120 + random() * 80;
      ctx.beginPath();
      ctx.moveTo(x, GROUND_Y - 40);
      ctx.quadraticCurveTo(x + 210, GROUND_Y - 40 - height * 1.6, x + 420, GROUND_Y - 40);
      ctx.fill();
    },
  });

  forEachTile(ctx, {
    cameraX,
    parallax: 0.35,
    tileWidth: 520,
    seed: 37,
    paint: ({ x, random }) => {
      if (random() < 0.35) return;
      ctx.fillStyle = '#3a2a4c';
      const baseX = x + random() * 200;
      const columns = 3 + Math.floor(random() * 4);
      for (let i = 0; i < columns; i++) {
        const columnHeight = 90 + random() * 90;
        const broken = random() < 0.4;
        ctx.fillRect(baseX + i * 38, GROUND_Y - 20 - columnHeight, 20, columnHeight);
        ctx.fillRect(baseX + i * 38 - 4, GROUND_Y - 20 - columnHeight - 8, 28, 8);
        if (!broken && i < columns - 1) ctx.fillRect(baseX + i * 38 - 4, GROUND_Y - 20 - columnHeight - 18, 46, 10);
      }
    },
  });

  forEachTile(ctx, {
    cameraX,
    parallax: 0.6,
    tileWidth: 300,
    seed: 53,
    paint: ({ x, random }) => {
      if (random() < 0.5) return;
      const treeX = x + random() * 200;
      ctx.strokeStyle = '#1b1024';
      ctx.lineCap = 'round';
      const drawBranch = (bx, by, angle, length, width) => {
        if (width < 1.2) return;
        const ex = bx + Math.sin(angle) * length;
        const ey = by - Math.cos(angle) * length;
        ctx.lineWidth = width;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(ex, ey);
        ctx.stroke();
        drawBranch(ex, ey, angle - 0.5 - random() * 0.3, length * 0.7, width * 0.65);
        drawBranch(ex, ey, angle + 0.4 + random() * 0.3, length * 0.7, width * 0.65);
      };
      drawBranch(treeX, GROUND_Y, (random() - 0.5) * 0.3, 70 + random() * 30, 12);
    },
  });

  drawGround(ctx, { cameraX, top: '#2d3a24', bottom: '#11160d', edge: '#4a5e32' });

  forEachTile(ctx, {
    cameraX,
    parallax: 1,
    tileWidth: 180,
    seed: 71,
    paint: ({ x, random }) => {
      if (random() < 0.4) return;
      const stoneX = x + random() * 120;
      const stoneHeight = 36 + random() * 30;
      ctx.fillStyle = '#6c6a78';
      ctx.beginPath();
      ctx.moveTo(stoneX, GROUND_Y + 4);
      ctx.lineTo(stoneX, GROUND_Y - stoneHeight + 14);
      ctx.arc(stoneX + 15, GROUND_Y - stoneHeight + 14, 15, Math.PI, 0);
      ctx.lineTo(stoneX + 30, GROUND_Y + 4);
      ctx.fill();
      ctx.fillStyle = '#4a4856';
      ctx.fillRect(stoneX + 13, GROUND_Y - stoneHeight + 10, 4, 18);
      ctx.fillRect(stoneX + 8, GROUND_Y - stoneHeight + 15, 14, 4);
    },
  });
}

function paintCaverns(ctx, { cameraX, time }) {
  fillSky(ctx, [[0, '#05070f'], [0.6, '#0e1a2e'], [1, '#13263a']]);
  forEachTile(ctx, {
    cameraX,
    parallax: 0.25,
    tileWidth: 140,
    seed: 101,
    paint: ({ x, random }) => {
      ctx.fillStyle = '#0c1424';
      const length = 60 + random() * 120;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 70, length);
      ctx.lineTo(x + 140, 0);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x + 20, GROUND_Y);
      ctx.lineTo(x + 70, GROUND_Y - length * 0.8);
      ctx.lineTo(x + 120, GROUND_Y);
      ctx.fill();
    },
  });
  forEachTile(ctx, {
    cameraX,
    parallax: 0.55,
    tileWidth: 260,
    seed: 131,
    paint: ({ x, random }) => {
      const crystalX = x + random() * 200;
      const hue = 170 + random() * 60;
      const glow = 0.5 + 0.5 * Math.sin(time * 2 + crystalX);
      ctx.shadowColor = `hsl(${hue},90%,60%)`;
      ctx.shadowBlur = 20 * glow;
      ctx.fillStyle = `hsla(${hue},80%,${45 + glow * 15}%,0.9)`;
      for (let i = 0; i < 3; i++) {
        const height = 30 + random() * 50;
        const crystalLeft = crystalX + i * 14 - 14;
        ctx.beginPath();
        ctx.moveTo(crystalLeft, GROUND_Y);
        ctx.lineTo(crystalLeft + 6 + (i - 1) * 6, GROUND_Y - height);
        ctx.lineTo(crystalLeft + 14, GROUND_Y);
        ctx.fill();
      }
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#1a2438';
      const tipLength = 50 + random() * 90;
      ctx.beginPath();
      ctx.moveTo(x + 100, 0);
      ctx.lineTo(x + 125, tipLength);
      ctx.lineTo(x + 150, 0);
      ctx.fill();
      const dripY = (time * 200 + random() * 400) % 400;
      ctx.fillStyle = '#7fb6ff';
      ctx.fillRect(x + 124, tipLength + dripY, 2, 6);
    },
  });
  drawGround(ctx, { cameraX, top: '#23324a', bottom: '#080c16', edge: '#3c5272' });
}

function paintPalace(ctx, { cameraX, time }) {
  fillSky(ctx, [[0, '#04201c'], [0.6, '#0b3a32'], [1, '#165046']]);
  forEachTile(ctx, {
    cameraX,
    parallax: 0.1,
    tileWidth: 160,
    seed: 201,
    paint: ({ x, random }) => {
      ctx.globalAlpha = 0.08;
      ctx.fillStyle = '#bff';
      const sway = Math.sin(time + random() * 6) * 20;
      ctx.beginPath();
      ctx.moveTo(x + sway, 0);
      ctx.lineTo(x + 40 + sway, 0);
      ctx.lineTo(x + 90, HEIGHT);
      ctx.lineTo(x + 60, HEIGHT);
      ctx.fill();
      ctx.globalAlpha = 1;
    },
  });
  forEachTile(ctx, {
    cameraX,
    parallax: 0.35,
    tileWidth: 240,
    seed: 223,
    paint: ({ x }) => {
      ctx.fillStyle = '#0f4a40';
      ctx.fillRect(x + 30, 60, 40, GROUND_Y - 60);
      ctx.fillRect(x + 20, 50, 60, 16);
      ctx.fillRect(x + 20, GROUND_Y - 20, 60, 20);
      ctx.strokeStyle = '#0f4a40';
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.arc(x + 170, 60, 100, Math.PI, 0);
      ctx.stroke();
    },
  });
  forEachTile(ctx, {
    cameraX,
    parallax: 0.7,
    tileWidth: 220,
    seed: 241,
    paint: ({ x, random }) => {
      if (random() < 0.5) {
        const statueX = x + random() * 140;
        ctx.fillStyle = '#4f7c6e';
        ctx.fillRect(statueX - 22, GROUND_Y - 30, 44, 30);
        ctx.beginPath();
        ctx.arc(statueX, GROUND_Y - 80, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(statueX - 12, GROUND_Y - 68, 24, 38);
      }
      ctx.strokeStyle = '#2f8a4c';
      ctx.lineWidth = 5;
      for (let i = 0; i < 3; i++) {
        const weedX = x + random() * 220;
        const weedHeight = 40 + random() * 60;
        ctx.beginPath();
        ctx.moveTo(weedX, GROUND_Y);
        ctx.quadraticCurveTo(weedX + Math.sin(time * 2 + weedX) * 14, GROUND_Y - weedHeight / 2, weedX + Math.sin(time * 2.4 + weedX) * 10, GROUND_Y - weedHeight);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(200,255,255,0.4)';
      const bubbleY = GROUND_Y - ((time * 60 + random() * 500) % 500);
      ctx.beginPath();
      ctx.arc(x + random() * 220 + Math.sin(time * 3) * 4, bubbleY, 3, 0, Math.PI * 2);
      ctx.fill();
    },
  });
  drawGround(ctx, { cameraX, top: '#4b6a5c', bottom: '#14231e', edge: '#8fb3a0' });
  forEachTile(ctx, {
    cameraX,
    parallax: 1,
    tileWidth: 64,
    seed: 0,
    paint: ({ x }) => {
      ctx.strokeStyle = 'rgba(0,0,0,0.3)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x, GROUND_Y + 4, 64, 30);
    },
  });
}

function paintUnderworld(ctx, { cameraX, time }) {
  fillSky(ctx, [[0, '#1a0204'], [0.6, '#5a0d08'], [1, '#b33a10']]);
  forEachTile(ctx, {
    cameraX,
    parallax: 0.2,
    tileWidth: 300,
    seed: 301,
    paint: ({ x, random }) => {
      ctx.fillStyle = '#2a0505';
      const height = 150 + random() * 120;
      ctx.beginPath();
      ctx.moveTo(x, GROUND_Y);
      ctx.lineTo(x + 100 + random() * 40, GROUND_Y - height);
      ctx.lineTo(x + 180, GROUND_Y - height * 0.6);
      ctx.lineTo(x + 300, GROUND_Y);
      ctx.fill();
    },
  });
  forEachTile(ctx, {
    cameraX,
    parallax: 0.5,
    tileWidth: 200,
    seed: 331,
    paint: ({ x, random }) => {
      ctx.fillStyle = '#1a0303';
      for (let i = 0; i < 4; i++) {
        const spikeX = x + random() * 200;
        const height = 40 + random() * 80;
        ctx.beginPath();
        ctx.moveTo(spikeX - 10, GROUND_Y);
        ctx.lineTo(spikeX, GROUND_Y - height);
        ctx.lineTo(spikeX + 10, GROUND_Y);
        ctx.fill();
      }
      const flameX = x + random() * 200;
      const flicker = Math.sin(time * 12 + flameX) * 6;
      ctx.fillStyle = 'rgba(255,140,20,0.8)';
      ctx.beginPath();
      ctx.moveTo(flameX - 12, GROUND_Y);
      ctx.quadraticCurveTo(flameX, GROUND_Y - 60 - flicker, flameX + 12, GROUND_Y);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,230,80,0.9)';
      ctx.beginPath();
      ctx.moveTo(flameX - 6, GROUND_Y);
      ctx.quadraticCurveTo(flameX, GROUND_Y - 30 - flicker, flameX + 6, GROUND_Y);
      ctx.fill();
    },
  });
  for (let i = 0; i < 30; i++) {
    const emberX = (i * 97 + time * 30 * (1 + (i % 3))) % WIDTH;
    const emberY = HEIGHT - ((time * 40 * (1 + (i % 4)) + i * 53) % HEIGHT);
    ctx.fillStyle = `rgba(255,${120 + (i % 5) * 25},40,0.8)`;
    ctx.fillRect(emberX, emberY, 2, 2);
  }
  drawGround(ctx, { cameraX, top: '#3a120a', bottom: '#120202', edge: '#ff6a1a' });
  ctx.fillStyle = `rgba(255,${90 + Math.sin(time * 3) * 30},20,0.5)`;
  ctx.fillRect(0, GROUND_Y + 2, WIDTH, 3);
}

function paintDomain(ctx, { cameraX, time }) {
  fillSky(ctx, [[0, '#000'], [0.5, '#1a0530'], [1, '#3d0e4a']]);
  drawStars(ctx, { cameraX, time, color: '#d0a0ff' });
  const strike = Math.sin(time * 0.7) > 0.985;
  if (strike) {
    ctx.fillStyle = 'rgba(220,200,255,0.25)';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
  }
  ctx.strokeStyle = 'rgba(180,80,255,0.15)';
  ctx.lineWidth = 2;
  for (let ring = 0; ring < 5; ring++) {
    ctx.beginPath();
    ctx.ellipse(WIDTH / 2, 160, 120 + ring * 70 + Math.sin(time + ring) * 10, 30 + ring * 14, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  forEachTile(ctx, {
    cameraX,
    parallax: 0.3,
    tileWidth: 340,
    seed: 401,
    paint: ({ x, random }) => {
      const rockX = x + random() * 200;
      const rockY = 140 + random() * 160 + Math.sin(time + rockX) * 10;
      const size = 30 + random() * 40;
      ctx.fillStyle = '#2a1238';
      ctx.beginPath();
      ctx.moveTo(rockX - size, rockY);
      ctx.lineTo(rockX + size, rockY);
      ctx.lineTo(rockX + size * 0.3, rockY + size * 1.2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#4a2560';
      ctx.fillRect(rockX - size, rockY - 4, size * 2, 6);
    },
  });
  forEachTile(ctx, {
    cameraX,
    parallax: 0.65,
    tileWidth: 260,
    seed: 431,
    paint: ({ x, random }) => {
      if (random() < 0.5) return;
      const pillarX = x + random() * 180;
      ctx.fillStyle = '#20102c';
      ctx.fillRect(pillarX, GROUND_Y - 200, 26, 200);
      ctx.fillStyle = `rgba(200,120,255,${0.4 + 0.4 * Math.sin(time * 3 + pillarX)})`;
      ctx.beginPath();
      ctx.arc(pillarX + 13, GROUND_Y - 215, 9, 0, Math.PI * 2);
      ctx.fill();
    },
  });
  drawGround(ctx, { cameraX, top: '#2a1638', bottom: '#050208', edge: '#a050ff' });
}

export const backgroundPainters = {
  graveyard: paintGraveyard,
  caverns: paintCaverns,
  palace: paintPalace,
  underworld: paintUnderworld,
  domain: paintDomain,
};
