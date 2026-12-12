import { DateWords, WEEKDAYS, MONTHS, RELATIONS, OCCASIONS, ICONS, LABELS, nameOf, nameText, todayLines, eventLines, allFestivals, relation, occasion } from './date-words.js';
import { DEFAULTS, cleanSettings, localIso, isIso, parts, events, shown, when, cleanFamily, nextOn, daysBetween, parseAdd, mergeFamily } from './dates-logic.js';
import { FESTIVALS, NATIONAL } from './festivals.js';
import { createTalk } from '../../shared/talk.js';
import { loadSettings, saveSettings } from '../../shared/settings.js';
import { keepAwakeWhileOpen } from '../../shared/wake-lock.js';
import { startOffline } from '../../shared/offline.js';
import { clipSelfTest } from '../../shared/selftest.js';

const q = new URLSearchParams(location.search);
const TEST = q.has('test');
if (TEST) document.body.classList.add('test');
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const talk = createTalk('dates', { test: TEST, onChange: () => setTimeout(showStatus) });

const S = { settings: cleanSettings(loadSettings('dates', DEFAULTS)), pretend: TEST && isIso(q.get('today')) ? q.get('today') : null, screen: 'home', list: [], dotTimers: [] };
const today = () => S.pretend || localIso();
const save = () => saveSettings('dates', S.settings);

function dotsHtml(days) {
  const w = when(days);
  if (w.kind === 'today') return `<span class="far">${LABELS.today}</span>`;
  if (w.kind === 'months') return `<span class="far">ਲਗਭਗ <span class="digits">${w.months}</span> ${LABELS.aboutMonths}</span>`;
  if (!w.dots) return `<span class="far"><span class="digits">${days}</span> ${LABELS.days}</span>`;
  const groups = Array.from({ length: Math.ceil(w.dots / 5) }, (_, g) => `<span class="g5">${'<i></i>'.repeat(Math.min(5, w.dots - g * 5))}</span>`);
  return groups.join('') + `<b>${w.dots}</b>`;
}

const ariaOf = (e) => eventLines(e).map((l) => l.en).join(' ');

function drawHome() {
  const t = today(), p = parts(t), wd = WEEKDAYS[p.weekday];
  $('#todayCard').setAttribute('aria-label', todayLines(t).map((l) => l.en).join(' '));
  $('#wd').textContent = wd[0];
  $('#wd').style.background = wd[3];
  $('#dn').textContent = p.day;
  $('#mo').textContent = MONTHS[p.month - 1][0];
  S.list = shown(events(t, S.settings));
  $('#up').innerHTML = S.list.map((e, i) => `<button class="ev${e.days === 0 ? (e.festival && e.festival.solemn ? ' solemn' : ' now') : ''}" data-i="${i}" aria-label="${esc(ariaOf(e))}">
    <span class="pic ${e.kind}" aria-hidden="true">${esc(e.icon)}</span><span><span class="nm">${esc(nameText(e))}</span><span class="dots">${dotsHtml(e.days)}</span></span></button>`).join('');
}

function drawList() {
  S.flist = events(today(), S.settings);
  $('#flist').innerHTML = S.flist.map((e, i) => {
    const p = parts(e.date);
    return `<button class="frow" data-i="${i}" aria-label="${esc(ariaOf(e))}"><span class="pic ${e.kind}" aria-hidden="true">${esc(e.icon)}</span>
      <span><span class="nm">${esc(nameText(e))}</span><span class="dots">${dotsHtml(e.days)}</span></span>
      <span class="dt"><span class="digits">${p.day}</span>${MONTHS[p.month - 1][0]}</span></button>`;
  }).join('');
}

function lightDots(btn) {
  S.dotTimers.forEach(clearTimeout);
  const dots = [...document.querySelectorAll('.dots i.lit')];
  dots.forEach((d) => d.classList.remove('lit'));
  S.dotTimers = [...btn.querySelectorAll('.dots i')].map((d, i) => setTimeout(() => d.classList.add('lit'), 300 + i * 350));
}

