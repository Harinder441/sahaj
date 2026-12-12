import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS, MONEY, ROUNDS, cleanLevel, total, round, countOn, wrongTotal } from '../adding-logic.js';
import { AddWords as W } from '../add-words.js';

test('money: drawn values only, nothing at ₹50 or above', () => {
  for (const m of Object.values(MONEY)) {
    assert.ok([1, 2, 5, 10, 20].includes(m.value));
    assert.ok(['coin', 'note'].includes(m.kind));
  }
});

test('every round stays within its level', () => {
  assert.deepEqual(LEVELS, [20, 50]);
  for (const level of LEVELS) {
    assert.ok(ROUNDS[level].length >= 5);
    for (const r of ROUNDS[level]) {
      for (const k of r) assert.ok(MONEY[k], k);
      assert.ok(total(r) <= level, `${r} = ${total(r)} > ${level}`);
      assert.ok(r.length >= 2);
    }
  }
  assert.ok(ROUNDS[50].every((r) => total(r) > 20), 'the 50 level goes past 20');
  assert.equal(cleanLevel('50'), 50);
  assert.equal(cleanLevel(100), 20);
  assert.deepEqual(round(20, ROUNDS[20].length), ROUNDS[20][0]);
});

test('counting on', () => {
  assert.deepEqual(countOn(0, 10), [10]);
  assert.deepEqual(countOn(0, 2), [2]);
  assert.deepEqual(countOn(10, 5), [11, 12, 13, 14, 15]);
  assert.deepEqual(countOn(15, 2), [16, 17]);
  assert.deepEqual(countOn(20, 10), [30]);
  assert.deepEqual(countOn(20, 20), [40]);
  for (const level of LEVELS) for (const r of ROUNDS[level]) {
    let from = 0;
    for (const k of r) { const said = countOn(from, MONEY[k].value); from += MONEY[k].value; assert.equal(said.at(-1), from); }
  }
});

test('the other card is a different total within the level', () => {
  for (const level of LEVELS) for (let right = 1; right <= level; right++) {
    const w = wrongTotal(right, level);
    assert.notEqual(w, right);
    assert.ok(w >= 1 && w <= level, `${right} → ${w}`);
  }
  assert.equal(wrongTotal(15, 20), 12);
  assert.equal(wrongTotal(20, 20), 17);
  assert.equal(wrongTotal(7, 20), 10);
  assert.equal(wrongTotal(42, 50), 37);
});

test('what she hears', () => {
  assert.equal(W.counting([11, 12, 13]).text, 'ਗਿਆਰਾਂ, ਬਾਰਾਂ, ਤੇਰਾਂ।');
  assert.equal(W.rupees(1).text, 'ਇੱਕ ਰੁਪਈਆ।');
  assert.equal(W.rupees(15).text, 'ਪੰਦਰਾਂ ਰੁਪਏ।');
  for (let n = 1; n <= 50; n++) assert.doesNotMatch(W.rupees(n).text, /undefined/);
  for (const s of [W.start(), W.howMany(), W.wellDone()]) assert.doesNotMatch(s.text, /undefined/);
});

test('all() covers every count and total in any order', () => {
  const ids = new Set(W.all().flatMap((s) => s.clips));
  const totals = new Set();
  for (const level of LEVELS) for (const r of ROUNDS[level]) for (let n = 1; n <= total(r); n++) totals.add(n);
  const nums = [...ids].filter((id) => /^n\d\d$/.test(id)).map((id) => +id.slice(1));
  assert.ok(nums.every((n) => totals.has(n)));
  for (const n of [1, 15, 20, 27, 30, 45, 50]) assert.ok(nums.includes(n), String(n));
  for (const id of ['paise_pao', 'kinne_rupaye', 'rupaye', 'rupaiya', 'shabaash']) assert.ok(ids.has(id), id);
});
