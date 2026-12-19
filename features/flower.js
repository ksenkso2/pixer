import { shadow } from './shared.js';

export const size = { w: 10, h: 14 };

export function draw(ctx, feature, t) {
  const { x, y } = feature;
  shadow(ctx, x + 1, y + 14, 8, t);
  const sway = Math.round(Math.sin(t * 2 + feature.x) * 1.5);
  // stem — with texture
  ctx.fillStyle = '#3e7c3a';
  ctx.fillRect(x + 4, y + 6, 2, 8);
  ctx.fillStyle = '#2c5c2a';
  ctx.fillRect(x + 4, y + 10, 1, 4);
  // leaves
  ctx.fillStyle = '#3e7c3a';
  ctx.fillRect(x + 1, y + 10, 3, 2);
  ctx.fillRect(x + 7, y + 10, 3, 2);
  // leaf highlights
  ctx.fillStyle = '#5aa843';
  ctx.fillRect(x + 1, y + 10, 2, 1);
  ctx.fillRect(x + 7, y + 10, 2, 1);
  // petals — with texture
  ctx.fillStyle = feature.color || '#ff7eb6';
  ctx.fillRect(x + 2 + sway, y, 6, 5);
  // petal highlight
  ctx.fillStyle = '#ffb8d0';
  ctx.fillRect(x + 2 + sway, y, 6, 1);
  // center
  ctx.fillStyle = '#ffd76a';
  ctx.fillRect(x + 4 + sway, y + 2, 2, 2);
  // center detail
  ctx.fillStyle = '#e8b84a';
  ctx.fillRect(x + 4 + sway, y + 3, 1, 1);
}