function show(screen, push) {
  S.screen = screen;
  $('#home').classList.toggle('on', screen === 'home');
  $('#list').classList.toggle('on', screen === 'list');
  if (screen === 'list') drawList(); else drawHome();
  if (push) history.pushState({ screen }, '');
  scrollTo(0, 0);
}

$('#todayCard').addEventListener('click', () => talk.say(todayLines(today())));
$('#up').addEventListener('click', (e) => {
  const b = e.target.closest('.ev');
  if (!b) return;
  lightDots(b);
  talk.say(eventLines(S.list[+b.dataset.i]));
});
$('#allBtn').addEventListener('click', () => { show('list', true); talk.say([allFestivals()]); });
$('#flist').addEventListener('click', (e) => {
  const b = e.target.closest('.frow');
  if (!b) return;
  lightDots(b);
  talk.say(eventLines(S.flist[+b.dataset.i]));
});
$('#back').addEventListener('click', () => { if (history.state && history.state.screen === 'list') history.back(); else show('home'); });
addEventListener('popstate', () => show('home'));

let lastDay = localIso();
setInterval(() => { if (localIso() !== lastDay) { lastDay = localIso(); show(S.screen); } }, 60000);

const ROUTE_NAMES = { clips: 'voice clips', voice: 'device Punjabi voice', caption: 'caption only (no sound)', '-': 'no tap yet' };
function showStatus() {
  if (!TEST) return;
  const v = talk.speaker.voice;
  $('#status').innerHTML = `<div><span class="k">Showing:</span> ${S.pretend ? `pretend today ${S.pretend}` : `today ${today()}`}</div>
    <div><span class="k">Voice clips for this app:</span> ${talk.pack.listed.size} (${talk.pack.buffers.size} loaded; without them the app uses the phone's Punjabi voice, then the caption)</div>
    <div><span class="k">Device Punjabi voice:</span> ${v ? `${v.name} (${v.lang})` : 'none found on this device'}</div>
    <div><span class="k">Route used on the last tap:</span> ${ROUTE_NAMES[talk.lastRoute] || talk.lastRoute} · setting: ${talk.speaker.forced}</div>`;
}

const dayMonth = (d) => `${+d.slice(8)} ${MONTHS[+d.slice(5, 7) - 1][2].slice(0, 3)} ${d.slice(0, 4)}`;
const MD = (md) => `${+md.slice(3)} ${MONTHS[+md.slice(0, 2) - 1][2].slice(0, 3)}`;
function drawFamily() {
  const t = today();
  $('#fam').innerHTML = S.settings.family.length ? S.settings.family.map((f, i) => {
    const e = { rel: f.rel, occ: f.occ };
    return `<div><span>${esc(f.icon)}</span><span><b>${esc(nameText(e))}</b> <span class="k">${esc(nameOf(e).en)}</span></span>
      <span class="k">${MD(f.md)} · in ${daysBetween(t, nextOn(f.md, t))} days</span><button class="x" data-x="${i}" aria-label="Remove">×</button></div>`;
  }).join('') : '<p class="k">None yet.</p>';
}
function drawFests() {
  const t = today();
  const on = new Set(S.settings.festivals), off = new Set(S.settings.nationalOff);
  const rows = [
    ...NATIONAL.map((n) => ({ id: n.id, nat: true, f: n, date: nextOn(n.md, t), source: 'fixed date every year', checked: !off.has(n.id) })),
    ...FESTIVALS.map((f) => ({ id: f.id, nat: false, f, date: f.date, source: f.source + (f.note ? ` · ${f.note}` : ''), checked: on.has(f.id) })),
  ].sort((a, b) => a.date.localeCompare(b.date));
  $('#fests').innerHTML = rows.map((r) => {
    const past = daysBetween(t, r.date) < 0;
    return `<tr${past ? ' class="k"' : ''}><td><input type="checkbox" data-id="${r.id}" data-nat="${r.nat ? 1 : 0}" ${r.checked ? 'checked' : ''} aria-label="Show ${esc(r.f.en)}"></td>
      <td class="dt">${dayMonth(r.date)}${past ? '<br><span class="k">past</span>' : ''}</td><td><div class="g">${esc(r.f.icon)} ${esc(r.f.gur)}</div><div class="r">${esc(r.f.roman)}</div><div class="e">${esc(r.f.en)}</div><div class="k src">${esc(r.source)}</div></td>
      <td class="noprint"><button data-say="${r.id}" title="Say it">▶</button></td></tr>`;
  }).join('');
}
function refresh() { show(S.screen); if (TEST) { drawFamily(); drawFests(); showStatus(); } }

