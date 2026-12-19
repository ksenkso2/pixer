import { shadow } from './shared.js';

export const size = { w: 48, h: 16 };

// A raised garden bed: wooden frame, furrowed soil, and six planted spots
// alternating flowers, leafy sprouts, and red fruit. Reads as a garden
// from the frame and the plants, not from dirt alone.
export function draw(ctx, feature, t) {
  const { x, y } = feature;
  shadow(ctx, x, y + 16, 48, t);
  // soil bed
  ctx.fillStyle = '#6e452c';
  ctx.fillRect(x, y + 6, 48, 8);
  ctx.fillStyle = '#7a4a2e';
  ctx.fillRect(x, y + 6, 48, 1);
  ctx.fillStyle = '#54331f';
  ctx.fillRect(x, y + 13, 48, 1);
  // furrows — two dark rows the plants sit in
  ctx.fillStyle = '#54331f';
  ctx.fillRect(x + 3, y + 8, 42, 1);
  ctx.fillRect(x + 3, y + 11, 42, 1);
  // wooden frame — top and bottom planks, with posts
  ctx.fillStyle = '#8a5a3a';
  ctx.fillRect(x - 1, y + 4, 50, 2);
  ctx.fillRect(x - 1, y + 14, 50, 2);
  ctx.fillStyle = '#9a6a4a';
  ctx.fillRect(x - 1, y + 4, 50, 1);
  ctx.fillRect(x - 1, y + 14, 50, 1);
  ctx.fillStyle = '#7a4a2e';
  for (const px of [x + 1, x + 23, x + 45]) {
    ctx.fillRect(px, y + 3, 3, 11);
    ctx.fillRect(px - 1, y + 3, 5, 1);
  }
  // plants — staggered rows, kind cycles flower / leafy / fruit
  for (let i = 0; i < 6; i++) {
    const upper = i % 2 === 0;
    const px = x + 6 + i * 7 + Math.round(Math.sin(t * 2 + feature.x + i * 1.7) * 1);
    const py = upper ? y + 7 : y + 10;
    // stem
    ctx.fillStyle = '#3e7c3a';
    ctx.fillRect(px, py, 1, 3);
    if (i % 3 === 0) {
      // flower — 3x2 head with a pale center
      ctx.fillStyle = feature.color || '#ff7eb6';
      ctx.fillRect(px - 1, py - 2, 3, 2);
      ctx.fillStyle = '#ffd76a';
      ctx.fillRect(px, py - 1, 1, 1);
    } else if (i % 3 === 1) {
      // leafy sprout — two angled leaves
      ctx.fillStyle = '#5aa843';
      ctx.fillRect(px - 2, py, 2, 1);
      ctx.fillRect(px + 1, py, 2, 1);
      ctx.fillRect(px, py - 2, 1, 2);
    } else {
      // fruit — two red berries on a stem
      ctx.fillStyle = '#c94a4a';
      ctx.fillRect(px - 1, py - 2, 2, 2);
      ctx.fillRect(px + 1, py - 1, 2, 2);
    }
  }
}
