// The light tour: a spotlight that walks through the features of an update.
// The spotlight tracks the feature's actual position every frame, so moving
// features (bird, cloud, NPC) are followed as they move.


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

export function startTour({ view, features, onDone }) {
  let index = 0;
  const total = features.length;
  let rafId = null;

  function layout() {
    view.controls.sidePanel = innerHeight <= 640 && innerWidth > innerHeight
      ? card().offsetWidth + 26 : 0;
    view.follow(features[index]);
  }

  function updateCard() {
    const feature = features[index];
    layout();
    labelEl().textContent = feature.label || feature.type;
    noteEl().textContent = feature.note || '';
    currentEl().textContent = String(index + 1);
    totalEl().textContent = String(total);
    prevBtn().disabled = index === 0;
    nextBtn().textContent = index === total - 1 ? 'done ✓' : 'next →';
  }

  function render() {
    const feature = features[index];
    const fr = view.rect(feature);
    if (!fr) return;
    const r = view.game.canvas.getBoundingClientRect();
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
    const cardW = cardEl.offsetWidth;
    const cardH = cardEl.offsetHeight || 170;
    let cardLeft = spLeft + spWidth / 2 - cardW / 2;
    let cardTop = spTop + spHeight + 14;
    if (view.controls.sidePanel) {
      cardLeft = r.right - cardW - 14;
      cardTop = (r.height - cardH) / 2;
    } else if (cardTop + cardH > r.bottom - 12) {
      const right = spLeft + spWidth + 18;
      if (right + cardW < r.right - 12) {
        cardLeft = right;
        cardTop = spTop + (spHeight - cardH) / 2;
      } else {
        cardTop = spTop - cardH - 14;
      }
    }
    cardTop = Math.max(12, Math.min(cardTop, r.bottom - cardH - 12));
    cardLeft = Math.max(12, Math.min(cardLeft, window.innerWidth - cardW - 12));
    cardEl.style.left = `${cardLeft}px`;
    cardEl.style.top = `${cardTop}px`;
  }

  function loop() {
    render();
    rafId = requestAnimationFrame(loop);
  }

  function close() {
    view.controls.sidePanel = 0;
    view.follow(null);
    overlay().hidden = true;
    document.removeEventListener('keydown', onKey);
    window.removeEventListener('resize', layout);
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
  window.addEventListener('resize', layout);
  rafId = requestAnimationFrame(loop);
}
