import test from 'node:test';
import assert from 'node:assert/strict';
import { daysBetween, nextOn, isIso, parts, events, shown, when, cleanFamily, cleanSettings, DOTS_UP_TO, parseAdd, mergeFamily } from '../dates-logic.js';
import { FESTIVALS, NATIONAL } from '../festivals.js';
import { DateWords, RELATIONS, OCCASIONS, todayLines, eventLines, nameText } from '../date-words.js';

// Sample data only: relation words and made-up dates.
const SAMPLE_FAMILY = [{ rel: 'mummy', occ: 'birthday', icon: '🎂', md: '02-04' }, { rel: 'mummy_papa', occ: 'anniversary', icon: '💍', md: '05-20' }];

test('days between dates, across months, years and leap days', () => {
  assert.equal(daysBetween('2026-12-12', '2026-12-12'), 0);
  assert.equal(daysBetween('2026-12-12', '2026-12-13'), 1);
  assert.equal(daysBetween('2026-12-31', '2027-01-01'), 1);
  assert.equal(daysBetween('2027-02-28', '2027-03-01'), 1);
  assert.equal(daysBetween('2028-02-28', '2028-03-01'), 2);
  assert.equal(daysBetween('2027-03-27', '2027-03-29'), 2);
  assert.ok(isIso('2028-02-29') && !isIso('2027-02-29') && !isIso('2027-13-01'));
  assert.deepEqual(parts('2026-12-11'), { weekday: 5, day: 11, month: 12, year: 2026 });
});

test('yearly dates come round; 29 Feb falls on 28 Feb in other years', () => {
  assert.equal(nextOn('02-04', '2027-01-10'), '2027-02-04');
  assert.equal(nextOn('01-05', '2027-01-10'), '2028-01-05');
  assert.equal(nextOn('01-10', '2027-01-10'), '2027-01-10');
  assert.equal(nextOn('02-29', '2027-01-10'), '2027-02-28');
  assert.equal(nextOn('02-29', '2028-01-10'), '2028-02-29');
});

test('dots up to 20 days, the day count up to 59, then about N months', () => {
  assert.equal(DOTS_UP_TO, 20);
  assert.deepEqual(when(0), { kind: 'today', dots: 0 });
  assert.deepEqual(when(1), { kind: 'days', dots: 1 });
  assert.deepEqual(when(20), { kind: 'days', dots: 20 });
  assert.deepEqual(when(21), { kind: 'days', dots: 0 });
  assert.deepEqual(when(59), { kind: 'days', dots: 0 });
  assert.deepEqual(when(60), { kind: 'months', dots: 0, months: 2 });
  assert.equal(when(200).months, 7);
  assert.equal(when(400).months, 13);
});

test('festivals show only when ticked; national days are on unless unticked', () => {
  const none = events('2027-01-10', { festivals: [], nationalOff: [], family: [] });
  assert.ok(none.every((e) => e.kind === 'national'));
  assert.equal(none[0].id, 'republic');
  assert.equal(none[0].days, 16);
  const off = events('2027-01-10', { festivals: [], nationalOff: ['republic'], family: [] });
  assert.ok(!off.some((e) => e.id === 'republic'));
  const lohri = events('2027-01-10', { festivals: ['lohri_2027'], nationalOff: [], family: [] });
  assert.equal(lohri[0].id, 'lohri_2027');
  assert.equal(lohri[0].days, 3);
  assert.ok(!events('2027-01-14', { festivals: ['lohri_2027'], nationalOff: [], family: [] }).some((e) => e.id === 'lohri_2027'), 'past festivals drop off');
});

test('at most 3 things show: today first, then the nearest; family, national, festival on the same day', () => {
  const s = { festivals: FESTIVALS.map((f) => f.id), nationalOff: [], family: SAMPLE_FAMILY };
  const list = events('2027-01-13', s);
  const top = shown(list);
  assert.equal(top.length, 3);
  assert.deepEqual(top.map((e) => e.id), ['lohri_2027', 'maghi_2027', 'gobind_singh_2027']);
  assert.equal(top[0].days, 0);
  const tie = events('2027-01-26', { festivals: [], nationalOff: [], family: [{ rel: 'veer', occ: 'birthday', icon: '🎂', md: '01-26' }] });
  assert.deepEqual(tie.slice(0, 2).map((e) => e.kind), ['family', 'national']);
  assert.ok(list.every((e, i) => i === 0 || list[i - 1].days <= e.days));
});

