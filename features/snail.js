import { snailPosition, shadow } from './shared.js';

export const size = { w: 12, h: 7 };

export function draw(ctx, feature, t) {
  const { x: sx, y, facing } = snailPosition(feature, t);
  const lean = Math.round(Math.sin(t * Math.PI)); // ±1px body/shell lean, ~0.5 Hz
  const bx = sx + lean;
  shadow(ctx, bx, y + 7, 10, t);
  // body — small slug, 9x3
  ctx.fillStyle = '#c9a06a';
  ctx.fillRect(bx, y + 4, 9, 3);
  ctx.fillStyle = '#b88a5a';
  ctx.fillRect(bx + 2, y + 6, 5, 1);
  // shell — small dome with a spiral
  ctx.fillStyle = '#c96f4a';
  ctx.fillRect(bx + 2, y, 4, 1);
  ctx.fillRect(bx + 1, y + 1, 6, 3);
  ctx.fillStyle = '#8a4a3a';
  ctx.fillRect(bx + 3, y, 1, 4);
  ctx.fillRect(bx + 2, y + 2, 2, 1);
  // shell highlight
  ctx.fillStyle = '#e8956a';
  ctx.fillRect(bx + 2, y, 2, 1);
  // eye stalks — on the side the snail is facing
  ctx.fillStyle = '#c9a06a';
  const stalkX = bx + (facing > 0 ? 8 : 0);
  ctx.fillRect(stalkX, y + 1, 1, 3);
  ctx.fillRect(stalkX, y, 1, 2);
  // eye
  ctx.fillStyle = '#2b2118';
  ctx.fillRect(stalkX, y, 1, 1);
}

export function bounds(feature, t) {
  const pos = snailPosition(feature, t);
  // the ±1px lean widens the drawn extent by 1px on each side
  return { x: pos.x - 1, y: pos.y, w: 12, h: 7 };
}
