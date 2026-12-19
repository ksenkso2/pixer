import { box, joint, signs } from './shared.js';

export function build(root) {
  root.rotationY = 0.44;
  const black = 0x343043;
  box(root, black, 0, 0.244, -0.075, 0.45, 0.48, 0.48);
  box(root, 0xffedc9, 0, 0.31, 0.16, 0.24, 0.25, 0.07);
  const head = joint(root, 0, 0.61, 0.092);
  box(head, black, 0, 0, 0, 0.55, 0.4, 0.45);
  box(head, 0xf6d9c5, 0, -0.09, 0.232, 0.16, 0.094, 0.04);
  for (const s of signs) {
    box(head, black, s * 0.185, 0.25, 0, 0.135, 0.16, 0.173);
    box(head, 0xffb594, s * 0.185, 0.24, 0.087, 0.06, 0.08, 0.025);
    box(head, 0xffdb53, s * 0.153, 0.014, 0.23, 0.088, 0.094, 0.024).setLighting(false);
    box(root, 0xf9ebcc, s * 0.147, 0.07, 0.16, 0.15, 0.14, 0.2);
  }
  const tail = joint(root, -0.2, 0.1, -0.18);
  box(tail, black, -0.21, 0, 0, 0.49, 0.11, 0.115);
  box(tail, black, -0.45, 0.1, 0, 0.115, 0.28, 0.115);
  box(tail, 0xf9ebcc, -0.45, 0.27, 0, 0.115, 0.11, 0.115);
  return t => {
    tail.rotationY = 0.5 * Math.sin(t * 1.9);
    head.rotationY = 0.43 * Math.sin(t * 0.6);
  };
}
