export const RANGES = [21, 31, 41];
export const DEFAULTS = { ranges: [21] };

export function tensOnes(n) {
  return { tens: Math.floor(n / 10), ones: n % 10 };
}

export function cleanRanges(ranges) {
  const on = RANGES.filter((r) => Array.isArray(ranges) && ranges.includes(r));
  return on.length ? on : [...DEFAULTS.ranges];
}

export function pool(ranges) {
  return cleanRanges(ranges).flatMap((r) => Array.from({ length: 10 }, (_, i) => r + i));
}

export function step(list, n, by) {
  const i = list.indexOf(n);
  if (i < 0) return list[0];
  return list[(i + by + list.length) % list.length];
}

export function pickTarget(list, prev, rand = Math.random) {
  const options = list.length > 1 ? list.filter((n) => n !== prev) : list;
  return options[Math.floor(rand() * options.length) % options.length];
}

// The wrong card: the digits swapped when that is in the list (23 → 32), else 3 away, else the nearest other number.
export function wrongChoice(target, list) {
  const { tens, ones } = tensOnes(target);
  const swapped = ones * 10 + tens;
  for (const c of [swapped, target + 3, target - 3]) if (c !== target && list.includes(c)) return c;
  return list.filter((n) => n !== target).sort((a, b) => Math.abs(a - target) - Math.abs(b - target))[0];
}

export function arrange(right, wrong, rand = Math.random) {
  return rand() < 0.5 ? [right, wrong] : [wrong, right];
}
