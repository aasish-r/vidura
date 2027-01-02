// What the one reader is given from the records (#192), and which record each sign stands for. Lists, and no reading of what was said. What is sealed, and what somebody else wrote, is never on them.
import { addDays, callsOf, type Happening, type Id, instant, isDose, isThing, nicks, type Thing, keptForThem } from '@vidura/core';
import type { OnRoad } from '@vidura/assistant';
import { unsaid } from './quiet.ts';
import { once } from './answers/rows.ts';
import { hushed } from './hush.ts';
import type { OnRecord } from './medicines.ts';
import { covered, replyOf } from './reply.ts';
import { causedBy } from './twins.ts';
import type { Ctx } from './views/types.ts';

const FRESH = 30, DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
/** `said`: the sentences before this one, the newest last. `meds`: the medicines as they are listed in medicines.ts. */
export function onRoad(c: Ctx, home: { currency: string; hours?: string }, said: Happening[], meds: OnRecord[]): OnRoad {
  // What a no came after does not go along with the next sentence either: the later yes was not about it.
  const last = said.filter((h) => covered(c.s, h));
  const is: OnRoad['is'] = new Map(), things = [...c.s.things()].filter((t) => t.state !== 'done' && t.state !== 'dropped' && !t.sealed && !t.with && t.via !== 'read' && t.name), sign = (mark: string, all: { ids: Id[]; name: string; calls?: string[]; hold?: true; goal?: true; aim?: true }[]) => { for (const [i, x] of all.entries()) is.set(`${mark}${i + 1}`, x); };
  const people = things.filter((t) => t.role === 'person' && t.id !== c.w.me), goals = things.filter((t) => t.role === 'goal' || t.role === 'project'), fund = (g: Thing) => things.find((l) => l.parent === g.id && l.line?.kind === 'fund');
  // What they count or measure, so that "up five times in the night" finds its own line.
  const lines = things.filter((t) => t.role === 'line' && t.line?.kind !== 'fund' && t.line?.unit !== 'dose' && !t.about && ['count', 'min', 'g', 'm'].includes(t.line?.unit ?? '')).slice(0, 12);
  const named = (x: Happening | Thing): string => (isThing(x) ? x.name : x.text ?? c.s.find(x.thing)?.name ?? ''), planned = c.s.between(c.today, addDays(c.today, 180)).filter((h) => h.act === 'do' && h.state === 'planned' && h.via !== 'read' && !isDose(c.s, h) && !!named(h)), seen = new Set<Id>();
  // What has a day comes first, the nearest half year, and each thing stands once: with its next day. Room is left for what has none.
  // Hours for some days only, and those that begin later, stand under the usual ones: it is one work, and the day says which hours are meant (`drop` and `move` in deeds.ts).
  const usual = things.find((t) => t.give === 'hold' && !t.forDays && (t.rule?.until ?? '9') >= c.today)?.id, open: { id: Id; name: string; note?: string }[] = []; for (const h of planned) { if (open.length === 26) break; const t = c.s.find(h.thing), id = t?.forDays || (t?.give === 'hold' && t.rule!.from > c.today) ? usual ?? t.id : t ? t.id : h.id; if (seen.has(id)) continue; seen.add(id); open.push({ id, name: named(h), note: `${h.when.day}${h.when.start ? ` ${h.when.start.slice(11, 16)}` : ''}${c.s.find(h.thing)?.rule ? ', comes again' : ''}` }); }
  for (const t of things.filter((x) => (x.role === 'task' || (x.role === 'rhythm' && x.give !== 'hold' && x.serves !== 'sleep' && !isDose(c.s, x))) && !seen.has(x.id)).sort((a, b) => ((a.made ?? '') < (b.made ?? '') ? 1 : -1))) open.push({ id: t.id, name: t.name, ...(t.due?.day ? { note: `by ${t.due.day}` } : {}) });
  sign('P', people.map((p) => ({ ids: [p.id], name: p.name, calls: callsOf(p, people) }))); sign('M', meds.map((m) => ({ ids: m.of.length ? m.of.map((t) => t.id) : [m.line], name: m.called }))); sign('T', open.map((t) => ({ ids: [t.id], name: t.name, ...(c.s.find(t.id)?.give === 'hold' ? { hold: true as const } : {}), ...(c.s.find(t.id)?.role === 'task' ? { todo: true as const } : {}) }))); sign('G', goals.map((g) => { const f = fund(g), l = f ?? things.find((x) => x.role === 'line' && x.parent === g.id && x.target); return { ids: l ? [l.id, g.id] : [g.id], name: g.name, ...(f ? { goal: true as const } : {}), ...(l?.target ? { aim: true as const } : {}) }; }).concat(lines.map((t) => ({ ids: [t.id], name: t.name, ...(t.target ? { aim: true as const } : {}) }))));
  const doses = c.s.between(c.today, c.today).filter((h) => h.act === 'do' && !!h.slot && isDose(c.s, h)), now = c.now.slice(0, 16);
  return { is, before: last.flatMap((h) => [h.id, ...causedBy(c, h.id).flatMap((x) => x.ops.map((o) => o.id))]), on: {
    now, currency: home.currency, ...(home.hours ? { hours: home.hours } : {}), people: people.map((p) => ({ name: p.name, ...((also) => (also.length ? { also } : {}))(nicks(p)), ...(p.text ? { is: p.text } : {}) })),
    medicines: meds.map((m) => { const mine = doses.filter((h) => m.of.some((t) => t.id === h.thing)), e = m.is.every; return { name: [m.is.name, m.is.dose].filter(Boolean).join(', '), ...(m.is.whoName ? { whose: m.is.whoName } : {}), times: m.is.times, ...(m.is.needed ? { days: 'only when needed' } : m.is.on.length || e ? { days: [m.is.on.map((d) => DAYS[d]).join(', '), e ? `every ${e.n} ${e.unit}` : ''].filter(Boolean).join(', ') } : {}), ...(m.is.until ? { until: m.is.until, ...(m.of.length && m.of.every(once) ? { once: true as const } : {}) } : {}), ...(m.is.next ? { next: `from ${m.is.next.from} at ${m.is.next.times.join(' and ')}` } : {}), ...(mine.length ? { today: mine.map((h) => `${(h.when.start ?? '').slice(11, 16)} ${h.state === 'done' ? 'taken' : h.state === 'skipped' ? 'left out' : 'not marked'}`.trim()).join(', ') } : {}) }; }),
    open: open.map(({ name, note }) => ({ name, ...(note ? { note } : {}) })), goals: goals.map((g) => ({ name: g.name, ...(fund(g) ? { note: 'money is put aside for it' } : {}) })).concat(lines.map((t) => ({ name: t.name, note: 'they keep a count or a measure of it' }))), before: last.flatMap((h) => told(c, h)),
  } };
}
/** One turn of the last half hour in a line. What came of a bad day, or was a note or put one right, says only that there was one. */
function told(c: Ctx, h: Happening): string[] {
  const r = replyOf(h); if (!h.text || !h.when.start || !r || hushed(h) || unsaid(c, h) || r.state === 'reading' || instant(c.now, c.w.zone) - instant(h.when.start, c.w.zone) > FRESH) return []; if (r.deeds?.some((d) => d.do === 'note' || d.do === 'words' || (c.s.find(d.id)?.role === 'note' && !keptForThem(c.s.find(d.id))))) return ['They wrote a note.'];
  // What came from a calendar, a mail or a statement is not told on, also not as the answer to a question about it.
  const read = (r.show ?? []).some((x) => c.s.get(x)?.via === 'read') || c.s.between(addDays(c.today, -7), addDays(c.today, 60)).some((x) => x.via === 'read' && (x.text?.length ?? 0) > 3 && (r.line ?? '').includes(x.text!));
  if (read) return [`They said: ${h.text}. Vidura answered from their calendar or papers`];
  // What a group is called, who is in it and what stands there does not go along: only what this person said themselves.
  if (r.ofGroup || r.from?.length || (typeof r.change === 'string' && r.change.startsWith('shelf:')) || r.leads || r.question?.options.some((x) => 'shares' in x || 'leads' in x)) return [`They said: ${h.text}. Vidura ${r.question && !r.change ? 'asked something, and nothing of it is written down yet' : 'did it'}`];
  // A plan that is on the screen and not kept: what comes next may be about it ("it takes 20 hours"). It stands before their words, because a long line is cut at its end.
  if (r.look && !r.look.kept && !r.look.left) return [`They are looking at a plan, which shows what this does to their days, and Vidura asked whether to keep it. ${r.look.task ? 'It is on their list without its hours' : 'Nothing of it is written down yet'}. They said: ${h.text}`];
  // A note is never told on by its name, and the answer names what was deleted.
  if (/"delete"/.test(JSON.stringify(r))) return [`They said: ${h.text}. Vidura ${r.change ? c.s.undone(r.change as never) ? 'put it back' : 'deleted it' : 'asked'}`];
  return [`They said: ${h.text}${r.change && !c.s.undone(r.change as never) ? '' : r.state === 'asking' ? '. Nothing of it is written down yet' : ''}. Vidura ${r.question ? `asked: ${r.question.text}` : `answered: ${r.line ?? 'done'}`}`];
}
