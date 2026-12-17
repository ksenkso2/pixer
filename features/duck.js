import { duckPosition } from './shared.js';

export const size = { w: 14, h: 7 };

export function draw(ctx, feature, t) {
  const { x: dx, y: dy, facing } = duckPosition(feature, t);
  // body — with wing
  ctx.fillStyle = '#ffd76a';
  ctx.fillRect(dx, dy, 10, 5);
  // wing — darker stripe on the body
  ctx.fillStyle = '#e8b84a';
  ctx.fillRect(dx + 2, dy + 2, 6, 2);
  // head — on the side the duck is facing
  const headX = facing > 0 ? dx + 8 : dx - 4;
  ctx.fillStyle = '#ffd76a';
  ctx.fillRect(headX, dy - 2, 4, 4);
  // beak
  ctx.fillStyle = '#e8792e';
  ctx.fillRect(facing > 0 ? dx + 12 : dx - 6, dy, 2, 2);
  // eye
  ctx.fillStyle = '#2b2118';
  ctx.fillRect(facing > 0 ? dx + 9 : headX + 1, dy - 1, 1, 1);
}

export function bounds(feature, t) {
  const { x: dx, y: dy, facing } = duckPosition(feature, t);
  // head can extend past the body on either side
  const headLeft = facing > 0 ? dx : dx - 6;
  return { x: headLeft, y: dy - 2, w: 16, h: 7 };
}
