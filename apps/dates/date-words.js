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
clip('kallh_hai', 'ਕੱਲ੍ਹ ਹੈ', 'kallh hai', 'is tomorrow', 'sentence part');
clip('dinan_baad_hai', 'ਦਿਨਾਂ ਬਾਅਦ ਹੈ', 'dinaan baad hai', 'is in (N) days', 'sentence part');
clip('hafte_baad_hai', 'ਹਫ਼ਤੇ ਬਾਅਦ ਹੈ', 'hafte baad hai', 'is in a week', 'sentence part');
clip('raat', 'ਰਾਤ', 'raat', 'night', 'sentence part');
clip('raatan', 'ਰਾਤਾਂ', 'raataan', 'nights', 'sentence part');
clip('saun_ke', 'ਸੌਂ ਕੇ', 'saun ke', 'after sleeping', 'sentence part');
clip('lagbhag', 'ਲਗਭਗ', 'lagbhag', 'about', 'sentence part');
clip('maheene_baad_hai', 'ਮਹੀਨੇ ਬਾਅਦ ਹੈ', 'maheene baad hai', 'is in (one) month', 'sentence part');
clip('maheenian_baad_hai', 'ਮਹੀਨਿਆਂ ਬਾਅਦ ਹੈ', 'maheeniaan baad hai', 'is in (N) months', 'sentence part');
clip('saare_tiuhaar', 'ਸਾਰੇ ਤਿਉਹਾਰ', 'saare tiuhaar', 'all the festivals', 'sentence part');

export const LABELS = { today: 'ਅੱਜ', aboutAMonth: 'ਲਗਭਗ ਇੱਕ ਮਹੀਨਾ', aboutMonths: 'ਮਹੀਨੇ', festivals: 'ਤਿਉਹਾਰ' };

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
  const big = n.en[0].toUpperCase() + n.en.slice(1);
  if (w.kind === 'today') return e.festival && e.festival.solemn
    ? [sentence(['ajj', ...n.ids, 'hai'], `Today is ${n.en}.`)]
    : [sentence(['ajj', ...n.ids, 'hai'], `Today is ${n.en}!`, { end: '!' })];
  if (w.kind === 'tomorrow') return [sentence([...n.ids, 'kallh_hai'], `${big} is tomorrow.`), sentence([num(1), 'raat', 'saun_ke'], "After one night's sleep.")];
  const nights = () => sentence([num(w.dots), 'raatan', 'saun_ke'], `After ${w.dots} nights' sleep.`);
  if (w.kind === 'week') return [sentence([...n.ids, num(1), 'hafte_baad_hai'], `${big} is in a week.`), nights()];
  if (w.kind === 'days') return [sentence([...n.ids, num(w.dots), 'dinan_baad_hai'], `${big} is in ${w.dots} days.`), nights()];
  if (w.months === 1) return [sentence([...n.ids, 'lagbhag', num(1), 'maheene_baad_hai'], `${big} is in about a month.`)];
  return [sentence([...n.ids, 'lagbhag', num(w.months), 'maheenian_baad_hai'], `${big} is in about ${w.months} months.`)];
}

export const allFestivals = () => sentence(['saare_tiuhaar'], 'All the festivals.');

// Every sentence the app can say: each day of a leap year, and every name up to 400 days off (festivals run to Dec 2027).
function all() {
  const out = [allFestivals()];
  for (let t = Date.UTC(2028, 0, 1); t < Date.UTC(2029, 0, 1); t += 86400000) out.push(...todayLines(new Date(t).toISOString().slice(0, 10)));
  const names = [...NATIONAL, ...FESTIVALS].map((festival) => ({ festival }));
  for (const [rel] of RELATIONS) for (const [occ] of OCCASIONS) names.push({ rel, occ });
  for (const e of names) for (let days = 0; days <= 400; days++) out.push(...eventLines({ ...e, days }));
  return out;
}

export const DateWords = { CLIPS, all };
