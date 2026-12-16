import { buildPose, drawFigure } from './rig.js';

/** Draws the sorcerer Neff in his robes, used in the pre-boss cutscene and title screen. */
export function drawNeff(ctx, { x, y, t, scale = 1, alpha = 1 }) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.shadowColor = '#b050ff';
  ctx.shadowBlur = 25;
  drawFigure(ctx, {
    x,
    y: y + Math.sin(t * 2) * 6,
    facing: -1,
    pose: buildPose({ name: 'cast', t, progress: 0.5 + Math.sin(t * 3) * 0.2 }),
    scale,
    skin: '#d8c0a8',
    skinDark: '#2a0a3a',
    limbWidth: 8,
    paintBehind: (c, { hip, shoulder }) => {
      c.fillStyle = '#2a0a3a';
      c.beginPath();
      c.moveTo(shoulder.x - 18, shoulder.y);
      c.lineTo(shoulder.x + 18, shoulder.y);
      c.lineTo(hip.x + 30 + Math.sin(t * 4) * 4, 0);
      c.lineTo(hip.x - 34 + Math.sin(t * 4 + 1) * 4, 0);
      c.fill();
    },
    paintTorso: (c, { hip, shoulder }) => {
      c.fillStyle = '#4a1a5a';
      c.beginPath();
      c.moveTo(shoulder.x - 15, shoulder.y);
      c.lineTo(shoulder.x + 15, shoulder.y);
      c.lineTo(hip.x + 26, 0);
      c.lineTo(hip.x - 26, 0);
      c.fill();
      c.fillStyle = '#ffd040';
      c.fillRect(hip.x - 15, hip.y - 4, 30, 4);
    },
    paintHead: (c) => {
      c.fillStyle = '#c8b098';
      c.beginPath();
      c.ellipse(2, 0, 9, 11, 0, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#ddd';
      c.beginPath();
      c.moveTo(-2, 6);
      c.lineTo(10, 6);
      c.lineTo(4, 28);
      c.fill();
      c.fillStyle = '#ff2020';
      c.fillRect(5, -3, 4, 2);
      c.fillStyle = '#4a1a5a';
      c.beginPath();
      c.moveTo(-14, 2);
      c.quadraticCurveTo(-6, -24, 8, -14);
      c.lineTo(14, -6);
      c.lineTo(10, -10);
      c.quadraticCurveTo(-2, -12, -10, 8);
      c.fill();
    },
  });
  ctx.restore();
}
