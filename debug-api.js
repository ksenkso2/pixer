// The debug API — the same operations as the debug panel, exposed as a
// scriptable global (window.pixer) so the world can be driven from
// agent-browser eval instead of by clicking the panel.
//
// Everything is in-memory: nothing here persists to updates.json.

import { time } from './time.js';

export function createDebugApi({ getFeatures, setFeatures, getSpawnedFlowers, setSpawnedFlowers, getPerspectiveGrid, setPerspectiveGrid }) {
  return {
    grid: {
      get: () => getPerspectiveGrid(),
      set: (visible) => { setPerspectiveGrid(Boolean(visible)); return getPerspectiveGrid(); },
      toggle: () => { setPerspectiveGrid(!getPerspectiveGrid()); return getPerspectiveGrid(); },
    },
    time: {
      get: () => time.getTime(performance.now()),
      isPaused: () => time.paused,
      speed: () => time.speed,
      pause: () => time.pause(),
      resume: () => time.resume(),
      toggle: () => time.toggle(),
      step: () => time.step(),
      reset: () => time.reset(),
      setSpeed: (speed) => time.setSpeed(speed),
      setTime: (t) => time.setTime(t),
    },
    features: {
      list: () => getFeatures().map((f, index) => ({
        index,
        type: f.type,
        label: f.label || null,
        x: f.x,
        y: f.y,
      })),
      get: (index) => {
        const f = getFeatures()[index];
        return f ? { ...f } : null;
      },
      move: (index, dx, dy) => {
        const features = getFeatures();
        const f = features[index];
        if (!f) return null;
        f.x += dx;
        f.y += dy;
        setFeatures(features);
        return { ...f };
      },
      delete: (index) => {
        const features = getFeatures();
        const f = features[index];
        if (!f) return false;
        const spawned = getSpawnedFlowers();
        const spawnedIndex = spawned.indexOf(f);
        if (spawnedIndex !== -1) spawned.splice(spawnedIndex, 1);
        features.splice(index, 1);
        setFeatures(features);
        setSpawnedFlowers(spawned);
        return true;
      },
      add: (type, x, y, opts = {}) => {
        const features = getFeatures();
        const spawned = getSpawnedFlowers();
        const newFeature = {
          type,
          x,
          y,
          label: opts.label || `A ${type}`,
          note: opts.note || '',
          ...(opts.color ? { color: opts.color } : {}),
          updateId: 'spawned',
        };
        spawned.push(newFeature);
        features.push(newFeature);
        setFeatures(features);
        setSpawnedFlowers(spawned);
        return { ...newFeature };
      },
    },
  };
}
