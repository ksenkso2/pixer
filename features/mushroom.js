import { shadow } from './shared.js';

export const size = { w: 12, h: 10 };

export function draw(ctx, feature, t) {
  const { x, y } = feature;
  shadow(ctx, x + 1, y + 10, 10, t);
  // stem — with texture
  ctx.fillStyle = '#f2e2c4';
  ctx.fillRect(x + 4, y + 5, 4, 5);
  ctx.fillStyle = '#d8c8a8';
  ctx.fillRect(x + 5, y + 7, 2, 2);
  // cap — stepped
  ctx.fillStyle = '#c96f4a';
  ctx.fillRect(x + 2, y + 2, 8, 3);
  ctx.fillRect(x + 3, y, 6, 2);
  // cap highlight — lighter stripe on top
  ctx.fillStyle = '#e8956a';
  ctx.fillRect(x + 3, y, 6, 1);
  // spots — with variation
  ctx.fillStyle = '#f2e2c4';
  ctx.fillRect(x + 4, y + 2, 2, 2);
  ctx.fillRect(x + 7, y + 3, 2, 2);
  // extra spot
  ctx.fillRect(x + 5, y + 1, 1, 1);
}
