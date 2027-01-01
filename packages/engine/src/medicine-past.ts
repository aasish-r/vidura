// What somebody took before (docs/decisions/255): for their medical history, no medicine is ever lost. There is no list of its own. One that ends stays on record as ended, and when its hour, its days or its amount change for good, what stood before stays beside it in the same way, with its dates. Nothing here rings.
import { addDays, canon, type Day, fold, type Id, isDose, keptCopy, type Rule, stoodAs, type Thing } from '@vidura/core';
import { ruleText } from './answers/rows.ts';
import { upper } from './format.ts';
import { L } from './lines.ts';
import { onRecord } from './medicines.ts';
import type { Ctx } from './views/types.ts';

const amountIn = (name: string): string => name.split(', ').slice(1).join(', '), plan = ({ from: _, until: __, minutes: ___, ...r }: Rule): string => canon(r);
/** What a changed record said before, as an ended one of its own, and the changed one, which names it: so each has its own days. Undefined where nothing of it has been taken yet, or where only its end or the spelling of its name is another one. */
export function asItStood(c: Ctx, next: Thing, id: () => Id): [Thing, Thing] | undefined {
  const was = c.s.find(next.id); if (!was?.rule || !next.rule || !isDose(c.s, was) || was.state === 'dropped' || next.state === 'dropped' || was.rule.from > c.today || (plan(was.rule) === plan(next.rule) && amountIn(was.name) === amountIn(next.name))) return undefined;
  // Changed on its very first day, and a dose of that day is marked: that one was of the old plan.
  const begun = startOf(c, was), last = begun < c.today ? addDays(c.today, -1) : c.today; if (begun >= c.today && !c.s.touching(was.id).some((h) => h.thing === was.id && h.state === 'done' && (h.slot ?? h.when.day) === c.today && stoodAs(c.s, h)?.id === was.id)) return undefined;
  const before: Thing = { ...was, id: id(), state: 'dropped', closed: c.now, rule: { ...was.rule, until: was.rule.until && was.rule.until < last ? was.rule.until : last } }; return [before, { ...next, replaces: before.id }];
}
/** The first day of a record: where it took over from another one, the day after that. */
function startOf(c: Ctx, t: Thing): Day { const last = t.replaces && c.s.find(t.replaces)?.rule?.until; return last && last >= t.rule!.from ? addDays(last, 1) : t.rule!.from; }
/** Since when it is taken as it is taken now, all its hours together. Undefined where nobody said it. */
export const sinceOf = (c: Ctx, of: Thing[]): Day | undefined => { const now = of.filter((t) => t.rule!.from <= c.today || of.every((x) => x.rule!.from > c.today)); return now.some((t) => t.guessed?.includes('from')) ? undefined : now.map((t) => startOf(c, t)).sort().at(-1); };
/** One stretch of days on which a medicine was taken alike. `from`, `to`: missing where nobody said it. */
export interface Course { line: Id; id: Id; name: string; who: Id | ''; whoName: string; often: string; from?: Day; to?: Day; /** Their own words about it, and why it ended, where they said so. */ words?: string; /** It is still on record as taken, and this is how it was before. */ still: boolean }
/** All that is over, the latest first: what has ended, and how the ones of today were before. */
export function takenBefore(c: Ctx): Course[] {
  const now = new Set(onRecord(c).map((m) => m.line)), by = new Map<string, { all: Thing[]; from: Day; to: Day }>();
  for (const t of c.s.things('rhythm')) {
    if (!t.rule || !isDose(c.s, t)) continue; const from = startOf(c, t), shut = t.state === 'dropped' ? t.closed?.slice(0, 10) ?? c.today : undefined, ends = [t.rule.until, shut && (shut > from ? addDays(shut, -1) : shut)].filter((x): x is Day => !!x).sort()[0]; if (!ends || (ends >= c.today && !shut) || ends < from) continue;
    // Two hours of one medicine over the same days are one stretch. One that was set and stopped on one day was never taken, unless a dose is marked.
    if (shut && shut <= from && !c.s.touching(t.id).some((h) => h.thing === t.id && h.state === 'done') && !c.s.things('rhythm').some((n) => n.replaces === t.id && keptCopy(c.s, t)) /* one that was changed on its first day stands beside the other only because a dose was marked */) continue;
    const k = canon([t.serves ?? t.id, t.name, from, ends, { ...t.rule, at: '', from: '', until: '' }]), had = by.get(k); if (had) had.all.push(t); else by.set(k, { all: [t], from, to: ends });
  }
  const out = [...by.values()].map(({ all, from, to }): Course => {
    const t = all[0], who = t.about && t.about !== c.w.me ? t.about : '', hours = [...new Set(all.flatMap((x) => x.rule!.at ?? []))].sort(), words = all.find((x) => x.text)?.text, unknown = new Set(t.guessed);
    return { line: t.serves ?? t.id, id: t.id, name: t.name, who, whoName: who ? c.s.find(who)?.name ?? '' : '', often: unknown.has('rule') ? '' : from === to && t.rule!.until === t.rule!.from ? [L.onceOnly, ...hours.map((x) => c.f.clock(x))].join(' at ') : [ruleText(c, t.rule!), hours.map((x) => c.f.clock(x)).join(' and ')].filter(Boolean).join(' at '), ...(unknown.has('from') ? {} : { from }), ...(unknown.has('until') ? {} : { to }), ...(words ? { words } : {}), still: now.has(t.serves ?? t.id) };
  });
  // One for when it is needed has no days of its own: only the day on which it ended is known.
  for (const t of c.s.things('line')) if (t.line?.unit === 'dose' && t.state === 'done' && t.closed && !now.has(t.id) && !out.some((x) => x.line === t.id)) out.push({ line: t.id, id: t.id, name: t.name, who: t.about && t.about !== c.w.me ? t.about : '', whoName: t.about && t.about !== c.w.me ? c.s.find(t.about)?.name ?? '' : '', often: L.whenNeeded, to: t.closed.slice(0, 10), still: false });
  return out.sort((a, b) => ((a.to ?? '') < (b.to ?? '') ? 1 : -1));
}
/** "Mar to May 2025" where whole months were said, else the two days. What nobody said is called unknown. */
export function datesOf(c: Ctx, x: Pick<Course, 'from' | 'to'>): string {
  if (!x.from && !x.to) return L.datesUnknown; const last = (d: Day) => addDays(d, 1).endsWith('-01'), months = (!x.from || x.from.endsWith('-01')) && (!x.to || last(x.to)) && !!(x.from ?? x.to) && (x.from ?? x.to)!.slice(0, 7) < c.today.slice(0, 7), year = (d: Day) => ` ${d.slice(0, 4)}`, one = (d: Day) => (months ? `${c.f.month(d)}${year(d)}` : `${+d.slice(8)} ${c.f.month(d)}${year(d)}`);
  if (!x.from) return L.untilOnly(one(x.to!)); if (!x.to) return L.fromOnly(one(x.from)); const [a, b] = [one(x.from), one(x.to)]; return a === b ? a : x.from.slice(0, 4) === x.to.slice(0, 4) ? `${a.slice(0, -5)} to ${b}` : `${a} to ${b}`;
}
/** Whatever was taken in those days, and what nobody knows the days of, told from the records. */
export function takenIn(c: Ctx, from: Day, to: Day, who?: string): string[] {
  const before = takenBefore(c).filter((x) => (x.from ?? '') <= to && (x.to ?? '9') >= from), now = onRecord(c).filter((m) => !m.is.needed).map((m) => ({ ...m, since: sinceOf(c, m.of)! })).filter((m) => m.since <= to);
  return [...now.map((m) => ({ who: m.is.whoName, line: `${upper(m.called)}, ${ruleText(c, m.of[0].rule!)} at ${m.is.times.map((t) => c.f.clock(t)).join(' and ')}, ${L.sinceOn(datesOf(c, { from: m.since, to: m.since }))}` })), ...before.map((x) => ({ who: x.whoName, line: [x.name, x.often, datesOf(c, x)].filter(Boolean).join(', ') }))].filter((x) => !who || fold(x.who) === fold(who)).map((x) => x.line);
}
