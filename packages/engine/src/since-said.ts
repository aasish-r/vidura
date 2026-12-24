// "Is Zorbix a medicine?", answered "No" after somebody had put it to another hour, moved one evening of it, ticked it or stopped it. The answer writes it down anew, as no
// medicine, and what they had done to it goes with it. Without that it rang at both hours, or came again after it was ticked (#86, rows 55 and 57).
import { canon, doseName, type Happening, isDose, isThing, occ, type Rec, type Rule, sameDose, type Id, type Thing } from '@vidura/core';
import type { Deed } from '@vidura/assistant';
import { oftenOf } from './doses.ts';
import { aboutOne, causedBy } from './twins.ts';
import type { Ctx } from './views/types.ts';

type Next = Rec | { id: Id; gone: true };
/** An hour of that medicine as the sentence said it, as it stands now, and its days that somebody ticked, left out or moved. */
interface Hour { said: Rule; now: Thing; days: Happening[] }
/** `goes`: all that the sentence had made of that medicine and that is there still. */
export interface Since { name: string; deeds: Deed[]; hours: Hour[]; goes?: Id[] }

/** What the button says, on the hours and the days that stand now. One that was stopped is not begun again. Nothing where the answer is about something else, or where nobody has touched it. */
export function sinceSaid(c: Ctx, id: Id, deeds: Deed[], had: Deed[]): Since | undefined {
  const name = deeds.some((d) => d.dose) ? undefined : aboutOne(deeds, had); if (!name) return undefined;
  const said = new Map<Id, Rule>(), called = new Map<Id, string>(); for (const x of causedBy(c, id)) for (const o of x.ops) { if (o.f === 'rule' && o.v) said.set(o.id, o.v as Rule); if (o.f === 'name' && o.v) called.set(o.id, o.v as string); }
  const hours = [...said].flatMap(([k, rule]): Hour[] => { const t = c.s.get(k); return t && isThing(t) && t.role === 'rhythm' && t.rule && isDose(c.s, t) && [called.get(k) ?? '', doseName(c.s, t), t.name].some((n) => sameDose(n, name)) ? [{ said: rule, now: t, days: c.s.touching(k).filter((x) => x.act === 'do' && x.thing === k && !!x.slot && (x.state !== 'planned' || !!x.moves?.length)) }] : []; }), renamed = (h: Hour) => !sameDose(h.now.name, name);
  if (!hours.some((h) => h.now.state === 'dropped' || canon(h.now.rule) !== canon(h.said) || h.days.length || renamed(h))) return undefined;
  const left = [...hours]; return { name, hours, deeds: deeds.flatMap((d) => {
    const i = left.findIndex((h) => h.said.at === d.when.at); if (i < 0) return [d]; const [hour] = left.splice(i, 1), { said: was, now } = hour, what = renamed(hour) ? under(d.what, name, now.name) : d.what; if (now.state === 'dropped') return []; if (canon(now.rule) === canon(was)) return [{ ...d, what }];
    const { until, ...often } = oftenOf(now.rule) ?? {}, { days: _, ...rest } = d, { untilDay: __, ...when } = d.when;
    return [{ ...rest, what, repeat: often.months ? 'monthly' as const : often.on ? 'weekly' as const : 'daily' as const, ...(Object.keys(often).length ? { days: often } : {}), when: { ...when, at: now.rule!.at, ...(until ? { untilDay: until } : {}) } }];
  }) };
}
/** The words with the new name in the place of the old one. */
const under = (what: string, was: string, name: string): string => { const i = what.toLowerCase().indexOf(was.toLowerCase()); return i < 0 ? name : what.slice(0, i) + name + what.slice(i + was.length); };

/** The same records, with what was done since. What it was before goes, all of it, or two would ring. */
export function withSince(c: Ctx, since: Since, recs: Next[]): Next[] {
  const out = [...recs], used = new Set<Id>();
  for (const h of [...since.hours].sort((a, b) => Number(a.now.state === 'dropped') - Number(b.now.state === 'dropped'))) {
    const i = out.findIndex((r) => 'role' in r && r.role === 'rhythm' && !used.has(r.id) && r.rule?.at === h.now.rule!.at), to = i < 0 ? undefined : out[i] as Thing;
    if (to) { used.add(to.id); out[i] = { ...to, rule: h.now.rule! }; }
    for (const x of h.days) { if (to) out.push({ ...x, id: occ(to.id, x.slot!), thing: to.id, effects: x.effects.filter((e) => e.unit !== 'dose') }); out.push({ id: x.id, gone: true }); }
  }
  const there = new Set(out.map((r) => r.id)); for (const id of new Set([...since.hours.map((h) => h.now.id).filter((i) => c.s.get(i)), ...since.goes ?? []])) if (!there.has(id)) out.push({ id, gone: true });
  return out;
}
/** "Only today", after somebody gave the medicine other days than the sentence that had moved it: their days stay, and every other day has the hour again that it had before (#86, row 58).
 *  Said as an evening out and under their change, so an Undo of theirs still finds it. Where they have said another hour as well, that one stands. */
export function hourBefore(c: Ctx, id: Id, ids: Id[]): void {
  for (const k of new Set(ids)) {
    const now = c.s.get(k), ours = causedBy(c, id).filter((x) => !c.s.undone(x.at)).flatMap((x) => x.ops.flatMap((o) => (o.id === k && o.f === 'rule' && o.v ? [{ at: x.at, o }] : []))), first = ours[0]?.o.was as Rule | undefined, last = ours.at(-1)?.o.v as Rule | undefined;
    if (!now || !isThing(now) || !now.rule || !first?.at || !last || first.at === last.at || now.rule.at !== last.at) continue; const by = c.s.wrote(k, 'rule');
    if (by && !ours.some((x) => x.at === by)) c.s.restate('vidura', k, 'rule', { ...now.rule, at: first.at }, by);
  }
}
