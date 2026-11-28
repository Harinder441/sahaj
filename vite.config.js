import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { defineConfig } from 'vite';
import { ROOT, readApps, writeAudioManifests } from './scripts/audio-manifest.mjs';
import { appAssets, headTags, identities } from './scripts/app-assets.mjs';

const apps = readApps();
const OUT = path.join(ROOT, 'dist');
const AUDIO = path.join(ROOT, 'audio');

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
    const p = path.join(dir, d.name);
    return d.isDirectory() ? walk(p) : d.name.startsWith('.') ? [] : [p];
  });
}

function identity() {
  const byDir = new Map(identities().map((id) => [id.dir, id]));
  return {
    name: 'sahaj-identity',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const file = appAssets().get(decodeURIComponent(req.url.split('?')[0]).replace(/^\//, ''));
        if (!file) return next();
        if (req.url.includes('.webmanifest')) res.setHeader('content-type', 'application/manifest+json');
        else if (req.url.endsWith('.png')) res.setHeader('content-type', 'image/png');
        else if (req.url.endsWith('.svg')) res.setHeader('content-type', 'image/svg+xml');
        res.end(file);
      });
    },
    generateBundle() {
      for (const [fileName, source] of appAssets()) this.emitFile({ type: 'asset', fileName, source });
    },
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        const dir = path.relative(path.join(ROOT, 'apps'), path.dirname(ctx.filename)).split(path.sep).join('/');
        const id = byDir.get(dir ? `${dir}/` : '');
        if (!id) return html;
        const list = apps.map((a) => `<a class="tile" href="./${a.id}/" aria-label="${a.name} · ${a.label}"><img src="./${a.id}/icon.svg" alt=""><span>${a.name}</span></a>`);
        return html.replace(/<title>[\s\S]*?<\/title>\n?/, '').replace('</head>', `${headTags(id)}\n</head>`).replace('<!--tiles-->', list.join('\n    '));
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
  publicDir: false,
  plugins: [identity(), audio(), precache()],
  build: {
    outDir: OUT,
    emptyOutDir: true,
    rollupOptions: {
      input: Object.fromEntries([['index', path.join(ROOT, 'apps/index.html')], ...apps.map((a) => [a.id, path.join(ROOT, 'apps', a.id, 'index.html')])]),
    },
  },
});
