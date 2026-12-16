const LIMB = { thigh: 27, shin: 27, torso: 42, upperArm: 23, foreArm: 22, neck: 6 };

function offsetPoint({ from, angle, length }) {
  return { x: from.x + Math.sin(angle) * length, y: from.y + Math.cos(angle) * length };
}

function drawLimb(ctx, { points, width, color }) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  points.slice(1).forEach((point) => ctx.lineTo(point.x, point.y));
  ctx.stroke();
}

/**
 * Builds a pose (joint angles in radians, 0 = straight down, positive = toward facing).
 * @param {{ name: string, t: number, progress?: number }} options
 * @returns {object} pose angles
 */
export function buildPose({ name, t, progress = 0 }) {
  const extension = Math.sin(Math.PI * Math.min(1, progress));
  const breath = Math.sin(t * 3) * 0.04;
  switch (name) {
    case 'walk': {
      const swing = Math.sin(t * 11);
      return {
        lean: 0.08,
        frontThigh: swing * 0.55,
        frontShin: swing * 0.55 - Math.max(0, -Math.cos(t * 11)) * 0.7,
        backThigh: -swing * 0.55,
        backShin: -swing * 0.55 - Math.max(0, Math.cos(t * 11)) * 0.7,
        frontUpper: -swing * 0.5 + 0.2,
        frontFore: -swing * 0.5 + 1.1,
        backUpper: swing * 0.5,
        backFore: swing * 0.5 + 0.9,
      };
    }
    case 'jump':
      return { lean: 0.1, frontThigh: 0.9, frontShin: -0.1, backThigh: -0.3, backShin: -1.3, frontUpper: 2.4, frontFore: 2.8, backUpper: -0.9, backFore: -0.4 };
    case 'crouch':
      return { lean: 0.35, crouch: true, frontThigh: 1.35, frontShin: -0.25, backThigh: 0.5, backShin: -1.0, frontUpper: 0.7, frontFore: 2.0, backUpper: 0.3, backFore: 1.6 };
    case 'punch':
      return {
        lean: 0.15 + extension * 0.15,
        frontThigh: 0.4,
        frontShin: 0.1,
        backThigh: -0.35,
        backShin: -0.4,
        frontUpper: 0.4 + extension * 1.2,
        frontFore: 1.4 + extension * 0.2,
        backUpper: -0.3,
        backFore: 1.2,
      };
    case 'kick':
      return {
        lean: -0.1 - extension * 0.25,
        frontThigh: 0.3 + extension * 1.3,
        frontShin: 0.1 + extension * 1.5,
        backThigh: -0.15,
        backShin: -0.15,
        frontUpper: 0.6,
        frontFore: 1.6,
        backUpper: -0.6,
        backFore: 0.2,
      };
    case 'crouchKick':
      return { lean: 0.3, crouch: true, frontThigh: 0.9 + extension * 0.6, frontShin: 0.6 + extension * 1.0, backThigh: 0.6, backShin: -1.1, frontUpper: 0.6, frontFore: 1.9, backUpper: 0.2, backFore: 1.4 };
    case 'jumpKick':
      return { lean: -0.2, frontThigh: 1.1 + extension * 0.3, frontShin: 1.1 + extension * 0.4, backThigh: 0.4, backShin: -1.2, frontUpper: 1.8, frontFore: 2.4, backUpper: -0.8, backFore: -0.2 };
    case 'cast':
      return { lean: 0.2, frontThigh: 0.45, frontShin: 0.1, backThigh: -0.4, backShin: -0.45, frontUpper: 1.5 + extension * 0.2, frontFore: 1.6, backUpper: 1.2 * extension, backFore: 1.5 };
    case 'hurt':
      return { lean: -0.45, frontThigh: 0.4, frontShin: 0.1, backThigh: -0.2, backShin: -0.6, frontUpper: 2.6, frontFore: 2.2, backUpper: -1.6, backFore: -1.2 };
    case 'fly':
      return { lean: 0.5, frontThigh: 0.6, frontShin: 0.0, backThigh: 0.2, backShin: -0.6, frontUpper: 1.2, frontFore: 1.8, backUpper: 0.8, backFore: 1.6 };
    case 'reach':
      return { lean: 0.25, frontThigh: 0.15, frontShin: 0.15, backThigh: -0.15, backShin: -0.15, frontUpper: 1.45, frontFore: 1.55, backUpper: 1.25, backFore: 1.45 };
    default:
      return { lean: breath, frontThigh: 0.15, frontShin: 0.0, backThigh: -0.15, backShin: -0.05, frontUpper: 0.4 + breath, frontFore: 2.3, backUpper: 0.1, backFore: 1.9 };
  }
}

