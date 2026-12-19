// Deterministic pseudo-random noise — stable per position, doesn't flicker.
// One formula, shared by the world rendering and the feature speckles.

export function hash01(x, y) {
  const n = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
  return n - Math.floor(n);
}
