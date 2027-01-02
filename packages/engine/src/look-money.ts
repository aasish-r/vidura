// What a choice costs, as lines of a look ahead: which deposits it comes out of, and on which day the goal is reached then. All of it is arithmetic on what is planned already, and nothing is forecast.
import { addDays, type Day, dayNo, givesWay, type Happening, type Id, merge, path, type Proposal, standing, type Thing, weigh } from '@vidura/core';
import type { Away } from '@vidura/assistant';
import type { Says } from './ahead-lines.ts';
import { legsFor } from './deeds.ts';
import { L } from './lines.ts';
import { type LookLine, pickKey, picked, type Seen } from './look-lines.ts';
import type { Ctx } from './views/types.ts';

type Money = NonNullable<Away['spend']>;
/** The next deposits of this one, as far as they are needed. What `weigh` does by itself for the one fund that gives way. */
const fromFund = (c: Ctx, fund: Id, n: number): NonNullable<Proposal['deposit']> => {
  let left = n; return c.s.between(c.today, addDays(c.today, 200)).flatMap((h) => { const e = h.state === 'planned' ? h.effects.find((x) => x.thing === fund && x.kind === 'moves' && x.n! > 0) : undefined; if (!e || !left) return []; const k = Math.min(left, e.n!); left -= k; return [{ id: h.id, n: e.n! - k }]; });
};
/** On which day what is planned comes to the target, also after the day that was set. */
function reached(c: Ctx, t: Thing, does: Happening[]): { day?: Day; ends?: number } {
  const far = [t.target!.by, addDays(c.today, 400)].sort().at(-1)!, plan = merge(c.s, c.s.between(c.today, far), does), p = path(c.s, { ...t, target: { ...t.target!, by: far } }, c.today, plan), at = p?.points.find((x) => x.v >= t.target!.value)?.day, by = path(c.s, t, c.today, plan);
  return { ...(at ? { day: at } : {}), ...(by ? { ends: by.ends } : {}) };
}
const list = (xs: string[]): string => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : xs[0] ?? '');
/** Where the year is another one it is said. */
const long = (c: Ctx, say: Says, d: Day): string => (dayNo(d) - dayNo(c.today) < 300 ? say.day(d, true).replace(/^\p{L}+ /u, '') : c.f.day(d, { from: c.today }));

export function moneyLines({ c, l, a, say, turn }: Seen): LookLine[] {
  const spend = l.trip?.spend, [want] = l.wants; if (!spend || !want) return [];
  const { minor: n, currency: unit } = spend as Money, sum = (k: number) => c.f.money(k, unit), day = [want.at?.[0]?.start.slice(0, 10) ?? c.today, c.today].sort().at(-1)!, { one, among } = givesWay(c.s, unit, c.today), fund = one ?? among?.find((t) => t.id === picked(l, 'gives'));
  const account = c.s.things().find((t) => t.line?.kind === 'account' && t.line.unit === unit && !t.with), f = weigh(c.w, { label: '', add: [{ name: want.name, spend: n, unit, when: { day }, ...(account ? { from: account.id } : {}) }], ...(one ? {} : { deposit: fund ? fromFund(c, fund.id, n) : [] }) });
  const cuts = f.costs.flatMap((k) => (k.k === 'fund' && k.deposit ? [k] : [])), rest = n - cuts.reduce((m, k) => m + k.n, 0), deposits = f.does.filter((h) => cuts.some((k) => k.deposit === h.id)), out: LookLine[] = [];
  // Filed as if it had been said: which account, which kind of spending. It hangs on the first day away, once.
  const legs = legsFor(c, want.name, n, unit, turn, c.unit ?? unit), first = a.recs.find((r): r is Happening => 'when' in r && r.id === `${want.id}:1`), writes = [...legs.recs, ...(first ? [{ ...first, effects: legs.effects }] : []), ...f.does.filter((h) => !!c.s.get(h.id) || !!h.slot)];
  const known = f.unknown ? (f.unknown.read ? L.balanceOld(long(c, say, f.unknown.read)) : L.balanceNone) : '';
  if (among) out.push({ id: 'gives', area: 'money', name: sum(n), ask: say('whichGoal', { n: sum(n) }), opens: true, ways: among.slice(0, 4).map((t) => ({ key: pickKey('gives', t.id), label: t.name, on: fund?.id === t.id })) });
  if (fund && cuts.length) {
    const have = standing(c.s, fund, c.today)?.v, from = say(cuts.length > 1 ? 'outOfMany' : 'outOfOne', { n: sum(n - rest), x: list(cuts.map((k) => (cuts.length > 1 ? say('sumOn', { n: sum(k.n), d: long(c, say, k.due!) }) : long(c, say, k.due!)))) }), stays = have && have > 0 ? say('haveStays', { n: sum(have) }) : '', more = rest > 0 ? say('restFrom', { n: sum(rest) }) : '';
    const goal = c.s.find(fund.parent), name = goal?.role === 'goal' ? goal.name : fund.name, base = { id: 'goal', area: 'money' as const, of: [fund.id, ...(goal ? [goal.id] : [])], opens: true as const };
    const was = fund.target ? reached(c, fund, []) : {}, now = fund.target ? reached(c, fund, deposits) : {};
    // Where it would not be reached with the plan as it is either, no day is named: only what is missing from it.
    if (fund.target && (was.day || now.day)) {
      const by = fund.target.by, day_ = long(c, say, by), moved = was.day !== now.day;
      const end = now.day ? say(now.day < by ? 'stillBefore' : now.day === by ? 'justThen' : 'afterThat', { d: long(c, say, now.day), t: day_ }) : say('notReached', { n: sum(now.ends ?? 0), m: sum(fund.target.value), t: day_ });
      out.push({ ...base, name: say('reached', { x: name }), ...(moved || !now.day ? { ...(was.day ? { from: long(c, say, was.day) } : {}), to: now.day ? long(c, say, now.day) : say('notThen').toLowerCase(), cost: true as const, ...(now.day ? { says: say('waitsUntil', { x: name, d: long(c, say, now.day) }) } : {}) } : { stays: `${say('stays2').toLowerCase()},`, to: long(c, say, now.day) }), more: [from, more, stays, end, known].filter(Boolean).join(' ') });
    } else out.push({ ...base, name, to: say('less', { n: sum(n - rest) }), cost: true, more: [from, more, stays, fund.target && have === undefined ? say('notKnownYet', { x: name }) : '', known].filter(Boolean).join(' ') });
  } else if (account) out.push({ id: 'account', area: 'money', name: account.name, to: say('less', { n: sum(n) }), cost: true, of: [account.id], more: [say('noGoal', { n: sum(n) }), known].filter(Boolean).join(' ') });
  else out.push({ id: 'account', area: 'money', name: say('tripCosts', { x: want.name }), to: sum(n), more: L.balanceNone });
  // An account that would run dry by what is decided already: that is said, and it is no verdict.
  for (const k of f.costs) if (k.k === 'below') out.push({ id: `below:${k.account}`, area: 'money', name: c.s.find(k.account)?.name ?? '', to: say('shortOn', { n: sum(k.n), d: say.day(k.day, true) }), cost: true, opens: true, of: [k.account], more: say('shortMore') });
  if (out[0]) out[0].writes = writes; return out;
}
