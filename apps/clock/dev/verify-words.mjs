// usage: npm run verify [-- --write-clips]   checks every minute of the day; --write-clips regenerates CLIPS.md
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { TimeWords as W } from '../time-words.js';

const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const fail = [];
const STYLES = ['quarter', 'exact'];
const used = new Map(); // id -> { quarter: minutes, exact: minutes }
const per = Object.fromEntries(STYLES.map((st) => [st, { minutes: 0, sentences: 0, s1: new Set(), s2: new Set(), positions: new Set(), clips: new Set() }]));
const cutoffs = [35, 40, 45, 50];
const audioDir = path.resolve(dir, '../../audio/pa/clock');
const audio = new Set(fs.readdirSync(audioDir).filter((f) => /\.(mp3|ogg|opus|wav|m4a)$/.test(f)).map((f) => f.replace(/\.[^.]+$/, '')));
const outsideAudio = new Set();

// Reference rules for style A, written out as tables rather than reusing the app's arithmetic.
const BUCKET = (m) => (m <= 7 ? [0, 0] : m <= 22 ? [0, 15] : m <= 37 ? [0, 30] : m <= 52 ? [0, 45] : [1, 0]);
const POD_AT = (h24) => (h24 >= 4 && h24 <= 11 ? 'savere' : h24 >= 12 && h24 <= 15 ? 'dupahir' : h24 >= 16 && h24 <= 19 ? 'sham' : 'raat');
const MARK = { 0: 12, 15: 3, 30: 6, 45: 9 };
const h12 = (h24) => h24 % 12 || 12;
function readQuarter(clips) {
  const num = clips.map((c) => /^n(\d\d)$/.exec(c)).filter(Boolean).map((x) => +x[1]);
  if (num.length > 1) return null;
  if (clips.includes('dedh')) return { h: 1, q: 30, named: 1, singular: true };
  if (clips.includes('dhai')) return { h: 2, q: 30, named: 2, singular: false };
  if (clips.includes('sava')) return { h: num[0], q: 15, named: num[0], singular: num[0] === 1 };
  if (clips.includes('sadhe')) return { h: num[0], q: 30, named: num[0], singular: false };
  if (clips.includes('paune') || clips.includes('pauna')) return { h: num[0] === 1 ? 12 : num[0] - 1, q: 45, named: num[0], singular: num[0] === 1, pauna: clips.includes('pauna') };
  return { h: num[0], q: 0, named: num[0], singular: num[0] === 1 };
}
const rulesA = { onQuarter: 0, withLagbhag: 0, buckets: { ':00': 0, ':15': 0, ':30': 0, ':45': 0 }, oneLight: 0, twoLights: 0, s2Singular: 0 };

