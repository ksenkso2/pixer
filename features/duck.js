import { box, joint, signs } from './shared.js';
import { WATER } from './pond.js';

export function duckPosition(t) {
  const a = 0.37 * t + 0.27;
  return { x: 1.44 * Math.sin(a), z: 0.62 * Math.cos(a), yaw: Math.atan2(1.44 * Math.cos(a), -0.62 * Math.sin(a)) };
}

export function build(root) {
  const duck = joint(root);
  root.tracking = { pivot: duck, radius: 0.66, height: 0.45, lift: 0.26 };
  box(duck, 0xfbf0d1, 0, 0.1, 0, 0.49, 0.3, 0.79);
  box(duck, 0xfffcdb, 0, 0.39, 0.27, 0.395, 0.4, 0.38);
  box(duck, 0xff911e, 0, 0.329, 0.54, 0.3, 0.11, 0.21);
  box(duck, 0xfff6d7, 0, 0.24, -0.4, 0.3, 0.13, 0.23).rotationX = 0.46;
  for (const s of signs) {
    box(duck, 0x251e23, 0.191 * s, 0.454, 0.37, 0.047, 0.076, 0.072);
    box(duck, 0xffe6b6, 0.251 * s, 0.167, -0.07, 0.094, 0.19, 0.5);
  }
  const wake = Array.from({ length: 10 }, () => box(root, 0xa2e5e3, 0, WATER + 0.018, 0, 0.18, 0.012, 0.05).setCastShadow(false));
  for (const line of wake) line.name = 'transient';
  return (t, day, ponds) => {
    const water = !ponds || ponds.some(p => Math.hypot(p.x - root.x, p.z - root.z) < 0.72);
    if (!water) {
      // A duck placed on land rests on its belly, without swimming or wake.
      duck.setPosition(0, 0.05, 0).setRotation(0, 0.58, 0);
      for (const line of wake) line.setVisible(false);
      return;
    }
    const p = duckPosition(t);
    duck.setPosition(p.x, WATER + Math.sin(t * 3.6) * 0.014, p.z);
    duck.setRotation(Math.sin(t * 2.4) * 0.041, p.yaw, Math.sin(t * 5) * 0.04);
    wake.forEach((v, i) => {
      v.setVisible(true);
      const u = ((t * 0.61 + Math.floor(i / 2) / 5) % 1 + 1) % 1;
      const q = duckPosition(t - 1.8 * u);
      const side = (i % 2 ? 1 : -1) * (0.24 + 0.34 * u);
      v.setPosition(q.x + side * Math.cos(q.yaw), WATER + 0.019, q.z - side * Math.sin(q.yaw));
      v.rotationY = q.yaw + Math.sign(side) * 0.85;
      v.scaleX = 1 - u;
    });
  };
}
