import { box, joint, paint, signs } from './shared.js';

export function build(root, f) {
  const body = joint(root);
  root.tracking = { pivot: body, radius: 0.34, height: 0.3, lift: 0 };
  box(body, 0x512b42, 0, 0, 0, 0.048, 0.05, 0.29);
  const wings = signs.map(s => {
    const wing = joint(body);
    box(wing, 0x61294b, 0.135*s, 0, 0.04, 0.24, 0.034, 0.26);
    box(wing, paint(f, 0xff73ab), 0.12*s, 0, 0.039, 0.178, 0.046, 0.19);
    box(wing, 0xf74e73, 0.103*s, 0, -0.103, 0.146, 0.036, 0.111);
    box(wing, 0xfff6d5, 0.217*s, 0, 0.11, 0.046, 0.052, 0.046);
    return wing;
  });
  return t => {
    const a = t * 1.16;
    body.setPosition(0.73 * Math.sin(a), 1.05 + 0.21 * Math.sin(a * 2) + 0.082 * Math.sin(t * 5), 0.49 * Math.cos(a));
    body.rotationY = Math.atan2(0.73 * Math.cos(a), -0.49 * Math.sin(a));
    wings.forEach((v, i) => { v.rotationZ = signs[i] * (0.54 + 0.77 * Math.sin(t * 32)); });
  };
}
