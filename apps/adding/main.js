import { AddWords as W } from './add-words.js';
import { DEFAULTS, LEVELS, MONEY, ROUNDS, cleanLevel, total, round, countOn, wrongTotal } from './adding-logic.js';
import { moneySvg } from './money.js';
import { createTalk } from '../../shared/talk.js';
import { showChoices, stopChoices } from '../../shared/choice.js';
import { loadSettings, saveSettings } from '../../shared/settings.js';
import { keepAwakeWhileOpen } from '../../shared/wake-lock.js';
import { startOffline } from '../../shared/offline.js';
import { clipSelfTest } from '../../shared/selftest.js';

const TEST = new URLSearchParams(location.search).has('test');
if (TEST) document.body.classList.add('test');
const $ = (s) => document.querySelector(s);
const talk = createTalk('adding', { test: TEST, onChange: () => setTimeout(showStatus) });

const S = { ...loadSettings('adding', DEFAULTS), ri: 0, pieces: [], sum: 0, asking: false, cheering: false };
S.level = cleanLevel(S.level);
S.ri = Math.floor(Math.random() * ROUNDS[S.level].length);

function newRound(speak) {
  stopChoices();
  S.pieces = round(S.level, S.ri).map((k, i) => ({ k, i, in: false }));
  S.ri++;
  S.sum = 0;
  S.asking = false;
  $('#aCh').hidden = true;
  $('#tbl').hidden = false;
  draw();
  if (speak) talk.say([W.start()]);
}

function draw() {
  $('#tot').textContent = S.asking ? '?' : S.sum ? `₹${S.sum}` : '';
  $('#inside').innerHTML = S.pieces.filter((p) => p.in).map((p) => moneySvg(p.k, `in${p.i}`)).join('');
  $('#tbl').innerHTML = S.pieces.filter((p) => !p.in).map((p) => {
    const m = MONEY[p.k];
    return `<button class="piece ${m.kind}" data-i="${p.i}" aria-label="₹${m.value}">${moneySvg(p.k, `t${p.i}`)}</button>`;
  }).join('');
}

function drop(i) {
  const p = S.pieces[i];
  if (!p || p.in) return;
  const from = S.sum;
  p.in = true;
  S.sum += MONEY[p.k].value;
  draw();
  const said = talk.say([W.counting(countOn(from, MONEY[p.k].value))]);
  if (S.pieces.every((x) => x.in)) said.then(() => setTimeout(askTotal, 400));
}

function askTotal() {
  if (S.asking || !S.pieces.every((x) => x.in)) return;
  S.asking = true;
  draw();
  $('#tbl').hidden = true;
  $('#aCh').hidden = false;
  const right = S.sum;
  const cards = [right, wrongTotal(right, S.level)].sort(() => Math.random() - 0.5);
  showChoices($('#aCh'), cards.map((v) => ({ label: `₹${v}`, right: v === right })), {
    onRight: () => {
      S.asking = false;
      S.cheering = true;
      draw();
      talk.say([W.wellDone(), W.rupees(right)]).then(() => setTimeout(() => { S.cheering = false; newRound(true); }, 600));
    },
  });
  talk.say([W.howMany()]);
}

$('#tbl').addEventListener('click', (e) => {
  const b = e.target.closest('.piece');
  if (b) drop(+b.dataset.i);
});
$('#purse').addEventListener('click', () => {
  if (S.cheering) return;
  if (S.asking) talk.say([W.howMany()]);
  else if (S.sum) talk.say([W.rupees(S.sum)]);
  else talk.say([W.start()]);
});

const ROUTE_NAMES = { clips: 'voice clips', voice: 'device Punjabi voice', caption: 'caption only (no sound)', '-': 'no tap yet' };
function showStatus() {
  if (!TEST) return;
  const v = talk.speaker.voice;
  $('#status').innerHTML = `<div><span class="k">Voice clips for this app:</span> ${talk.pack.listed.size} (${talk.pack.buffers.size} loaded; without them the app uses the phone's Punjabi voice, then the caption)</div>
    <div><span class="k">Device Punjabi voice:</span> ${v ? `${v.name} (${v.lang})` : 'none found on this device'}</div>
    <div><span class="k">Route used on the last tap:</span> ${ROUTE_NAMES[talk.lastRoute] || talk.lastRoute} · setting: ${talk.speaker.forced}</div>
    <div><span class="k">On for her now:</span> totals up to ${S.level}</div>`;
}
const sentHtml = (s) => `<div class="g">${s.text}</div><div class="r">${s.roman}</div><div class="e">${s.en}</div>`;
function renderSamples() {
  $('#samples').innerHTML = ROUNDS[S.level].map((r) => {
    let from = 0;
    const lines = r.map((k) => { const s = W.counting(countOn(from, MONEY[k].value)); from += MONEY[k].value; return s; });
    return `<tr><td>${r.map((k) => `₹${MONEY[k].value} ${MONEY[k].kind}`).join(' + ')}</td><td>${lines.map(sentHtml).join('')}</td>
      <td>${sentHtml(W.rupees(total(r)))}</td><td class="digits">₹${wrongTotal(total(r), S.level)}</td><td class="fix"></td></tr>`;
  }).join('');
}
function buildTest() {
  $('#levels').innerHTML = LEVELS.map((l) => `<label><input type="radio" name="level" value="${l}" ${S.level === l ? 'checked' : ''}> totals up to ${l}</label>`).join('');
  $('#levels').addEventListener('change', (e) => {
    S.level = cleanLevel(e.target.value);
    saveSettings('adding', { level: S.level });
    S.ri = 0;
    renderSamples();
    newRound(false);
    showStatus();
  });
  $('#route').addEventListener('change', (e) => { talk.speaker.forced = e.target.value; showStatus(); });
  renderSamples();
  setInterval(showStatus, 1000);
}

newRound(false);
if (TEST) buildTest();
if (TEST && new URLSearchParams(location.search).has('selftest')) clipSelfTest(talk, W.all(), $('#status'));
showStatus();
keepAwakeWhileOpen();
startOffline();
