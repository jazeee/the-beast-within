export function drawSpriteGlow(ctx, { x, y, innerRadius, radius, color }) {
  const glow = ctx.createRadialGradient(x, y, innerRadius, x, y, radius);
  glow.addColorStop(0, color);
  glow.addColorStop(1, 'transparent');
  ctx.fillStyle = glow;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}
