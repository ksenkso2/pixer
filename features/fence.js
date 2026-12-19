import { box, joint } from './shared.js';

export function rails(parent, x, z, length, angle = 0) {
  const fence = joint(parent, x, 0, z);
  fence.rotationY = angle;
  const count = Math.ceil(length / 1.8);
  for (let i = 0; i <= count; i++) {
    const px = length * (i / count - 0.5);
    box(fence, 0x965127, px, 0.54, 0, 0.18, 1.08, 0.18, 'bark');
    box(fence, 0xe3aa62, px, 1.09, 0, 0.23, 0.1, 0.23);
  }
  for (const y of [0.34, 0.78]) box(fence, 0xc08345, 0, y, -0.08, length, 0.16, 0.12, 'shingles');
}

export function build(root) {
  rails(root, -0.25, -1.57, 4.4, 0.04);
  rails(root, -2.45, -0.1, 2.77, Math.PI / 2);
}
