import { box, joint, paint, signs } from './shared.js';

export function blossom(parent, x, z, h, color) {
  const stalk = joint(parent, x, 0, z);
  box(stalk, 0x327043, 0, h * 0.48, 0, h * 0.09, h, h * 0.09);
  for (const s of signs) {
    box(stalk, 0x589636, s * h * 0.13, h * (0.44 + s * 0.08), 0, h * 0.27, h * 0.11, h * 0.13).rotationZ = s * 0.52;
    box(stalk, color, s * h * 0.145, h, 0, h * 0.19, h * 0.19, h * 0.17);
    box(stalk, color, 0, h + s * h * 0.128, -s * h * 0.07, h * 0.19, h * 0.19, h * 0.17);
  }
  box(stalk, 0xffc42f, 0, h * 1.025, h * 0.065, h * 0.16, h * 0.16, h * 0.16);
  return stalk;
}

export function build(root, f) {
  const flower = blossom(root, 0, 0, 0.64, paint(f, 0xff7792));
  return t => { flower.rotationZ = -0.07 + 0.09 * Math.sin(t * 2.45 + f.x); };
}