test('sample walk day: a ticked festival 3 days off and a family date 25 days off', () => {
  const s = { festivals: ['lohri_2027'], nationalOff: [], family: [SAMPLE_FAMILY[0]] };
  const top = shown(events('2027-01-10', s));
  assert.deepEqual(top.map((e) => [e.id.split('-')[0], e.days]), [['lohri_2027', 3], ['republic', 16], ['fam', 25]]);
  assert.equal(eventLines(top[0]).map((l) => l.text).join(' '), 'ਲੋਹੜੀ ਤੇਰਾਂ ਜਨਵਰੀ ਨੂੰ ਹੈ। ਤਿੰਨ ਦਿਨ ਬਾਕੀ ਹਨ।');
  assert.equal(eventLines(top[2]).map((l) => l.text).join(' '), 'ਮੰਮੀ ਦਾ ਬਰਥਡੇ ਚਾਰ ਫ਼ਰਵਰੀ ਨੂੰ ਹੈ। ਪੱਚੀ ਦਿਨ ਬਾਕੀ ਹਨ।');
});

test('what she hears: today, and every kind of distance', () => {
  assert.deepEqual(todayLines('2026-12-11').map((l) => l.text), ['ਅੱਜ ਸ਼ੁੱਕਰਵਾਰ ਹੈ।', 'ਅੱਜ ਗਿਆਰਾਂ ਦਸੰਬਰ ਹੈ।']);
  const f = { festival: FESTIVALS.find((x) => x.id === 'diwali_2027'), date: '2027-10-29' };
  assert.equal(eventLines({ ...f, days: 0 })[0].text, 'ਅੱਜ ਦੀਵਾਲੀ ਹੈ!');
  assert.deepEqual(eventLines({ ...f, days: 1 }).map((l) => l.text), ['ਦੀਵਾਲੀ ਉਨੱਤੀ ਅਕਤੂਬਰ ਨੂੰ ਹੈ।', 'ਇੱਕ ਦਿਨ ਬਾਕੀ ਹੈ।']);
  assert.equal(eventLines({ ...f, days: 7 })[1].text, 'ਸੱਤ ਦਿਨ ਬਾਕੀ ਹਨ।');
  assert.equal(eventLines({ ...f, days: 59 })[1].text, 'ਉਣਾਹਠ ਦਿਨ ਬਾਕੀ ਹਨ।');
  assert.equal(eventLines({ ...f, days: 90 })[1].text, 'ਲਗਭਗ ਤਿੰਨ ਮਹੀਨੇ ਬਾਕੀ ਹਨ।');
  for (let d = 0; d <= 400; d++) for (const l of eventLines({ ...f, days: d })) assert.doesNotMatch(l.text + l.en, /undefined|NaN|night|ਰਾਤ/);
  for (let m = 1; m <= 12; m++) for (let day = 1; day <= 28; day++) {
    for (const l of todayLines(`2027-${String(m).padStart(2, '0')}-${String(day).padStart(2, '0')}`)) assert.doesNotMatch(l.text, /undefined/);
  }
});

test('setup link: relation, occasion and day only; bad entries and repeats dropped', () => {
  const add = parseAdd('#add=mummy.birthday.12-10,papa.birthday.11-02,x.birthday.01-01,veer.birthday.02-30,self.birthday.02-01');
  assert.deepEqual(add.map((f) => `${f.rel}.${f.occ}.${f.md}.${f.icon}`), ['mummy.birthday.12-10.🎂', 'papa.birthday.11-02.🎂', 'self.birthday.02-01.🎂']);
  assert.deepEqual(parseAdd(''), []);
  assert.deepEqual(parseAdd('#other'), []);
  assert.equal(mergeFamily(add, parseAdd('#add=mummy.birthday.12-10,mummy_papa.anniversary.12-15')).length, 4);
});

