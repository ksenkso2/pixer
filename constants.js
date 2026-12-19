// Updates and the editor use map coordinates. The renderer uses metres, Y up.
export const mapPoint = (x, y) => ({ x: (x - 240) / 16, z: (y - 190) / 10 });
export const editorPoint = (x, z) => ({ x: Math.round(x * 16 + 240), y: Math.round(z * 10 + 190) });
export const TAU = 2 * Math.PI;
export const clamp = (x, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x));
