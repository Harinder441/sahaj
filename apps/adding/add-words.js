// Approved by Harinder, 12 Dec 2026. The number words are the clock's (checked by a native speaker, 28 Nov 2026).
import { TimeWords } from '../clock/time-words.js';
import { wordBook } from '../../shared/words.js';
import { LEVELS, ROUNDS, MONEY, countOn } from './adding-logic.js';

const book = wordBook(TimeWords.CLIPS);
const { clip, num, sentence } = book;

clip('paise_pao', 'ਪੈਸੇ ਬਟੂਏ ਵਿੱਚ ਪਾਓ', 'paise batooe vich paao', 'put the money in the purse', 'sentence part');
clip('kinne_rupaye', 'ਕਿੰਨੇ ਰੁਪਏ ਹੋਏ', 'kinne rupaye hoe', 'how many rupees is it', 'sentence part');
clip('rupaye', 'ਰੁਪਏ', 'rupaye', 'rupees', 'sentence part');
clip('rupaiya', 'ਰੁਪਈਆ', 'rupaiyaa', 'rupee (one)', 'sentence part');
clip('shabaash', 'ਸ਼ਾਬਾਸ਼', 'shaabaash', 'well done', 'sentence part');

const start = () => sentence(['paise_pao'], 'Put the money in the purse.');
const counting = (numbers) => sentence(numbers.map(num), numbers.join(', '), { sep: ', ' });
const howMany = () => sentence(['kinne_rupaye'], 'How many rupees is it?', { end: '?' });
const rupees = (n) => sentence([num(n), n === 1 ? 'rupaiya' : 'rupaye'], n === 1 ? '1 rupee.' : `${n} rupees.`);
const wellDone = () => sentence(['shabaash'], 'Well done!', { end: '!' });

const orders = (list) => (list.length < 2 ? [list] : list.flatMap((x, i) => orders([...list.slice(0, i), ...list.slice(i + 1)]).map((rest) => [x, ...rest])));

function all() {
  const out = [start(), howMany(), wellDone()];
  for (const level of LEVELS) for (const r of ROUNDS[level]) for (const order of orders(r)) {
    let from = 0;
    for (const k of order) {
      out.push(counting(countOn(from, MONEY[k].value)));
      from += MONEY[k].value;
      out.push(rupees(from));
    }
  }
  return out;
}

export const AddWords = { CLIPS: book.CLIPS, start, counting, howMany, rupees, wellDone, all };
