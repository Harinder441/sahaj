import test from 'node:test';
import assert from 'node:assert/strict';
import { RANGES, tensOnes, cleanRanges, pool, step, pickTarget, wrongChoice, arrange } from '../numbers-logic.js';
import { NumberWords as W } from '../number-words.js';

const combos = [[21], [31], [41], [21, 31], [21, 41], [31, 41], [21, 31, 41]];

test('tens and ones', () => {
  assert.deepEqual(tensOnes(21), { tens: 2, ones: 1 });
  assert.deepEqual(tensOnes(30), { tens: 3, ones: 0 });
  assert.deepEqual(tensOnes(47), { tens: 4, ones: 7 });
  assert.deepEqual(tensOnes(50), { tens: 5, ones: 0 });
});

test('ranges: only 21-30, 31-40, 41-50; never empty', () => {
  assert.deepEqual(RANGES, [21, 31, 41]);
  assert.deepEqual(cleanRanges([]), [21]);
  assert.deepEqual(cleanRanges('x'), [21]);
  assert.deepEqual(cleanRanges([41, 99, 21]), [21, 41]);
  assert.deepEqual(pool([21]), [21, 22, 23, 24, 25, 26, 27, 28, 29, 30]);
  assert.deepEqual(pool([31, 41]).length, 20);
  assert.equal(pool([41]).at(-1), 50);
});

test('arrows wrap round inside the numbers that are on', () => {
  const list = pool([21]);
  assert.equal(step(list, 30, 1), 21);
  assert.equal(step(list, 21, -1), 30);
  assert.equal(step(list, 25, 1), 26);
  assert.equal(step(pool([21, 41]), 30, 1), 41);
  assert.equal(step(list, 99, 1), 21);
});

test('find it: a new target each time, and the other card is in range and different', () => {
  for (const c of combos) {
    const list = pool(c);
    for (const t of list) {
      const w = wrongChoice(t, list);
      assert.notEqual(w, t, `${t} in ${c}`);
      assert.ok(list.includes(w), `${t} → ${w} not in ${c}`);
      for (const r of [0, 0.3, 0.99]) {
        const n = pickTarget(list, t, () => r);
        assert.notEqual(n, t);
        assert.ok(list.includes(n));
      }
    }
  }
  assert.equal(wrongChoice(23, pool([21, 31])), 32);
  assert.equal(wrongChoice(23, pool([21])), 26);
  assert.equal(wrongChoice(29, pool([21])), 26);
  assert.deepEqual(arrange(25, 28, () => 0.1), [25, 28]);
  assert.deepEqual(arrange(25, 28, () => 0.9), [28, 25]);
});

test('what she hears for every number 21 to 50', () => {
  for (const n of pool([21, 31, 41])) {
    const lines = W.numberLines(n);
    const { tens, ones } = tensOnes(n);
    assert.equal(lines.length, ones ? 2 : 1, String(n));
    assert.deepEqual(lines[0].clips, ['n' + n]);
    if (ones) assert.deepEqual(lines[1].clips, [`n${tens}0`, 'te', `n0${ones}`]);
    for (const s of [...lines, W.whereIs(n)]) assert.doesNotMatch(s.text + s.roman + s.en, /undefined|null|NaN/);
  }
  assert.equal(W.numberLines(25)[1].text, 'ਵੀਹ ਤੇ ਪੰਜ।');
  assert.equal(W.whereIs(34).text, 'ਚੌਂਤੀ ਕਿੱਥੇ ਹੈ?');
});

test('all() covers 21 to 50 with their tens and ones', () => {
  const ids = new Set(W.all().flatMap((s) => s.clips));
  const want = ['te', 'kitthe_hai', 'shabaash', ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `n0${n}`), ...Array.from({ length: 31 }, (_, i) => `n${20 + i}`)];
  assert.deepEqual([...ids].sort(), want.sort());
});
