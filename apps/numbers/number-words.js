// Approved by Harinder, 12 Dec 2026. The number words are the clock's (checked by a native speaker, 28 Nov 2026).
import { TimeWords } from '../clock/time-words.js';
import { wordBook } from '../../shared/words.js';
import { tensOnes, pool, RANGES } from './numbers-logic.js';

const book = wordBook(TimeWords.CLIPS);
const { clip, num, sentence } = book;

clip('te', 'ਤੇ', 'te', 'and', 'sentence part');
clip('kitthe_hai', 'ਕਿੱਥੇ ਹੈ', 'kitthe hai', 'where is', 'sentence part');
clip('shabaash', 'ਸ਼ਾਬਾਸ਼', 'shaabaash', 'well done', 'sentence part');

// 25 → "ਪੱਚੀ।" then "ਵੀਹ ਤੇ ਪੰਜ।" (twenty and five); a round ten is only its own word.
function numberLines(n) {
  const { tens, ones } = tensOnes(n);
  const say = [sentence([num(n)], `${n}.`)];
  if (tens && ones) say.push(sentence([num(tens * 10), 'te', num(ones)], `${tens * 10} and ${ones}.`));
  return say;
}

const whereIs = (n) => sentence([num(n), 'kitthe_hai'], `Where is ${n}?`, { end: '?' });
const wellDone = () => sentence(['shabaash'], 'Well done!', { end: '!' });

const all = () => [...pool(RANGES).flatMap((n) => [...numberLines(n), whereIs(n)]), wellDone()];

export const NumberWords = { CLIPS: book.CLIPS, numberLines, whereIs, wellDone, all };
