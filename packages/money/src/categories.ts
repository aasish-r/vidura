// What a payment was for. Hers first, then what that shop was last time, then the pack's list of well-known shops. No settings page: a category is a line, and a correction is the lesson.
import { type Effect, type Happening, type Id, type Rec, isThing, rescale } from '@vidura/core';
import { Draft, type Known } from './draft.ts';
import { noise } from './noise.ts';
import { byName, isPayee } from './payee-id.ts';
import { alike, fold, telling } from './text.ts';
import { UNSORTED } from './unsorted.ts';

/** The words that make a shop itself, in any order a bank prints them. */
export const shopKey = (d: Draft, payee: string) => telling(payee, noise(d)).slice(0, 3).join(' ') || fold(payee);
const spendLeg = (d: Draft, h: Happening) => h.effects.find((e) => e.kind === 'moves' && d.isSpend(e.thing) && e.thing !== d.find(UNSORTED, e.unit!));

export type Why = 'taught' | 'last time' | 'known shop';
/** The line for a payee, and what it rests on. Undefined: not known, so it lands on "Not sorted yet" and still counts in the total. */
export function sort(d: Draft, payee: string, unit: string, past: Pick<Past, 'get'>): { line: Id; why: Why } | undefined {
  const shop = [...d.things('service')].find((t) => t.serves && !isPayee(t.id) && d.isSpend(t.serves) && alike(t.name, payee, noise(d))); if (shop && d.thing(shop.serves!)?.line?.unit === unit) return { line: shop.serves!, why: 'taught' };
  const last = past.get(shopKey(d, payee)); if (last && d.thing(last)?.line?.unit === unit) return { line: last, why: 'last time' };
  const t = ` ${fold(payee)} `, joined = t.replaceAll(' ', ''), known = d.k.pack.shops.find((s) => t.includes(` ${fold(s.word)} `) || (s.word.length > 5 && joined.includes(fold(s.word).replaceAll(' ', ''))));
  return known && { line: d.line(known.line, unit), why: 'known shop' };
}
/** The same for one shop alone, for one sentence. A text without the shop's first word is passed over before it is taken apart, which is the slow part in a long life. */
export function lastTime(d: Draft): Pick<Past, 'get'> {
  return { get(key) {
    const gift = d.find('gift', d.k.pack.unit), [word] = key.split(' '); let at = '', line: Id | undefined;
    for (const h of d.k.s.haps()) {
      if (h.act !== 'do' || h.state !== 'done' || !h.text || byName(h.effects) || h.when.day < at || (/^[\x20-\x7e]*$/.test(h.text) && !h.text.toLowerCase().includes(word))) continue;
      const to = spendLeg(d, h)?.thing; if (to && to !== gift && shopKey(d, h.text) === key) { at = h.when.day; line = to; }
    }
    return line;
  } };
}
/** What each shop was, the last time it was sorted. A gift says nothing about the shop, and neither does an answer about one name: that holds for this very name (names.ts). Built once for a paper. */
export type Past = Map<string, Id>;
export function past(d: Draft): Past {
  const gift = d.find('gift', d.k.pack.unit), out: Past = new Map(), when = new Map<string, string>();
  for (const h of d.k.s.haps()) {
    const to = h.act === 'do' && h.state === 'done' && h.text && !byName(h.effects) ? spendLeg(d, h)?.thing : undefined; if (!to || to === gift) continue;
    const key = shopKey(d, h.text!); if ((when.get(key) ?? '') <= h.when.day) { when.set(key, h.when.day); out.set(key, to); }
  }
  return out;
}

/** "Asha owes me half." Her share leaves the spending line and becomes money owed by her. Nothing is lost to rounding: the shares always add up to the payment. */
export function share(k: Known, id: Id, owes: { who: Id; n: number }[]): Rec[] {
  const d = new Draft(k), h = d.get(id), next = h && !isThing(h) ? sharedOut(d, h, owes) : undefined; if (!next) return []; d.set(next); return d.records();
}
/** The same payment with the shares of others in it, or nothing when they do not fit into it. */
export function sharedOut(d: Draft, h: Happening, owes: { who: Id; n: number }[]): Happening | undefined {
  if (!owes.length || owes.some((o) => !Number.isSafeInteger(o.n) || o.n <= 0)) return undefined; const x = less(d, h, owes.reduce((n, o) => n + o.n, 0));
  return x && { ...h, effects: [...x.rest, ...x.left, ...owes.map((o): Effect => ({ thing: owedBy(d, o.who, x.unit), kind: 'moves', n: o.n, unit: x.unit }))].filter((e) => e.n !== 0) };
}
/** Somebody gave their share of it back at once: it left the account and was spent only as far as it was hers. */
export function gaveBack(d: Draft, h: Happening, n: number): Happening | undefined {
  const x = Number.isSafeInteger(n) && n > 0 ? less(d, h, n) : undefined, out = x?.rest.filter((e) => e.kind === 'moves' && e.unit === x.unit && e.n! <= -n) ?? []; if (!x || out.length !== 1) return undefined;
  return { ...h, effects: [...x.rest.map((e) => (e === out[0] ? { ...e, n: e.n! + n } : e)), ...x.left].filter((e) => e.n !== 0) };
}
/** What stands of a payment when so much of it was not spent on her: the kinds it was of, made smaller, and all the rest. */
function less(d: Draft, h: Happening, sum: number): { unit: string; rest: Effect[]; left: Effect[] } | undefined {
  const unit = h.effects.find((e) => e.kind === 'moves')?.unit; if (!unit) return undefined;
  const spent = h.effects.filter((e) => e.kind === 'moves' && d.isSpend(e.thing)).reduce((n, e) => n + e.n!, 0); if (sum > spent) return undefined;
  const rest = h.effects.filter((e) => !(e.kind === 'moves' && d.isSpend(e.thing))), hers = h.effects.filter((e) => e.kind === 'moves' && d.isSpend(e.thing));
  const left = spent === sum ? [] : rescale([{ thing: '', kind: 'moves', n: -spent, unit }, ...hers], spent - sum, unit).slice(1);
  return { unit, rest: rest.map((e) => (e.kind === 'serves' && e.unit === unit ? { ...e, n: Math.min(e.n!, spent - sum) } : e)).filter((e) => e.n !== 0), left };
}
/** What someone owes her: a line like any other, above zero while it is open. */
export function owedBy(d: Draft, who: Id, unit: string): Id {
  const id = d.free(`owed:${who}${unit === d.k.pack.unit ? '' : `-${unit.toLowerCase()}`}`);
  if (!d.get(id)) d.set({ id, role: 'line', name: `${d.thing(who)?.name ?? 'Someone'} owes me`, about: who, ...d.base(), via: 'said', line: { unit, shape: 'level', kind: 'loan', start: 0 } });
  return id;
}
