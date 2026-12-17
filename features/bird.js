import { birdPosition } from './shared.js';

export const size = { w: 16, h: 10 };

export function draw(ctx, feature, t) {
  const { x: bx, y: by } = birdPosition(feature, t);
  const flap = Math.sin(t * 12) > 0 ? 1 : 0;
  ctx.fillStyle = '#2b2118';
  // body — with texture
  ctx.fillRect(bx + 2, by + 2, 6, 3);
  ctx.fillStyle = '#3a2a18';
  ctx.fillRect(bx + 3, by + 3, 4, 1);
  // head
  ctx.fillStyle = '#2b2118';
  ctx.fillRect(bx + 7, by + 1, 2, 2);
  // beak
  ctx.fillStyle = '#e8792e';
  ctx.fillRect(bx + 9, by + 2, 1, 1);
  // wings
  if (flap) {
    ctx.fillStyle = '#2b2118';
    ctx.fillRect(bx, by, 3, 3);
    ctx.fillRect(bx + 6, by, 3, 3);
  } else {
    ctx.fillStyle = '#2b2118';
    ctx.fillRect(bx, by + 4, 3, 2);
    ctx.fillRect(bx + 6, by + 4, 3, 2);
  }
}

export function bounds(feature, t) {
  const pos = birdPosition(feature, t);
  return { x: pos.x, y: pos.y, w: 16, h: 10 };
}
