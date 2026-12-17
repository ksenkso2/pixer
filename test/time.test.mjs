import { test, afterEach } from 'node:test';
import assert from 'node:assert';
import { time } from '../time.js';

// time is a module-level singleton — reset it after every test so tests don't
// leak state into each other.
afterEach(() => {
  time.setSpeed(1);
  time.reset();
});

test('getTime: elapsed math (offset + elapsed * speed)', () => {
  time.reset();
  time.paused = false;
  time.startTime = 1_000_000;
  time.offset = 0;
  time.speed = 2;
  assert.equal(time.getTime(1_000_000 + 2000), 4);
});

test('getTime: returns the offset while paused', () => {
  time.reset();
  time.setTime(12);
  assert.equal(time.getTime(performance.now()), 12);
});

test('pause() freezes the clock and resume() continues from the same value', () => {
  time.reset();
  time.pause();
  assert.equal(time.paused, true);
  const frozen = time.getTime(performance.now() + 5000);
  assert.ok(frozen < 0.5, `expected ~0 while paused, got ${frozen}`);
  time.resume();
  assert.equal(time.paused, false);
  const resumed = time.getTime(performance.now() + 1000);
  assert.ok(resumed >= 0.5 && resumed <= 2, `expected ~1s elapsed, got ${resumed}`);
});

test('step() advances exactly 1/60 s and leaves the clock paused', () => {
  time.setTime(5);
  time.step();
  assert.equal(time.paused, true);
  assert.equal(time.offset, 5 + 1 / 60);
  assert.equal(time.getTime(performance.now()), 5 + 1 / 60);
});

test('setTime(t) pauses and sets the clock to t', () => {
  time.reset();
  time.setTime(42);
  assert.equal(time.paused, true);
  assert.equal(time.offset, 42);
  assert.equal(time.getTime(performance.now()), 42);
});

test('setSpeed(n) preserves the clock value and resumes at the new speed', () => {
  time.reset();
  time.paused = false;
  time.offset = 0;
  time.startTime = performance.now() - 1000; // 1s of real elapsed time
  const before = time.getTime(performance.now());
  time.setSpeed(4);
  assert.equal(time.speed, 4);
  assert.equal(time.paused, false);
  const after = time.getTime(performance.now());
  assert.ok(Math.abs(after - before) < 0.1, `clock jumped: ${before} -> ${after}`);
});

test('reset() resumes from zero and leaves the speed alone', () => {
  time.setTime(9);
  time.setSpeed(3);
  time.reset();
  assert.equal(time.paused, false);
  assert.equal(time.offset, 0);
  assert.equal(time.speed, 3);
  // getTime advances from zero at the current speed
  const t = time.getTime(performance.now() + 1000);
  assert.ok(t > 2 && t < 4, `expected ~3s of elapsed time at 3x, got ${t}`);
});
