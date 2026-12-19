import { shadow } from './shared.js';

export const size = { w: 12, h: 24 };

export function draw(ctx, feature, t) {
  const { x, y } = feature;
  shadow(ctx, x + 1, y + 24, 10, t);
  // stem — with texture
  ctx.fillStyle = '#3e7c3a';
  ctx.fillRect(x + 5, y + 10, 2, 14);
  ctx.fillStyle = '#2c5c2a';
  ctx.fillRect(x + 5, y + 14, 1, 8);
  // leaves
  ctx.fillStyle = '#3e7c3a';
  ctx.fillRect(x + 2, y + 16, 3, 2);
  ctx.fillRect(x + 7, y + 16, 3, 2);
  // leaf highlights
  ctx.fillStyle = '#5aa843';
  ctx.fillRect(x + 2, y + 16, 2, 1);
  ctx.fillRect(x + 7, y + 16, 2, 1);
  // petals — stepped, with variation
  const sway = Math.round(Math.sin(t * 2 + feature.x) * 1.5);
  ctx.fillStyle = '#ffd76a';
  ctx.fillRect(x + 2 + sway, y, 8, 4);
  ctx.fillRect(x + 1 + sway, y + 2, 10, 4);
  ctx.fillRect(x + 2 + sway, y + 6, 8, 2);
  // petal highlight — lighter stripe
  ctx.fillStyle = '#ffe89a';
  ctx.fillRect(x + 2 + sway, y, 8, 1);
  // center — with texture
  ctx.fillStyle = '#7a4a2e';
  ctx.fillRect(x + 4 + sway, y + 2, 4, 4);
  ctx.fillStyle = '#5a3a22';
  ctx.fillRect(x + 5 + sway, y + 3, 2, 2);
}
