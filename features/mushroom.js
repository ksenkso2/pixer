import { box, joint } from './shared.js';

export function build(root) {
  for (const i of [0, 1]) {
    const cap = joint(root, i * 0.38, 0, i * 0.08).setScale(i ? 0.58 : 1);
    box(cap, 0xffe6be, 0, 0.14, 0, 0.16, 0.28, 0.16);
    box(cap, 0xe44527, 0, 0.3, 0, 0.46, 0.14, 0.46);
    box(cap, 0xf8532c, 0, 0.4, 0, 0.32, 0.1, 0.32);
    for (const x of [-0.09, 0.09]) box(cap, 0xffebc4, x, 0.456, x / 2, 0.08, 0.016, 0.08);
  }
}