test('family dates: relation words only, both occasions, and her own', () => {
  for (const [rel] of RELATIONS) for (const [occ] of OCCASIONS) {
    const t = nameText({ rel, occ });
    assert.ok(t && !/undefined/.test(t), `${rel} ${occ}`);
  }
  assert.equal(nameText({ rel: 'mummy_papa', occ: 'anniversary' }), 'ਮੰਮੀ ਪਾਪਾ ਦੀ ਐਨੀਵਰਸਰੀ');
  assert.equal(nameText({ rel: 'self', occ: 'birthday' }), 'ਤੁਹਾਡਾ ਬਰਥਡੇ');
  assert.deepEqual(cleanFamily([{ name: 'x', md: '01-01' }, { rel: 'veer', occ: 'birthday', md: '02-30' }, { rel: 'veer', occ: 'birthday', md: '02-29' }, null]).length, 1);
  assert.deepEqual(cleanFamily([{ rel: 'renamed', occ: 'birthday', md: '01-01' }, { rel: 'veer', occ: 'gone', md: '01-01' }]), [], 'a saved id that no longer exists is dropped');
  assert.equal(cleanFamily([{ rel: 'veer', occ: 'anniversary', md: '01-01', icon: '<img>' }])[0].icon, '💍');
  assert.equal(shown(events('2027-01-10', { festivals: [], nationalOff: [], family: [{ rel: 'renamed', occ: 'birthday', md: '01-11' }] }))[0].id, 'republic');
});

test('saved festivals or nationalOff that are not lists are read as empty', () => {
  for (const bad of [5, { lohri_2027: true }]) {
    for (const s of [{ festivals: bad, nationalOff: [] }, { festivals: [], nationalOff: bad }]) {
      const clean = cleanSettings({ ...s, family: [] });
      assert.deepEqual([clean.festivals, clean.nationalOff], [[], []]);
      assert.deepEqual(events('2027-01-10', clean).map((e) => e.id), ['republic', 'independence', 'gandhi']);
      assert.doesNotThrow(() => events('2027-01-10', { ...s, family: [] }));
    }
  }
});

test('martyrdom days are spoken quietly, festivals with joy', () => {
  assert.deepEqual(FESTIVALS.filter((f) => f.solemn).map((f) => f.id), ['tegh_bahadur_2026', 'jor_mela_2026', 'arjan_dev_2027', 'tegh_bahadur_2027', 'jor_mela_2027']);
  const arjan = { festival: FESTIVALS.find((x) => x.id === 'arjan_dev_2027'), days: 0 };
  assert.equal(eventLines(arjan)[0].text, 'ਅੱਜ ਗੁਰੂ ਅਰਜਨ ਦੇਵ ਜੀ ਦਾ ਸ਼ਹੀਦੀ ਦਿਹਾੜਾ ਹੈ।');
  assert.equal(eventLines(arjan)[0].en, 'Today is Guru Arjan Dev Ji martyrdom day.');
  for (const f of FESTIVALS) assert.equal(eventLines({ festival: f, days: 0 })[0].text.endsWith('!'), !f.solemn, f.id);
});

test('festival data: one year, each with a source, national days fixed', () => {
  for (const f of FESTIVALS) {
    assert.ok(isIso(f.date) && f.date >= '2026-12-01' && f.date <= '2027-12-31', f.id);
    assert.ok(f.source && f.gur && f.roman && f.en && f.icon, f.id);
    assert.ok(DateWords.CLIPS[`f_${f.id.replace(/_\d{4}$/, '')}`]);
  }
  assert.deepEqual(NATIONAL.map((n) => n.md), ['01-26', '08-15', '10-02']);
  assert.equal(new Set(FESTIVALS.map((f) => f.id)).size, FESTIVALS.length);
});

test('every sentence the app can say is in all()', () => {
  const ids = new Set(DateWords.all().flatMap((s) => s.clips));
  for (const id of ['w0', 'w6', 'm01', 'm12', 'n31', 'n20', 'n12', 'n59', 'tuhadi', 'o_anniversary', 'f_nanak', 'nu_hai', 'din_baaki_hai', 'din_baaki_han', 'maheene_baaki_han', 'saare_tiuhaar']) assert.ok(ids.has(id), id);
  assert.equal([...ids].filter((id) => /^n\d\d$/.test(id)).length, 59);
  for (const id of ids) assert.ok(DateWords.CLIPS[id], id);
});
