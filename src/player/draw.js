import { buildPose, drawFigure } from '../rig.js';
import { isDefined } from '../util.js';
import { forms } from './forms.js';

function choosePoseName(player) {
  if (player.hurtTimer > 0) return 'hurt';
  if (isDefined(player.attack)) return player.attack.name;
  if (player.castTimer > 0) return 'cast';
  if (player.special?.name === 'dash') return 'kick';
  if (player.special?.name === 'uppercut') return 'jump';
  if (player.crouching) return 'crouch';
  if (!player.onGround) return 'jump';
  if (Math.abs(player.vx) > 10) return 'walk';
  return 'idle';
}

function paintHumanHead(ctx) {
  ctx.fillStyle = '#e0a878';
  ctx.beginPath();
  ctx.ellipse(2, 0, 10, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5a3418';
  ctx.beginPath();
  ctx.arc(-1, -4, 11, Math.PI * 0.9, Math.PI * 2.05);
  ctx.fill();
  ctx.fillRect(-11, -4, 6, 14);
  ctx.fillStyle = '#c42020';
  ctx.fillRect(-10, -7, 21, 3);
  ctx.fillStyle = '#111';
  ctx.fillRect(7, -2, 3, 2);
}

function createBeastHeadPainter({ fur, dark, eye, snout = 14, ears = 'pointed', mane }) {
  return (ctx) => {
    if (isDefined(mane)) {
      ctx.fillStyle = mane;
      ctx.beginPath();
      ctx.arc(-4, 2, 17, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = fur;
    ctx.beginPath();
    ctx.ellipse(0, 0, 13, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(4, -6);
    ctx.lineTo(10 + snout, 0);
    ctx.lineTo(8 + snout, 6);
    ctx.lineTo(2, 10);
    ctx.fill();
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.arc(10 + snout, 1, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = fur;
    if (ears === 'pointed') {
      ctx.beginPath();
      ctx.moveTo(-8, -8);
      ctx.lineTo(-6, -24);
      ctx.lineTo(2, -10);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(-6, -11, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.moveTo(6 + snout * 0.5, 6);
    ctx.lineTo(8 + snout * 0.5, 11);
    ctx.lineTo(10 + snout * 0.5, 6);
    ctx.fill();
    ctx.fillStyle = eye;
    ctx.shadowColor = eye;
    ctx.shadowBlur = 8;
    ctx.fillRect(4, -5, 5, 3);
    ctx.shadowBlur = 0;
  };
}

function createStripePainter(color) {
  return (ctx, { hip, shoulder, perpendicular }) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    for (let i = 1; i < 5; i++) {
      const t = i / 5;
      const cx = hip.x + (shoulder.x - hip.x) * t;
      const cy = hip.y + (shoulder.y - hip.y) * t;
      ctx.beginPath();
      ctx.moveTo(cx - perpendicular.x * 10, cy - perpendicular.y * 10);
      ctx.lineTo(cx + perpendicular.x * 4, cy + perpendicular.y * 4 + 3);
      ctx.stroke();
    }
  };
}

function paintLoincloth(color) {
  return (ctx, { hip }) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(hip.x - 11, hip.y - 4);
    ctx.lineTo(hip.x + 11, hip.y - 4);
    ctx.lineTo(hip.x + 8, hip.y + 14);
    ctx.lineTo(hip.x - 6, hip.y + 12);
    ctx.fill();
  };
}

function paintTail(color, length = 30) {
  return (ctx, { hip }) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(hip.x - 6, hip.y);
    ctx.quadraticCurveTo(hip.x - length, hip.y - 4, hip.x - length * 1.1, hip.y - length * 0.6);
    ctx.stroke();
  };
}

const humanoidLooks = {
  werewolf: { skin: '#8a6a50', skinDark: '#5e4634', limbWidth: 12, shoulderWidth: 36, paintHead: createBeastHeadPainter({ fur: '#8a6a50', dark: '#222', eye: '#ffe040' }), paintBehind: paintTail('#6e5440'), paintHips: paintLoincloth('#3a2a6a') },
  werebear: { skin: '#9aa4b8', skinDark: '#6a7488', limbWidth: 15, shoulderWidth: 44, hipWidth: 26, paintHead: createBeastHeadPainter({ fur: '#9aa4b8', dark: '#333', eye: '#ff3030', snout: 8, ears: 'round' }), paintHips: paintLoincloth('#4a2e1a') },
  weretiger: { skin: '#e0841c', skinDark: '#a85c10', limbWidth: 12, shoulderWidth: 36, paintHead: createBeastHeadPainter({ fur: '#e0841c', dark: '#222', eye: '#60ff60', snout: 7, ears: 'round', mane: '#f4e0b0' }), paintTorso: createStripePainter('#2a1408'), paintBehind: paintTail('#e0841c', 36), paintHips: paintLoincloth('#202020') },
  goldenWerewolf: { skin: '#f0c030', skinDark: '#b88a18', limbWidth: 12, shoulderWidth: 38, paintHead: createBeastHeadPainter({ fur: '#f0c030', dark: '#5a3a00', eye: '#ff3030' }), paintBehind: paintTail('#d8a820'), paintHips: paintLoincloth('#6a1010') },
};

function drawDragon(ctx, player) {
  const flap = Math.sin(player.animTime * 9);
  ctx.save();
  ctx.translate(player.x, player.y - 60);
  ctx.scale(player.facing * 1.15, 1.15);
  ctx.fillStyle = '#2a4a8a';
  ctx.beginPath();
  ctx.moveTo(-10, -10);
  ctx.quadraticCurveTo(-30, -60 - flap * 30, -70, -40 - flap * 40);
  ctx.lineTo(-50, -20 - flap * 10);
  ctx.lineTo(-60, -5 - flap * 15);
  ctx.lineTo(-30, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#3c6cc0';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-20, 6);
  ctx.quadraticCurveTo(-55, 20 + Math.sin(player.animTime * 4) * 10, -80, 4);
  ctx.stroke();
  ctx.fillStyle = '#3c6cc0';
  ctx.beginPath();
  ctx.ellipse(0, 0, 34, 18, -0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#9ec0f0';
  ctx.beginPath();
  ctx.ellipse(4, 8, 24, 8, -0.1, 0, Math.PI);
  ctx.fill();
  ctx.fillStyle = '#3c6cc0';
  ctx.beginPath();
  ctx.moveTo(22, -10);
  ctx.quadraticCurveTo(36, -26, 46, -26);
  ctx.lineTo(66, -18);
  ctx.lineTo(48, -10);
  ctx.lineTo(30, 2);
  ctx.fill();
  ctx.fillStyle = '#ffe040';
  ctx.shadowColor = '#ffe040';
  ctx.shadowBlur = 8;
  ctx.fillRect(46, -24, 4, 3);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#e8e8e8';
  ctx.beginPath();
  ctx.moveTo(40, -30);
  ctx.lineTo(34, -42);
  ctx.lineTo(44, -28);
  ctx.fill();
  ctx.strokeStyle = '#2a4a8a';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(10, 12);
  ctx.lineTo(16, 28);
  ctx.moveTo(-12, 12);
  ctx.lineTo(-8, 28);
  ctx.stroke();
  ctx.fillStyle = '#1e3a70';
  ctx.beginPath();
  ctx.moveTo(4, -12);
  ctx.quadraticCurveTo(-10, -70 - flap * 40, -55, -60 - flap * 50);
  ctx.lineTo(-38, -36 - flap * 20);
  ctx.lineTo(-44, -20 - flap * 22);
  ctx.lineTo(-14, -6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  if (player.special?.name === 'aura') {
    ctx.strokeStyle = '#bff';
    ctx.shadowColor = '#6cf';
    ctx.shadowBlur = 16;
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      const angle = Math.random() * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(player.x, player.y - 70);
      let x = player.x;
      let y = player.y - 70;
      for (let segment = 0; segment < 5; segment++) {
        x += Math.cos(angle) * 18 + (Math.random() - 0.5) * 16;
        y += Math.sin(angle) * 18 + (Math.random() - 0.5) * 16;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.shadowBlur = 0;
  }
}

export function drawPlayer(ctx, player) {
  if (player.invulnTimer > 0 && Math.floor(player.invulnTimer * 20) % 2 === 0 && !player.dead) return;
  const form = forms[player.form];

  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(player.x, 472, 30 * form.scale, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  if (player.form === 'weredragon') {
    drawDragon(ctx, player);
    return;
  }

  const special = player.special;
  const poseName = choosePoseName(player);
  const pose = buildPose({ name: poseName, t: player.animTime, progress: isDefined(player.attack) ? player.attack.timer / player.attack.duration : 0.5 });

  ctx.save();
  if (special?.name === 'spin') {
    ctx.translate(player.x, player.y - 55 * form.scale);
    ctx.rotate(player.animTime * 22 * player.facing);
    ctx.translate(-player.x, -(player.y - 55 * form.scale));
    ctx.shadowColor = '#aac';
    ctx.shadowBlur = 20;
  }
  if (special?.name === 'dash' || special?.name === 'uppercut') {
    ctx.shadowColor = player.form === 'goldenWerewolf' ? '#ffe040' : '#ff6010';
    ctx.shadowBlur = 30;
  }

  if (player.form === 'human') {
    const bulk = player.power;
    const pump = player.pumpTimer > 0 ? Math.sin(player.pumpTimer * 30) * 2 : 0;
    drawFigure(ctx, {
      x: player.x,
      y: player.y,
      facing: player.facing,
      pose,
      scale: 1 + bulk * 0.03,
      skin: ['#e0a878', '#d89c6a', '#cf8e5a', '#c4804c'][bulk],
      skinDark: ['#b07a50', '#a87046', '#9e643c', '#925832'][bulk],
      limbWidth: 9 + bulk * 1.6 + pump,
      shoulderWidth: 28 + bulk * 6 + pump,
      hipWidth: 18 + bulk,
      paintHead: paintHumanHead,
      paintHips: paintLoincloth('#c42020'),
      paintTorso: bulk >= 2 ? (c, { hip, shoulder }) => {
        c.strokeStyle = 'rgba(80,40,20,0.35)';
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(shoulder.x + 4, shoulder.y + 8);
        c.lineTo(hip.x + 4, hip.y - 6);
        c.stroke();
      } : undefined,
    });
  } else {
    drawFigure(ctx, { x: player.x, y: player.y, facing: player.facing, pose, scale: form.scale, ...humanoidLooks[player.form] });
  }
  ctx.restore();
}
