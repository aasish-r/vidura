// What is on record already of a payment that is said (proposal 045, #96). Only looked up here; whether it is the same, or takes the place of one, is asked before anything is filed.
import { addDays, type Day, dayNo, days as daysOf, dow, fold, type Id, isDose, type Rule, ruleOf, type Thing } from '@vidura/core';
import type { Deed, Paying } from '@vidura/assistant';
import { oftenOf } from './doses.ts';
import type { Ctx } from './views/types.ts';

/** A bill by its name alone: "the rent", "pay rent" and "rent for this month" are one. */
export const billName = (s: string): string => fold(s.toLowerCase().replace(/[^\p{L}\p{M}\p{N} ]/gu, ' ').split(/\s+/).filter((w) => w && !/^(?:the|my|our|for|this|months?|weeks?|of|bill|payment)$/.test(w)).sort().join(' ')) || fold(s);
const named = (s: string): string => billName(s.replace(/^\s*(?:to )?pay(?:ing)? (?=\S)/i, '').replace(/(?<!\p{L})(?:every|each|per|a)? ?(?:monthly|weekly|daily|yearly|months?|weeks?)(?!\p{L})/giu, ' ')) || billName(s);
/** Which way it goes, and how much, seen from an account. */
export function paysOf(c: Ctx, t: Thing): { out: boolean; n: number; unit: string } | undefined {
  const legs = (t.does ?? []).filter((e) => e.kind === 'moves'), kind = (id: Id) => c.s.find(id)?.line?.kind, to = legs.find((e) => e.n! > 0), from = legs.find((e) => e.n! < 0); if (!to || !from || !to.unit || kind(to.thing) === 'fund') return undefined;
  const own = (k?: string) => k === 'account' || k === 'cash'; return own(kind(to.thing)) === own(kind(from.thing)) ? undefined : { out: own(kind(from.thing)), n: to.n!, unit: to.unit };
}
const ends = (r: Rule): boolean => !!r.until && r.until === r.from, monthDay = (r: Rule): number => r.monthDay ?? +r.from.slice(8), week = (r: Rule): string => [...r.on?.length ? r.on : [dow(r.from)]].sort().join();
export const asOften = (a: Rule, b: Rule): boolean => a.freq === b.freq && (a.every ?? 1) === (b.every ?? 1);
const sameDays = (a: Rule, b: Rule): boolean => asOften(a, b) && (a.freq !== 'month' || monthDay(a) === monthDay(b)) && (a.freq !== 'week' || week(a) === week(b)), onIt = (r: Rule, d: Day): boolean => daysOf(r, d, d).length > 0;
const PERIOD = { day: 1, week: 7, month: 30.4 };
/** Are these two days for one and the same payment? In one month or one week they are, and where it comes less often, when they lie no further than half the time between two. Exactly half: an open one gives way, and one that is `paid` holds back no day that was said. */
export function oneTurn(r: Rule, a: Day, b: Day, paid = false): boolean {
  const n = r.every ?? 1, monday = (d: Day) => addDays(d, -((dow(d) + 6) % 7)); if (r.freq === 'month' ? a.slice(0, 7) === b.slice(0, 7) : r.freq === 'week' ? monday(a) === monday(b) : a === b) return true;
  const far = Math.abs(dayNo(a) - dayNo(b)), half = PERIOD[r.freq] * n / 2; return n > 1 && (far < half || (far === half && !paid));
}
/** Does what is open on this day give way to a payment that begins on that one, or does it stay to be paid? */
export const givesWay = (had: Rule, rule: Rule, open: Day, from: Day): boolean => open >= from || oneTurn(asOften(had, rule) ? had : { ...had, every: 1 }, open, from);
/** From when on these days count in the place of the ones on record. What has been paid is not due once more in the same month or week, and where it comes less often, not within half the time between two. */
function firstOf(c: Ctx, t: Thing, rule: Rule): Day {
  const paid = asOften(t.rule!, rule) ? c.s.touching(t.id).filter((h) => h.act === 'do' && h.thing === t.id && h.state === 'done' && h.slot && !onIt(rule, h.slot)).map((h) => h.slot!) : [];
  return daysOf(rule, rule.from, addDays(rule.from, 1200)).find((d) => !paid.some((s) => oneTurn(rule, s, d, true))) ?? rule.from;
}

