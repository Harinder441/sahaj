import { TimeWords as W } from './time-words.js';
import { loadClipPack } from '../../shared/clip-player.js';
import { createSpeaker } from '../../shared/speaker.js';
import { keepAwake, keepAwakeWhileOpen, wakeLockHeld } from '../../shared/wake-lock.js';
import { startOffline, watchOffline } from '../../shared/offline.js';

const TEST = new URLSearchParams(location.search).has('test');
const S = { busy: false, fixed: null, nearFrom: W.NEAR_FROM, style: W.STYLE, lastRoute: '-' };
const $ = (s) => document.querySelector(s);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
if (TEST) document.body.classList.add('test');

function buildClock() {
  const NS = 'http://www.w3.org/2000/svg';
  let s = `<svg viewBox="0 0 400 400" xmlns="${NS}" aria-hidden="true">
    <circle cx="200" cy="200" r="192" fill="var(--face)" stroke="var(--ink)" stroke-width="10"/>`;
  for (let i = 0; i < 60; i++) {
    if (i % 5 === 0) continue;
    const a = i * 6 * Math.PI / 180;
    s += `<line x1="${200 + 178 * Math.sin(a)}" y1="${200 - 178 * Math.cos(a)}" x2="${200 + 184 * Math.sin(a)}" y2="${200 - 184 * Math.cos(a)}" stroke="#9aa2b4" stroke-width="2" stroke-linecap="round"/>`;
  }
  for (let h = 1; h <= 12; h++) {
    const a = h * 30 * Math.PI / 180, x = 200 + 146 * Math.sin(a), y = 200 - 146 * Math.cos(a);
    s += `<g class="rimnum" id="num${h}"><circle class="glow" cx="${x}" cy="${y}" r="30"/><text class="num" x="${x}" y="${y + 2}">${h}</text></g>`;
  }
  s += `<g id="preview"><line id="ph" x1="200" y1="214" x2="200" y2="118" stroke="var(--hour)" stroke-width="16" stroke-linecap="round" stroke-dasharray="14 12"/>
    <line id="pm" x1="200" y1="222" x2="200" y2="84" stroke="var(--ink)" stroke-width="9" stroke-linecap="round" stroke-dasharray="12 12"/></g>
    <line id="hh" x1="200" y1="214" x2="200" y2="118" stroke="var(--hour)" stroke-width="16" stroke-linecap="round"/>
    <line id="mh" x1="200" y1="222" x2="200" y2="84" stroke="var(--ink)" stroke-width="9" stroke-linecap="round"/>
    <circle cx="200" cy="200" r="13" fill="var(--ink)"/><circle cx="200" cy="200" r="5" fill="var(--face)"/></svg>`;
  $('#clock').innerHTML = s;
  let st = '';
  for (let i = 0; i < 40; i++) st += `<i style="left:${(i * 37) % 100}%;top:${(i * 53) % 70}%;opacity:${0.4 + (i % 5) / 8}"></i>`;
  $('#stars').innerHTML = st;
}
function timeNow() {
  if (S.fixed) return { h: S.fixed.h, m: S.fixed.m, s: 0 };
  const d = new Date();
  return { h: d.getHours(), m: d.getMinutes(), s: d.getSeconds() };
}
const SKY = { savere: 'morning', dupahir: 'afternoon', sham: 'evening', raat: 'night' };
function draw() {
  const t = timeNow();
  $('#hh').setAttribute('transform', `rotate(${((t.h % 12) + t.m / 60) * 30} 200 200)`);
  $('#mh').setAttribute('transform', `rotate(${(t.m + t.s / 60) * 6} 200 200)`);
  const sky = SKY[W.partOfDay(t.h)];
  if (!document.body.classList.contains(sky)) {
    document.body.classList.remove('morning', 'afternoon', 'evening', 'night');
    document.body.classList.add(sky);
  }
  if (TEST) showNow();
}
function light(nums, on) {
  for (let i = 1; i <= 12; i++) {
    const el = document.getElementById('num' + i);
    el.classList.toggle('lit', on && nums.includes(i));
    el.classList.toggle('soft', on && nums.includes(i) && i !== nums[0]);
  }
}
// 'time': the preview hour hand sits where a real hour hand would be at that time; 'number': it points straight at the lit hour number.
const PREVIEW_HOUR_AT = 'time';
function preview(p, on) {
  const g = $('#preview');
  if (on && p) {
    const hourAngle = PREVIEW_HOUR_AT === 'time' ? ((p.h % 12) + p.m / 60) * 30 : p.hour * 30;
    $('#ph').setAttribute('transform', `rotate(${hourAngle} 200 200)`);
    $('#pm').setAttribute('transform', `rotate(${p.m * 6} 200 200)`);
  }
  g.classList.toggle('on', !!(on && p));
}
function showNext(t, on) { light(t ? t.lit : [], on); preview(t && t.preview, on); }

