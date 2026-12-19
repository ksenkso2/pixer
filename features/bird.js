import { box, joint, signs } from './shared.js';

// Tangent heading and bank from the turn's lateral acceleration.
export function flight(t) {
  const a = 0.4 * t - 0.31;
  const vx = 5.2 * Math.cos(a), vz = -3.2 * Math.sin(a);
  const speed = Math.hypot(vx, vz);
  return {
    x: 13 * Math.sin(a), z: 8 * Math.cos(a),
    y: 0.61 * Math.cos(2 * a), yaw: Math.atan2(vx, vz),
    pitch: Math.atan2(0.488 * Math.sin(2 * a), speed),
    bank: -Math.atan2(5.2 * 3.2 * 0.4, speed * 9.81),
  };
}

export function build(root, f) {
  const body = joint(root);
  root.tracking = { pivot: body, radius: 0.96, height: 0.75, lift: 0 };
  box(body, 0x32304a, 0, 0, 0, 0.26, 0.22, 0.71);
  box(body, 0x26263b, 0, 0.087, 0.29, 0.25, 0.23, 0.23);
  box(body, 0xe3aa54, 0, 0.075, 0.45, 0.12, 0.09, 0.14);
  box(body, 0x34304a, 0, 0, -0.4, 0.34, 0.06, 0.26);
  box(body, 0xffe6c6, 0, -0.088, 0.11, 0.24, 0.095, 0.42);
  const wings = signs.map(s => {
    box(body, 0xffeece, s * 0.125, 0.116, 0.33, 0.024, 0.064, 0.065);
    box(body, 0x201f32, s * 0.139, 0.119, 0.347, 0.015, 0.04, 0.032);
    const wing = joint(body, s * 0.11, 0.067, 0);
    box(wing, 0x30324a, s * 0.23, 0, 0, 0.47, 0.073, 0.33);
    box(wing, 0x28273b, s * 0.57, 0.052, -0.1, 0.32, 0.062, 0.19).rotationZ = s * 0.26;
    return wing;
  });
  return t => {
    const p = flight(t);
    const flap = Math.sin(t * 19) * (0.32 + 0.31 * Math.sin(t * 2.18));
    body.setPosition(15 + p.x, 13.35 - f.y * 0.076 + p.y, -13 + p.z);
    body.setRotation(p.pitch, p.yaw, p.bank);
    wings.forEach((wing, i) => { wing.rotationZ = signs[i] * (0.19 + flap); });
  };
}
