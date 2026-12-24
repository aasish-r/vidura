// What a payment was for. Hers first, then what that shop was last time, then the pack's list of well-known shops. No settings page: a category is a line, and a correction is the lesson.
import { type Effect, type Happening, type Id, type Rec, type Thing, addDays, isThing, rescale } from '@vidura/core';
import { Draft, gap, total, type Known } from './draft.ts';
import { LINES, type LineId } from './pack.ts';
import { digitsOf } from './money.ts';
import { noise } from './names.ts';
import { alike, fold, tag, telling } from './text.ts';

/** The words that make a shop itself, in any order a bank prints them. */
export const shopKey = (d: Draft, payee: string) => telling(payee, noise(d)).slice(0, 3).join(' ') || fold(payee);
const spendLeg = (d: Draft, h: Happening) => h.effects.find((e) => e.kind === 'moves' && d.isSpend(e.thing) && e.thing !== d.find(UNSORTED, e.unit!));
export const UNSORTED: LineId = 'unsorted';

export type Why = 'taught' | 'last time' | 'known shop';
/** The line for a payee, and what it rests on. Undefined: not known, so it lands on "Not sorted yet" and still counts in the total. */
export function sort(d: Draft, payee: string, unit: string, past: Pick<Past, 'get'>): { line: Id; why: Why } | undefined {
  const shop = [...d.things('service')].find((t) => t.serves && d.isSpend(t.serves) && alike(t.name, payee, noise(d))); if (shop && d.thing(shop.serves!)?.line?.unit === unit) return { line: shop.serves!, why: 'taught' };
  const last = past.get(shopKey(d, payee)); if (last && d.thing(last)?.line?.unit === unit) return { line: last, why: 'last time' };
  const t = ` ${fold(payee)} `, joined = t.replaceAll(' ', ''), known = d.k.pack.shops.find((s) => t.includes(` ${fold(s.word)} `) || (s.word.length > 5 && joined.includes(fold(s.word).replaceAll(' ', ''))));
  return known && { line: d.line(known.line, unit), why: 'known shop' };
}
/** The same for one shop alone, for one sentence. A text without the shop's first word is passed over before it is taken apart, which is the slow part in a long life. */
export function lastTime(d: Draft): Pick<Past, 'get'> {
  return { get(key) {
    const gift = d.find('gift', d.k.pack.unit), [word] = key.split(' '); let at = '', line: Id | undefined;
    for (const h of d.k.s.haps()) {
      if (h.act !== 'do' || h.state !== 'done' || !h.text || h.when.day < at || (/^[\x20-\x7e]*$/.test(h.text) && !h.text.toLowerCase().includes(word))) continue;
      const to = spendLeg(d, h)?.thing; if (to && to !== gift && shopKey(d, h.text) === key) { at = h.when.day; line = to; }
    }
    return line;
  } };
}
/** What each shop was, the last time it was sorted. A gift says nothing about the shop. Built once for a paper. */
export type Past = Map<string, Id>;
export function past(d: Draft): Past {
  const gift = d.find('gift', d.k.pack.unit), out: Past = new Map(), when = new Map<string, string>();
  for (const h of d.k.s.haps()) {
    const to = h.act === 'do' && h.state === 'done' && h.text ? spendLeg(d, h)?.thing : undefined; if (!to || to === gift) continue;
    const key = shopKey(d, h.text!); if ((when.get(key) ?? '') <= h.when.day) { when.set(key, h.when.day); out.set(key, to); }
  }
  return out;
}

/** She says what an entry was for. The entry moves to that line, and the shop is remembered, so that the next one lands there too. A gift is about one entry only. */
export function teach(k: Known, id: Id, line: Id | LineId, from: { id: Id }): Rec[] {
  const d = new Draft(k), h = d.get(id), unit = h && !isThing(h) && h.effects.find((e) => e.kind === 'moves')?.unit; if (!unit) return [];
  const to = line in LINES ? d.line(line as LineId, unit) : line; if (!d.isSpend(to)) return [];
  const effects = h.effects.map((e): Effect => (e.kind === 'moves' && d.isSpend(e.thing) ? { ...e, thing: to } : e));
  d.set({ ...h, effects: merged(effects), from: [...(h.from ?? []).filter((s) => s.id !== from.id), { id: from.id, as: 'said' }] });
  if (h.text && to !== d.find('gift', unit) && telling(h.text, noise(d)).length) {
    const old = [...d.things('service')].find((t) => alike(t.name, h.text!, noise(d)));
    d.set({ ...(old ?? { id: `shop:${tag(shopKey(d, h.text))}`, role: 'service', name: h.text, by: k.me }), via: 'said', serves: to } as Thing);
  }
  return d.records();
}
const merged = (es: Effect[]): Effect[] => es.reduce<Effect[]>((out, e) => { const at = out.findIndex((x) => x.thing === e.thing && x.kind === e.kind && x.unit === e.unit); if (at < 0 || e.n === undefined) out.push(e); else out[at] = { ...out[at], n: out[at].n! + e.n }; return out; }, []);

