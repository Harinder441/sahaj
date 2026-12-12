import { loadClipPack } from './clip-player.js';
import { createSpeaker } from './speaker.js';
import { keepAwake } from './wake-lock.js';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// The newest tap wins: an older line stops after its current sentence, and its caption is not hidden over the new one.
export function createTalk(app, { test = false, onSaid = () => {}, onChange = () => {} } = {}) {
  const pack = loadClipPack(app);
  const cap = document.getElementById('cap');
  const caption = (s, show) => {
    if (!cap) return;
    cap.querySelector('.g').textContent = s ? s.text : '';
    cap.querySelector('.r').textContent = s ? s.roman : '';
    cap.querySelector('.e').textContent = s ? s.en : '';
    cap.classList.toggle('on', !!(s && show));
  };
  const speaker = createSpeaker({ pack, caption, onChange });
  let run = 0;
  let clipsPlaying = Promise.resolve();
  const talk = { pack, speaker, lastRoute: '-', last: null };

  talk.unlock = () => { speaker.unlock(); keepAwake(); };

  talk.say = async (lines, { gapMs = 350 } = {}) => {
    const my = ++run;
    talk.unlock();
    speaker.cancel();
    const list = lines.filter(Boolean);
    talk.last = list;
    document.documentElement.dataset.said = list.map((s) => s.text).join(' ');
    onSaid(list);
    caption(list[0], false);
    const ids = list.flatMap((s) => s.clips);
    await speaker.prepare(ids);
    if (my !== run) return;
    const route = speaker.routeFor(ids);
    talk.lastRoute = route;
    if (route === 'clips') await clipsPlaying;
    let done;
    if (route === 'clips') clipsPlaying = new Promise((r) => { done = r; });
    try {
      for (const [i, s] of list.entries()) {
        if (my !== run) return;
        if (i) await wait(gapMs);
        await speaker.say(s, route, { alwaysCaption: test });
      }
      if (my !== run) return false;
      if (!test) caption(null, false);
      return true;
    } finally {
      if (done) done();
    }
  };

  return talk;
}
