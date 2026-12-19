import { shadow } from './shared.js';

export const size = { w: 48, h: 16 };

export function draw(ctx, feature, t) {
  const { x, y } = feature;
  shadow(ctx, x, y + 16, 48, t);
  // stepped water basin — darker rim, lighter water
  ctx.fillStyle = '#4aa8d8';
  ctx.fillRect(x + 2, y + 2, 44, 12);
  ctx.fillStyle = '#6ec1e4';
  ctx.fillRect(x + 4, y, 40, 4);
  ctx.fillRect(x, y + 4, 48, 10);
  ctx.fillRect(x + 4, y + 14, 40, 2);
  // darker water at bottom — depth
  ctx.fillStyle = '#3a8ec8';
  ctx.fillRect(x + 6, y + 9, 36, 5);
  // ripple — two animated shimmer bands
  const ripple = Math.round(Math.sin(t * 2) * 2);
  const ripple2 = Math.round(Math.sin(t * 2 + 1.5) * 2);
  ctx.fillStyle = '#a8dff0';
  ctx.fillRect(x + 10 + ripple, y + 6, 8, 2);
  ctx.fillRect(x + 28 + ripple2, y + 10, 6, 2);
  // water speckles — subtle texture
  ctx.fillStyle = '#8ed4f0';
  ctx.fillRect(x + 14 + ripple, y + 8, 2, 1);
  ctx.fillRect(x + 34 + ripple2, y + 7, 2, 1);
}