for (const style of STYLES) for (const nearFrom of cutoffs) {
  for (let h = 0; h < 24; h++) for (let m = 0; m < 60; m++) {
    const t = W.sentences(h, m, { nearFrom, style });
    const tag = `${t.h24} (${style}, cut-off :${nearFrom})`;
    for (const s of [t.s1, t.s2]) {
      if (!s || !s.clips.length) fail.push(`${tag}: empty sentence`);
      for (const id of s.clips) {
        if (!W.CLIPS[id]) fail.push(`${tag}: unknown clip ${id}`);
        if (!audio.has(id)) { outsideAudio.add(id); fail.push(`${tag}: clip ${id} has no audio file`); }
        if (nearFrom === W.NEAR_FROM) { const u = used.get(id) || { quarter: 0, exact: 0 }; u[style]++; used.set(id, u); per[style].clips.add(id); }
        if (style === 'quarter' && /^n(1[3-9]|[2-5]\d)$/.test(id)) fail.push(`${tag}: number above 12 in quarter style (${id})`);
      }
      if (/undefined|null|NaN/.test(s.gur + s.roman + s.en)) fail.push(`${tag}: bad text ${s.gur}`);
    }
    // singular / plural agreement
    const one = t.s1.clips.includes('n01') && !t.s1.clips.includes('vaj_ke') && !t.s1.clips.includes('paune');
    const sing = one || t.s1.clips.includes('dedh');
    if (t.s1.clips.includes('vajia_hai') !== sing) fail.push(`${tag}: s1 agreement ${t.s1.gur}`);
    if (t.s1.clips.includes('vaje_han') && sing) fail.push(`${tag}: s1 plural on singular ${t.s1.gur}`);
    if (/_da$/.test(t.s1.clips[1]) !== sing) fail.push(`${tag}: part-of-day agreement ${t.s1.gur}`);
    const s2one = t.s2.clips.includes('n01') && !t.s2.clips.includes('paune');
    const s2sing = s2one || t.s2.clips.includes('dedh');
    if (t.s2.clips.some((c) => c === 'vajega' || c === 'vajan_wala_hai') !== s2sing) fail.push(`${tag}: s2 agreement ${t.s2.gur}`);
    if (t.s2.clips.some((c) => c === 'vajange' || c === 'vajan_wale_han') === s2sing) fail.push(`${tag}: s2 plural on singular ${t.s2.gur}`);
    if (style === 'exact' && t.s2.near !== (m >= nearFrom)) fail.push(`${tag}: cut-off`);
    if (style === 'exact' && (t.lit.length !== 1 || t.lit[0] !== t.next || t.preview)) fail.push(`${tag}: exact style lights only the next hour`);
    if (style === 'quarter') {
      const [carry, rq] = BUCKET(m);
      const rh24 = (h + carry) % 24;
      const nTotal = (rh24 * 60 + rq + 15) % 1440, nh24 = Math.floor(nTotal / 60), nq = nTotal % 60;
      const a = readQuarter(t.s1.clips), b = readQuarter(t.s2.clips);
      if (!a || a.h !== h12(rh24) || a.q !== rq) fail.push(`${tag}: s1 should be ${h12(rh24)}:${rq} ${t.s1.gur}`);
      if (t.s1.clips.includes('lagbhag') !== (m % 15 !== 0)) fail.push(`${tag}: ਲਗਭਗ ${t.s1.gur}`);
      if (t.s1.clips[1] !== POD_AT(rh24) + (a && a.singular ? '_da' : '_de')) fail.push(`${tag}: part of day of the rounded time ${t.s1.gur}`);
      if (a && a.q === 45 && a.pauna !== (a.named === 1)) fail.push(`${tag}: ਪੌਣਾ only before one ${t.s1.gur}`);
      if (t.s2.clips[0] !== 'agge' || !/^vaj(ega|ange)$/.test(t.s2.clips.at(-1)) || t.s2.near) fail.push(`${tag}: s2 form ${t.s2.gur}`);
      if (!b || b.h !== h12(nh24) || b.q !== nq) fail.push(`${tag}: s2 should be ${h12(nh24)}:${nq} ${t.s2.gur}`);
      const lit = b ? [...new Set([b.named, MARK[nq]])] : [];
      if (JSON.stringify(t.lit) !== JSON.stringify(lit)) fail.push(`${tag}: lit ${t.lit} should be ${lit}`);
      if (!t.preview || t.preview.h !== nh24 || t.preview.m !== nq || t.preview.mark !== MARK[nq] || (b && t.preview.hour !== b.named)) fail.push(`${tag}: preview hands`);
      if (nearFrom === W.NEAR_FROM) {
        if (m % 15 === 0) rulesA.onQuarter++; if (t.s1.clips.includes('lagbhag')) rulesA.withLagbhag++;
        rulesA.buckets[':' + String(rq).padStart(2, '0')]++;
        if (t.lit.length === 1) rulesA.oneLight++; else rulesA.twoLights++;
        if (s2sing) rulesA.s2Singular++;
      }
    }
    if (t.s1.clips.includes('n01') && m === 1 && !t.s1.clips.includes('mint_hoia_hai') && t.s1.clips.includes('vaj_ke')) fail.push(`${tag}: one minute`);
    if (nearFrom === W.NEAR_FROM) {
      const p = per[style];
      p.minutes++; p.sentences += 2;
      p.s1.add(t.s1.gur); p.s2.add(t.s2.gur);
      p.positions.add(t.digits);
    }
  }
}

