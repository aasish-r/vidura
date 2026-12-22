// When a cheap answer is not believed, and the next reader is asked. Only what a phone or the relay could know by itself: never what the case expects.
/** `r`: the answer. `rows`: all answers the same way gave to this question. `told`: the case, for the sentence and the request. A reason, or an empty string. */
export function doubts(r) {
  const o = r.out; if (r.job !== 'understand') return '';
  if (o.unsure && o.unsure !== 'none') return 'unsure';
  return '';
}
