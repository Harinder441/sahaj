import fs from 'node:fs';
import path from 'node:path';
import { Resvg } from '@resvg/resvg-js';
import { ROOT, readConfig } from './audio-manifest.mjs';

const ICON_SIZES = [192, 512];

const png = (svg, size) => new Resvg(svg, { fitTo: { mode: 'width', value: size } }).render().asPng();

export function identities() {
  const { site, apps } = readConfig();
  return [
    { dir: '', icon: 'apps/icon.svg', title: site.name, short: site.name, description: site.description, color: site.color, theme: site.theme,
      start: './index.html', scope: './index.html' },
    ...apps.map((a) => ({ dir: `${a.id}/`, icon: `apps/${a.id}/icon.svg`, title: a.name, short: a.name, description: `${a.label} · ${a.roman}`,
      color: a.color, theme: a.theme || a.color, start: './', scope: './' })),
  ];
}

export function headTags(id) {
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  return [
    `<title>${esc(id.title)}</title>`,
    `<meta name="theme-color" content="${id.theme}">`,
    `<meta name="apple-mobile-web-app-title" content="${esc(id.short)}">`,
    `<meta name="mobile-web-app-capable" content="yes">`,
    `<link rel="manifest" href="./manifest.webmanifest">`,
    `<link rel="icon" href="./icon.svg" type="image/svg+xml">`,
    `<link rel="apple-touch-icon" href="./icon-192.png">`,
  ].join('\n');
}

function manifest(id) {
  const icons = [{ src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }];
  for (const purpose of ['any', 'maskable']) for (const s of ICON_SIZES) icons.push({ src: `icon-${s}.png`, sizes: `${s}x${s}`, type: 'image/png', purpose });
  return {
    id: id.start, name: id.title, short_name: id.short, description: id.description, lang: 'pa', dir: 'ltr',
    start_url: id.start, scope: id.scope, display: 'standalone', background_color: id.color, theme_color: id.theme, icons,
  };
}

export function appAssets() {
  const out = new Map();
  for (const id of identities()) {
    const svg = fs.readFileSync(path.join(ROOT, id.icon));
    out.set(`${id.dir}icon.svg`, svg);
    for (const s of ICON_SIZES) out.set(`${id.dir}icon-${s}.png`, png(svg, s));
    out.set(`${id.dir}manifest.webmanifest`, JSON.stringify(manifest(id), null, 2) + '\n');
  }
  return out;
}
