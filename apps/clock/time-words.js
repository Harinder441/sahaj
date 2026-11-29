// Checked by a native speaker, 28 Nov 2026. A sentence is a list of clip ids; their Gurmukhi joined is what the device voice reads.

// 'quarter': nearest quarter + ਲਗਭਗ, then the next quarter; no number above 12 (for a listener who counts to 20). 'exact': H ਵੱਜ ਕੇ M ਮਿੰਟ, then the next hour.
const STYLE = 'quarter';

// Exact style only: minutes from which sentence 2 says "X is about to strike" instead of "next it will be X". Checked by a native speaker, 28 Nov 2026.
const NEAR_FROM = 40;

// 1..59 as said aloud, checked by a native speaker, 28 Nov 2026 (plain ਲ, no dot, so phone voices read them).
const NUM = [null,
  ['ਇੱਕ', 'ikk'], ['ਦੋ', 'do'], ['ਤਿੰਨ', 'tinn'], ['ਚਾਰ', 'chaar'], ['ਪੰਜ', 'panj'], ['ਛੇ', 'chhe'],
  ['ਸੱਤ', 'satt'], ['ਅੱਠ', 'atth'], ['ਨੌਂ', 'naun'], ['ਦਸ', 'das'], ['ਗਿਆਰਾਂ', 'gyaaraan'], ['ਬਾਰਾਂ', 'baaraan'],
  ['ਤੇਰਾਂ', 'teraan'], ['ਚੌਦਾਂ', 'chaudaan'], ['ਪੰਦਰਾਂ', 'pandraan'], ['ਸੋਲਾਂ', 'solaan'], ['ਸਤਾਰਾਂ', 'sataaraan'],
  ['ਅਠਾਰਾਂ', 'athaaraan'], ['ਉੱਨੀ', 'unni'], ['ਵੀਹ', 'veeh'], ['ਇੱਕੀ', 'ikki'], ['ਬਾਈ', 'baai'], ['ਤੇਈ', 'teyi'],
  ['ਚੌਵੀ', 'chauvi'], ['ਪੱਚੀ', 'pachchi'], ['ਛੱਬੀ', 'chhabbi'], ['ਸਤਾਈ', 'sataai'], ['ਅਠਾਈ', 'athaai'],
  ['ਉਨੱਤੀ', 'unatti'], ['ਤੀਹ', 'teeh'], ['ਇਕੱਤੀ', 'ikatti'], ['ਬੱਤੀ', 'batti'], ['ਤੇਤੀ', 'teti'], ['ਚੌਂਤੀ', 'chaunti'],
  ['ਪੈਂਤੀ', 'painti'], ['ਛੱਤੀ', 'chhatti'], ['ਸੈਂਤੀ', 'sainti'], ['ਅਠੱਤੀ', 'athatti'], ['ਉਨਤਾਲੀ', 'untaali'],
  ['ਚਾਲੀ', 'chaali'], ['ਇਕਤਾਲੀ', 'iktaali'], ['ਬਤਾਲੀ', 'bataali'], ['ਤਰਤਾਲੀ', 'tartaali'], ['ਚੁਤਾਲੀ', 'chutaali'],
  ['ਪੰਤਾਲੀ', 'pantaali'], ['ਛਿਆਲੀ', 'chhiaali'], ['ਸੰਤਾਲੀ', 'santaali'], ['ਅਠਤਾਲੀ', 'athtaali'], ['ਉਣੰਜਾ', 'unanja'],
  ['ਪੰਜਾਹ', 'panjaah'], ['ਇਕਵੰਜਾ', 'ikvanja'], ['ਬਵੰਜਾ', 'bavanja'], ['ਤਰਵੰਜਾ', 'tarvanja'], ['ਚਰਵੰਜਾ', 'charvanja'],
  ['ਪਚਵੰਜਾ', 'pachvanja'], ['ਛਪੰਜਾ', 'chhapanja'], ['ਸਤਵੰਜਾ', 'satvanja'], ['ਅਠਵੰਜਾ', 'athvanja'], ['ਉਣਾਹਠ', 'unaahath']];

const CLIPS = {};
const clip = (id, gur, roman, en, group) => { CLIPS[id] = { id, gur, roman, en, group }; };
const pad = (n) => String(n).padStart(2, '0');
const n = (i) => 'n' + pad(i);
for (let i = 1; i <= 59; i++) clip(n(i), NUM[i][0], NUM[i][1], String(i), 'number');

