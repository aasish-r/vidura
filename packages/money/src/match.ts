// Is this printed line something already written? Two teas at one price on one day must stay two, and one dinner said, mailed and printed must become one.
import { trust, type Happening, type Id, type Source } from '@vidura/core';
import { type Draft, gap, leg, total } from './draft.ts';
import { digitsOf } from './money.ts';
import { nameOf, noise } from './names.ts';
import { type Line, payeeIn } from './statement.ts';
import { alike } from './text.ts';

/** People round when they speak: "600" can be 612.40 and "1200" can be 1,184, but not 700. A figure said to the rupee is meant to the rupee. */
export function saidFits(said: number, real: number, unit: string): boolean {
  const one = 10 ** digitsOf(unit), r = said / one, step = r % 1000 === 0 ? 500 : r % 100 === 0 ? 50 : r % 50 === 0 ? 25 : r % 10 === 0 ? 5 : 1;
  return Math.abs(said - real) <= Math.min(step * one, Math.max(one, real * 0.1));
}
const refs = (h: Happening) => (h.from ?? []).flatMap((s) => (s.ref ? [s.ref] : []));
/** Two numbers of the same make that differ are two payments. A cheque number and a UPI reference say nothing about each other. */
const clash = (a: string, b: string) => a !== b && a.length === b.length && /^\d+$/.test(a) && /^\d+$/.test(b);
export const best = (h: Happening) => Math.max(0, ...(h.from ?? []).filter((s) => s.n !== undefined).map((s) => trust(s.as)));
export const onlySaid = (h: Happening) => !(h.from ?? []).some((s) => s.as !== 'said' && s.as !== 'note') && h.via === 'said';

/** What a paper or a mail says of when: the day, and the minute if there is one. */
export const atOf = (l: Line): string => (l.at ? `${l.day} ${l.at}` : l.day);

export type Fit = 'yes' | 'maybe' | 'no';
/** Does this line describe that happening, for this account? */
export function fit(d: Draft, h: Happening, l: Line, account: Id, unit: string, file: Id, as: Source['as']): Fit {
  if (h.act !== 'do' || h.state === 'skipped' || h.with) return 'no';
  if ((h.from ?? []).some((s) => s.id === file)) return 'no';                                                // one witness from one paper
  // Every payment has its own mail. So one that a mail has told of takes a second only when both print the same reference or the same minute: two teas at one price stay two.
  const told = as === 'bank mail' && h.state === 'done' ? (h.from ?? []).filter((s) => s.as === as && s.at !== undefined) : [];
  const days = gap(h.when.day, l.day), n = Math.abs(l.n), here = leg(h, account, unit), known = refs(h);
  if (l.ref && known.includes(l.ref)) return here === l.n || (total(h, unit) === n && days <= 5) || foreign(h, l, unit) ? 'yes' : 'no';
  if (l.ref && known.some((r) => clash(r, l.ref!))) return 'no';
  if (l.n < 0 && (h.effects.some((e) => e.thing === d.find('cash', unit) && e.n! < 0) || (onlySaid(h) && /\bcash\b/i.test(nameOf(d, h))))) return 'no';                      // cash she mentions is never a line on a bank's paper
  // What she called it says which payment it is only until a bank has told of it. After that the bank's own words do: her "books" may turn out to have been the tea.
  const hers = h.via === 'said' && h.state === 'done' && (h.from ?? []).some((s) => s.words && s.at !== undefined), same = (!hers && alike(nameOf(d, h), l.payee, noise(d))) || (h.from ?? []).some((s) => s.words && (s.words === l.words || alike(s.words, l.payee, noise(d))));
  if (told.length && !(told.length === 1 && h.effects.filter((e) => e.kind === 'moves' && d.isHeld(e.thing)).length > 1)) return !!l.at && told.some((s) => s.at === atOf(l)) && same && (here === l.n || foreign(h, l, unit)) ? 'yes' : 'no';
  if (h.state === 'planned') return planned(d, h, l, account, unit, same);
  // The bank writes on the day and books on that day or later. A line that was booked before the payment was made is another payment.
  const daysOf = (as: Source['as']) => (h.from ?? []).flatMap((s) => (s.as === as && s.at !== undefined ? [s.at.slice(0, 10)] : [])), mailed = daysOf('bank mail'), booked = daysOf('statement'); if ((as === 'statement' && mailed.some((x) => l.day < x)) || (as === 'bank mail' && booked.some((x) => l.day > x))) return 'no';
  if (here === l.n && here !== 0) {
    if ((h.from ?? []).some((s) => s.as === as)) return (as === 'statement' && booked.length ? booked.includes(l.day) : days === 0) && same ? 'yes' : 'no';                    // two statements that overlap print the same day
    return days <= 5 && (same || !nameOf(d, h)) ? 'yes' : days <= 1 || (onlySaid(h) && comes(d, h, l, account, unit)) ? 'maybe' : 'no';
  }
  if (foreign(h, l, unit)) return days <= 7 && same ? 'yes' : 'no';
  if (!onlySaid(h) || days > 1) return 'no';
  const t = total(h, unit), out = h.effects.some((e) => e.kind === 'moves' && e.n! < 0 && d.isHeld(e.thing));
  if (!t || out !== l.n < 0 || !saidFits(t, n, unit)) return 'no';
  return same || t === n ? 'yes' : 'maybe';
}
/** The bank mailed dollars, and now the paper prints the figure in rupees: beside the dollars, or alone and close to our estimate. */
const foreign = (h: Happening, l: Line, unit: string) => (h.from ?? []).some((s) => s.unit && s.unit !== unit && s.n && (l.foreign ? s.unit === l.foreign.unit && s.n === Math.abs(l.foreign.n) : total(h, unit) > 0 && Math.abs(total(h, unit) - Math.abs(l.n)) <= total(h, unit) * 0.08));

