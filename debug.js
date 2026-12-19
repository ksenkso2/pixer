// Debug panel — a thin UI over the debug API (debug-api.js).
// The panel is the same operations exposed on window.pixer for scripting.
//
// The game drives every animation from a single `t` in seconds and renders a
// list of features. This panel lets you pause, step, speed up, or set the
// clock, and list, select, move, delete and add features — so the world can
// be debugged and improved without reading code or guessing.

import { featureTypes } from './features/index.js';

export function initDebugPanel({ api }) {
  const panel = document.getElementById('debug-panel');
  const closeBtn = document.getElementById('debug-close');
  const pauseBtn = document.getElementById('debug-pause');
  const stepBtn = document.getElementById('debug-step');
  const resetBtn = document.getElementById('debug-reset');
  const speedInput = document.getElementById('debug-speed');
  const speedValue = document.getElementById('debug-speed-value');
  const timeInput = document.getElementById('debug-time');
  const setTimeBtn = document.getElementById('debug-set-time');
  const gridCheckbox = document.getElementById('debug-grid');
  const featureList = document.getElementById('debug-feature-list');
  const deleteBtn = document.getElementById('debug-delete');
  const addType = document.getElementById('debug-add-type');
  const addX = document.getElementById('debug-add-x');
  const addY = document.getElementById('debug-add-y');
  const addBtn = document.getElementById('debug-add');
  const toggleBtn = document.getElementById('debug-btn');
  const objCount = document.getElementById('debug-obj-count');

  function setPanel(open) {
    panel.hidden = !open;
    toggleBtn?.classList.toggle('active', open);
    toggleBtn?.setAttribute('aria-pressed', String(open));
    if (open) {
      renderFeatureList();
      updateTimeDisplay();
      gridCheckbox.checked = api.grid.get();
    }
  }

  let selectedIndex = null;

  // populate the add-type select
  for (const type of featureTypes()) {
    const opt = document.createElement('option');
    opt.value = type;
    opt.textContent = type;
    addType.appendChild(opt);
  }

  function renderFeatureList() {
    const features = api.features.list();
    objCount.textContent = `${features.length} object${features.length === 1 ? '' : 's'}`;
    featureList.innerHTML = '';
    for (const f of features) {
      const item = document.createElement('button');
      item.className = 'debug-feature-item' + (f.index === selectedIndex ? ' selected' : '');
      item.textContent = `${f.type} — ${f.label || '(no label)'} (${f.x}, ${f.y})`;
      item.addEventListener('click', () => {
        selectedIndex = f.index;
        renderFeatureList();
      });
      featureList.appendChild(item);
    }
    deleteBtn.disabled = selectedIndex === null || selectedIndex >= features.length;
  }

  function updateTimeDisplay() {
    const t = api.time.get();
    // don't clobber the field while the user is typing a value into it
    if (document.activeElement !== timeInput) timeInput.value = t.toFixed(2);
    speedValue.textContent = `${api.time.speed().toFixed(1)}×`;
    pauseBtn.textContent = api.time.isPaused() ? 'resume' : 'pause';
  }

  // ── time controls ──
  pauseBtn.addEventListener('click', () => {
    api.time.toggle();
    updateTimeDisplay();
  });
  stepBtn.addEventListener('click', () => {
    api.time.step();
    updateTimeDisplay();
  });
  resetBtn.addEventListener('click', () => {
    api.time.reset();
    updateTimeDisplay();
  });
  speedInput.addEventListener('input', () => {
    api.time.setSpeed(Number(speedInput.value));
    updateTimeDisplay();
  });
  setTimeBtn.addEventListener('click', () => {
    api.time.setTime(Number(timeInput.value));
    updateTimeDisplay();
  });

  gridCheckbox.addEventListener('change', () => api.grid.set(gridCheckbox.checked));

  // ── object controls ──
  deleteBtn.addEventListener('click', () => {
    if (selectedIndex === null) return;
    api.features.delete(selectedIndex);
    selectedIndex = null;
    renderFeatureList();
  });

  addBtn.addEventListener('click', () => {
    api.features.add(addType.value, Number(addX.value), Number(addY.value));
    selectedIndex = api.features.list().length - 1;
    renderFeatureList();
  });

  // arrow keys move the selected feature — but only when the tour is not active
  // and the user isn't typing in a field
  document.addEventListener('keydown', (e) => {
    if (panel.hidden) return;
    if (document.getElementById('tour-overlay').hidden === false) return;
    const tag = e.target.tagName;
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
    if (selectedIndex === null) return;
    const step = e.shiftKey ? 10 : 1;
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      api.features.move(selectedIndex, 0, -step);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      api.features.move(selectedIndex, 0, step);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      api.features.move(selectedIndex, -step, 0);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      api.features.move(selectedIndex, step, 0);
    } else {
      return;
    }
    renderFeatureList();
  });

  // backtick toggles the panel — not while the user is typing in a field
  document.addEventListener('keydown', (e) => {
    if (e.key !== '`') return;
    const tag = e.target.tagName;
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
    setPanel(panel.hidden);
  });

  toggleBtn?.addEventListener('click', () => setPanel(panel.hidden));

  closeBtn.addEventListener('click', () => {
    setPanel(false);
  });

  // keep the time display fresh while the panel is open
  setInterval(() => {
    if (!panel.hidden) updateTimeDisplay();
  }, 100);

  renderFeatureList();
  updateTimeDisplay();

  // called by the game once features load — re-render the list
  return { refresh: () => renderFeatureList() };
}
