import { NumberWords as W } from './number-words.js';
import { DEFAULTS, RANGES, cleanRanges, pool, step, tensOnes, pickTarget, wrongChoice, arrange } from './numbers-logic.js';
import { createTalk } from '../../shared/talk.js';
import { showChoices, stopChoices } from '../../shared/choice.js';
import { loadSettings, saveSettings } from '../../shared/settings.js';
import { keepAwakeWhileOpen } from '../../shared/wake-lock.js';
import { startOffline } from '../../shared/offline.js';
import { clipSelfTest } from '../../shared/selftest.js';

const TEST = new URLSearchParams(location.search).has('test');
if (TEST) document.body.classList.add('test');
const $ = (s) => document.querySelector(s);
const talk = createTalk('numbers', { test: TEST, onChange: () => setTimeout(showStatus) });

const S = { ...loadSettings('numbers', DEFAULTS), list: [], n: 0, target: 0, mode: 'learn', cheering: false };
function applyRanges() {
  S.ranges = cleanRanges(S.ranges);
  S.list = pool(S.ranges);
  if (!S.list.includes(S.n)) S.n = S.list[0];
}

function drawNumber() {
  const { tens, ones } = tensOnes(S.n);
  $('#bigN').textContent = S.n;
  $('#bigN').setAttribute('aria-label', `${S.n}: say it`);
  $('#tens').setAttribute('aria-label', `${tens} tens and ${ones} ones: say it`);
  $('#tens').innerHTML = Array.from({ length: tens }, () => `<span class="bar10">${'<i></i>'.repeat(10)}</span>`).join('')
    + (ones ? `<span class="ones">${'<i></i>'.repeat(ones)}</span>` : '');
}
const sayNumber = () => talk.say(W.numberLines(S.n));

function move(by) {
  S.n = step(S.list, S.n, by);
  drawNumber();
  sayNumber();
}

function ask() {
  S.target = pickTarget(S.list, S.target);
  const wrong = wrongChoice(S.target, S.list);
  showChoices($('#nCh'), arrange(S.target, wrong).map((v) => ({ label: v, right: v === S.target })), {
    onRight: () => {
      S.cheering = true;
      talk.say([W.wellDone()]).then((finished) => { if (!finished || S.mode !== 'find') return; S.cheering = false; ask(); });
    },
  });
  talk.say([W.whereIs(S.target)]);
}

function mode(m) {
  S.mode = m;
  S.cheering = false;
  $('#learn').classList.toggle('on', m === 'learn');
  $('#find').classList.toggle('on', m === 'find');
  $('#mLearn').classList.toggle('on', m === 'learn');
  $('#mFind').classList.toggle('on', m === 'find');
  stopChoices();
  if (m === 'find') ask();
  else { drawNumber(); sayNumber(); }
}

$('#bigN').addEventListener('click', sayNumber);
$('#tens').addEventListener('click', sayNumber);
$('#nNext').addEventListener('click', () => move(1));
$('#nPrev').addEventListener('click', () => move(-1));
$('#nAsk').addEventListener('click', () => { if (!S.cheering) talk.say([W.whereIs(S.target)]); });
$('#mLearn').addEventListener('click', () => mode('learn'));
$('#mFind').addEventListener('click', () => mode('find'));

const ROUTE_NAMES = { clips: 'voice clips', voice: 'device Punjabi voice', caption: 'caption only (no sound)', '-': 'no tap yet' };
function showStatus() {
  if (!TEST) return;
  const v = talk.speaker.voice;
  $('#status').innerHTML = `<div><span class="k">Voice clips for this app:</span> ${talk.pack.listed.size} (${talk.pack.buffers.size} loaded; without them the app uses the phone's Punjabi voice, then the caption)</div>
    <div><span class="k">Device Punjabi voice:</span> ${v ? `${v.name} (${v.lang})` : 'none found on this device'}</div>
    <div><span class="k">Route used on the last tap:</span> ${ROUTE_NAMES[talk.lastRoute] || talk.lastRoute} · setting: ${talk.speaker.forced}</div>
    <div><span class="k">On for her now:</span> ${S.ranges.map((r) => `${r} to ${r + 9}`).join(', ')}</div>`;
}
const sentHtml = (s) => `<div class="g">${s.text}</div><div class="r">${s.roman}</div><div class="e">${s.en}</div>`;
function buildTest() {
  $('#ranges').innerHTML = RANGES.map((r) => `<label><input type="checkbox" value="${r}" ${S.ranges.includes(r) ? 'checked' : ''}> ${r} to ${r + 9}</label>`).join('');
  $('#ranges').addEventListener('change', () => {
    const on = [...document.querySelectorAll('#ranges input:checked')].map((i) => +i.value);
    S.ranges = cleanRanges(on);
    saveSettings('numbers', { ranges: S.ranges });
    for (const i of document.querySelectorAll('#ranges input')) i.checked = S.ranges.includes(+i.value);
    applyRanges();
    S.n = S.list[0];
    mode('learn');
    showStatus();
  });
  $('#route').addEventListener('change', (e) => { talk.speaker.forced = e.target.value; showStatus(); });
  $('#samples').innerHTML = pool(RANGES).map((n) => {
    const lines = W.numberLines(n);
    return `<tr><td class="digits">${n}</td><td>${lines.map(sentHtml).join('')}</td><td>${sentHtml(W.whereIs(n))}<span class="k">other card: ${wrongChoice(n, pool([n - (n - 1) % 10]))}</span></td>
      <td class="noprint"><button data-n="${n}" title="Say it">▶</button></td><td class="fix"></td></tr>`;
  }).join('');
  $('#samples').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-n]');
    if (!b) return;
    talk.say([...W.numberLines(+b.dataset.n), W.whereIs(+b.dataset.n)]);
  });
  setInterval(showStatus, 1000);
}

applyRanges();
drawNumber();
if (TEST) buildTest();
if (TEST && new URLSearchParams(location.search).has('selftest')) clipSelfTest(talk, W.all(), $('#status'));
showStatus();
keepAwakeWhileOpen();
startOffline();
