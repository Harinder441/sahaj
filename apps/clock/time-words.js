// Checked by a native speaker, 28 Nov 2026. A sentence is a list of clip ids; their Gurmukhi joined is what the device voice reads.

// 'quarter' (proposed): last quarter passed + ਲਗਭਗ, no number above 12 (for a listener who counts to 20). 'exact': H ਵੱਜ ਕੇ M ਮਿੰਟ.
const STYLE = 'quarter';

// Minutes from which sentence 2 says "X is about to strike" instead of "next it will be X". Checked by a native speaker, 28 Nov 2026.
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

// h24 0..23, m 0..59 → { s1, s2, next, pod, digits }
function sentences(h24, m, opts) {
  const nearFrom = (opts && opts.nearFrom) || NEAR_FROM;
  const style = (opts && opts.style) || STYLE;
  const h0 = h24 % 12 || 12;
  const next = (h0 % 12) + 1;
  const pod = partOfDay(h24);
  const podEn = POD[pod][2];
  // quarter style rounds down (7:53 → about quarter to 8), so it never names an hour that has not struck
  const h = h0;
  let mq = m, about = false;
  if (style === 'quarter') { mq = Math.floor(m / 15) * 15; about = mq !== m; }
  let core, singular, en;
  let vajKe = false;
  if (mq === 0) { core = [n(h)]; singular = h === 1; en = `${h} o'clock`; }
  else if (mq === 15) { core = ['sava', n(h)]; singular = h === 1; en = `quarter past ${h}`; }
  else if (mq === 30) {
    if (h === 1) { core = ['dedh']; singular = true; en = 'half past 1 (dedh)'; }
    else if (h === 2) { core = ['dhai']; singular = false; en = 'half past 2 (dhaai)'; }
    else { core = ['sadhe', n(h)]; singular = false; en = `half past ${h}`; }
  } else if (mq === 45) {
    const nx = (h % 12) + 1;
    if (nx === 1) { core = ['pauna', n(1)]; singular = true; }
    else { core = ['paune', n(nx)]; singular = false; }
    en = `quarter to ${nx}`;
  } else {
    vajKe = true;
    core = [n(h), 'vaj_ke', n(m)];
    en = `${m} minute${m === 1 ? '' : 's'} past ${h}`;
  }
  const ending = vajKe ? (m === 1 ? 'mint_hoia_hai' : 'mint_hoe_han') : (singular ? 'vajia_hai' : 'vaje_han');
  const podClip = pod + (!vajKe && singular ? '_da' : '_de');
  const s1 = build(['hun', podClip, ...(about ? ['lagbhag'] : []), ...core, ending]);
  s1.en = `Now it is ${about ? 'about ' : ''}${en}, ${podEn}.`;

  const near = m >= nearFrom;
  const one = next === 1;
  const s2 = build(near ? [n(next), one ? 'vajan_wala_hai' : 'vajan_wale_han']
                        : ['agge', n(next), one ? 'vajega' : 'vajange']);
  s2.en = near ? `It is about to be ${next} o'clock.` : `Next it will be ${next} o'clock.`;
  s2.near = near;
  return { s1, s2, next, hour12: h, pod, near, digits: `${h}:${pad(m)}`, h24: `${pad(h24)}:${pad(m)}` };
}

export const TimeWords = { NEAR_FROM, STYLE, CLIPS, sentences, partOfDay };
