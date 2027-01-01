// Is this printed line something already written? Two teas at one price on one day must stay two, and one dinner said, mailed and printed must become one.
import { trust, type Happening, type Id, type Source } from '@vidura/core';
import { type Draft, gap, leg, total } from './draft.ts';
import { digitsOf } from './money.ts';
import type { Line } from './statement.ts';
import { noise } from './noise.ts';
import { alike } from './text.ts';
import { UNSORTED } from './unsorted.ts';

/** People round when they speak: "600" can be 612.40 and "1200" can be 1,184, but not 700. A figure said to the rupee is meant to the rupee. */
export function saidFits(said: number, real: number, unit: string): boolean {
  const one = 10 ** digitsOf(unit), r = said / one, step = r % 1000 === 0 ? 500 : r % 100 === 0 ? 50 : r % 50 === 0 ? 25 : r % 10 === 0 ? 5 : 1;
  return Math.abs(said - real) <= Math.min(step * one, Math.max(one, real * 0.1));
}
const refs = (h: Happening) => (h.from ?? []).flatMap((s) => (s.ref ? [s.ref] : []));
/** Two numbers of the same make that differ are two payments. A cheque number and a UPI reference say nothing about each other. */
const clash = (a: string, b: string) => a !== b && a.length === b.length && /^\d+$/.test(a) && /^\d+$/.test(b);
export const best = (h: Happening) => Math.max(0, ...(h.from ?? []).filter((s) => s.n !== undefined).map((s) => trust(s.as)));
export const nameOf = (d: Draft, h: Happening) => h.text ?? (h.thing ? d.thing(h.thing)?.name : undefined) ?? '';
export const onlySaid = (h: Happening) => !(h.from ?? []).some((s) => s.as !== 'said' && s.as !== 'note') && h.via === 'said';

/** What a paper or a mail says of when: the day, and the minute if there is one. */
export const atOf = (l: Line): string => (l.at ? `${l.day} ${l.at}` : l.day);

/** Where money can have gone, of a kind that the bank itself names. What a person calls "the card bill" may stand among the bills. */
const ENDS: Partial<Record<Line['kind'], readonly string[]>> = { 'card-payment': ['loan', 'bills'], loan: ['loan', 'person', 'bills'], save: ['fund'], salary: ['income'], fee: ['charges', 'bills'] };
/** What the line at the other end is. Undefined: an account of theirs, or nobody knows yet, and then it may be anything. */
function endOf(d: Draft, id: Id, unit: string): string | undefined {
  const t = d.thing(id), k = t?.line?.kind; if (k === 'spend') return id === d.find(UNSORTED, unit) ? undefined : id === d.find('card-bills', unit) ? 'bills' : (['bills', 'charges'] as const).find((x) => d.find(x, unit) === id) ?? 'spend';
  return k === 'account' ? undefined : k === 'loan' && t!.about ? 'person' : k;
}
/** Does the kind of this line say that it is another payment, whatever its sum? A card bill that is paid is no deposit in a fund. */
function against(d: Draft, h: Happening, l: Line, unit: string): boolean {
  const may = ENDS[l.kind], to = may && l.n ? h.effects.filter((e) => e.kind === 'moves' && Math.sign(e.n!) === -Math.sign(l.n)).map((e) => endOf(d, e.thing, unit)) : [];
  return to.length > 0 && to.every((x) => x && !may!.includes(x));
}
/** The kind of a payment that was filed from a bank's line, by where it went: for what is said about it afterwards. */
export function kindFrom(d: Draft, h: Happening, n: number, unit: string): Line['kind'] {
  const to = h.effects.find((e) => e.kind === 'moves' && Math.sign(e.n!) === -Math.sign(n))?.thing ?? '', k = endOf(d, to, unit), is = (...spots: Parameters<Draft['find']>[0][]) => spots.some((x) => d.find(x, unit) === to);
  return is('card-payments', 'card-bills') || (k === 'loan' && !!d.thing(to)!.ends?.length) ? 'card-payment' : is('loan-payments') || k === 'loan' ? 'loan' : is('put-away') || k === 'fund' ? 'save' : is('salary') ? 'salary' : is('charges') ? 'fee' : 'spend';
}