clip('hun', 'ਹੁਣ', 'hun', 'now', 'start');
// Part of day. "ਦੇ" goes with plural times (ਸੱਤ ਵੱਜੇ), "ਦਾ" with singular ones (ਇੱਕ ਵੱਜਿਆ, ਡੇਢ ਵੱਜਿਆ).
const POD = {
  savere: ['ਸਵੇਰ', 'saver', 'morning'],
  dupahir: ['ਦੁਪਹਿਰ', 'dupahir', 'afternoon'],
  sham: ['ਸ਼ਾਮ', 'shaam', 'evening'],
  raat: ['ਰਾਤ', 'raat', 'night'],
};
for (const [k, [g, r, e]] of Object.entries(POD)) {
  clip(k + '_de', g + ' ਦੇ', r + ' de', 'in the ' + e + ' (plural form)', 'part of day');
  clip(k + '_da', g + ' ਦਾ', r + ' daa', 'in the ' + e + ' (singular form)', 'part of day');
}
clip('lagbhag', 'ਲਗਭਗ', 'lagbhag', 'about', 'start');
clip('sava', 'ਸਵਾ', 'savaa', 'quarter past', 'quarter word');
clip('sadhe', 'ਸਾਢੇ', 'saadhe', 'half past', 'quarter word');
clip('paune', 'ਪੌਣੇ', 'paune', 'quarter to (plural)', 'quarter word');
clip('pauna', 'ਪੌਣਾ', 'paunaa', 'quarter to (singular, before one)', 'quarter word');
clip('dedh', 'ਡੇਢ', 'dedh', 'half past one', 'quarter word');
clip('dhai', 'ਢਾਈ', 'dhaai', 'half past two', 'quarter word');
clip('vajia_hai', 'ਵੱਜਿਆ ਹੈ', 'vajjiaa hai', 'has struck (singular)', 'ending');
clip('vaje_han', 'ਵੱਜੇ ਹਨ', 'vajje han', 'have struck (plural)', 'ending');
clip('vaj_ke', 'ਵੱਜ ਕੇ', 'vajj ke', 'past (after the hour)', 'ending');
clip('mint_hoe_han', 'ਮਿੰਟ ਹੋਏ ਹਨ', 'mint hoe han', 'minutes (plural)', 'ending');
clip('mint_hoia_hai', 'ਮਿੰਟ ਹੋਇਆ ਹੈ', 'mint hoiaa hai', 'minute (singular)', 'ending');
clip('agge', 'ਅੱਗੇ', 'agge', 'next', 'next hour');
clip('vajega', 'ਵੱਜੇਗਾ', 'vajjegaa', 'will strike (singular)', 'next hour');
clip('vajange', 'ਵੱਜਣਗੇ', 'vajjange', 'will strike (plural)', 'next hour');
clip('vajan_wala_hai', 'ਵੱਜਣ ਵਾਲਾ ਹੈ', 'vajjan vaalaa hai', 'is about to strike (singular)', 'next hour');
clip('vajan_wale_han', 'ਵੱਜਣ ਵਾਲੇ ਹਨ', 'vajjan vaale han', 'are about to strike (plural)', 'next hour');

// Boundaries, checked by a native speaker, 28 Nov 2026: morning 4:00-11:59, afternoon 12:00-15:59, evening 16:00-19:59, night 20:00-3:59.
function partOfDay(h24) {
  if (h24 >= 4 && h24 < 12) return 'savere';
  if (h24 >= 12 && h24 < 16) return 'dupahir';
  if (h24 >= 16 && h24 < 20) return 'sham';
  return 'raat';
}

const build = (ids) => ({
  clips: ids,
  gur: ids.map((id) => CLIPS[id].gur).join(' ') + '।',
  roman: ids.map((id) => CLIPS[id].roman).join(' '),
});

