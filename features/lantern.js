import { nightAlpha, shadow } from './shared.js';

export const size = { w: 14, h: 22 };

export function draw(ctx, feature, t) {
  const { x, y } = feature;
  shadow(ctx, x + 2, y + 22, 12, t);
  // post — with texture
  ctx.fillStyle = '#4a4a5a';
  ctx.fillRect(x + 6, y + 8, 3, 14);
  ctx.fillStyle = '#3a3a4a';
  ctx.fillRect(x + 6, y + 10, 1, 10);
  // head — with texture
  ctx.fillStyle = '#4a4a5a';
  ctx.fillRect(x + 3, y + 2, 9, 6);
  ctx.fillStyle = '#3a3a4a';
  ctx.fillRect(x + 3, y + 2, 9, 1);
  // light
  const glow = (0.6 + Math.sin(t * 3) * 0.25) * nightAlpha(t);
  if (glow < 0.02) return; // day — dark silhouette, post + head only
  ctx.fillStyle = `rgba(255, 224, 138, ${glow})`;
  ctx.fillRect(x + 4, y + 3, 7, 4);
  // light detail — inner bright spot
  ctx.fillStyle = `rgba(255, 240, 180, ${glow * 0.8})`;
  ctx.fillRect(x + 5, y + 4, 5, 2);
  // glow halo — stepped, crisp
  ctx.fillStyle = `rgba(255, 224, 138, ${0.15 * glow})`;
  ctx.fillRect(x - 5, y - 6, 24, 24);
  ctx.fillStyle = `rgba(255, 224, 138, ${0.3 * glow})`;
  ctx.fillRect(x - 2, y - 3, 18, 18);
  ctx.fillStyle = `rgba(255, 224, 138, ${0.5 * glow})`;
  ctx.fillRect(x + 1, y, 12, 12);
}
