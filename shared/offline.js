import { siteRoot } from './site.js';
import { showMark } from './offline-mark.js';

const RETRY_MS = 10000;
const MAX_RETRIES = 5;
// kind: 'off' (no service worker here), 'checking', 'saved', 'downloading', 'updating', 'failed'
const state = { kind: 'off', done: 0, total: 0, version: null, tries: 0, error: null };
const listeners = new Set();
let reg = null;
let retryTimer = null;
const watched = new WeakSet();

function set(patch) {
  Object.assign(state, patch);
  const s = { ...state };
  showMark(s);
  for (const cb of listeners) cb(s);
}

export function watchOffline(cb) {
  listeners.add(cb);
  cb({ ...state });
  return () => listeners.delete(cb);
}

const sw = () => navigator.serviceWorker;

function recompute() {
  const ctl = sw().controller;
  if (reg && (reg.installing || reg.waiting)) set({ kind: ctl ? 'updating' : 'downloading' });
  else if (ctl) { set({ kind: 'saved', error: null }); ctl.postMessage({ type: 'status' }); }
  else if (reg && reg.active) set({ kind: 'saved', error: null });
  else if (state.kind !== 'failed') set({ kind: navigator.onLine ? 'checking' : 'failed' });
}

function watchWorker(w) {
  if (!w || watched.has(w)) return;
  watched.add(w);
  w.addEventListener('statechange', () => {
    if (w.state === 'redundant' && !sw().controller) fail(state.error || 'install failed');
    else if (w.state === 'redundant' && reg && !reg.installing && !reg.waiting) { set({ kind: 'saved' }); scheduleRetry(); }
    else recompute();
  });
}

function track(r) {
  reg = r;
  if (!watched.has(r)) {
    watched.add(r);
    r.addEventListener('updatefound', () => { watchWorker(r.installing); recompute(); });
  }
  watchWorker(r.installing);
  watchWorker(r.waiting);
  recompute();
}

function fail(error) {
  set({ kind: sw().controller ? 'saved' : 'failed', error });
  scheduleRetry();
}

function scheduleRetry(now) {
  if (state.tries >= MAX_RETRIES || retryTimer) return;
  retryTimer = setTimeout(() => { retryTimer = null; retry(); }, now ? 0 : RETRY_MS);
}

// after a failed first install the browser drops the registration, so register() again; an update that failed needs update()
async function retry() {
  if (state.tries >= MAX_RETRIES || !navigator.onLine) return;
  set({ tries: state.tries + 1 });
  try {
    const r = await sw().getRegistration(siteRoot().href);
    if (sw().controller) sw().controller.postMessage({ type: 'status' });
    if (r && (r.active || r.waiting || r.installing)) { track(r); await r.update(); track(r); }
    else track(await register());
  } catch (err) {
    fail(String(err && err.message || err));
  }
}

const register = () => sw().register(new URL('sw.js', siteRoot()), { scope: siteRoot().href, updateViaCache: 'none' });

function needsRetry() {
  return state.kind === 'failed' || (state.error && state.kind === 'saved');
}

export async function startOffline() {
  const q = new URLSearchParams(location.search);
  if (q.has('test') && /^(saved|downloading|updating|failed)$/.test(q.get('mark') || '')) { set({ kind: q.get('mark'), done: 38, total: 95, version: 'shown for a screenshot' }); return null; }
  if (import.meta.env.DEV || !('serviceWorker' in navigator)) return null;
  set({ kind: sw().controller ? 'saved' : 'checking' });
  sw().addEventListener('message', (ev) => {
    const m = ev.data || {};
    if (m.type === 'progress') {
      set({ done: m.done, total: m.total, version: m.version });
      if (m.done >= m.total) recompute();
      else if (state.kind === 'saved' || state.kind === 'checking' || state.kind === 'failed') set({ kind: reg && reg.installing && sw().controller ? 'updating' : 'downloading' });
    } else if (m.type === 'status') {
      set({ version: m.version, done: m.have, total: m.total });
      if (m.have < m.total && state.kind === 'saved') set({ kind: 'downloading' });
    } else if (m.type === 'failed') {
      set({ error: m.error });
      if (sw().controller && reg && !reg.installing && !reg.waiting) { set({ kind: 'failed' }); scheduleRetry(); }
    }
  });
  sw().startMessages();
  sw().addEventListener('controllerchange', recompute);
  addEventListener('online', () => { if (needsRetry()) { state.tries = Math.min(state.tries, MAX_RETRIES - 1); scheduleRetry(true); } });
  addEventListener('offline', recompute);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && needsRetry()) scheduleRetry(true); });
  try {
    const r = await register();
    // a version that finished installing during an earlier visit applies now, at open, never mid-use
    if (r.waiting && sw().controller && performance.now() < 5000) {
      sw().addEventListener('controllerchange', () => location.reload(), { once: true });
      r.waiting.postMessage('skip-waiting');
    }
    track(r);
    return r;
  } catch (err) {
    fail(String(err && err.message || err));
    return null;
  }
}