function caption(sent, show) {
  const c = $('#cap');
  c.querySelector('.g').textContent = sent ? sent.gur : '';
  c.querySelector('.r').textContent = sent ? sent.roman : '';
  c.querySelector('.e').textContent = sent ? sent.en : '';
  c.classList.toggle('on', !!(sent && show));
}
const pack = loadClipPack('clock');
const speaker = createSpeaker({ pack, caption, onChange: () => setTimeout(showStatus) });
pack.onProgress = () => showStatus();
pack.loaded.then(() => showStatus());
const said = (s) => ({ ...s, text: s.gur });
const ROUTE_NAMES = { clips: 'voice clips', voice: 'device Punjabi voice', caption: 'caption only (no sound)', '-': 'no tap yet' };

async function speakPair() {
  const now = timeNow();
  const t = W.sentences(now.h, now.m, { nearFrom: S.nearFrom, style: S.style });
  const ids = [...t.s1.clips, ...t.s2.clips];
  await speaker.prepare(ids);
  const route = speaker.routeFor(ids);
  S.lastRoute = route; showStatus();
  if (route !== 'clips') speaker.cancel();
  S.lastRoute = await speaker.say(said(t.s1), route, { alwaysCaption: TEST }); showStatus();
  await wait(650);
  showNext(t, true);
  await speaker.say(said(t.s2), route, { alwaysCaption: TEST });
  await wait(1200);
  showNext(t, false);
  caption(null, false);
}

function ripple(e) {
  const r = document.createElement('div');
  r.className = 'ripple'; r.style.left = e.clientX + 'px'; r.style.top = e.clientY + 'px';
  $('#stage').appendChild(r); setTimeout(() => r.remove(), 800);
  const c = $('#clock'); c.classList.add('bump'); setTimeout(() => c.classList.remove('bump'), 180);
}
$('#stage').addEventListener('pointerdown', ripple);
$('#stage').addEventListener('click', start); // click carries user activation for audio on Android
function start() {
  speaker.unlock();
  keepAwake();
  if (S.busy) return;
  S.busy = true;
  speakPair().catch(() => {}).finally(() => { S.busy = false; showNext(null, false); });
}

