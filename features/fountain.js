import { speckles, shadow } from './shared.js';

export const size = { w: 44, h: 26 };

export function draw(ctx, feature, t) {
  const { x, y } = feature;
  shadow(ctx, x, y + 26, 44, t);
  // basin — stepped rim
  ctx.fillStyle = '#c8c0b4';
  ctx.fillRect(x, y + 10, 44, 2);
  ctx.fillStyle = '#b8b0a4';
  ctx.fillRect(x + 1, y + 12, 42, 6);
  // basin edge — darker border
  ctx.fillStyle = '#8a8278';
  ctx.fillRect(x, y + 18, 44, 2);
  // basin speckles — stone texture
  speckles(ctx, x + 2, y + 12, 10, 40, 6, 5, 3, '#d0c8bc', '#a09888');
  // spout — stepped
  ctx.fillStyle = '#b8b0a4';
  ctx.fillRect(x + 20, y + 2, 4, 8);
  ctx.fillStyle = '#c8c0b4';
  ctx.fillRect(x + 19, y, 6, 2);
  // spout speckles
  ctx.fillStyle = '#a09888';
  ctx.fillRect(x + 21, y + 4, 2, 1);
  ctx.fillRect(x + 22, y + 7, 2, 1);
  // water — particles fall from the spout and spread out
  ctx.fillStyle = '#6ec1e4';
  for (let i = 0; i < 8; i++) {
    const phase = (t * 3 + i * 0.7) % 1;
    const spread = (i - 3.5) * 4;
    const fallX = x + 22 + spread * phase;
    const fallY = y - 6 + phase * phase * 18;
    if (phase < 0.85) {
      ctx.fillRect(Math.round(fallX), Math.round(fallY), 2, 2);
    }
  }
  // water in basin — stepped with color variation
  ctx.fillStyle = '#6ec1e4';
  ctx.fillRect(x + 2, y + 11, 40, 3);
  ctx.fillStyle = '#4aa8d8';
  ctx.fillRect(x + 4, y + 14, 36, 2);
  // water ripple — animated shimmer
  const shimmer = Math.round(Math.sin(t * 4) * 2);
  ctx.fillStyle = '#a8dff0';
  ctx.fillRect(x + 8 + shimmer, y + 11, 6, 1);
  ctx.fillRect(x + 26 - shimmer, y + 12, 5, 1);
}
