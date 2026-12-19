import { shadow } from './shared.js';

export const size = { w: 16, h: 28 };

export function draw(ctx, feature, t) {
  const { x, y } = feature;
  shadow(ctx, x + 2, y + 28, 12, t);
  // pole — with texture
  ctx.fillStyle = '#4a4a5a';
  ctx.fillRect(x + 7, y, 2, 28);
  ctx.fillStyle = '#3a3a4a';
  ctx.fillRect(x + 7, y + 4, 1, 20);
  // flag — waving horizontally, each column sways with a phase offset
  ctx.fillStyle = feature.color || '#c96f4a';
  for (let col = 0; col < 7; col++) {
    const wave = Math.round(Math.sin(t * 4 - col * 0.7) * 2);
    ctx.fillRect(x + 9 + col, y + 1 + wave, 1, 5);
    ctx.fillRect(x + 9 + col, y + 6 + wave, 1, 3);
  }
  // flag highlight — lighter stripe at the top
  ctx.fillStyle = '#e8956a';
  for (let col = 0; col < 7; col++) {
    const wave = Math.round(Math.sin(t * 4 - col * 0.7) * 2);
    ctx.fillRect(x + 9 + col, y + 1 + wave, 1, 1);
  }
  // base — stepped
  ctx.fillStyle = '#4a4a5a';
  ctx.fillRect(x + 4, y + 26, 8, 2);
  ctx.fillStyle = '#3a3a4a';
  ctx.fillRect(x + 3, y + 28, 10, 1);
}
