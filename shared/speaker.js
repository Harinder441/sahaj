const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export function createSpeaker({ pack, lang = 'pa-IN', rate = 0.85, caption = () => {}, onChange = () => {} }) {
  const prefix = lang.split('-')[0];
  const sp = { pack, voice: null, forced: 'auto' };
  const synth = window.speechSynthesis;

  const pick = () => {
    const vs = (synth && synth.getVoices()) || [];
    sp.voice = vs.find((v) => new RegExp(`^${prefix}([-_]|$)`, 'i').test(v.lang)) || null;
    onChange(sp);
  };
  if (synth) { pick(); synth.addEventListener('voiceschanged', pick); }

  sp.routeFor = (ids) => {
    if (sp.forced !== 'auto') return sp.forced;
    if (pack && pack.has(ids)) return 'clips';
    return sp.voice ? 'voice' : 'caption';
  };

  sp.unlock = () => { if (pack) pack.unlock(); };

  sp.cancel = () => { if (synth) synth.cancel(); };

  sp.tts = (text) => new Promise((res) => {
    if (!synth) return res();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang; if (sp.voice) u.voice = sp.voice; u.rate = rate;
    let done = false;
    const fin = () => { if (!done) { done = true; clearTimeout(guard); res(); } };
    const guard = setTimeout(fin, 4000 + text.length * 180); // Android sometimes never fires onend
    u.onend = fin; u.onerror = fin;
    synth.speak(u);
  });

  sp.say = async (sentence, route, { alwaysCaption = false } = {}) => {
    caption(sentence, alwaysCaption || route === 'caption');
    if (route === 'clips') {
      try { await pack.play(sentence.clips); return route; } catch {
        route = sp.voice ? 'voice' : 'caption';
        caption(sentence, alwaysCaption || route === 'caption');
      }
    }
    if (route === 'voice') { await sp.tts(sentence.text); return route; }
    await wait(2600 + sentence.text.length * 45);
    return route;
  };

  sp.prepare = async (ids) => {
    if (pack && (sp.forced === 'auto' || sp.forced === 'clips')) await pack.ensure(ids);
  };

  return sp;
}
