import { snailPosition, shadow } from './shared.js';

export const size = { w: 18, h: 10 };

export function draw(ctx, feature, t) {
  const { x: sx, y, facing } = snailPosition(feature, t);
  const lean = Math.round(Math.sin(t * Math.PI)); // ±1px body/shell lean, ~0.5 Hz
  const bx = sx + lean;
  shadow(ctx, bx, y + 10, 16);
  // body — with texture
  ctx.fillStyle = '#c9a06a';
  ctx.fillRect(bx, y + 5, 14, 5);
  ctx.fillStyle = '#b88a5a';
  ctx.fillRect(bx + 2, y + 7, 10, 1);
  ctx.fillRect(bx + 4, y + 9, 6, 1);
  // shell — stepped circle with spiral
  ctx.fillStyle = '#c96f4a';
  ctx.fillRect(bx + 2, y, 10, 4);
  ctx.fillRect(bx + 1, y + 2, 12, 4);
  ctx.fillRect(bx + 2, y + 6, 10, 2);
  // spiral — darker stripe curving through the shell
  ctx.fillStyle = '#8a4a3a';
  ctx.fillRect(bx + 5, y + 1, 4, 6);
  ctx.fillRect(bx + 3, y + 3, 2, 2);
  ctx.fillRect(bx + 9, y + 4, 2, 2);
  // shell highlight
  ctx.fillStyle = '#e8956a';
  ctx.fillRect(bx + 3, y + 1, 3, 1);
  // eye stalks — on the side the snail is facing
  ctx.fillStyle = '#c9a06a';
  const stalkX = bx + (facing > 0 ? 12 : 0);
  ctx.fillRect(stalkX, y + 2, 2, 4);
  ctx.fillRect(stalkX, y, 2, 2);
  // eye
  ctx.fillStyle = '#2b2118';
  ctx.fillRect(stalkX, y, 1, 1);
}

export function bounds(feature, t) {
  const pos = snailPosition(feature, t);
  // the ±1px lean widens the drawn extent by 1px on each side
  return { x: pos.x - 1, y: pos.y, w: 20, h: 10 };
}