/** `line` goes back to `teach`: a line's id, or the name of one that is made when it is chosen. */
export interface Doubt { id: Id; ways: { line: Id | LineId; name: string }[] }
/**
 * The one entry worth asking about today, or none: "For you, or a gift?" Only when the answer changes a line, the guess is not hers, and the amount is large for her.
 * It is worked out afresh each time and never stored. After seven days the guess stands, and it stays easy to change.
 */
export function doubt(k: Known, askedToday: boolean): Doubt | undefined {
  if (askedToday) return undefined;
  const d = new Draft(k), unit = k.pack.unit, spent = d.between(addDays(k.today, -90), k.today).filter((h) => h.act === 'do' && h.state === 'done' && h.effects.some((e) => d.isSpend(e.thing)));
  const sizes = spent.map((h) => total(h, unit)).sort((a, b) => a - b), usual = 2000 * 10 ** digitsOf(unit), large = sizes.length >= 20 ? Math.min(usual, sizes[Math.floor(sizes.length * 0.8)]) : usual;     // her top fifth
  const open = spent.filter((h) => gap(h.when.day, k.today) <= 7 && total(h, unit) >= large && h.via === 'read' && !(h.from ?? []).some((s) => s.as === 'said'));
  const shopping = d.find('shopping', unit), loose = d.find(UNSORTED, unit);
  // Only shops where people buy for others as well as themselves. Rent and the phone bill are never a gift.
  const h = open.filter((x) => x.effects.some((e) => e.kind === 'moves' && (e.thing === shopping || e.thing === loose))).sort((a, b) => total(b, unit) - total(a, unit))[0]; if (!h) return undefined;
  return { id: h.id, ways: (['shopping', 'gift'] as const).map((line) => ({ line, name: d.thing(d.find(line, unit) ?? '')?.name ?? LINES[line] })) };
}

/** "Asha owes me half." Her share leaves the spending line and becomes money owed by her. Nothing is lost to rounding: the shares always add up to the payment. */
export function share(k: Known, id: Id, owes: { who: Id; n: number }[]): Rec[] {
  const d = new Draft(k), h = d.get(id), next = h && !isThing(h) ? sharedOut(d, h, owes) : undefined; if (!next) return []; d.set(next); return d.records();
}
/** The same payment with the shares of others in it, or nothing when they do not fit into it. */
export function sharedOut(d: Draft, h: Happening, owes: { who: Id; n: number }[]): Happening | undefined {
  const unit = h.effects.find((e) => e.kind === 'moves')?.unit, sum = owes.reduce((n, o) => n + o.n, 0); if (!unit || !owes.length || owes.some((o) => !Number.isSafeInteger(o.n) || o.n <= 0)) return undefined;
  const spent = h.effects.filter((e) => e.kind === 'moves' && d.isSpend(e.thing)).reduce((n, e) => n + e.n!, 0); if (sum > spent) return undefined;
  const rest = h.effects.filter((e) => !(e.kind === 'moves' && d.isSpend(e.thing))), hers = h.effects.filter((e) => e.kind === 'moves' && d.isSpend(e.thing));
  const left = spent === sum ? [] : rescale([{ thing: '', kind: 'moves', n: -spent, unit }, ...hers], spent - sum, unit).slice(1);
  return { ...h, effects: [...rest.map((e) => (e.kind === 'serves' && e.unit === unit ? { ...e, n: Math.min(e.n!, spent - sum) } : e)).filter((e) => e.n !== 0), ...left, ...owes.map((o): Effect => ({ thing: owedBy(d, o.who, unit), kind: 'moves', n: o.n, unit }))] };
}
/** What someone owes her: a line like any other, above zero while it is open. */
export function owedBy(d: Draft, who: Id, unit: string): Id {
  const id = d.free(`owed:${who}${unit === d.k.pack.unit ? '' : `-${unit.toLowerCase()}`}`);
  if (!d.get(id)) d.set({ id, role: 'line', name: `${d.thing(who)?.name ?? 'Someone'} owes me`, about: who, ...d.base(), via: 'said', line: { unit, shape: 'level', kind: 'loan', start: 0 } });
  return id;
}
