// What is on record already of a payment that is said (proposal 045, #96). Only looked up here; whether it is the same, or takes the place of one, is asked before anything is filed.
import { addDays, type Day, days as daysOf, dow, fold, type Id, isDose, type Rule, ruleOf, type Thing } from '@vidura/core';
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
const sameDays = (a: Rule, b: Rule): boolean => a.freq === b.freq && (a.every ?? 1) === (b.every ?? 1) && (a.freq !== 'month' || monthDay(a) === monthDay(b)) && (a.freq !== 'week' || week(a) === week(b));

export function paysNow(c: Ctx, sentence: Id, d: Deed): Paying[] {
  if (!d.repeat || !d.money) return []; const { minor, currency } = d.money, task = d.do === 'task' || d.do === 'event', out = d.do !== 'receive';
  // "Paid Kiran 1500", read on the device alone, names nobody but what it was for.
  const people = c.s.things('person').filter((t) => t.id !== c.w.me), of = d.who ? d.who.id ?? '' : people.filter((t) => d.what && fold(t.name) === fold(d.what)).map((t) => t.id)[0], who = of ? c.s.find(of)?.name : undefined, bare = !d.what.trim() || (!d.who && !!who), said = bare ? '' : named(d.what);
  const rule = ruleOf(d, d.when.day ?? c.today);
  const has = c.s.things('rhythm').filter((t) => {
    if (t.state === 'dropped' || t.state === 'done' || t.with || !t.rule || ends(t.rule) || (t.rule.until && t.rule.until < c.today) || isDose(c.s, t) || t.from?.[0]?.id === sentence || (task && t.give !== 'move' && t.give !== 'fixed')) return false;
    const p = paysOf(c, t); if (!p || p.out !== out || p.unit !== currency) return false;
    // One name with two people is two. Where only one of them says whom it goes to, it may be the same, and that is asked.
    if (of !== undefined && t.about && t.about !== c.w.me && t.about !== of) return false;
    return bare ? !!of && t.about === of && (!!who && [`paid ${who}`, `from ${who}`].map(fold).includes(fold(t.name))) : named(t.name) === said;
  });
  return has.map((t): Paying => {
    const p = paysOf(c, t)!, r = t.rule!, { until: _, ...often } = oftenOf(r) ?? {}, next = c.s.between(c.today, addDays(c.today, 400)).filter((h) => h.thing === t.id && h.act === 'do' && h.state === 'planned').map((h) => (h.slot ?? h.when.day) as Day).sort()[0];
    const loose = !!d.anyDay && r.freq === rule.freq && (r.every ?? 1) === 1 && (rule.every ?? 1) === 1, days = loose || (sameDays(r, rule) && ((r.every ?? 1) === 1 || !next || daysOf(rule, next, next).length > 0));
    return { id: t.id, name: t.name, money: { minor: p.n, currency: p.unit }, often, ...(next ? { next } : {}), ...(r.until ? { until: r.until } : {}), ...(p.n === minor && days && (!d.when.untilDay || d.when.untilDay === r.until) && (!d.when.at || d.when.at === r.at) && (!d.when.day || d.anyDay || !next || d.when.day <= next) && (of === undefined || t.about === of) ? { same: true as const } : {}) };
  });
}
