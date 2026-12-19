import { shadow } from './shared.js';

export const size = { w: 24, h: 14 };

export function draw(ctx, feature, t) {
  const { x, y } = feature;
  shadow(ctx, x, y + 14, 24, t);
  // stepped bush — dark green base, lighter top
  ctx.fillStyle = '#2c5c2a';
  ctx.fillRect(x, y + 6, 24, 8);
  ctx.fillRect(x + 2, y + 3, 20, 4);
  ctx.fillStyle = '#3e7c3a';
  ctx.fillRect(x + 4, y + 1, 16, 3);
  ctx.fillRect(x + 8, y, 8, 2);
  // small highlights — lighter spots
  ctx.fillStyle = '#5aa843';
  ctx.fillRect(x + 5, y + 2, 3, 2);
  ctx.fillRect(x + 14, y + 2, 3, 2);
  ctx.fillRect(x + 10, y + 1, 2, 1);
  // darker spots — texture
  ctx.fillStyle = '#1e4a1e';
  ctx.fillRect(x + 3, y + 5, 2, 1);
  ctx.fillRect(x + 18, y + 5, 2, 1);
  ctx.fillRect(x + 8, y + 7, 3, 1);
}