/** Something decided and not yet seen: rent, a renewal, a card bill, a monthly deposit. */
function planned(d: Draft, h: Happening, l: Line, account: Id, unit: string, same: boolean): Fit {
  const t = total(h, unit), n = Math.abs(l.n), way = Math.sign(l.n), legs = h.effects.filter((e) => e.kind === 'moves' && e.unit === unit), days = (Date.parse(l.day) - Date.parse(h.when.day)) / 864e5;
  // Money out may leave from another account than the plan said. Money in has to arrive at this one.
  if (!t || !legs.some((e) => Math.sign(e.n!) === way && (way < 0 ? d.isHeld(e.thing) : e.thing === account))) return 'no';
  const other = d.thing(legs.find((e) => Math.sign(e.n!) !== way)!.thing), kind = other?.line?.kind, bill = l.kind === 'card-payment' && kind === 'loan';
  if (bill && l.ends && other?.ends && !other.ends.includes(l.ends)) return 'no';
  const about = same || bill || (l.kind === 'save' && kind === 'fund') || (l.kind === 'salary' && kind === 'income') || (!!other && alike(other.name, l.words, noise(d)));
  const near = days >= (bill ? -35 : -4) && days <= 7;                                                       // a card bill may be paid the day it comes
  if (about && near && (t === n || (!!h.slot && Math.abs(t - n) <= n / 4))) return 'yes';                     // what repeats may cost a little more this time
  if (!near || !h.slot) return 'no';
  // Who paid it once is known. Money out has to be the same sum as well: a loan to the landlord is not the rent, and would make money look free that is not.
  if ((t === n || (way > 0 && Math.abs(t - n) <= n / 4)) && paidBefore(d, h, l)) return 'yes';
  return comes(d, h, l, account, unit) ? 'maybe' : 'no';
}
/** Income that repeats, to the very sum and about its day, under a name nobody said: most banks print the employer and not the word "salary". Money out is never taken by its sum alone. The person themself, whom they know by name, what one person pays, and money between their own accounts are something else. */
function comes(d: Draft, h: Happening, l: Line, account: Id, unit: string): boolean {
  if (!h.slot || l.kind !== 'receive' || l.n <= 0 || leg(h, account, unit) !== l.n) return false;
  const days = (Date.parse(l.day) - Date.parse(h.slot)) / 864e5; if (days < -4 || days > 7) return false;
  const about = d.thing(h.thing!)?.about, from = h.effects.find((e) => e.kind === 'moves' && e.n! < 0); if ((about && about !== d.k.me) || d.thing(from?.thing ?? '')?.line?.kind !== 'income') return false;
  return !d.lines('account', unit).some((t) => t.id !== account && t.ends?.some((e) => l.ends === e)) && ![...d.things('person')].some((p) => alike(p.name, l.payee, noise(d)));
}
/** Has an earlier turn of the same thing been paid by, or to, this name? */
const paidBefore = (d: Draft, h: Happening, l: Line): boolean => d.turns(h.thing!).some((x) => x.id !== h.id && x.state === 'done' && (x.from ?? []).some((s) => s.as !== 'said' && s.as !== 'note' && s.words && alike(payeeIn(s.words, d.k.pack).payee, l.payee, noise(d))));