/**
 * Draws a jointed humanoid with its feet at (x, y).
 * @param {CanvasRenderingContext2D} ctx
 * @param {object} spec position, facing, pose, scale, colors, limb widths and optional head/extra painters
 * @returns {{ head: {x:number,y:number}, fist: {x:number,y:number}, foot: {x:number,y:number} }} local joint positions
 */
export function drawFigure(ctx, spec) {
  const { x, y, facing = 1, pose, scale = 1, skin, skinDark, limbWidth = 9, shoulderWidth = 28, hipWidth = 18, paintHead, paintTorso, paintBehind, paintHips } = spec;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing * scale, scale);

  const legReach = (thigh, shin) => Math.cos(thigh) * LIMB.thigh + Math.cos(shin) * LIMB.shin;
  const hipHeight = Math.max(legReach(pose.frontThigh, pose.frontShin), legReach(pose.backThigh, pose.backShin), 30);
  const hip = { x: 0, y: -hipHeight };
  const shoulder = { x: hip.x + Math.sin(pose.lean) * LIMB.torso, y: hip.y - Math.cos(pose.lean) * LIMB.torso };
  const backShoulder = { x: shoulder.x - 5, y: shoulder.y + 2 };

  const backKnee = offsetPoint({ from: hip, angle: pose.backThigh, length: LIMB.thigh });
  const backFoot = offsetPoint({ from: backKnee, angle: pose.backShin, length: LIMB.shin });
  const frontKnee = offsetPoint({ from: hip, angle: pose.frontThigh, length: LIMB.thigh });
  const frontFoot = offsetPoint({ from: frontKnee, angle: pose.frontShin, length: LIMB.shin });
  const backElbow = offsetPoint({ from: backShoulder, angle: pose.backUpper, length: LIMB.upperArm });
  const backFist = offsetPoint({ from: backElbow, angle: pose.backFore, length: LIMB.foreArm });
  const frontElbow = offsetPoint({ from: shoulder, angle: pose.frontUpper, length: LIMB.upperArm });
  const frontFist = offsetPoint({ from: frontElbow, angle: pose.frontFore, length: LIMB.foreArm });
  const head = { x: shoulder.x + Math.sin(pose.lean) * 18, y: shoulder.y - Math.cos(pose.lean) * 18 };

  paintBehind?.(ctx, { hip, shoulder, head, lean: pose.lean });
  drawLimb(ctx, { points: [backShoulder, backElbow, backFist], width: limbWidth * 0.9, color: skinDark });
  drawLimb(ctx, { points: [hip, backKnee, backFoot], width: limbWidth * 1.1, color: skinDark });

  const perpendicular = { x: Math.cos(pose.lean), y: Math.sin(pose.lean) };
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.moveTo(hip.x - perpendicular.x * hipWidth * 0.5, hip.y - perpendicular.y * hipWidth * 0.5);
  ctx.lineTo(shoulder.x - perpendicular.x * shoulderWidth * 0.5, shoulder.y - perpendicular.y * shoulderWidth * 0.5);
  ctx.quadraticCurveTo(shoulder.x, shoulder.y - 6, shoulder.x + perpendicular.x * shoulderWidth * 0.5, shoulder.y + perpendicular.y * shoulderWidth * 0.5);
  ctx.lineTo(hip.x + perpendicular.x * hipWidth * 0.5, hip.y + perpendicular.y * hipWidth * 0.5);
  ctx.closePath();
  ctx.fill();
  paintTorso?.(ctx, { hip, shoulder, lean: pose.lean, perpendicular });

  drawLimb(ctx, { points: [hip, frontKnee, frontFoot], width: limbWidth * 1.15, color: skin });
  paintHips?.(ctx, { hip, lean: pose.lean, frontKnee, backKnee });

  ctx.save();
  ctx.translate(head.x, head.y);
  ctx.rotate(pose.lean * 0.5);
  paintHead?.(ctx);
  ctx.restore();

  drawLimb(ctx, { points: [shoulder, frontElbow, frontFist], width: limbWidth, color: skin });
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(frontFist.x, frontFist.y, limbWidth * 0.62, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  return { head, fist: frontFist, foot: frontFoot, hip };
}
