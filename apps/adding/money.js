import { MONEY } from './adding-logic.js';

const FONT = 'font-family="system-ui, -apple-system, Segoe UI, Roboto, sans-serif" font-weight="800" text-anchor="middle" dominant-baseline="central"';
const FILL = {
  steel: ['#f4f5f6', '#b7bcc2', '#8e959c'],
  brass: ['#fff1b8', '#d8b44a', '#a8872b'],
};

function polygon(sides, r, cx, cy) {
  return Array.from({ length: sides }, (_, i) => {
    const a = (Math.PI * 2 * i) / sides - Math.PI / 2;
    return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`;
  }).join(' ');
}

export function moneySvg(key, id) {
  const m = MONEY[key];
  if (m.kind === 'note') {
    return `<svg viewBox="0 0 150 72" aria-hidden="true">
      <rect x="1" y="1" width="148" height="70" rx="8" fill="${m.look}" stroke="rgba(0,0,0,.25)" stroke-width="2"/>
      <rect x="7" y="7" width="136" height="58" rx="5" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="2"/>
      <ellipse cx="120" cy="36" rx="14" ry="19" fill="rgba(255,255,255,.35)"/>
      <text x="62" y="37" ${FONT} font-size="30" fill="#1d2433">₹${m.value}</text></svg>`;
  }
  const g = `g${id}`;
  const shape = m.edge ? (r, fill, extra = '') => `<polygon points="${polygon(m.edge, r, 50, 50)}" fill="${fill}" ${extra}/>` : (r, fill, extra = '') => `<circle cx="50" cy="50" r="${r}" fill="${fill}" ${extra}/>`;
  const body = m.look === 'two'
    ? shape(48, '#c9a23c', 'stroke="rgba(0,0,0,.2)" stroke-width="2"') + `<circle cx="50" cy="50" r="30" fill="url(#${g})"/>`
    : shape(48, `url(#${g})`, 'stroke="rgba(0,0,0,.2)" stroke-width="2"');
  const [a, b, c] = m.look === 'two' ? FILL.steel : FILL[m.look];
  return `<svg viewBox="0 0 100 100" aria-hidden="true">
    <defs><radialGradient id="${g}" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="${a}"/><stop offset=".6" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></radialGradient></defs>
    ${body}<text x="50" y="52" ${FONT} font-size="${m.value >= 10 ? 26 : 30}" fill="#1d2433">₹${m.value}</text></svg>`;
}
