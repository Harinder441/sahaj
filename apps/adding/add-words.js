// Draft (12 Dec 2026) for the family to correct: every word here except the number words still needs a native check.
import { TimeWords } from '../clock/time-words.js';
import { wordBook } from '../../shared/words.js';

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

export const AddWords = { CLIPS: book.CLIPS, start, counting, howMany, rupees, wellDone, DRAFT: true };
