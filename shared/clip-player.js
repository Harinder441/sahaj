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

  pack.loaded = (async () => {
    try {
      const res = await fetch(new URL('manifest.json', base));
      if (!res.ok) return;
      const m = await res.json();
      pack.info = m.pack || null;
      const clips = Object.entries(m.clips || {});
      clips.forEach(([id]) => pack.listed.add(id));
      if (!AC || !decoder) return;
      await workerReady();
      for (const [id, file] of clips) {
        try {
          const r = await fetch(new URL(file, base));
          if (!r.ok) continue;
          pack.buffers.set(id, await decoder.decodeAudioData(await r.arrayBuffer()));
          pack.onProgress(pack);
        } catch { /* a clip that fails to load keeps its sentences on the fallback voice */ }
      }
    } catch { /* no manifest: fallback voice only */ }
  })();

  pack.has = (ids) => ids.every((id) => pack.buffers.has(id));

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
