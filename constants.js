// World dimensions - the 480-wide content safe zone (features live here) and
// the wider canvas that fills any wide viewport. The canvas is larger than the
// content so the scene can fill the screen edge to edge — the empty margins on
// either side are plain sky and grass, like the letterbox it replaces.
export const WORLD_W = 480;
export const WORLD_H = 270;
export const CANVAS_W = 540;
export const CONTENT_OFFSET_X = (CANVAS_W - WORLD_W) / 2;
