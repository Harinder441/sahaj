import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { defineConfig } from 'vite';
import { ROOT, readApps, writeAudioManifests } from './scripts/audio-manifest.mjs';

const apps = readApps();
const OUT = path.join(ROOT, 'dist');
const AUDIO = path.join(ROOT, 'audio');

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
    const p = path.join(dir, d.name);
    return d.isDirectory() ? walk(p) : d.name.startsWith('.') ? [] : [p];
  });
}

function tiles() {
  return {
    name: 'sahaj-tiles',
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        const list = apps.map((a) => `<a class="tile" href="./${a.id}/" style="--bg:${a.color}" aria-label="${a.name} · ${a.label}"><img src="./${a.id}/tile.svg" alt=""></a>`);
        return html.replace('<!--tiles-->', list.join('\n    '));
      },
    },
  };
}

function audio() {
  return {
    name: 'sahaj-audio',
    buildStart() { writeAudioManifests(); },
    configureServer(server) {
      writeAudioManifests();
      server.middlewares.use('/audio', (req, res, next) => {
        const f = path.join(AUDIO, decodeURIComponent(req.url.split('?')[0]));
        if (!f.startsWith(AUDIO) || !fs.existsSync(f) || !fs.statSync(f).isFile()) return next();
        res.end(fs.readFileSync(f));
      });
    },
    generateBundle() {
      for (const f of walk(AUDIO)) {
        if (path.basename(f) === 'pack.json') continue;
        this.emitFile({ type: 'asset', fileName: path.relative(ROOT, f).split(path.sep).join('/'), source: fs.readFileSync(f) });
      }
    },
  };
}

function precache() {
  return {
    name: 'sahaj-precache',
    apply: 'build',
    closeBundle() {
      const entries = walk(OUT).filter((f) => path.relative(OUT, f) !== 'sw.js').sort().map((f) => ({
        url: path.relative(OUT, f).split(path.sep).join('/'),
        rev: crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex').slice(0, 12),
      }));
      const version = crypto.createHash('sha256').update(JSON.stringify(entries)).digest('hex').slice(0, 12);
      const sw = fs.readFileSync(path.join(ROOT, 'shared/sw.js'), 'utf8')
        .replace('/*PRECACHE*/[]', JSON.stringify(entries))
        .replace("/*VERSION*/'dev'", JSON.stringify(version));
      fs.writeFileSync(path.join(OUT, 'sw.js'), sw);
    },
  };
}

export default defineConfig({
  root: path.join(ROOT, 'apps'),
  base: './',
  publicDir: path.join(ROOT, 'public'),
  plugins: [tiles(), audio(), precache()],
  build: {
    outDir: OUT,
    emptyOutDir: true,
    rollupOptions: {
      input: Object.fromEntries([['index', path.join(ROOT, 'apps/index.html')], ...apps.map((a) => [a.id, path.join(ROOT, 'apps', a.id, 'index.html')])]),
    },
  },
});