export function paysNow(c: Ctx, sentence: Id, d: Deed): Paying[] {
  if (!d.repeat || !d.money) return []; const { minor, currency } = d.money, out = d.do !== 'receive';
  // "Paid Kiran 1500", read on the device alone, names nobody but what it was for.
  const people = c.s.things('person').filter((t) => t.id !== c.w.me), of = d.who ? d.who.id ?? '' : people.filter((t) => d.what && fold(t.name) === fold(d.what)).map((t) => t.id)[0], who = of ? c.s.find(of)?.name : undefined, bare = !d.what.trim() || (!d.who && !!who), said = bare ? '' : named(d.what);
  const rule = ruleOf(d, d.when.day ?? c.today), has = c.s.things('rhythm').filter((t) => {
    if (t.state === 'dropped' || t.state === 'done' || t.with || !t.rule || ends(t.rule) || (t.rule.until && t.rule.until < c.today) || isDose(c.s, t) || t.from?.[0]?.id === sentence) return false;
    const p = paysOf(c, t); if (!p || p.out !== out || p.unit !== currency) return false;
    // One name with two people is two. Where only one of them says whom it goes to, it may be the same, and that is asked.
    if (of !== undefined && t.about && t.about !== c.w.me && t.about !== of) return false;
    if (t.id === d.replaces) return true;   // it was named by a button, and may be called otherwise by now
    return bare ? !!of && t.about === of && (!!who && [`paid ${who}`, `from ${who}`].map(fold).includes(fold(t.name))) : named(t.name) === said;
  });
  return has.map((t): Paying => {
    const { n } = paysOf(c, t)!, r = t.rule!, { until: _, ...often } = oftenOf(r) ?? {}, ahead = c.s.between(c.today, addDays(c.today, 800)).filter((h) => h.thing === t.id && h.act === 'do' && h.state === 'planned').map((h) => ({ day: (h.slot ?? h.when.day) as Day, n: h.effects.find((e) => e.kind === 'moves' && e.n! > 0)?.n ?? n })).sort((a, b) => (a.day < b.day ? -1 : 1));
    // A rise from March on: until then it is the old sum, and that is said as well.
    const next = ahead.find((x) => x.n === n)?.day, early = ahead[0] && ahead[0].n !== n ? ahead[0] : undefined;
    // "The last day of the month", read in February, is the 28th. It is no other day than the 31st. "From March" keeps the 5th, and begins there.
    const day = d.when.day, short = !!day && !d.days?.monthDay && r.freq === 'month' && asOften(r, rule) && addDays(day, 1).endsWith('-03-01') && monthDay(r) > +day.slice(8), keeps = short || (!!d.anyDay && asOften(r, rule)), start = short ? day : d.when.month ? `${d.when.month}-01` : d.when.week ?? '', late = start && start < c.today ? c.s.between(start, c.today).filter((h) => h.thing === t.id && h.act === 'do' && h.state === 'planned' && !!h.slot && h.slot >= start).map((h) => h.slot!).sort()[0] : undefined, first = keeps ? late ?? ahead.find((x) => x.day >= start)?.day ?? ahead[0]?.day ?? firstOf(c, t, r) : firstOf(c, t, rule);
    // What is to be paid before the new one begins stays, and that is said.
    const stays = ahead.some((x) => !givesWay(r, rule, x.day, first));
    const same = n === minor && (keeps || (sameDays(r, rule) && ((r.every ?? 1) === 1 || !next || onIt(rule, next)) && (!day || !next || (early ? day >= next : day <= next)))) && (!d.when.untilDay || d.when.untilDay === r.until) && (!d.when.at || d.when.at === r.at) && (of === undefined || t.about === of);
    return { id: t.id, name: t.name, money: { minor: n, currency }, often, first, ...(next ? { next } : {}), ...(early ? { before: { money: { minor: early.n, currency }, day: early.day } } : {}), ...(r.until ? { until: r.until } : {}), ...(same ? { same: true as const } : {}), ...(keeps ? { keeps: true as const } : {}), ...(stays ? { stays: true as const } : {}) };
  });
}
