import { box, joint, signs } from './shared.js';

export function build(root) {
  const stem = joint(root);
  box(stem, 0x42843e, 0, 0.72, 0, 0.075, 1.44, 0.075);
  for (const s of signs) {
    box(stem, 0x589139, s * 0.17, 0.64 + s * 0.13, 0, 0.4, 0.1, 0.22).rotationZ = s * 0.55;
  }
  const head = joint(stem, 0, 1.49);
  head.rotationX = -0.26;
  for (let i = 0; i < 12; i++) {
    const petal = joint(head);
    petal.rotationZ = i * Math.PI / 6;
    box(petal, i % 2 ? 0xffbd18 : 0xffe027, 0, 0.254, 0, 0.14, 0.21, 0.1);
  }
  box(head, 0x773c1d, 0, 0, 0.034, 0.34, 0.34, 0.15, 'bark');
  return t => { stem.rotationZ = 0.07 * Math.sin(t * 2.45) - 0.13; };
}
