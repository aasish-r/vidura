// When a cheap answer is not believed, and the next reader is asked. Only what the relay or the phone could know by itself: never what the case expects.
// Written behind the name of a way: "haiku-low~unsure~twice>today".
//   unsure  it says so itself
//   twice   the same question was asked twice at once, and the two do not say the same
//   thrice  the same, three times
//   sums    a sum was said and stands in no act, or an act of money has none
//   tongue  the phone does not take the sentence for English or Hindi
//   many    three acts or more
import { amountsIn, parseAmount } from '../../packages/assistant/src/amounts.ts';
import { voiceFor } from '../../packages/assistant/src/lines.ts';
import { world } from './phone.mjs';

const sum = (s) => { const a = s ? parseAmount(String(s), 'INR') : null; return a ? `${a.minor}` : String(s ?? '').toLowerCase().replace(/\s+/g, ''); };
/** What of a reading ends in a record. The wording of `what` and `gloss` differs from one time to the next and means the same. */
const core = (o) => JSON.stringify([[...o.acts].map((a) => [a.do, a.do === 'words' ? '' : sum(a.amount), a.who, a.day, a.time, a.until, a.repeat, /^(?:cannot|help)$/.test(a.do) ? a.what : '']).map((x) => x.join('|')).sort(), o.unsure ?? 'none']);
export const same = (a, b) => Boolean(a && b) && core(a) === core(b);
export const TIMES = { twice: 2, thrice: 3 };
const CHECKS = {
  unsure: (r) => r.out.unsure && r.out.unsure !== 'none',
  twice: (r, more) => more.some((x) => !same(r.out, x.out)), thrice: (r, more) => more.some((x) => !same(r.out, x.out)),
  sums: (r, _more, { c }) => { const w = c.world ?? world, said = amountsIn(c.text, w.currency).filter((x) => x.sure); return r.out.acts.some((a) => /^(?:spend|receive|lend|borrow)$/.test(a.do) && !a.amount) || said.length > r.out.acts.filter((a) => a.amount).length; },
  tongue: (_r, _more, { c }) => { const v = voiceFor(undefined, c.text); return Boolean(v.other ?? v.reads); },
  many: (r) => r.out.acts.length > 2,
};
/** `r`: the answer. `more`: the other answers to the same question, asked at once. `told`: the case, for its sentence. A reason, or an empty string. */
export const doubts = (r, more, told, checks) => checks.find((k) => CHECKS[k](r, more, told)) ?? '';
export const known = (checks) => checks.every((k) => CHECKS[k]);
