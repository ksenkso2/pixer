// All dimensions in metres. Boxes are centred, joints are pivots in parent space.
export function box(parent, color, x, y, z, w, h, d, texture) {
  const mesh = parent.world.addBox(x, y, z, w, h, d, texture).setTint(color);
  parent.add(mesh);
  return mesh;
}

export function joint(parent, x = 0, y = 0, z = 0) {
  const node = parent.world.addContainer(x, y, z);
  parent.add(node);
  return node;
}

export const paint = (f, fallback) => /^#[0-9a-f]{6}$/i.test(f.color) ? parseInt(f.color.slice(1), 16) : fallback;
export const pick = (palette, n) => palette[Math.floor(n * palette.length)];
export const signs = [-1, 1];

export function mix(a, b, t) {
  let result = 0;
  for (const shift of [16, 8, 0]) {
    const x = (a >> shift) & 255;
    result |= Math.round(x + (((b >> shift) & 255) - x) * t) << shift;
  }
  return result;
}

// A deterministic local stream lets a model be rebuilt independently of draw order.
export function random(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

export function lampLight(node, x, y, z, radius) {
  const light = node.world.addLight(0, 0, 0, radius, 0xffae51, 0);
  light.startFollow(node, x, y, z);
  return light;
}
