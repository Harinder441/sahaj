// A small picture in the top corner saying whether this device has the app saved for offline use. It takes no taps: pointer-events none, so a tap on it reaches the page below.
const CSS = `
.sahaj-mark { position: fixed; z-index: 50; top: calc(env(safe-area-inset-top, 0px) + 10px); left: calc(env(safe-area-inset-left, 0px) + 10px);
  width: 28px; height: 28px; pointer-events: none; transition: opacity .4s; filter: drop-shadow(0 1px 2px rgba(0,0,0,.3)); }
.sahaj-mark[hidden] { display: none; }
.sahaj-mark svg { display: block; width: 100%; height: 100%; }
.sahaj-mark .arc { transition: stroke-dashoffset .4s; }
.sahaj-mark[data-kind="downloading"] svg, .sahaj-mark[data-kind="checking"] svg { animation: sahaj-pulse 1.2s ease-in-out infinite alternate; }
@keyframes sahaj-pulse { from { opacity: .55; } to { opacity: 1; } }
@media (prefers-reduced-motion: reduce) { .sahaj-mark svg { animation: none !important; } }
.sahaj-mark-text { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
`;
const C = 2 * Math.PI * 8;
const BACK = '<circle cx="12" cy="12" r="11.5" fill="#fff" fill-opacity=".92" stroke="#1d2433" stroke-opacity=".25"/>';
const ICON = {
  saved: () => `<circle cx="12" cy="12" r="8.5" fill="#1e9e57"/><path d="M7.6 12.3l3 3 5.8-6.2" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`,
  downloading: (f) => `<circle cx="12" cy="12" r="8" fill="none" stroke="#c9d3e6" stroke-width="3"/>
    <circle class="arc" cx="12" cy="12" r="8" fill="none" stroke="#2f6fd6" stroke-width="3" stroke-linecap="round" transform="rotate(-90 12 12)" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - f)}"/>
    <path d="M12 8.2v6.6M9.3 12.3l2.7 2.7 2.7-2.7" fill="none" stroke="#2f6fd6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`,
  updating: () => `<circle cx="12" cy="12" r="8" fill="none" stroke="#e08a00" stroke-width="2.5"/><path d="M12 4a8 8 0 0 0 0 16z" fill="#e08a00"/>`,
  failed: () => `<circle cx="12" cy="12" r="8" fill="none" stroke="#7b8497" stroke-width="2.5" stroke-dasharray="3.2 2.6"/><path d="M7.2 16.8L16.8 7.2" stroke="#7b8497" stroke-width="2.4" stroke-linecap="round"/>`,
};
const TEXT = {
  saved: () => 'Available offline',
  downloading: () => 'Saving for offline',
  checking: () => 'Saving for offline',
  updating: () => 'Available offline; saving a new version',
  failed: () => 'Not saved for offline yet; will try again',
};

let el = null;
let last = '';
export function showMark(s) {
  if (!document.body) return;
  if (!el) {
    const style = document.createElement('style');
    style.textContent = CSS;
    document.head.appendChild(style);
    el = document.createElement('div');
    el.innerHTML = '<div class="sahaj-mark" aria-hidden="true" hidden></div><span class="sahaj-mark-text" role="status" aria-live="polite"></span>';
    document.body.appendChild(el);
  }
  const mark = el.firstChild, text = el.lastChild;
  const kind = s.kind === 'checking' ? 'downloading' : s.kind;
  const f = s.total ? Math.min(1, s.done / s.total) : 0;
  const key = `${s.kind}|${kind === 'downloading' ? Math.round(f * 40) : ''}`;
  if (key === last) return;
  last = key;
  mark.hidden = !ICON[kind];
  mark.dataset.kind = s.kind;
  if (!ICON[kind]) { text.textContent = ''; return; }
  mark.innerHTML = `<svg viewBox="0 0 24 24">${BACK}${ICON[kind](f)}</svg>`;
  if (text.dataset.kind !== s.kind) { text.dataset.kind = s.kind; text.textContent = TEXT[s.kind](s); }
}