function buildTest() {
  const opt = (v, label, sel) => `<option value="${v}"${sel ? ' selected' : ''}>${label}</option>`;
  $('#aRel').innerHTML = RELATIONS.map(([id, g, , e]) => opt(id, `${g} · ${e}`)).join('');
  $('#aOcc').innerHTML = OCCASIONS.map(([id, g, , e]) => opt(id, `${g} · ${e}`)).join('');
  $('#aIcon').innerHTML = ICONS.map((i) => opt(i, i)).join('');
  $('#aDay').innerHTML = Array.from({ length: 31 }, (_, i) => opt(i + 1, i + 1)).join('');
  $('#aMonth').innerHTML = MONTHS.map(([g, , e], i) => opt(String(i + 1).padStart(2, '0'), `${e} · ${g}`)).join('');
  $('#aOcc').addEventListener('change', () => { $('#aIcon').value = occasion($('#aOcc').value)[5]; });
  $('#aAdd').addEventListener('click', () => {
    const md = `${$('#aMonth').value}-${String($('#aDay').value).padStart(2, '0')}`;
    const entry = { rel: $('#aRel').value, occ: $('#aOcc').value, icon: $('#aIcon').value, md };
    if (!relation(entry.rel) || !cleanFamily([entry]).length) { $('#aAdd').textContent = 'Not a real date'; setTimeout(() => { $('#aAdd').textContent = 'Add'; }, 1500); return; }
    S.settings.family.push(entry);
    save();
    refresh();
  });
  $('#fam').addEventListener('click', (e) => {
    const b = e.target.closest('[data-x]');
    if (!b) return;
    S.settings.family.splice(+b.dataset.x, 1);
    save();
    refresh();
  });
  $('#fests').addEventListener('change', (e) => {
    const c = e.target.closest('input[data-id]');
    if (!c) return;
    const key = c.dataset.nat === '1' ? 'nationalOff' : 'festivals';
    const set = new Set(S.settings[key]);
    if ((c.dataset.nat === '1') !== c.checked) set.add(c.dataset.id); else set.delete(c.dataset.id);
    S.settings[key] = [...set];
    save();
    refresh();
  });
  $('#fests').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-say]');
    if (!b) return;
    const f = [...NATIONAL, ...FESTIVALS].find((x) => x.id === b.dataset.say);
    const date = f.md ? nextOn(f.md, today()) : f.date;
    talk.say(eventLines({ festival: f, date, days: Math.max(0, daysBetween(today(), date)) }));
  });
  $('#pretend').value = today();
  $('#setD').addEventListener('click', () => { if (isIso($('#pretend').value)) { S.pretend = $('#pretend').value; refresh(); } });
  $('#liveD').addEventListener('click', () => { S.pretend = null; $('#pretend').value = today(); refresh(); });
  $('#route').addEventListener('change', (e) => { talk.speaker.forced = e.target.value; showStatus(); });
  setInterval(showStatus, 1000);
}

if (TEST) buildTest();
const linkAdd = TEST ? parseAdd(location.hash) : [];
if (linkAdd.length) {
  const before = S.settings.family.length;
  S.settings.family = mergeFamily(S.settings.family, linkAdd);
  const added = S.settings.family.length - before;
  const saved = save();
  history.replaceState(null, '', location.pathname + location.search);
  const box = document.createElement('div');
  box.className = 'out'; box.id = 'added';
  box.textContent = saved ? `Added ${added} family dates from the link (${linkAdd.length - added} were already there). They are saved on this phone only.` : 'Could not save on this phone.';
  $('#panel h1').after(box);
}
if (TEST && q.has('selftest')) clipSelfTest(talk, DateWords.all(), $('#status'));
refresh();
keepAwakeWhileOpen();
startOffline();
