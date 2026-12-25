// Two small things that every sentence is asked for, also without a model. The rest of told.ts is fetched when a model has answered.
import type { Reading } from './acts.ts';

/** Says of what was declined that the task beside it is that very thing, and not another one told in the same breath. */
export const LISTED = 'listed';
/** "4,000 of it is Bilal's", in what came in today: a part of the sum is somebody else's. Nothing was borrowed, and the sentence does not say so. */
const OWES = /(?<![\p{L}\p{M}])(?:ow(?:e|es|ed|ing)|borrow\p{L}*|lent|loan\p{L}*|debt|udh?aa?r\p{L}*|karz\p{L}*|karj\p{L}*|den[aei]|dene|lautana|wapas|उधार|क़र्ज़|कर्ज|देना|देने|deb[oe]\p{L}*|prest\p{L}+|devo|devemos|emprest\p{L}+|dois|devons|emprunt\p{L}*|schuld\p{L}*|leih\p{L}*|gelieh\p{L}+|devo|dobbiamo|prestito|utang|hutang|pinjam\p{L}*|deni|nadaiwa|borç\p{L}*|kadan|appu|baaki|baki)(?![\p{L}\p{M}])/iu;
export const partOfIt = (r: Reading, said: string): boolean => r.acts.some((a) => a.do === 'receive') && r.acts.some((a) => a.do === 'borrow') && !OWES.test(said);
