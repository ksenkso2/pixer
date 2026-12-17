// The light tour: a spotlight that walks through the features of an update.
// The spotlight tracks the feature's actual position every frame, so moving
// features (bird, cloud, NPC) are followed as they move.

import { featureBounds } from './features/index.js';
import { CANVAS_W, WORLD_H, CONTENT_OFFSET_X } from './constants.js';

const overlay = () => document.getElementById('tour-overlay');
const spotlight = () => document.getElementById('tour-spotlight');
const card = () => document.getElementById('tour-card');
const labelEl = () => document.getElementById('tour-label');
const noteEl = () => document.getElementById('tour-note');
const currentEl = () => document.getElementById('tour-step-current');
const totalEl = () => document.getElementById('tour-step-total');
const prevBtn = () => document.getElementById('tour-prev');
const nextBtn = () => document.getElementById('tour-next');
const skipBtn = () => document.getElementById('tour-skip');

export function startTour({ canvas, features, getTime, onDone }) {
  let index = 0;
  const total = features.length;
  let rafId = null;

  function rect() {
    // The canvas is sized with an integer scale, so its bounding rect is the content rect.
    const r = canvas.getBoundingClientRect();
    return { left: r.left, top: r.top, width: r.width, height: r.height };
  }

  function featureScreenRect(feature) {
    const t = getTime();
    const r = rect();
    const scaleX = r.width / CANVAS_W;
    const scaleY = r.height / WORLD_H;
    const bounds = featureBounds(feature, t);
    return {
      left: r.left + (bounds.x + CONTENT_OFFSET_X) * scaleX,
      top: r.top + bounds.y * scaleY,
      width: bounds.w * scaleX,
      height: bounds.h * scaleY,
    };
  }

  function updateCard() {
    const feature = features[index];
    labelEl().textContent = feature.label || feature.type;
    noteEl().textContent = feature.note || '';
    currentEl().textContent = String(index + 1);
    totalEl().textContent = String(total);
    prevBtn().disabled = index === 0;
    nextBtn().textContent = index === total - 1 ? 'done ✓' : 'next →';
  }

  function render() {
    const feature = features[index];
    const fr = featureScreenRect(feature);
    const r = rect();
    const pad = 6;

    // Clamp the spotlight to the canvas bounds — a moving feature may be
    // partially or fully off-screen (e.g. a bird at the edge of the sky).
    let spLeft = fr.left - pad;
    let spTop = fr.top - pad;
    let spWidth = fr.width + pad * 2;
    let spHeight = fr.height + pad * 2;
    if (spLeft < r.left) { spWidth += spLeft - r.left; spLeft = r.left; }
    if (spTop < r.top) { spHeight += spTop - r.top; spTop = r.top; }
    if (spLeft + spWidth > r.right) spWidth = r.right - spLeft;
    if (spTop + spHeight > r.bottom) spHeight = r.bottom - spTop;

    const sp = spotlight();
    sp.style.left = `${spLeft}px`;
    sp.style.top = `${spTop}px`;
    sp.style.width = `${spWidth}px`;
    sp.style.height = `${spHeight}px`;

    // Position the card near the feature, clamped to the viewport.
    const cardEl = card();
    const cardW = 280;
    const cardH = cardEl.offsetHeight || 170;
    let cardLeft = spLeft + spWidth / 2 - cardW / 2;
    let cardTop = spTop + spHeight + 14;
    if (cardTop + cardH > window.innerHeight - 12) {
      cardTop = spTop - cardH - 14;
    }
    if (cardTop < 12) cardTop = 12;
    cardLeft = Math.max(12, Math.min(cardLeft, window.innerWidth - cardW - 12));
    cardEl.style.left = `${cardLeft}px`;
    cardEl.style.top = `${cardTop}px`;
  }

  function loop() {
    render();
    rafId = requestAnimationFrame(loop);
  }

  function close() {
    overlay().hidden = true;
    document.removeEventListener('keydown', onKey);
    window.removeEventListener('resize', render);
    if (rafId) cancelAnimationFrame(rafId);
    rafId = null;
  }

  function next() {
    if (index === total - 1) {
      close();
      onDone && onDone();
      return;
    }
    index += 1;
    updateCard();
  }

  function prev() {
    if (index === 0) return;
    index -= 1;
    updateCard();
  }

  function skip() {
    close();
    onDone && onDone();
  }

  function onKey(e) {
    if (e.key === 'Escape') skip();
    else if (e.key === 'ArrowRight' || e.key === 'Enter') next();
    else if (e.key === 'ArrowLeft') prev();
  }

  overlay().hidden = false;
  updateCard();
  nextBtn().onclick = next;
  prevBtn().onclick = prev;
  skipBtn().onclick = skip;
  document.addEventListener('keydown', onKey);
  window.addEventListener('resize', render);
  rafId = requestAnimationFrame(loop);
}
