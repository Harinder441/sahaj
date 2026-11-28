import { siteRoot } from './site.js';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// clips are fetched once the service worker controls the page, so a first visit downloads each clip once (into its cache)
const workerReady = (timeoutMs = 30000) => new Promise((resolve) => {
  const sw = navigator.serviceWorker;
  if (import.meta.env.DEV || !sw || sw.controller) return resolve();
  const done = () => { clearTimeout(t); resolve(); };
  const t = setTimeout(done, timeoutMs);
  sw.addEventListener('controllerchange', done, { once: true });
});

export function loadClipPack(app, { lang = 'pa', root = siteRoot() } = {}) {
  const base = new URL(`audio/${lang}/${app}/`, root);
  const pack = { app, listed: new Set(), buffers: new Map(), info: null, ctx: null, loaded: null, onProgress: () => {} };
  const AC = window.AudioContext || window.webkitAudioContext;
  const decoder = window.OfflineAudioContext ? new OfflineAudioContext(1, 1, 48000) : null;

  const files = new Map();
  const loading = new Map();
  const load = (id) => {
    if (!loading.has(id)) loading.set(id, (async () => {
      try {
        const r = await fetch(new URL(files.get(id), base));
        if (!r.ok) return;
        pack.buffers.set(id, await decoder.decodeAudioData(await r.arrayBuffer()));
        pack.onProgress(pack);
      } catch { /* a clip that fails to load keeps its sentences on the fallback voice */ }
    })());
    return loading.get(id);
  };

  const manifest = (async () => {
    try {
      const res = await fetch(new URL('manifest.json', base));
      if (!res.ok) return;
      const m = await res.json();
      pack.info = m.pack || null;
      for (const [id, file] of Object.entries(m.clips || {})) { files.set(id, file); pack.listed.add(id); }
    } catch { /* no manifest: fallback voice only */ }
  })();

  pack.loaded = (async () => {
    await manifest;
    if (!AC || !decoder) return;
    await workerReady();
    for (const id of files.keys()) await load(id);
  })();

  pack.has = (ids) => ids.every((id) => pack.buffers.has(id));

  pack.ensure = async (ids, timeoutMs = 3000) => {
    if (!AC || !decoder || pack.has(ids)) return;
    const all = (async () => { await manifest; await Promise.all(ids.filter((id) => files.has(id)).map(load)); })();
    await Promise.race([all, wait(timeoutMs)]);
  };

  pack.unlock = () => {
    if (!AC) return;
    if (!pack.ctx) pack.ctx = new AC();
    if (pack.ctx.state === 'suspended') pack.ctx.resume();
  };

  pack.play = async (ids, gapMs = 40) => {
    pack.unlock();
    const ctx = pack.ctx;
    if (!ctx || !pack.has(ids)) throw new Error('clips not ready');
    if (ctx.state !== 'running') await ctx.resume();
    let t = ctx.currentTime + 0.05;
    for (const id of ids) {
      const src = ctx.createBufferSource();
      src.buffer = pack.buffers.get(id);
      src.connect(ctx.destination);
      src.start(t);
      t += src.buffer.duration + gapMs / 1000;
    }
    await wait((t - ctx.currentTime) * 1000);
  };

  return pack;
}
