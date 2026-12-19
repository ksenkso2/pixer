import { shadow } from './shared.js';

export const size = { w: 28, h: 16 };

export function draw(ctx, feature, t) {
  const { x, y } = feature;
  shadow(ctx, x, y + 16, 28, t);
  // back — with texture
  ctx.fillStyle = '#7a4a2e';
  ctx.fillRect(x, y, 28, 3);
  ctx.fillStyle = '#8a5a3a';
  ctx.fillRect(x, y, 28, 1);
  // seat — with texture
  ctx.fillStyle = '#7a4a2e';
  ctx.fillRect(x, y + 6, 28, 3);
  ctx.fillStyle = '#8a5a3a';
  ctx.fillRect(x, y + 6, 28, 1);
  // seat speckles
  ctx.fillStyle = '#6a3a22';
  ctx.fillRect(x + 6, y + 8, 2, 1);
  ctx.fillRect(x + 18, y + 8, 2, 1);
  // legs
  ctx.fillStyle = '#5a3a22';
  ctx.fillRect(x + 3, y + 9, 3, 7);
  ctx.fillRect(x + 22, y + 9, 3, 7);
  // leg caps — darker base
  ctx.fillStyle = '#3a2a18';
  ctx.fillRect(x + 3, y + 15, 3, 1);
  ctx.fillRect(x + 22, y + 15, 3, 1);
  // armrests
  ctx.fillStyle = '#7a4a2e';
  ctx.fillRect(x, y + 3, 2, 6);
  ctx.fillRect(x + 26, y + 3, 2, 6);
  // armrest highlights
  ctx.fillStyle = '#8a5a3a';
  ctx.fillRect(x, y + 3, 2, 1);
  ctx.fillRect(x + 26, y + 3, 2, 1);
}
