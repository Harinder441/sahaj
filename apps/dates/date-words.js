// Approved by Harinder, 12 Dec 2026. The number words are the clock's (checked by a native speaker, 28 Nov 2026).
import { TimeWords } from '../clock/time-words.js';
import { wordBook } from '../../shared/words.js';
import { FESTIVALS, NATIONAL } from './festivals.js';
import { parts, when } from './dates-logic.js';
import { RELATIONS, OCCASIONS, ICONS } from './family.js';

export { RELATIONS, OCCASIONS, ICONS };

const book = wordBook(TimeWords.CLIPS);
const { CLIPS, clip, num, sentence } = book;

export const WEEKDAYS = [
  ['ਐਤਵਾਰ', 'aitvaar', 'Sunday', '#f6a04d'], ['ਸੋਮਵਾਰ', 'somvaar', 'Monday', '#dfe8f5'], ['ਮੰਗਲਵਾਰ', 'mangalvaar', 'Tuesday', '#ef6b5b'],
  ['ਬੁੱਧਵਾਰ', 'budhvaar', 'Wednesday', '#7ccf8f'], ['ਵੀਰਵਾਰ', 'veervaar', 'Thursday', '#ffd54a'], ['ਸ਼ੁੱਕਰਵਾਰ', 'shukarvaar', 'Friday', '#8fd0ff'],
  ['ਸ਼ਨੀਵਾਰ', 'shanivaar', 'Saturday', '#c2a5ec'],
];
export const MONTHS = [
  ['ਜਨਵਰੀ', 'janvari', 'January'], ['ਫ਼ਰਵਰੀ', 'farvari', 'February'], ['ਮਾਰਚ', 'maarch', 'March'], ['ਅਪ੍ਰੈਲ', 'aprail', 'April'],
  ['ਮਈ', 'mai', 'May'], ['ਜੂਨ', 'joon', 'June'], ['ਜੁਲਾਈ', 'julaai', 'July'], ['ਅਗਸਤ', 'agast', 'August'],
  ['ਸਤੰਬਰ', 'satambar', 'September'], ['ਅਕਤੂਬਰ', 'aktoobar', 'October'], ['ਨਵੰਬਰ', 'navambar', 'November'], ['ਦਸੰਬਰ', 'dasambar', 'December'],
];

WEEKDAYS.forEach(([g, r, e], i) => clip(`w${i}`, g, r, e, 'weekday'));
MONTHS.forEach(([g, r, e], i) => clip(`m${String(i + 1).padStart(2, '0')}`, g, r, e, 'month'));
for (const [id, g, r, e] of RELATIONS) if (id !== 'self') clip(`r_${id}`, g, r, e, 'relation');
clip('tuhada', 'ਤੁਹਾਡਾ', 'tuhaadaa', 'your (before a masculine word)', 'relation');
clip('tuhadi', 'ਤੁਹਾਡੀ', 'tuhaadi', 'your (before a feminine word)', 'relation');
for (const [id, g, r, e] of OCCASIONS) clip(`o_${id}`, g, r, e, 'occasion');
for (const f of [...NATIONAL, ...FESTIVALS]) clip(`f_${f.id.replace(/_\d{4}$/, '')}`, f.gur, f.roman, f.en, 'festival');
clip('da', 'ਦਾ', 'daa', "'s (before a masculine word)", 'sentence part');
clip('di', 'ਦੀ', 'di', "'s (before a feminine word)", 'sentence part');
clip('ajj', 'ਅੱਜ', 'ajj', 'today', 'sentence part');
clip('hai', 'ਹੈ', 'hai', 'is', 'sentence part');
clip('nu_hai', 'ਨੂੰ ਹੈ', 'nu hai', 'is on (a date)', 'sentence part');
clip('din_baaki_hai', 'ਦਿਨ ਬਾਕੀ ਹੈ', 'din baaki hai', 'day to go', 'sentence part');
clip('din_baaki_han', 'ਦਿਨ ਬਾਕੀ ਹਨ', 'din baaki han', 'days to go', 'sentence part');
clip('lagbhag', 'ਲਗਭਗ', 'lagbhag', 'about', 'sentence part');
clip('maheene_baaki_han', 'ਮਹੀਨੇ ਬਾਕੀ ਹਨ', 'maheene baaki han', 'months to go', 'sentence part');
clip('saare_tiuhaar', 'ਸਾਰੇ ਤਿਉਹਾਰ', 'saare tiuhaar', 'all the festivals', 'sentence part');

