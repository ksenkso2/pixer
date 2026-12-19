import { SPRITES, drawSprite } from '../sprites.js';
import { hash01, nightAlpha, shadow } from './shared.js';

export const size = { w: 38, h: 38 };

export function draw(ctx, feature, t) {
  shadow(ctx, feature.x, feature.y + 38, 38, t);
  const sprite = SPRITES.house;
  drawSprite(ctx, sprite, feature.x, feature.y, 2);
  // wall shading — light left edge, shaded right edge
  ctx.fillStyle = '#e8d0a8';
  ctx.fillRect(feature.x + 4, feature.y + 16, 2, 20);
  ctx.fillStyle = '#d8c090';
  ctx.fillRect(feature.x + 32, feature.y + 16, 2, 20);
  // roof eave line under the roof
  ctx.fillStyle = '#8a4a3a';
  ctx.fillRect(feature.x + 4, feature.y + 14, 30, 1);
  // windows lit at night — glow over the guard region only
  if (nightAlpha(t) > 0.35) {
    ctx.fillStyle = '#ffe08a';
    ctx.fillRect(feature.x + 8, feature.y + 18, 4, 4);
    ctx.fillRect(feature.x + 24, feature.y + 18, 4, 4);
  }
  // wall speckles — subtle texture on the walls, not on the door or windows
  for (let i = 0; i < 12; i++) {
    const sx = feature.x + 4 + (i * 5) % 30;
    const sy = feature.y + 20 + (i * 3) % 14;
    // skip speckles on the door (columns 8-10, rows 14-18)
    const col = Math.floor((sx - feature.x) / 2);
    const row = Math.floor((sy - feature.y) / 2);
    if (col >= 8 && col <= 10 && row >= 14) continue;
    // skip speckles on the windows (columns 4-5 and 12-13, rows 9-10)
    if ((col >= 4 && col <= 5) || (col >= 12 && col <= 13)) {
      if (row >= 9 && row <= 10) continue;
    }
    const n = hash01(sx, sy);
    if (n > 0.5) {
      ctx.fillStyle = '#e8d0a8';
      ctx.fillRect(sx, sy, 2, 1);
    } else {
      ctx.fillStyle = '#d8c090';
      ctx.fillRect(sx, sy, 2, 1);
    }
  }
}
