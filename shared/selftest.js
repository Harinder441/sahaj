// ?test&selftest: decodes every clip of the app and checks that each sentence it can say would play from clips.
const silenceMs = (buf, fromEnd) => {
  const d = buf.getChannelData(0), n = d.length;
  let i = 0;
  while (i < n && Math.abs(d[fromEnd ? n - 1 - i : i]) < 0.003) i++;
  return (i / buf.sampleRate) * 1000;
};

export async function clipSelfTest(talk, all, after) {
  const sentences = [...new Map(all.map((s) => [s.clips.join(' '), s])).values()];
  const box = document.createElement('div');
  box.className = 'out noprint'; box.id = 'selftest'; box.textContent = 'Self-test: waiting for the clips…';
  after.after(box);
  const { pack, speaker } = talk;
  await pack.loaded;
  let viaClips = 0;
  const missing = new Set();
  for (const s of sentences) {
    s.clips.filter((id) => !pack.buffers.has(id)).forEach((id) => missing.add(id));
    if (speaker.routeFor(s.clips) === 'clips') viaClips++;
  }
  const bufs = [...pack.buffers.values()];
  const lead = bufs.map((b) => silenceMs(b, false)), tail = bufs.map((b) => silenceMs(b, true));
  const r = (x) => Math.round(x * 10) / 10;
  const result = { app: pack.app, checked: sentences.length, viaClips, decoded: bufs.length, listed: pack.listed.size, missing: [...missing],
    totalSeconds: r(bufs.reduce((s, b) => s + b.duration, 0)), leadMaxMs: bufs.length ? r(Math.max(...lead)) : 0, tailMaxMs: bufs.length ? r(Math.max(...tail)) : 0 };
  box.innerHTML = `<b>Self-test</b> · sentences checked ${result.checked} · route "clips" for ${result.viaClips} · clips decoded ${result.decoded} / ${result.listed} · missing ${result.missing.length ? result.missing.join(', ') : 'none'}<br>
    decoded total ${result.totalSeconds} s · silence below −50 dBFS: at the start max ${result.leadMaxMs} ms, at the end max ${result.tailMaxMs} ms`;
  window.SELFTEST = result;
  return result;
}
