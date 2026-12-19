import { box, signs } from './shared.js';

export function build(root) {
  root.rotationY = 0.37;
  for (const s of signs) {
    for (const j of signs) box(root, 0x553832, 0.9 * s, 0.29, 0.28 * j, 0.14, 0.58, 0.14);
    box(root, 0x613d2c, 0.9 * s, 0.86, -0.34, 0.12, 0.95, 0.13).rotationX = -0.15;
    box(root, 0xb36a35, 0, 1.07 + s * 0.14, -0.31 - s * 0.02, 2.44, 0.24, 0.12, 'shingles').rotationX = -0.15;
    box(root, 0x63442e, s * 0.92, 0.89, 0.03, 0.15, 0.09, 0.86);
    box(root, 0x63442e, s * 0.92, 0.72, 0.28, 0.1, 0.35, 0.1);
  }
  for (let i = 0; i < 4; i++) box(root, 0xd18944, 0, 0.57, i * 0.21 - 0.29, 2.42, 0.12, 0.189, 'shingles');
}
