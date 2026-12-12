export const LEVELS = [20, 50];
export const DEFAULTS = { level: 20 };

// Drawn money of this app's own design: kind, value and colour only; nothing at ₹100 or above.
export const MONEY = {
  c1: { kind: 'coin', value: 1, look: 'steel' },
  c2: { kind: 'coin', value: 2, look: 'steel' },
  c5: { kind: 'coin', value: 5, look: 'brass' },
  c10: { kind: 'coin', value: 10, look: 'two' },
  c20: { kind: 'coin', value: 20, look: 'two', edge: 12 },
  n10: { kind: 'note', value: 10, look: '#9a6a48' },
  n20: { kind: 'note', value: 20, look: '#c9c46a' },
};

export const ROUNDS = {
  20: [['n10', 'c5'], ['c10', 'c2'], ['c5', 'c5', 'c1'], ['n10', 'c10'], ['c5', 'c2'], ['n10', 'c2', 'c1'], ['c10', 'c5', 'c2'], ['c2', 'c2', 'c1'], ['n10', 'c5', 'c5'], ['c10', 'c1']],
  50: [['n20', 'n10'], ['n20', 'c20', 'c5'], ['n20', 'n10', 'c10'], ['n20', 'n20', 'c2'], ['c20', 'n10', 'c5', 'c1'], ['n20', 'c10', 'c5', 'c2'], ['n20', 'n20', 'n10'], ['c20', 'c10', 'c1'], ['n10', 'n10', 'c10', 'c5'], ['n20', 'c20', 'c2', 'c1']],
};

export const cleanLevel = (level) => (LEVELS.includes(+level) ? +level : DEFAULTS.level);

export const total = (pieces) => pieces.reduce((n, k) => n + MONEY[k].value, 0);

export const round = (level, i) => {
  const list = ROUNDS[cleanLevel(level)];
  return list[((i % list.length) + list.length) % list.length];
};

// What she hears when a piece goes in: the first piece and ₹10 or more say the new total; small coins count on one by one.
export function countOn(from, value) {
  if (from === 0 || value >= 10) return [from + value];
  return Array.from({ length: value }, (_, i) => from + i + 1);
}

export function wrongTotal(right, level) {
  const cap = cleanLevel(level);
  const near = right >= 12 ? right - (right % 5 === 0 ? 3 : 5) : right + 3;
  return near >= 1 && near <= cap && near !== right ? near : right > 1 ? right - 1 : right + 1;
}
