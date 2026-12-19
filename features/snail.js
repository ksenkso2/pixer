import { box, joint, signs } from './shared.js';

export function build(root) {
  const snail = joint(root);
  box(snail, 0xe3aa64, 0, 0.067, 0, 0.22, 0.13, 0.59);
  box(snail, 0xe0aa6d, 0, 0.17, 0.221, 0.19, 0.17, 0.15);
  box(snail, 0x9b4726, 0, 0.24, -0.07, 0.285, 0.29, 0.34);
  for (const s of signs) {
    box(snail, 0xe3893b, s * 0.139, 0.24, -0.07, 0.043, 0.211, 0.22);
    box(snail, 0x7d3828, s * 0.162, 0.24, -0.07, 0.025, 0.085, 0.09);
    box(snail, 0x7e552e, s * 0.062, 0.29, 0.248, 0.027, 0.134, 0.028);
    box(snail, 0x361f21, s * 0.062, 0.36, 0.248, 0.045, 0.048, 0.045);
  }
  return t => {
    const a = t * 0.037;
    snail.setPosition(0.52 * Math.sin(a), 0, 0.26 * Math.cos(a));
    snail.rotationY = Math.atan2(0.52 * Math.cos(a), -0.26 * Math.sin(a));
  };
}
