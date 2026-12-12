// Number words 1..59 come from the clock's list (checked by a native speaker), with the same clip ids (n01..n59).
export function wordBook(numberClips) {
  const CLIPS = {};
  const clip = (id, gur, roman, en, group) => { CLIPS[id] = { id, gur, roman, en, group }; return id; };
  for (const c of Object.values(numberClips)) if (c.group === 'number') clip(c.id, c.gur, c.roman, c.en, 'number');
  const num = (n) => {
    const id = 'n' + String(n).padStart(2, '0');
    if (!CLIPS[id]) throw new Error(`no number word for ${n}`);
    return id;
  };
  const sentence = (ids, en, { end = '।', sep = ' ' } = {}) => {
    for (const id of ids) if (!CLIPS[id]) throw new Error(`unknown clip ${id}`);
    return {
      clips: ids,
      text: ids.map((id) => CLIPS[id].gur).join(sep) + end,
      roman: ids.map((id) => CLIPS[id].roman).join(sep),
      en,
    };
  };
  return { CLIPS, clip, num, sentence };
}
