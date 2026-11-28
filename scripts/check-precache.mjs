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

const size = (url) => fs.statSync(path.join(OUT, url)).size;
const gz = (url) => zlib.gzipSync(fs.readFileSync(path.join(OUT, url))).length;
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
  firstLoadWithoutAudio: Object.fromEntries(pages.map((p) => { const r = firstLoad(p); return [p, { files: r.length, KB: kb(sum(r, size)), gzipKB: kb(sum(r, gz)) }]; })),
  problems,
};
console.log(JSON.stringify(report, null, 2));
process.exit(problems.length ? 1 : 0);
