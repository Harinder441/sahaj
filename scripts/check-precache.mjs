import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { ROOT, AUDIO_EXT } from './audio-manifest.mjs';

const OUT = path.join(ROOT, 'dist');
const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
  const p = path.join(dir, d.name);
  return d.isDirectory() ? walk(p) : [p];
});
const rel = (f) => path.relative(OUT, f).split(path.sep).join('/');
const kb = (n) => Math.round(n / 102.4) / 10;

const sw = fs.readFileSync(path.join(OUT, 'sw.js'), 'utf8');
const list = JSON.parse(/const PRECACHE = (\[.*?\]);/s.exec(sw)[1]);
const listed = new Map(list.map((e) => [e.url, e.rev]));
const files = walk(OUT).map(rel).filter((f) => f !== 'sw.js');
const problems = [];

for (const f of files) if (!listed.has(f)) problems.push(`built file not in precache: ${f}`);
for (const [url, rev] of listed) {
  const f = path.join(OUT, url);
  if (!fs.existsSync(f)) { problems.push(`precache entry with no file: ${url}`); continue; }
  if (crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex').slice(0, 12) !== rev) problems.push(`stale revision: ${url}`);
}

const clips = [];
const audioDir = path.join(OUT, 'audio');
for (const m of fs.existsSync(audioDir) ? walk(audioDir).filter((f) => path.basename(f) === 'manifest.json') : []) {
  const man = JSON.parse(fs.readFileSync(m, 'utf8'));
  for (const file of Object.values(man.clips)) {
    const url = rel(path.join(path.dirname(m), file));
    clips.push(url);
    if (!listed.has(url)) problems.push(`clip in ${rel(m)} not in precache: ${url}`);
  }
}

const titles = new Map();
const manifestIds = new Map();
const identity = {};
for (const page of files.filter((f) => f.endsWith('index.html'))) {
  const html = fs.readFileSync(path.join(OUT, page), 'utf8');
  const dir = path.posix.dirname(page) === '.' ? '' : `${path.posix.dirname(page)}/`;
  const at = (href) => path.posix.normalize(dir + href);
  const title = (/<title>([^<]+)<\/title>/.exec(html) || [])[1];
  if (!title) problems.push(`${page}: no <title>`);
  else if (titles.has(title)) problems.push(`${page}: same <title> as ${titles.get(title)}`);
  else titles.set(title, page);
  for (const rel of ['manifest', 'icon', 'apple-touch-icon']) {
    const href = (new RegExp(`<link rel="${rel}" href="([^"]+)"`).exec(html) || [])[1];
    if (!href) { problems.push(`${page}: no <link rel="${rel}">`); continue; }
    if (!listed.has(at(href))) problems.push(`${page}: ${rel} ${at(href)} not in precache`);
  }
  const mHref = (/<link rel="manifest" href="([^"]+)"/.exec(html) || [])[1];
  if (!mHref || !fs.existsSync(path.join(OUT, at(mHref)))) continue;
  const mUrl = at(mHref);
  const m = JSON.parse(fs.readFileSync(path.join(OUT, mUrl), 'utf8'));
  const base = new URL(mUrl, 'https://site.invalid/');
  const start = new URL(m.start_url, base), scope = new URL(m.scope, base), id = new URL(m.id, start);
  const pageUrl = new URL(dir || './', 'https://site.invalid/');
  if (!start.pathname.startsWith(scope.pathname)) problems.push(`${mUrl}: start_url outside scope`);
  if (dir && scope.pathname !== pageUrl.pathname) problems.push(`${mUrl}: scope ${scope.pathname} is not the app folder ${pageUrl.pathname}`);
  if (manifestIds.has(id.pathname)) problems.push(`${mUrl}: same id as ${manifestIds.get(id.pathname)}`);
  manifestIds.set(id.pathname, mUrl);
  if (m.name !== title || !m.short_name) problems.push(`${mUrl}: name/short_name do not match the page title`);
  for (const need of ['192x192', '512x512']) for (const purpose of ['any', 'maskable']) {
    if (!m.icons.some((i) => i.sizes === need && i.purpose.split(' ').includes(purpose))) problems.push(`${mUrl}: no ${need} ${purpose} icon`);
  }
  for (const icon of m.icons) {
    const u = path.posix.normalize(path.posix.dirname(mUrl) + '/' + icon.src).replace(/^\.\//, '');
    if (!listed.has(u)) problems.push(`${mUrl}: icon ${u} not in precache`);
    const pngSize = /^(\d+)x\1$/.exec(icon.sizes);
    if (pngSize && fs.existsSync(path.join(OUT, u))) {
      const b = fs.readFileSync(path.join(OUT, u));
      if (b.readUInt32BE(16) !== +pngSize[1] || b.readUInt32BE(20) !== +pngSize[1]) problems.push(`${u}: not ${icon.sizes}`);
    }
  }
  identity[page] = { title, manifest: mUrl, short_name: m.short_name, start_url: start.pathname, scope: scope.pathname, icons: m.icons.length };
}

const exists = (url) => fs.existsSync(path.join(OUT, url));
const size = (url) => (exists(url) ? fs.statSync(path.join(OUT, url)).size : 0);
const gz = (url) => (exists(url) ? zlib.gzipSync(fs.readFileSync(path.join(OUT, url))).length : 0);
const isAudio = (url) => AUDIO_EXT.includes(path.extname(url).toLowerCase());
const sum = (urls, fn) => urls.reduce((n, u) => n + fn(u), 0);

function firstLoad(html) {
  const text = fs.readFileSync(path.join(OUT, html), 'utf8');
  const refs = new Set([html]);
  for (const [, attrs] of text.matchAll(/<(?:script|link)\b([^>]*)>/g)) {
    const src = /\b(?:src|href)="([^"]+)"/.exec(attrs);
    if (!src || /^https?:|^data:/.test(src[1]) || /rel="(manifest|icon|apple-touch-icon)"/.test(attrs)) continue;
    const u = rel(path.resolve(path.dirname(path.join(OUT, html)), src[1]));
    if (fs.existsSync(path.join(OUT, u))) refs.add(u);
  }
  return [...refs];
}

const pages = files.filter((f) => f.endsWith('.html'));
const shell = [...listed.keys()].filter((u) => !isAudio(u));
const audio = [...listed.keys()].filter(isAudio);
const all = [...listed.keys()];
const report = {
  precacheFiles: all.length,
  precacheKB: kb(sum(all, size)),
  precacheGzipKB: kb(sum(all, gz)),
  shellFiles: shell.length,
  shellKB: kb(sum(shell, size)),
  audioFiles: audio.length,
  audioKB: kb(sum(audio, size)),
  manifestClips: clips.length,
  swKB: kb(fs.statSync(path.join(OUT, 'sw.js')).size),
  identity,
  firstLoadWithoutAudio: Object.fromEntries(pages.map((p) => { const r = firstLoad(p); return [p, { files: r.length, KB: kb(sum(r, size)), gzipKB: kb(sum(r, gz)) }]; })),
  problems,
};
console.log(JSON.stringify(report, null, 2));
process.exit(problems.length ? 1 : 0);
