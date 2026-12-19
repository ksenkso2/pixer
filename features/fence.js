import { shadow } from './shared.js';

export const size = { w: 32, h: 14 };

export function draw(ctx, feature, t) {
  const { x, y } = feature;
  shadow(ctx, x, y + 14, 32, t);
  // posts — stepped, with texture
  ctx.fillStyle = '#7a4a2e';
  ctx.fillRect(x, y, 3, 14);
  ctx.fillRect(x + 14, y, 3, 14);
  ctx.fillRect(x + 29, y, 3, 14);
  // post caps — lighter top
  ctx.fillStyle = '#8a5a3a';
  ctx.fillRect(x, y, 3, 1);
  ctx.fillRect(x + 14, y, 3, 1);
  ctx.fillRect(x + 29, y, 3, 1);
  // rails — with texture
  ctx.fillStyle = '#8a5a3a';
  ctx.fillRect(x, y + 4, 32, 2);
  ctx.fillRect(x, y + 9, 32, 2);
  // rail highlights — lighter stripe on top
  ctx.fillStyle = '#9a6a4a';
  ctx.fillRect(x, y + 4, 32, 1);
  ctx.fillRect(x, y + 9, 32, 1);
  // rail speckles — darker spots
  ctx.fillStyle = '#6a3a22';
  ctx.fillRect(x + 5, y + 5, 2, 1);
  ctx.fillRect(x + 20, y + 5, 2, 1);
  ctx.fillRect(x + 10, y + 10, 2, 1);
  ctx.fillRect(x + 25, y + 10, 2, 1);
}
