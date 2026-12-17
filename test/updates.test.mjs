import { test } from 'node:test';
import assert from 'node:assert';
import {
  sortUpdates,
  unseenUpdates,
  worldAgeDays,
  allFeatures,
  newestUpdate,
} from '../updates.js';

const u = (id, date, features = []) => ({ id, date, title: id, description: '', features });

test('sortUpdates sorts by date, oldest first', () => {
  const sorted = sortUpdates([u('b', '2026-12-17'), u('a', '2026-12-15'), u('c', '2026-12-16')]);
  assert.deepEqual(sorted.map((x) => x.id), ['a', 'c', 'b']);
});

test('sortUpdates does not mutate the input', () => {
  const input = [u('b', '2026-12-17'), u('a', '2026-12-15')];
  sortUpdates(input);
  assert.deepEqual(input.map((x) => x.id), ['b', 'a']);
});

test('unseenUpdates: fresh user (no seen id) sees everything', () => {
  const updates = [u('a', '2026-12-15'), u('b', '2026-12-16')];
  assert.deepEqual(unseenUpdates(updates, null), updates);
});

test('unseenUpdates: seen-all (last id) sees nothing new', () => {
  const updates = [u('a', '2026-12-15'), u('b', '2026-12-16')];
  assert.deepEqual(unseenUpdates(updates, 'b'), []);
});

test('unseenUpdates: seen-a-middle-update sees only newer ones', () => {
  const updates = [u('a', '2026-12-15'), u('b', '2026-12-16'), u('c', '2026-12-17')];
  assert.deepEqual(unseenUpdates(updates, 'b'), [updates[2]]);
});

test('unseenUpdates: unknown seen id sees everything', () => {
  const updates = [u('a', '2026-12-15'), u('b', '2026-12-16')];
  assert.deepEqual(unseenUpdates(updates, 'no-such-id'), updates);
});

test('worldAgeDays: same-day update is 0 days old', () => {
  const updates = [u('a', '2026-12-17')];
  assert.equal(worldAgeDays(updates, new Date('2026-12-17T12:00:00')), 0);
});

test('worldAgeDays: N days old returns N', () => {
  const updates = [u('a', '2026-12-15')];
  assert.equal(worldAgeDays(updates, new Date('2026-12-17T00:00:00')), 2);
});

test('worldAgeDays: clamps at 0 for a future start date', () => {
  const updates = [u('a', '2026-12-30')];
  assert.equal(worldAgeDays(updates, new Date('2026-12-17T00:00:00')), 0);
});

test('worldAgeDays: empty updates is 0', () => {
  assert.equal(worldAgeDays([], new Date('2026-12-17T00:00:00')), 0);
});

test('allFeatures flattens every update\'s features and tags each with its update id', () => {
  const updates = [
    { id: 'u1', date: '2026-12-15', title: 't', description: '', features: [{ type: 'tree', x: 1, y: 2, label: 'one' }] },
    { id: 'u2', date: '2026-12-16', title: 't', description: '', features: [{ type: 'rock', x: 3, y: 4, label: 'two' }] },
  ];
  const features = allFeatures(updates);
  assert.equal(features.length, 2);
  assert.deepEqual(features[0], { type: 'tree', x: 1, y: 2, label: 'one', updateId: 'u1' });
  assert.deepEqual(features[1], { type: 'rock', x: 3, y: 4, label: 'two', updateId: 'u2' });
});

test('allFeatures skips updates with no features array', () => {
  const updates = [{ id: 'u1', date: '2026-12-15', title: 't', description: '' }];
  assert.deepEqual(allFeatures(updates), []);
});

test('newestUpdate is null for an empty list', () => {
  assert.equal(newestUpdate([]), null);
});

test('newestUpdate is the last (sorted) update', () => {
  const updates = [u('a', '2026-12-15'), u('b', '2026-12-16')];
  assert.equal(newestUpdate(updates), updates[1]);
});
