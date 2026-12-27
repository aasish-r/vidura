// What the one reader is given from the records (#192), and which record each sign stands for. Lists, and no reading of what was said. What is sealed, and what somebody else wrote, is never on them.
import { addDays, type Happening, type Id, instant, isDose, isThing, type Thing } from '@vidura/core';
import type { OnRoad } from '@vidura/assistant';
import type { OnRecord } from './medicine-card.ts';
import { replyOf } from './reply.ts';
import { causedBy } from './twins.ts';
import type { Ctx } from './views/types.ts';

const FRESH = 30, DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
/** `last`: the sentences before this one, the newest last. `meds`: the medicines as their card knows them, so that both give them the same signs. */
export function onRoad(c: Ctx, home: { currency: string; hours?: string }, last: Happening[], meds: OnRecord[]): OnRoad {
  const is: OnRoad['is'] = new Map(), things = [...c.s.things()].filter((t) => t.state !== 'done' && t.state !== 'dropped' && !t.sealed && !t.with && t.via !== 'read' && t.name), sign = (mark: string, all: { ids: Id[]; name: string; goal?: true }[]) => { for (const [i, x] of all.entries()) is.set(`${mark}${i + 1}`, x); };
  const people = things.filter((t) => t.role === 'person' && t.id !== c.w.me), goals = things.filter((t) => t.role === 'goal' || t.role === 'project'), fund = (g: Thing) => things.find((l) => l.parent === g.id && l.line?.kind === 'fund');
  // What they count or measure, so that "up five times in the night" finds its own line.
  const lines = things.filter((t) => t.role === 'line' && t.line?.kind !== 'fund' && t.line?.unit !== 'dose' && !t.about && ['count', 'min', 'g', 'm'].includes(t.line?.unit ?? '')).slice(0, 12);
  const named = (x: Happening | Thing): string => (isThing(x) ? x.name : x.text ?? c.s.find(x.thing)?.name ?? ''), planned = c.s.between(c.today, addDays(c.today, 180)).filter((h) => h.act === 'do' && h.state === 'planned' && h.via !== 'read' && !isDose(c.s, h) && !!named(h)), seen = new Set<Id>();
  // What has a day comes first, the nearest half year, and each thing stands once: with its next day. Room is left for what has none.
  const open: { id: Id; name: string; note?: string }[] = []; for (const h of planned) { if (open.length === 26) break; const id = h.thing && c.s.find(h.thing) ? h.thing : h.id; if (seen.has(id)) continue; seen.add(id); open.push({ id, name: named(h), note: `${h.when.day}${h.when.start ? ` ${h.when.start.slice(11, 16)}` : ''}${c.s.find(h.thing)?.rule ? ', comes again' : ''}` }); }
  for (const t of things.filter((x) => (x.role === 'task' || (x.role === 'rhythm' && x.give !== 'hold' && x.serves !== 'sleep' && !isDose(c.s, x))) && !seen.has(x.id)).sort((a, b) => ((a.made ?? '') < (b.made ?? '') ? 1 : -1))) open.push({ id: t.id, name: t.name, ...(t.due?.day ? { note: `by ${t.due.day}` } : {}) });
  sign('P', people.map((p) => ({ ids: [p.id], name: p.name }))); sign('M', meds.map((m) => ({ ids: m.of.map((t) => t.id), name: m.called }))); sign('T', open.map((t) => ({ ids: [t.id], name: t.name }))); sign('G', goals.map((g) => { const f = fund(g); return { ids: [f?.id ?? g.id], name: g.name, ...(f ? { goal: true as const } : {}) }; }).concat(lines.map((t) => ({ ids: [t.id], name: t.name }))));
  const doses = c.s.between(c.today, c.today).filter((h) => h.act === 'do' && !!h.slot && isDose(c.s, h)), now = c.now.slice(0, 16);
  return { is, before: last.flatMap((h) => [h.id, ...causedBy(c, h.id).flatMap((x) => x.ops.map((o) => o.id))]), on: {
    now, currency: home.currency, ...(home.hours ? { hours: home.hours } : {}), people: people.map((p) => ({ name: p.name, ...(p.text ? { is: p.text } : {}) })),
<<<<<<< HEAD
    medicines: meds.map((m) => { const mine = doses.filter((h) => m.of.some((t) => t.id === h.thing)), e = m.is.every; return { name: [m.is.name, m.is.dose].filter(Boolean).join(' '), ...(m.is.whoName ? { whose: m.is.whoName } : {}), times: m.is.times, ...(m.is.on.length || e ? { days: [m.is.on.map((d) => DAYS[d]).join(', '), e ? `every ${e.n} ${e.unit}` : ''].filter(Boolean).join(', ') } : {}), ...(m.is.until ? { until: m.is.until } : {}), ...(mine.length ? { today: mine.map((h) => `${(h.when.start ?? '').slice(11, 16)} ${h.state === 'done' ? 'taken' : h.state === 'skipped' ? 'left out' : 'not marked'}`.trim()).join(', ') } : {}) }; }),
    open: open.map(({ name, note }) => ({ name, ...(note ? { note } : {}) })), goals: goals.map((g) => ({ name: g.name, ...(fund(g) ? { note: 'money is put aside for it' } : {}) })).concat(lines.map((t) => ({ name: t.name, note: 'they keep a count or a measure of it' }))), before: last.flatMap((h) => told(c, h)),
=======
    medicines: meds.map((m) => { const mine = doses.filter((h) => m.of.some((t) => t.id === h.thing)), e = m.is.every; return { name: [m.is.name, m.is.dose].filter(Boolean).join(', '), ...(m.is.whoName ? { whose: m.is.whoName } : {}), times: m.is.times, ...(m.is.needed ? { days: 'only when needed' } : m.is.on.length || e ? { days: [m.is.on.map((d) => DAYS[d]).join(', '), e ? `every ${e.n} ${e.unit}` : ''].filter(Boolean).join(', ') } : {}), ...(m.is.until ? { until: m.is.until } : {}), ...(mine.length ? { today: mine.map((h) => `${(h.when.start ?? '').slice(11, 16)} ${h.state === 'done' ? 'taken' : h.state === 'skipped' ? 'left out' : 'not marked'}`.trim()).join(', ') } : {}) }; }),
    open: open.map(({ name, note }) => ({ name, ...(note ? { note } : {}) })), goals: goals.map((g) => ({ name: g.name, ...(fund(g) ? { note: 'money is put aside for it' } : {}) })), before: last.flatMap((h) => told(c, h)),
>>>>>>> origin/main
  } };
}
/** One turn of the last half hour in a line. What came of a bad day, or was a note, says only that there was one. */
function told(c: Ctx, h: Happening): string[] {
  const r = replyOf(h); if (!h.text || !h.when.start || !r || r.state === 'care' || r.state === 'reading' || instant(c.now, c.w.zone) - instant(h.when.start, c.w.zone) > FRESH) return []; if (r.deeds?.some((d) => d.do === 'note' || d.do === 'words')) return ['They wrote a note.'];
  // What came from a calendar, a mail or a statement is not told on, also not as the answer to a question about it.
  const read = (r.show ?? []).some((x) => c.s.get(x)?.via === 'read') || c.s.between(addDays(c.today, -7), addDays(c.today, 60)).some((x) => x.via === 'read' && (x.text?.length ?? 0) > 3 && (r.line ?? '').includes(x.text!));
  if (read) return [`They said: ${h.text}. Vidura answered from their calendar or papers`];
  return [`They said: ${h.text}${r.change && !c.s.undone(r.change as never) ? '' : r.state === 'asking' ? '. Nothing of it is written down yet' : ''}. Vidura ${r.question ? `asked: ${r.question.text}` : `answered: ${r.line ?? 'done'}`}`];
}
