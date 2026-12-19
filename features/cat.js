import { catTail, shadow } from './shared.js';

export const size = { w: 20, h: 18 };

export function draw(ctx, feature, t) {
  const { x, y } = feature;
  shadow(ctx, x + 2, y + 18, 16, t);
  // tail swish — animated
  const tail = catTail(feature, t);
  // head bob — same tempo and phase as the tail; dips down into the body,
  // never up — the head always stays attached (no detached-head gap)
  const headBob = Math.round(Math.sin(t * 2) * 0.5 + 0.5);
  const headY = y + headBob;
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
  ctx.fillRect(x + 6, headY, 8, 8);
  // ears
  ctx.fillRect(x + 6, headY - 2, 3, 3);
  ctx.fillRect(x + 11, headY - 2, 3, 3);
  // ear inner — lighter
  ctx.fillStyle = '#6a6a7a';
  ctx.fillRect(x + 7, headY - 1, 1, 1);
  ctx.fillRect(x + 12, headY - 1, 1, 1);
  // eyes
  ctx.fillStyle = '#ffd76a';
  ctx.fillRect(x + 7, headY + 3, 2, 2);
  ctx.fillRect(x + 11, headY + 3, 2, 2);
  // nose
  ctx.fillStyle = '#c96f4a';
  ctx.fillRect(x + 9, headY + 5, 2, 1);
  // tail — animated, with tip
  ctx.fillStyle = '#4a4a5a';
  ctx.fillRect(x + 16, y + 10 + tail, 3, 8);
  ctx.fillRect(x + 16, y + 16 + tail, 3, 3);
  ctx.fillStyle = '#3a3a4a';
  ctx.fillRect(x + 16, y + 18 + tail, 3, 1);
}

export function bounds(feature, t) {
  // ears at the live head position; the tail tip at the live tail position
  const headBob = Math.round(Math.sin(t * 2) * 0.5 + 0.5);
  const tail = catTail(feature, t);
  const top = feature.y - 2 + headBob;
  const bottom = feature.y + 19 + tail;
  return { x: feature.x, y: top, w: 20, h: bottom - top };
}
