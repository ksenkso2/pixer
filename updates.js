// Fetching and diffing updates.
//
// The updates live in a JSON file (default "updates.json"). The game reads the
// file, sorts updates by date, and compares the newest one with what the user
// has seen (localStorage).

const LAST_SEEN_KEY = 'pixer.lastSeen';
const DEFAULT_UPDATES_URL = 'updates.json';

export function updatesUrl() {
  const params = new URLSearchParams(window.location.search);
  return params.get('updates') || DEFAULT_UPDATES_URL;
}

export async function fetchUpdates() {
  const url = updatesUrl();
  const res = await fetch(url, { cache: 'no-store' });
  if (!res.ok) throw new Error(`failed to load updates: ${res.status} ${res.statusText}`);
  const data = await res.json();
  const list = Array.isArray(data) ? data : data.updates;
  if (!Array.isArray(list)) throw new Error('updates file has no "updates" array');
  return list.slice().sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}

export function lastSeenId() {
  return localStorage.getItem(LAST_SEEN_KEY);
}

export function markSeen(id) {
  localStorage.setItem(LAST_SEEN_KEY, id);
}

export function newestUpdate(updates) {
  return updates.length ? updates[updates.length - 1] : null;
}

export function unseenUpdates(updates) {
  const seen = lastSeenId();
  if (!seen) return updates;
  const idx = updates.findIndex((u) => u.id === seen);
  if (idx === -1) return updates;
  return updates.slice(idx + 1);
}

export function worldAgeDays(updates) {
  if (!updates.length) return 0;
  const first = updates[0].date;
  const today = new Date();
  const start = new Date(first + 'T00:00:00');
  const days = Math.floor((today - start) / 86400000);
  return Math.max(0, days);
}

export function allFeatures(updates) {
  const features = [];
  for (const update of updates) {
    for (const feature of update.features || []) {
      features.push({ ...feature, updateId: update.id });
    }
  }
  return features;
}
