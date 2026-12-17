import { butterflyPosition } from './shared.js';

export const size = { w: 12, h: 5 };

export function draw(ctx, feature, t) {
  const { x: bx, y: by } = butterflyPosition(feature, t);
  const flap = Math.sin(t * 15) > 0 ? 1 : 0;
  const color = feature.color || '#ff7eb6';
  // wings — with inner detail
  ctx.fillStyle = color;
  if (flap) {
    ctx.fillRect(bx, by, 4, 3);
    ctx.fillRect(bx + 6, by, 4, 3);
  } else {
    ctx.fillRect(bx, by + 1, 2, 2);
    ctx.fillRect(bx + 8, by + 1, 2, 2);
  }
  // wing spots — darker dots
  ctx.fillStyle = '#c94a7a';
  if (flap) {
    ctx.fillRect(bx + 1, by + 1, 1, 1);
    ctx.fillRect(bx + 7, by + 1, 1, 1);
  }
  // body
  ctx.fillStyle = '#2b2118';
  ctx.fillRect(bx + 4, by, 2, 4);
  // antennae
  ctx.fillRect(bx + 3, by - 2, 1, 2);
  ctx.fillRect(bx + 6, by - 2, 1, 2);
}

export function bounds(feature, t) {
  const { x: bx, y: by } = butterflyPosition(feature, t);
  // antennae are drawn at by - 2
  return { x: bx, y: by - 2, w: 12, h: 6 };
}