/** Is this a place where money of theirs lies? What is said in another currency stands as cash, because nobody knows which account it left. */
export const ownSide = (d: Draft, id: Id, unit: string): boolean => d.isHeld(id) || (unit !== d.k.pack.unit && id === d.find('cash', unit));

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
  if (l.n < 0 && unit === d.k.pack.unit && (h.effects.some((e) => e.thing === d.find('cash', unit) && e.n! < 0) || (onlySaid(h) && /\bcash\b/i.test(nameOf(d, h))))) return 'no';                      // cash she mentions is never a line on a bank's paper
  // What she called it says which payment it is only until a bank has told of it. After that the bank's own words do: her "books" may turn out to have been the tea.
  const hers = h.via === 'said' && h.state === 'done' && (h.from ?? []).some((s) => s.words && s.at !== undefined);
  // Asked last: most payments have another figure, and comparing names is what takes the time.
  let knows: boolean | undefined; const same = () => knows ??= (!hers && alike(nameOf(d, h), l.payee, noise(d))) || (h.from ?? []).some((s) => s.words && (s.words === l.words || alike(s.words, l.payee, noise(d))));
  // Money between two of their own places, told so far by the one it left: the mail of the other, about its coming in, is the second half of it.
  if (told.length === 1 && l.n > 0 && here === l.n && days <= 3 && h.effects.some((e) => e.kind === 'moves' && e.unit === unit && e.n! < 0 && e.thing !== account && d.isHeld(e.thing))) return 'yes';
  if (told.length && !(told.length === 1 && h.effects.filter((e) => e.kind === 'moves' && d.isHeld(e.thing)).length > 1)) return l.at && told.some((s) => s.at === atOf(l)) && same() && (here === l.n || foreign(h, l, unit)) ? 'yes' : 'no';
  if (h.state === 'planned') return planned(d, h, l, account, unit, same);
  // The bank writes on the day and books on that day or later. A line that was booked before the payment was made is another payment.
  const daysOf = (as: Source['as']) => (h.from ?? []).flatMap((s) => (s.as === as && s.at !== undefined ? [s.at.slice(0, 10)] : [])), mailed = daysOf('bank mail'), booked = daysOf('statement'); if ((as === 'statement' && mailed.some((x) => l.day < x)) || (as === 'bank mail' && booked.some((x) => l.day > x))) return 'no';
  if (here === l.n && here !== 0) {
    if ((h.from ?? []).some((s) => s.as === as)) return (as === 'statement' && booked.length ? booked.includes(l.day) : days === 0) && same() ? 'yes' : 'no';                    // two statements that overlap print the same day
    return days <= 5 && (!nameOf(d, h) || same()) ? 'yes' : days <= 1 && !against(d, h, l, unit) ? 'maybe' : 'no';
  }
  // Said as it was paid, "20 dollars", under another name than the shop's: the same as with a sum at home.
  if (foreign(h, l, unit)) return days <= 7 && same() ? 'yes' : l.foreign && onlySaid(h) && days <= 1 && l.foreign.n < 0 === h.effects.some((e) => e.kind === 'moves' && e.n! > 0 && d.isSpend(e.thing)) ? 'maybe' : 'no';
  // The mail knew the dollars alone, and this statement prints the rupees alone: no sum can be compared, so only the name and the days say it.
  if (as === 'statement' && !l.foreign && !total(h, unit) && h.effects.some((e) => e.kind === 'moves' && e.unit !== unit && d.isHeld(e.thing) && Math.sign(e.n!) === Math.sign(l.n))) return days <= 7 && same() ? 'maybe' : 'no';
  if (!onlySaid(h) || days > 1) return 'no';
  const t = total(h, unit), out = h.effects.some((e) => e.kind === 'moves' && e.n! < 0 && ownSide(d, e.thing, unit));
  if (!t || out !== l.n < 0 || !saidFits(t, n, unit)) return 'no';
  return same() ? 'yes' : against(d, h, l, unit) ? 'no' : t === n ? 'yes' : 'maybe';
}
/** The bank mailed dollars, and now the paper prints the figure in rupees: beside the dollars, or alone and close to our estimate. */
const foreign = (h: Happening, l: Line, unit: string) => (h.from ?? []).some((s) => s.unit && s.unit !== unit && s.n && (l.foreign ? s.unit === l.foreign.unit && s.n === Math.abs(l.foreign.n) : total(h, unit) > 0 && Math.abs(total(h, unit) - Math.abs(l.n)) <= total(h, unit) * 0.08));

/** Something decided and not yet seen: rent, a renewal, a card bill, a monthly deposit. */
function planned(d: Draft, h: Happening, l: Line, account: Id, unit: string, same: () => boolean): Fit {
  const t = total(h, unit), n = Math.abs(l.n), way = Math.sign(l.n), legs = h.effects.filter((e) => e.kind === 'moves' && e.unit === unit), days = (Date.parse(l.day) - Date.parse(h.when.day)) / 864e5;
  // Money out may leave from another account than the plan said. Money in has to arrive at this one.
  if (!t || !legs.some((e) => Math.sign(e.n!) === way && (way < 0 ? d.isHeld(e.thing) : e.thing === account))) return 'no';
  const other = d.thing(legs.find((e) => Math.sign(e.n!) !== way)!.thing), kind = other?.line?.kind, bill = l.kind === 'card-payment' && kind === 'loan';
  if (bill && l.ends && other?.ends && !other.ends.includes(l.ends)) return 'no';
  const near = days >= (bill ? -35 : -4) && days <= 7;                                                       // a card bill may be paid the day it comes
  if (!near || (t !== n && !(h.slot && Math.abs(t - n) <= n / 4))) return 'no';                              // what repeats may cost a little more this time
  return bill || (l.kind === 'save' && kind === 'fund') || (l.kind === 'salary' && kind === 'income') || same() || (!!other && alike(other.name, l.words, noise(d))) ? 'yes' : 'no';
}