const pad = (n) => String(n).padStart(2, '0');
function sentHtml(s) { return `<div class="g">${s.gur}</div><div class="r">${s.roman}</div><div class="e">${s.en}</div>`; }
function showNow() {
  const n = timeNow();
  const t = W.sentences(n.h, n.m, { nearFrom: S.nearFrom, style: S.style });
  const key = `${t.h24}|${S.nearFrom}|${S.style}`;
  if (showNow.key === key) return; showNow.key = key;
  $('#now').innerHTML = `<div class="k">${S.fixed ? 'Set time' : 'Live time'} ${t.h24} · on the clock ${t.digits} · during sentence 2 ${litText(t)} · style ${S.style === 'quarter' ? 'A quarter words' : 'B exact minutes'}</div>
    <p>${sentHtml(t.s1)}<code>${t.s1.clips.join(' + ')}</code></p><p>${sentHtml(t.s2)}<code>${t.s2.clips.join(' + ')}</code></p>`;
}
function litText(t) {
  const nums = t.lit.length > 1 ? `numbers ${t.lit.join(' and ')} light up` : `number ${t.lit[0]} lights up`;
  return t.preview ? `${nums}, light hands show ${t.preview.h % 12 || 12}:${pad(t.preview.m)}` : nums;
}
function showStatus() {
  if (!TEST) return;
  const all = new Set();
  for (let h = 0; h < 24; h++) for (let m = 0; m < 60; m++) { const t = W.sentences(h, m, { style: S.style }); t.s1.clips.forEach((c) => all.add(c)); t.s2.clips.forEach((c) => all.add(c)); }
  const listed = [...all].filter((c) => pack.listed.has(c)).length;
  const ready = [...all].filter((c) => pack.buffers.has(c)).length;
  const v = speaker.voice;
  $('#status').innerHTML = `<div><span class="k">Voice clips:</span> ${listed} / ${all.size} for style ${S.style === 'quarter' ? 'A' : 'B'} in the voice pack · ${ready} loaded on this device${pack.info && pack.info.voice ? ` · voice: ${pack.info.voice}${pack.info.synthetic ? ' (synthetic)' : ''}` : ''}</div>
    <div><span class="k">Device Punjabi voice:</span> ${v ? `${v.name} (${v.lang})` : 'none found on this device'}</div>
    <div><span class="k">Route used on the last tap:</span> ${ROUTE_NAMES[S.lastRoute] || S.lastRoute} · setting: ${speaker.forced}</div>
    <div><span class="k">Screen kept on:</span> ${wakeLockHeld() ? 'yes' : 'no (needs https or localhost, and browser support)'}</div>
    <div><span class="k">Works offline:</span> ${offlineState()} · page open ${Math.round(performance.now() / 1000)} s</div>`;
}
function offlineState() {
  const o = S.off || { kind: 'off' };
  const files = o.total ? `${o.done} / ${o.total} files` : '';
  const ver = o.version ? `, version ${o.version}` : '';
  const err = o.error ? ` · last error: ${o.error}` : '';
  const tries = o.tries ? ` · retries ${o.tries} of 5` : '';
  if (o.kind === 'saved') return `yes, saved on this device (${files || 'checking files'}${ver})${err}${tries}`;
  if (o.kind === 'downloading' || o.kind === 'checking') return `saving to this device now… ${files || 'starting'}${ver}`;
  if (o.kind === 'updating') return `yes (this version) · saving a new version… ${files}${ver}; used from the next open`;
  if (o.kind === 'failed') return `not yet: the save did not finish, will try again${err}${tries}`;
  return 'not yet (no service worker: dev server, or http that is not localhost)';
}
function samples() {
  const list = [];
  for (let h = 0; h < 24; h++) list.push([h, 0]);
  for (const h of [0, 1, 2, 3, 7, 12, 13, 14]) for (const m of [15, 30, 45]) list.push([h, m]);
  for (const h of [13, 18]) for (const m of [1, 5, 40, 59]) list.push([h, m]);
  for (const [h, m] of [[3, 59], [11, 59], [15, 59], [19, 59], [23, 59], [9, 39], [9, 20], [9, 29], [10, 20], [10, 40], [11, 53], [12, 50], [12, 53]]) list.push([h, m]);
  for (const m of [7, 8, 22, 23, 37, 38, 52, 53]) list.push([13, m]);
  const seen = new Set();
  return list.filter(([h, m]) => { const k = h * 60 + m; if (seen.has(k)) return false; seen.add(k); return true; })
    .sort((a, b) => a[0] * 60 + a[1] - (b[0] * 60 + b[1]));
}
function buildTest() {
  const sel = $('#near');
  for (const m of [30, 35, 40, 45, 50]) sel.insertAdjacentHTML('beforeend', `<option value="${m}" ${m === S.nearFrom ? 'selected' : ''}>:${m}</option>`);
  sel.onchange = () => { S.nearFrom = +sel.value; renderSamples(); showNow.key = ''; draw(); };
  const nearShown = () => { sel.closest('label').hidden = S.style === 'quarter'; };
  $('#style').value = S.style; nearShown();
  $('#style').onchange = (e) => { S.style = e.target.value; nearShown(); showNow.key = ''; draw(); showStatus(); };
  $('#route').onchange = (e) => { speaker.forced = e.target.value; showStatus(); };
  const n = timeNow(); $('#tt').value = `${pad(n.h)}:${pad(n.m)}`;
  $('#setT').onclick = () => { const [h, m] = $('#tt').value.split(':').map(Number); if (!isNaN(h)) { S.fixed = { h, m }; draw(); } };
  $('#liveT').onclick = () => { S.fixed = null; draw(); };
  $('#speakT').onclick = () => { $('#setT').onclick(); start(); };
  renderSamples();
  $('#samples').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-t]'); if (!b) return;
    const [h, m] = b.dataset.t.split(':').map(Number);
    S.fixed = { h, m }; $('#tt').value = b.dataset.t; draw(); start();
  });
  showStatus();
}
function renderSamples() {
  $('#samples').innerHTML = samples().map(([h, m]) => {
    const t = W.sentences(h, m, { nearFrom: S.nearFrom, style: 'quarter' });
    const b = W.sentences(h, m, { nearFrom: S.nearFrom, style: 'exact' });
    const label = h === 12 && m === 0 ? ' noon' : h === 0 && m === 0 ? ' midnight' : '';
    return `<tr><td><b>${t.h24}</b><br><span class="k">${t.digits}${label}</span></td><td>${sentHtml(t.s1)}</td><td>${sentHtml(t.s2)}<span class="k">lit: ${t.lit.join(' + ')}</span></td><td>${sentHtml(b.s1)}</td><td>${sentHtml(b.s2)}</td>
      <td class="noprint"><button data-t="${pad(h)}:${pad(m)}" title="Set this time and say it">▶</button></td><td class="fix"></td></tr>`;
  }).join('');
}

