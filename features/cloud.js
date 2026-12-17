import { cloudPosition } from './shared.js';

export const size = { w: 42, h: 18 };

export function draw(ctx, feature, t) {
  const { x: cx, y: cy } = cloudPosition(feature, t);
  // cloud — with subtle shading
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.fillRect(cx + 4, cy + 6, 34, 8);
  ctx.fillRect(cx + 8, cy + 2, 20, 6);
  ctx.fillRect(cx + 12, cy, 12, 4);
  ctx.fillRect(cx + 6, cy + 4, 8, 4);
  ctx.fillRect(cx + 26, cy + 4, 8, 4);
  // cloud shading — darker bottom edge
  ctx.fillStyle = 'rgba(220, 220, 230, 0.6)';
  ctx.fillRect(cx + 4, cy + 12, 34, 2);
  ctx.fillRect(cx + 8, cy + 6, 20, 1);
}

export function bounds(feature, t) {
  const pos = cloudPosition(feature, t);
  return { x: pos.x, y: pos.y, w: 42, h: 18 };
}
