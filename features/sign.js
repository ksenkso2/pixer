import { box, signs } from './shared.js';

export function build(root) {
  root.rotationY = -0.24;
  box(root, 0x834326, 0, 0.74, 0, 0.16, 1.48, 0.16, 'bark');
  box(root, 0x864422, 0, 1.18, 0.1, 1.38, 0.66, 0.14);
  box(root, 0xe8a95b, 0, 1.18, 0.19, 1.27, 0.55, 0.075, 'shingles');
  box(root, 0x6a3829, 0, 1.18, 0.24, 0.73, 0.09, 0.028);
  for (const s of signs) {
    for (let j = 1; j <= 2; j++) box(root, 0x6a3829, -0.35 + j * 0.083, 1.18 + s * 0.079 * j, 0.24, 0.105, 0.083, 0.028);
  }
}