const groups = ['start', 'part of day', 'quarter word', 'number', 'ending', 'next hour'];
const usedIds = [...used.keys()].sort((a, b) => groups.indexOf(W.CLIPS[a].group) - groups.indexOf(W.CLIPS[b].group) || a.localeCompare(b));
const unusedDefined = Object.keys(W.CLIPS).filter((id) => !used.has(id));

const clipsMd = path.join(dir, 'CLIPS.md');
if (process.argv.includes('--write-clips')) {
  const rows = (g) => usedIds.filter((id) => W.CLIPS[id].group === g)
    .map((id) => { const c = W.CLIPS[id], u = used.get(id); return `| \`${id}\` | ${c.gur} | ${c.roman} | ${c.en} | ${u.quarter || '–'} | ${u.exact || '–'} |`; }).join('\n');
  const md = `# Voice clips for the clock

Checked by a native speaker, 28 Nov 2026. To suggest a correction, open \`/clock/?test\`.
Generated by \`npm run verify -- --write-clips\` from \`time-words.js\`, so this list is exactly what the player can ask for.

Two wording styles:
- **A · quarter words (proposed): ${per.quarter.clips.size} clips** cover all 1,440 minutes of the day. Only hours 1 to 12, the quarter words and ਲਗਭਗ; no minute numbers.
- **B · exact minutes: ${per.exact.clips.size} clips** (adds the minute numbers 1 to 59).
- Both styles together: ${usedIds.length} clips. Record only the column of the style the family picks.

A sentence is played as a row of these clips, for example 1:45 in the afternoon =
\`hun\` + \`dupahir_de\` + \`paune\` + \`n02\` + \`vaje_han\` (ਹੁਣ ਦੁਪਹਿਰ ਦੇ ਪੌਣੇ ਦੋ ਵੱਜੇ ਹਨ।).

## How to record

1. One person, one quiet room, one phone, the same calm voice for every clip. Say each clip once, as if it sits in the
   middle of a sentence (no rising or falling tone at the end), with almost no silence before or after.
2. Save each clip as \`audio/pa/clock/<id>.mp3\` (for example \`audio/pa/clock/n07.mp3\`); other formats such as
   \`.ogg\` or \`.opus\` work too. The build lists them in \`audio/pa/clock/manifest.json\` (or run \`npm run audio\`).
3. The app uses recordings only when every clip of a sentence has loaded; otherwise it falls back to the phone's
   Punjabi voice, then to text on screen.

"A" / "B" = how many of the 1,440 minutes speak that clip in style A / style B (sentence 1 and 2 together); – = not needed in that style.

${groups.map((g) => `## ${g[0].toUpperCase() + g.slice(1)}\n\n| id | Gurmukhi | Roman | Meaning | A | B |\n|---|---|---|---|---|---|\n${rows(g)}`).join('\n\n')}
`;
  fs.writeFileSync(clipsMd, md);
}

const listed = new Set(fs.existsSync(clipsMd) ? [...fs.readFileSync(clipsMd, 'utf8').matchAll(/^\| `([a-z0-9_]+)` \|/gm)].map((x) => x[1]) : []);
const missingFromMd = usedIds.filter((id) => !listed.has(id));
const extraInMd = [...listed].filter((id) => !used.has(id));

console.log(JSON.stringify({
  cutoffsTried: cutoffs,
  styles: Object.fromEntries(STYLES.map((st) => [st, {
    minutesChecked: per[st].minutes, clockPositions: per[st].positions.size, sentences: per[st].sentences,
    distinctSentence1: per[st].s1.size, distinctSentence2: per[st].s2.size, clipsUsed: per[st].clips.size }])),
  styleARules: rulesA,
  audioFiles: audio.size,
  clipsWithoutAudio: [...outsideAudio],
  clipsUsedBothStyles: usedIds.length,
  clipsDefinedButUnused: unusedDefined,
  clipsListedInClipsMd: listed.size,
  usedButMissingFromClipsMd: missingFromMd,
  listedButUnused: extraInMd,
  failures: fail.length,
  firstFailures: fail.slice(0, 10),
}, null, 2));
process.exit(fail.length || missingFromMd.length ? 1 : 0);
