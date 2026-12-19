import { box, joint, random, pick, mix, signs } from './shared.js';

// Irregular overlapping crowns built from exposed columns, with lighter new
// growth at the top and small sprays of leaves at the perimeter.
export function crown(parent, x, y, z, r, palette, rand, size = 0.39) {
  const steps = Math.ceil(r / size);
  for (let i = -steps; i <= steps; i++) {
    for (let j = -steps; j <= steps; j++) {
      const amount = 1 - (i * i + j * j) * (size / r) ** 2 + rand() * 0.26;
      if (amount < 0.08) continue;
      const h = Math.sqrt(amount) * r;
      const top = Math.round((h * 0.82 + rand() * size) / size) * size;
      const bottom = Math.round((h * 0.62 + rand() * size) / size) * size;
      const color = palette[Math.min(palette.length - 1, Math.floor((rand() * 0.52 + 0.48 * amount) * palette.length))];
      const px = x + i * size, pz = z + j * size;
      const cut = Math.min(top, size * (1 + Math.floor(rand() * 2)));
      if (bottom + top > cut) {
        box(parent, mix(color, 0x175e40, 0.39), px, y + (top - cut - bottom) / 2, pz, size, top + bottom - cut, size, 'leaves');
      }
      if (cut > 0) box(parent, color, px, y + top - cut / 2, pz, size, cut, size, 'leaves');
      if (j > 0 && amount < 0.62 && rand() < 0.78) {
        box(parent, pick(palette, rand()), px, y + (rand() - 0.5) * bottom, pz + size * 0.52, size, size, size, 'leaves');
      }
      if (rand() < 0.26) box(parent, mix(color, 0xe4ee76, 0.3), px, y + top + size * 0.17, pz, size * 0.55, size * 0.34, size * 0.62);
    }
  }
}

export const greens = [0x357546, 0x449143, 0x60a83c, 0x88bf3c, 0xb2d64a];

export function oak(parent, seed, palette = greens) {
  const rand = random(seed);
  const trunk = joint(parent);
  box(trunk, 0x74452b, 0, 1.88, 0, 0.86, 3.76, 0.9, 'bark');
  for (const side of signs) {
    box(trunk, 0x875638, 0.51 * side, 0.46, 0, 0.42, 0.92, 0.62, 'bark');
    box(trunk, 0x70412a, 0, 0.33, 0.6 * side, 0.6, 0.68, 0.43, 'bark');
    for (let j = 0; j < 4; j++) {
      box(trunk, 0x815134, side * (0.46 + j * 0.41), 2.14 + j * 0.4 + (side + 1) * 0.25, 0, 0.65, 0.82, 0.58, 'bark');
    }
  }
  for (const [x, y, z, r] of [[-1.91, 4.15, 0, 1.64], [1.73, 4.8, -0.15, 1.92], [0.1, 4.76, 1.15, 1.61], [-0.62, 5.85, -0.53, 2.07], [0.35, 6.46, 0.25, 1.2]]) {
    crown(trunk, x, y, z, r, palette, rand);
  }
  return trunk;
}

export function build(root) { oak(root, 764); }