function silenceMs(buf, fromEnd) {
  const d = buf.getChannelData(0), n = d.length;
  let i = 0;
  while (i < n && Math.abs(d[fromEnd ? n - 1 - i : i]) < 0.003) i++;
  return (i / buf.sampleRate) * 1000;
}
async function selfTest() {
  const box = document.createElement('div');
  window.STEPS = Array.from({ length: 300 }); // headless checkers step through STEPS, so their last screenshot comes about 50 s in
  box.className = 'out noprint'; box.id = 'selftest'; box.textContent = 'Self-test: waiting for the clips…';
  $('#status').after(box);
  const early = loadClipPack('clock'), n = timeNow(), t0 = performance.now();
  const earlyIds = [...W.sentences(n.h, n.m).s1.clips, ...W.sentences(n.h, n.m).s2.clips];
  await early.ensure(earlyIds);
  const earlyTap = { ms: Math.round(performance.now() - t0), ready: early.has(earlyIds), clips: earlyIds.length };
  box.textContent = `Self-test: tap at page open: its ${earlyTap.clips} clips ${earlyTap.ready ? 'ready' : 'NOT ready'} after ${earlyTap.ms} ms · waiting for all clips…`;
  await pack.loaded;
  let checked = 0, viaClips = 0;
  const missing = new Set();
  for (const style of ['quarter', 'exact']) for (let h = 0; h < 24; h++) for (const m of [0, 5, 8, 15, 23, 30, 38, 40, 45, 53, 59]) {
    const t = W.sentences(h, m, { style });
    const ids = [...t.s1.clips, ...t.s2.clips];
    checked++;
    ids.filter((id) => !pack.buffers.has(id)).forEach((id) => missing.add(id));
    if (speaker.routeFor(ids) === 'clips') viaClips++;
  }
  const bufs = [...pack.buffers.values()];
  const lead = bufs.map((b) => silenceMs(b, false)), tail = bufs.map((b) => silenceMs(b, true));
  const total = bufs.reduce((s, b) => s + b.duration, 0);
  const r = (x) => Math.round(x * 10) / 10;
  const result = { checked, viaClips, decoded: bufs.length, listed: pack.listed.size, missing: [...missing],
    totalSeconds: Math.round(total * 1000) / 1000, leadMaxMs: r(Math.max(...lead)), leadMeanMs: r(lead.reduce((a, b) => a + b, 0) / lead.length),
    tailMaxMs: r(Math.max(...tail)), tailMeanMs: r(tail.reduce((a, b) => a + b, 0) / tail.length), earlyTap };
  box.innerHTML = `<b>Self-test</b> · times checked ${result.checked} (24 hours × :00 :05 :08 :15 :23 :30 :38 :40 :45 :53 :59 × 2 styles) · route "clips" for ${result.viaClips} · clips decoded ${result.decoded} / ${result.listed} · missing ${result.missing.length ? result.missing.join(', ') : 'none'}<br>
    decoded total ${result.totalSeconds} s · silence below −50 dBFS at the start: max ${result.leadMaxMs} ms, mean ${result.leadMeanMs} ms · at the end: max ${result.tailMaxMs} ms, mean ${result.tailMeanMs} ms<br>
    tap at page open (before the clips were saved): its ${earlyTap.clips} clips ${earlyTap.ready ? 'ready' : 'NOT ready'} after ${earlyTap.ms} ms (wait limit 3000 ms)`;
  window.SELFTEST = result;
}

buildClock();
if (TEST) {
  const q = new URLSearchParams(location.search), at = /^(\d{1,2}):(\d{2})$/.exec(q.get('at') || '');
  if (at) S.fixed = { h: +at[1] % 24, m: +at[2] % 60 };
  buildTest();
  if (q.has('lit')) { const n = timeNow(); showNext(W.sentences(n.h, n.m, { style: S.style }), true); }
  if (q.has('selftest')) selfTest();
}
draw();
setInterval(draw, 1000);
keepAwakeWhileOpen(() => showStatus());
watchOffline((o) => { S.off = o; showStatus(); });
startOffline();
if (TEST) setInterval(showStatus, 1000);
