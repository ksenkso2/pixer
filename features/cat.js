import { catTail } from './shared.js';

export const size = { w: 20, h: 18 };

export function draw(ctx, feature, t) {
  const { x, y } = feature;
  // tail swish — animated
  const tail = catTail(feature, t);
  // body — sitting, with stripes
  ctx.fillStyle = '#4a4a5a';
  ctx.fillRect(x + 4, y + 8, 12, 10);
  // stripes — darker lines across the body
  ctx.fillStyle = '#3a3a4a';
  ctx.fillRect(x + 4, y + 10, 12, 1);
  ctx.fillRect(x + 4, y + 13, 12, 1);
  ctx.fillRect(x + 4, y + 16, 12, 1);
  // head
  ctx.fillStyle = '#4a4a5a';
  ctx.fillRect(x + 6, y, 8, 8);
  // ears
  ctx.fillRect(x + 6, y - 2, 3, 3);
  ctx.fillRect(x + 11, y - 2, 3, 3);
  // ear inner — lighter
  ctx.fillStyle = '#6a6a7a';
  ctx.fillRect(x + 7, y - 1, 1, 1);
  ctx.fillRect(x + 12, y - 1, 1, 1);
  // eyes
  ctx.fillStyle = '#ffd76a';
  ctx.fillRect(x + 7, y + 3, 2, 2);
  ctx.fillRect(x + 11, y + 3, 2, 2);
  // nose
  ctx.fillStyle = '#c96f4a';
  ctx.fillRect(x + 9, y + 5, 2, 1);
  // tail — animated, with tip
  ctx.fillStyle = '#4a4a5a';
  ctx.fillRect(x + 16, y + 10 + tail, 3, 8);
  ctx.fillRect(x + 16, y + 16 + tail, 3, 3);
  ctx.fillStyle = '#3a3a4a';
  ctx.fillRect(x + 16, y + 18 + tail, 3, 1);
}

export function bounds(feature, t) {
  // ears are drawn at y - 2; the tail is drawn to y + 18 + 3
  return { x: feature.x, y: feature.y - 2, w: 20, h: 23 };
}
