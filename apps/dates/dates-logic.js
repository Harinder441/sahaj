import { FESTIVALS, NATIONAL } from './festivals.js';
import { RELATIONS, OCCASIONS, ICONS } from './family.js';

export const DOTS_UP_TO = 20;
export const SHOW = 3;
export const DEFAULTS = { festivals: [], nationalOff: [], family: [] };
const KIND_ORDER = { family: 0, national: 1, festival: 2 };

const utc = (iso) => { const [y, m, d] = iso.split('-').map(Number); return Date.UTC(y, m - 1, d); };
const pad = (n) => String(n).padStart(2, '0');
const iso = (t) => new Date(t).toISOString().slice(0, 10);

export const localIso = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const isIso = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && iso(utc(s)) === s;
export const daysBetween = (from, to) => Math.round((utc(to) - utc(from)) / 86400000);

export function parts(isoDate) {
  const d = new Date(utc(isoDate));
  return { weekday: d.getUTCDay(), day: d.getUTCDate(), month: d.getUTCMonth() + 1, year: d.getUTCFullYear() };
}

// A yearly date (MM-DD) on or after today; 29 Feb falls on 28 Feb in other years.
export function nextOn(md, today) {
  const y = +today.slice(0, 4);
  const on = (year) => {
    const s = `${year}-${md}`;
    return isIso(s) ? s : `${year}-${md.slice(0, 2)}-28`;
  };
  const d = on(y);
  return daysBetween(today, d) >= 0 ? d : on(y + 1);
}

export function cleanFamily(list) {
  const rels = new Set(RELATIONS.map((r) => r[0])), occs = new Set(OCCASIONS.map((o) => o[0]));
  return (Array.isArray(list) ? list : [])
    .filter((f) => f && typeof f.md === 'string' && /^\d{2}-\d{2}$/.test(f.md) && isIso(`2028-${f.md}`) && rels.has(f.rel) && occs.has(f.occ))
    .map((f) => ({ rel: f.rel, occ: f.occ, md: f.md, icon: ICONS.includes(f.icon) ? f.icon : OCCASIONS.find((o) => o[0] === f.occ)[5] }));
}

// A setup link's hash, "#add=mummy.birthday.12-10,papa.birthday.11-02", becomes family entries; bad ones are dropped.
export function parseAdd(hash) {
  const m = /^#?add=(.*)$/.exec(hash || '');
  if (!m) return [];
  return cleanFamily(decodeURIComponent(m[1]).split(',').map((s) => { const [rel, occ, md] = s.trim().split('.'); return { rel, occ, md }; }));
}

export function mergeFamily(family, add) {
  const key = (f) => `${f.rel}.${f.occ}.${f.md}`;
  const have = new Set(family.map(key));
  return [...family, ...add.filter((f) => !have.has(key(f)) && have.add(key(f)))];
}

const list = (x) => (Array.isArray(x) ? x : []);
export const cleanSettings = (s) => ({ ...s, festivals: list(s.festivals), nationalOff: list(s.nationalOff), family: cleanFamily(s.family) });

export function events(today, settings) {
  const ticked = new Set(list(settings.festivals));
  const off = new Set(list(settings.nationalOff));
  const out = [];
  for (const f of cleanFamily(settings.family)) out.push({ kind: 'family', id: `fam-${f.rel}-${f.occ}-${f.md}`, icon: f.icon, rel: f.rel, occ: f.occ, date: nextOn(f.md, today) });
  for (const n of NATIONAL) if (!off.has(n.id)) out.push({ kind: 'national', id: n.id, icon: n.icon, festival: n, date: nextOn(n.md, today) });
  for (const f of FESTIVALS) if (ticked.has(f.id)) out.push({ kind: 'festival', id: f.id, icon: f.icon, festival: f, date: f.date });
  return out
    .map((e) => ({ ...e, days: daysBetween(today, e.date) }))
    .filter((e) => e.days >= 0)
    .sort((a, b) => a.days - b.days || KIND_ORDER[a.kind] - KIND_ORDER[b.kind] || a.id.localeCompare(b.id));
}

export const shown = (list, max = SHOW) => list.slice(0, max);

export const festivalList = (list) => list.filter((e) => e.kind !== 'family');

// How far off, for the dots and the words: today, tomorrow, a week, N days (dots), or about N months.
export function when(days) {
  if (days === 0) return { kind: 'today', dots: 0 };
  if (days === 1) return { kind: 'tomorrow', dots: 1 };
  if (days === 7) return { kind: 'week', dots: 7 };
  if (days <= DOTS_UP_TO) return { kind: 'days', dots: days };
  return { kind: 'months', dots: 0, months: Math.max(1, Math.round(days / 30)) };
}
