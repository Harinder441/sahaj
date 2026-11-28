import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const LANG = 'pa';
export const AUDIO_EXT = ['.mp3', '.ogg', '.opus', '.m4a', '.webm', '.wav'];

export function readConfig() {
  return JSON.parse(fs.readFileSync(path.join(ROOT, 'apps.json'), 'utf8'));
}

export function readApps() {
  return readConfig().apps;
}

export function writeAudioManifests() {
  const out = [];
  for (const app of readApps()) {
    const dir = path.join(ROOT, 'audio', LANG, app.id);
    fs.mkdirSync(dir, { recursive: true });
    const clips = {};
    for (const f of fs.readdirSync(dir).sort()) {
      const ext = path.extname(f).toLowerCase();
      if (!AUDIO_EXT.includes(ext)) continue;
      const id = path.basename(f, path.extname(f));
      if (clips[id]) throw new Error(`audio/${LANG}/${app.id}: two files for clip "${id}" (${clips[id]}, ${f})`);
      clips[id] = f;
    }
    const packFile = path.join(dir, 'pack.json');
    const pack = fs.existsSync(packFile) ? JSON.parse(fs.readFileSync(packFile, 'utf8')) : null;
    const text = JSON.stringify({ app: app.id, lang: LANG, pack, clips }, null, 2) + '\n';
    const file = path.join(dir, 'manifest.json');
    if (!fs.existsSync(file) || fs.readFileSync(file, 'utf8') !== text) fs.writeFileSync(file, text);
    out.push({ app: app.id, clips: Object.keys(clips).length });
  }
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) console.log(JSON.stringify(writeAudioManifests()));
