// Game time management.
//
// The game drives every animation from a single `t` in seconds. This module
// owns that clock so the game can be paused, stepped, sped up, or set to a
// specific value — which is what makes it possible to debug and improve the
// world (e.g. freeze the sun at noon, step one frame, slow the birds down).

export const time = {
  offset: 0,
  speed: 1,
  paused: false,
  startTime: performance.now(),

  getTime(now) {
    if (this.paused) return this.offset;
    const elapsed = (now - this.startTime) / 1000;
    return this.offset + elapsed * this.speed;
  },

  pause() {
    if (this.paused) return;
    this.offset = this.getTime(performance.now());
    this.paused = true;
  },

  resume() {
    if (!this.paused) return;
    this.paused = false;
    this.startTime = performance.now();
  },

  toggle() {
    if (this.paused) this.resume();
    else this.pause();
  },

  // advance exactly one frame (1/60 s) while paused
  step() {
    const current = this.getTime(performance.now());
    this.paused = true;
    this.offset = current + 1 / 60;
  },

  setTime(t) {
    this.paused = true;
    this.offset = t;
  },

  setSpeed(speed) {
    const current = this.getTime(performance.now());
    this.speed = speed;
    this.offset = current;
    this.startTime = performance.now();
  },

  reset() {
    this.paused = false;
    this.offset = 0;
    this.startTime = performance.now();
  },
};