// A time on a quarter (h 1..12, q 0/15/30/45) as words: the hour number it names, its clips, singular or plural.
function quarterWords(h, q) {
  if (q === 0) return { hour: h, core: [n(h)], singular: h === 1, en: `${h} o'clock` };
  if (q === 15) return { hour: h, core: ['sava', n(h)], singular: h === 1, en: `quarter past ${h}` };
  if (q === 30) {
    if (h === 1) return { hour: 1, core: ['dedh'], singular: true, en: 'half past 1 (dedh)' };
    if (h === 2) return { hour: 2, core: ['dhai'], singular: false, en: 'half past 2 (dhaai)' };
    return { hour: h, core: ['sadhe', n(h)], singular: false, en: `half past ${h}` };
  }
  const nx = (h % 12) + 1;
  return { hour: nx, core: [nx === 1 ? 'pauna' : 'paune', n(nx)], singular: nx === 1, en: `quarter to ${nx}` };
}

// Where the minute hand points at each quarter.
const QUARTER_MARK = { 0: 12, 15: 3, 30: 6, 45: 9 };

// h24 0..23, m 0..59 → { s1, s2, next, lit, preview, pod, digits }
function sentences(h24, m, opts) {
  const nearFrom = (opts && opts.nearFrom) || NEAR_FROM;
  const style = (opts && opts.style) || STYLE;
  if (style === 'quarter') return quarterSentences(h24, m);
  const h = h24 % 12 || 12;
  const next = (h % 12) + 1;
  const pod = partOfDay(h24);
  let w, vajKe = false;
  if (m % 15 === 0) w = quarterWords(h, m);
  else { vajKe = true; w = { core: [n(h), 'vaj_ke', n(m)], en: `${m} minute${m === 1 ? '' : 's'} past ${h}` }; }
  const ending = vajKe ? (m === 1 ? 'mint_hoia_hai' : 'mint_hoe_han') : (w.singular ? 'vajia_hai' : 'vaje_han');
  const s1 = build(['hun', pod + (!vajKe && w.singular ? '_da' : '_de'), ...w.core, ending]);
  s1.en = `Now it is ${w.en}, ${POD[pod][2]}.`;

  const near = m >= nearFrom;
  const one = next === 1;
  const s2 = build(near ? [n(next), one ? 'vajan_wala_hai' : 'vajan_wale_han']
                        : ['agge', n(next), one ? 'vajega' : 'vajange']);
  s2.en = near ? `It is about to be ${next} o'clock.` : `Next it will be ${next} o'clock.`;
  s2.near = near;
  return { s1, s2, next, lit: [next], preview: null, hour12: h, pod, near, digits: `${h}:${pad(m)}`, h24: `${pad(h24)}:${pad(m)}` };
}

// Sentence 1 rounds to the nearest quarter (:53 to :07 the hour, :08 to :22 ਸਵਾ, :23 to :37 half, :38 to :52 ਪੌਣੇ) with ਲਗਭਗ off the quarter; sentence 2 names the quarter after it.
function quarterSentences(h24, m) {
  const r = (Math.round((h24 * 60 + m) / 15) * 15) % 1440;
  const rh24 = Math.floor(r / 60), rq = r % 60;
  const about = r !== h24 * 60 + m;
  const pod = partOfDay(rh24);
  const w = quarterWords(rh24 % 12 || 12, rq);
  const s1 = build(['hun', pod + (w.singular ? '_da' : '_de'), ...(about ? ['lagbhag'] : []), ...w.core, w.singular ? 'vajia_hai' : 'vaje_han']);
  s1.en = `Now it is ${about ? 'about ' : ''}${w.en}, ${POD[pod][2]}.`;

  const nr = (r + 15) % 1440;
  const nh24 = Math.floor(nr / 60), nq = nr % 60;
  const nw = quarterWords(nh24 % 12 || 12, nq);
  const s2 = build(['agge', ...nw.core, nw.singular ? 'vajega' : 'vajange']);
  s2.en = `Next it will be ${nw.en}.`;
  s2.near = false;
  const lit = [...new Set([nw.hour, QUARTER_MARK[nq]])];
  return { s1, s2, next: nw.hour, lit, preview: { h: nh24, m: nq, hour: nw.hour, mark: QUARTER_MARK[nq] }, rounded: { h: rh24, m: rq },
    hour12: h24 % 12 || 12, pod, near: false, digits: `${h24 % 12 || 12}:${pad(m)}`, h24: `${pad(h24)}:${pad(m)}` };
}

export const TimeWords = { NEAR_FROM, STYLE, CLIPS, sentences, partOfDay };
