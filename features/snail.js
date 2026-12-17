import { snailPosition } from './shared.js';

export const size = { w: 18, h: 10 };

export function draw(ctx, feature, t) {
  const { x: sx, y, facing } = snailPosition(feature, t);
  // body — with texture
  ctx.fillStyle = '#c9a06a';
  ctx.fillRect(sx, y + 5, 14, 5);
  ctx.fillStyle = '#b88a5a';
  ctx.fillRect(sx + 2, y + 7, 10, 1);
  ctx.fillRect(sx + 4, y + 9, 6, 1);
  // shell — stepped circle with spiral
  ctx.fillStyle = '#c96f4a';
  ctx.fillRect(sx + 2, y, 10, 4);
  ctx.fillRect(sx + 1, y + 2, 12, 4);
  ctx.fillRect(sx + 2, y + 6, 10, 2);
  // spiral — darker stripe curving through the shell
  ctx.fillStyle = '#8a4a3a';
  ctx.fillRect(sx + 5, y + 1, 4, 6);
  ctx.fillRect(sx + 3, y + 3, 2, 2);
  ctx.fillRect(sx + 9, y + 4, 2, 2);
  // shell highlight
  ctx.fillStyle = '#e8956a';
  ctx.fillRect(sx + 3, y + 1, 3, 1);
  // eye stalks — on the side the snail is facing
  ctx.fillStyle = '#c9a06a';
  const stalkX = facing > 0 ? sx + 12 : sx;
  ctx.fillRect(stalkX, y + 2, 2, 4);
  ctx.fillRect(stalkX, y, 2, 2);
  // eye
  ctx.fillStyle = '#2b2118';
  ctx.fillRect(stalkX, y, 1, 1);
}

export function bounds(feature, t) {
  const pos = snailPosition(feature, t);
  return { x: pos.x, y: pos.y, w: 18, h: 10 };
}