export const LABELS = { today: 'ਅੱਜ', days: 'ਦਿਨ', aboutMonths: 'ਮਹੀਨੇ', festivals: 'ਤਿਉਹਾਰ' };

export const relation = (id) => RELATIONS.find((r) => r[0] === id);
export const occasion = (id) => OCCASIONS.find((o) => o[0] === id);

// The clip ids and English for an event's name: a festival, or "mother's birthday" built from relation words.
export function nameOf(e) {
  if (e.festival) return { ids: [`f_${e.festival.id.replace(/_\d{4}$/, '')}`], en: e.festival.en };
  const r = relation(e.rel), o = occasion(e.occ);
  if (!r || !o) return null;
  const fem = o[4] === 'f';
  if (e.rel === 'self') return { ids: [fem ? 'tuhadi' : 'tuhada', `o_${o[0]}`], en: `your ${o[3]}` };
  return { ids: [`r_${r[0]}`, fem ? 'di' : 'da', `o_${o[0]}`], en: `${r[3]}'s ${o[3]}` };
}
export const nameText = (e) => { const n = nameOf(e); return n ? n.ids.map((id) => CLIPS[id].gur).join(' ') : ''; };

export function todayLines(isoDate) {
  const p = parts(isoDate);
  const m = `m${String(p.month).padStart(2, '0')}`;
  return [
    sentence(['ajj', `w${p.weekday}`, 'hai'], `Today is ${WEEKDAYS[p.weekday][2]}.`),
    sentence(['ajj', num(p.day), m, 'hai'], `Today is ${p.day} ${MONTHS[p.month - 1][2]}.`),
  ];
}

export function eventLines(e) {
  const n = nameOf(e);
  const w = when(e.days);
  if (w.kind === 'today') return e.festival && e.festival.solemn
    ? [sentence(['ajj', ...n.ids, 'hai'], `Today is ${n.en}.`)]
    : [sentence(['ajj', ...n.ids, 'hai'], `Today is ${n.en}!`, { end: '!' })];
  const p = parts(e.date);
  const big = n.en[0].toUpperCase() + n.en.slice(1);
  const on = sentence([...n.ids, num(p.day), `m${String(p.month).padStart(2, '0')}`, 'nu_hai'], `${big} is on ${p.day} ${MONTHS[p.month - 1][2]}.`);
  if (w.kind === 'months') return [on, sentence(['lagbhag', num(w.months), 'maheene_baaki_han'], `About ${w.months} months to go.`)];
  return [on, e.days === 1 ? sentence([num(1), 'din_baaki_hai'], '1 day to go.') : sentence([num(e.days), 'din_baaki_han'], `${e.days} days to go.`)];
}

export const allFestivals = () => sentence(['saare_tiuhaar'], 'All the festivals.');

// Every sentence the app can say: each day of a leap year, every name on every date, every distance up to 400 days.
function all() {
  const out = [allFestivals()];
  const year = [];
  for (let t = Date.UTC(2028, 0, 1); t < Date.UTC(2029, 0, 1); t += 86400000) year.push(new Date(t).toISOString().slice(0, 10));
  for (const d of year) out.push(...todayLines(d));
  const names = [...NATIONAL, ...FESTIVALS].map((festival) => ({ festival }));
  for (const [rel] of RELATIONS) for (const [occ] of OCCASIONS) names.push({ rel, occ });
  for (const e of names) {
    out.push(...eventLines({ ...e, days: 0 }));
    for (const date of year) out.push(eventLines({ ...e, date, days: 1 })[0]);
  }
  for (let days = 1; days <= 400; days++) out.push(eventLines({ ...names[0], date: year[0], days })[1]);
  return out;
}

export const DateWords = { CLIPS, all };
