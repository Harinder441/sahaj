const PRECACHE = /*PRECACHE*/[];
const VERSION = /*VERSION*/'dev';
const CACHE = `sahaj-${VERSION}`;
const NET_TIMEOUT_MS = 5000;
const scope = new URL(self.registration.scope);
const keyOf = (e) => new URL(`${e.url}?__rev=${e.rev}`, scope).href;
const byPath = new Map();
for (const e of PRECACHE) {
  const p = new URL(e.url, scope).pathname;
  byPath.set(p, e);
  if (p.endsWith('/index.html')) byPath.set(p.slice(0, -'index.html'.length), e);
}

async function revOf(res) {
  const buf = await res.arrayBuffer();
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', buf));
  return { buf, rev: [...hash.slice(0, 6)].map((b) => b.toString(16).padStart(2, '0')).join('') };
}
async function matches(res, e) {
  return !!res && (await revOf(res.clone())).rev === e.rev;
}

async function fetchTimeout(req, ms = NET_TIMEOUT_MS, init = {}) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), ms);
  try { return await fetch(req, { ...init, signal: ctl.signal }); } finally { clearTimeout(timer); }
}

// a file whose bytes differ from its rev (a deploy landed mid-install) fails like a network error, so no cache ever mixes two deploys
async function fetchVerified(e, tries = 3, timeoutMs = 15000) {
  for (let i = 1; ; i++) {
    try {
      const res = await fetchTimeout(new URL(e.url, scope), timeoutMs, { cache: 'no-cache' });
      if (!res.ok) throw new Error(`precache ${e.url}: ${res.status}`);
      const { buf, rev } = await revOf(res);
      if (rev !== e.rev) throw new Error(`precache ${e.url}: content ${rev} is not rev ${e.rev}`);
      return new Response(buf, { status: res.status, statusText: res.statusText, headers: res.headers });
    } catch (err) {
      if (i >= tries) throw err;
    }
  }
}

async function tell(msg) {
  for (const c of await self.clients.matchAll({ includeUncontrolled: true, type: 'window' })) c.postMessage(msg);
}

let filling = null;
function fill() {
  if (filling) return filling;
  filling = (async () => {
    const cache = await caches.open(CACHE);
    const queue = [...PRECACHE];
    const total = PRECACHE.length;
    let done = 0;
    const step = () => { done++; if (done % 5 === 0 || done === total) tell({ type: 'progress', version: VERSION, done, total }); };
    const worker = async () => {
      for (let e = queue.shift(); e; e = queue.shift()) {
        const key = keyOf(e);
        if (!(await matches(await cache.match(key), e))) {
          const same = await caches.match(key);
          await cache.put(key, (await matches(same, e)) ? same : await fetchVerified(e));
        }
        step();
      }
    };
    await tell({ type: 'progress', version: VERSION, done: 0, total });
    await Promise.all(Array.from({ length: 6 }, worker));
  })().catch(async (err) => {
    await tell({ type: 'failed', version: VERSION, error: String(err && err.message || err) });
    throw err;
  }).finally(() => { filling = null; });
  return filling;
}

async function have() {
  const keys = new Set((await (await caches.open(CACHE)).keys()).map((r) => r.url));
  return PRECACHE.filter((e) => keys.has(keyOf(e))).length;
}

self.addEventListener('install', (ev) => ev.waitUntil(fill()));

self.addEventListener('activate', (ev) => ev.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('sahaj-') && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener('message', (ev) => {
  if (ev.data === 'skip-waiting') { self.skipWaiting(); return; }
  if (ev.data && ev.data.type === 'status') {
    ev.waitUntil((async () => {
      const n = await have();
      if (ev.source) ev.source.postMessage({ type: 'status', version: VERSION, have: n, total: PRECACHE.length });
      if (n < PRECACHE.length) await fill().catch(() => {});
    })());
  }
});

async function cached(e) {
  return (await (await caches.open(CACHE)).match(keyOf(e))) || (await caches.match(keyOf(e)));
}

// an in-scope page that is not saved under its own path gets the nearest saved app page, so an offline open never hangs
async function nearestPage(url) {
  const rel = url.pathname.slice(scope.pathname.length);
  const folder = rel.split('/')[0];
  if (folder && !rel.includes('/') && byPath.has(`${scope.pathname}${folder}/`)) return Response.redirect(new URL(`${folder}/${url.search}`, scope).href, 302);
  const e = (folder && byPath.get(`${scope.pathname}${folder}/`)) || byPath.get(scope.pathname);
  return (e && (await cached(e))) || Response.error();
}

self.addEventListener('fetch', (ev) => {
  const req = ev.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return;
  const nav = req.mode === 'navigate';
  const e = byPath.get(url.pathname);
  ev.respondWith((async () => {
    const hit = e && (await cached(e));
    if (hit) return hit;
    try {
      return await fetchTimeout(req);
    } catch (err) {
      if (nav) return nearestPage(url);
      return Response.error();
    }
  })());
});
