const PRECACHE = /*PRECACHE*/[];
const VERSION = /*VERSION*/'dev';
const CACHE = `sahaj-${VERSION}`;
const scope = new URL(self.registration.scope);
const keyOf = (e) => new URL(`${e.url}?__rev=${e.rev}`, scope).href;
const byPath = new Map();
for (const e of PRECACHE) {
  const p = new URL(e.url, scope).pathname;
  byPath.set(p, e);
  if (p.endsWith('/index.html')) byPath.set(p.slice(0, -'index.html'.length), e);
}

// one stalled request must not hold up the whole install
async function fetchWithRetry(url, tries = 3, timeoutMs = 15000) {
  for (let i = 1; ; i++) {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), timeoutMs);
    try {
      const res = await fetch(url, { cache: 'no-cache', signal: ctl.signal });
      if (res.ok) return res;
      if (i >= tries) throw new Error(`precache ${url}: ${res.status}`);
    } catch (err) {
      if (i >= tries) throw err;
    } finally {
      clearTimeout(timer);
    }
  }
}

async function install() {
  const cache = await caches.open(CACHE);
  const queue = [...PRECACHE];
  const worker = async () => {
    for (let e = queue.shift(); e; e = queue.shift()) {
      const key = keyOf(e);
      if (await cache.match(key)) continue;
      const same = await caches.match(key);
      if (same) { await cache.put(key, same); continue; }
      await cache.put(key, await fetchWithRetry(new URL(e.url, scope)));
    }
  };
  await Promise.all(Array.from({ length: 6 }, worker));
}

self.addEventListener('install', (ev) => ev.waitUntil(install()));

self.addEventListener('activate', (ev) => ev.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('sahaj-') && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener('message', (ev) => { if (ev.data === 'skip-waiting') self.skipWaiting(); });

self.addEventListener('fetch', (ev) => {
  if (ev.request.method !== 'GET') return;
  const url = new URL(ev.request.url);
  if (url.origin !== scope.origin) return;
  const e = byPath.get(url.pathname);
  if (!e) return;
  ev.respondWith(caches.open(CACHE).then((c) => c.match(keyOf(e))).then((r) => r || fetch(ev.request)));
});
