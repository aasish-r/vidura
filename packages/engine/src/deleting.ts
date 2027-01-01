// "Delete" (docs/decisions/243): a task, something that repeats, an appointment or a note goes at once, on every device, with one Undo that brings all of it back.
// It is taken off and marked as deleted, and not forgotten yet: forgetting cannot be undone. When the days of the Undo are over, it is forgotten as anything else is (`leavings` in the core).
// What stands in a calendar and what somebody else holds are never deleted here. A medicine goes with all its hours and the line that counts its doses.
import { addDays, type Happening, type Id, isDose, isMoney, isNight, isThing, planOf, pulls, type Rec, type Thing, keptForThem, goesBy, FORMAT, isMemory, toCheck } from '@vidura/core';
import type { Done } from './api.ts';
import { ends, inCalendar, nameOf, spent as sumOf, turnNow } from './answers/rows.ts';
import { goesWith, happening, stillSaid, wordsBehind } from './commands.ts';
import { spoken } from './format.ts';
import { factText } from './answers/known.ts';
import { called } from './called.ts';
import { L } from './lines.ts';
import { isQuiet, line, mayWarn, warning } from './quiet.ts';
import { WENT, wentMark } from './reply.ts';
import { untold } from './untold.ts';
import type { Ctx } from './views/types.ts';
import { sentOf } from './went.ts';

/** One way to delete it. More than one: only this turn, or all of them, asked once in the place itself. */
export interface Way { id: Id; label: string; /** What is asked, where it is not simply which of them. */ ask?: string }
const mine = (c: Ctx, t: Thing): boolean => t.holder === undefined || t.holder === null || t.holder === c.w.me;
export const paid = (h: Happening): boolean => h.effects.some((e) => e.kind === 'moves');
/** May this be deleted by a tap? */
function open(c: Ctx, t: Thing): boolean {
  if (t.role === 'note') return true; if (!mine(c, t) || t.give === 'hold') return false;
  return t.role === 'task' || (t.role === 'rhythm' && t.by !== 'vidura' && t.via !== 'read' && (t.holder !== undefined || ends(t)));
}
/** An appointment that is nothing but itself: no payment, no reading, no night, and not from a calendar. */
export const alone = (c: Ctx, h: Happening | undefined): boolean => !!h && h.act === 'do' && !h.thing && !h.focus && h.via !== 'read' && h.via !== 'measured' && !inCalendar(h) && !isDose(c.s, h) && !isNight(c.s, h) && !h.effects.some((e) => e.kind === 'moves' || e.kind === 'reads');
const STOP = 'stop:', SURE = 'sure:';
/** Does a word of it warn of what somebody must not have? Then it is asked about before it goes. */
const asked = (t: Thing): string | undefined => (t.role !== 'note' ? undefined : warning(t) ? L.warnDel : isMemory(t) && mayWarn(t) ? L.mayWarnDel : undefined);
/** One payment or one sum that came in, as it was kept: what has moved, and nothing that is only planned. What somebody else holds is not ours to delete, and what somebody owes is asked about first, as ever: with it a debt would go. */
export const payment = (c: Ctx, h: Happening | undefined): boolean => !!h && h.act === 'do' && h.state === 'done' && !h.with && !h.lab && !inCalendar(h) && !isDose(c.s, h) && !isNight(c.s, h) && h.effects.some((e) => e.kind === 'moves' && isMoney(e.unit)) && !h.effects.some((e) => e.thing?.startsWith('owed:'));
/** Every hour of this medicine that is still on. */
const takes = (c: Ctx, t: Thing): Thing[] => [...c.s.things('rhythm')].filter((x) => x.state !== 'dropped' && isDose(c.s, x) && (t.serves ? x.serves === t.serves : x.id === t.id) && (x.rule?.until ?? '9') >= c.today);
/** How it can be deleted, for whoever draws it. `turn`: the one it was opened from. */
export function ways(c: Ctx, id: Id, turn?: Id): Way[] | undefined {
  const t = c.s.find(id), own = t ? undefined : happening(c, id); if (!t) return alone(c, own) || payment(c, own) ? [{ id, label: L.del }] : undefined; if (!open(c, t)) return undefined;
  // A medicine that is no longer taken is stopped, and stays in the history. Deleting is for one that was written down by mistake, and says what goes.
  if (isDose(c.s, t)) return [...(takes(c, t).length ? [{ id: `${STOP}${id}`, label: L.stopKeep, ask: L.pillDel }] : []), { id, label: L.delHistory }];
  const ask = asked(t); if (ask) return [{ id: `${SURE}${id}`, label: L.del, ask }];
  const from = turn ? happening(c, turn) : undefined, h = t.role !== 'rhythm' || t.state === 'dropped' ? undefined : from?.thing === id && from.state === 'planned' ? from : turnNow(c, t, true);
  return h ? [{ id: h.id, label: L.onlyOne(spoken(c.f, h.when.day, c.today)) }, { id, label: L.allOfThem }] : [{ id, label: L.del }];
}

/** All that goes with it, by the rules of forgetting: its hours, what was said on it, the files of a note, and a sentence that is the note itself. Money that moved stays, or an account would no longer add up. */
export function withIt(c: Ctx, id: Id, itself = true, by?: Id): Id[] {
  const t = c.s.find(id), pill = t && t.role === 'rhythm' && isDose(c.s, t) ? [...c.s.things('rhythm')].filter((x) => isDose(c.s, x) && (x.serves ? x.serves === t.serves : x.id === id)).map((x) => x.id) : [], own = [...new Set([id, ...pill, ...(pill.length && t!.serves ? [t!.serves] : [])].flatMap((x) => [x, ...goesWith(c, x)]))], all = [...own, ...own.flatMap((x) => { const r = c.s.get(x); return r && !isThing(r) && r.focus ? pulls(c.s, x).map((h) => h.id) : []; }), ...c.s.things('question').filter((q) => q.question?.of === id).map((q) => q.id)];
  return [...new Set(itself ? [...all, ...wordsBehind(c, all, by).itself] : all)];
}
const off = (c: Ctx, ids: Id[]): Rec[] => ids.flatMap((id) => { const r = c.s.asWritten(id); return r ? [{ ...r, gone: true as const, deleted: true as const } as Rec] : []; });
/** `also` of the command: what the answer before had named, and only of these kinds. A medicine is not among them: its history goes only where that was said. */
const among = (c: Ctx, id: Id): boolean => { const r = c.s.get(id); return !!r && !isDose(c.s, r) && (isThing(r) ? keptForThem(r) || open(c, r) : (r.act === 'said' || r.act === 'do') && !inCalendar(r)); };

/** Two devices deleted the same thing before they had met. Whoever takes one of the two back wants it to be there: the other one goes with it. */
export function backAll(c: Ctx, undone: string[]): void {
  const still = new Set(undone.flatMap((k) => c.s.history.get(k)?.ops.flatMap((o) => (o.f === 'deleted' && o.v === true && (c.s.asWritten(o.id)?.deleted) ? [o.id] : [])) ?? []));
  if (still.size) c.s.commit(c.w.me, [...still].map((id) => { const { gone: _, deleted: __, ...r } = c.s.asWritten(id)!; return r as Rec; }));
}

/** `by`: the sentence that asked for it. It stands behind the change, is never taken along itself, and its answer says when the thing is gone for good. */
/** "Is this right?", about a payment that a mail most likely told of. Yes: the question is gone. No: it goes like any payment that is deleted, and its mail does not bring it back. */
export function checked(c: Ctx, id: Id, right: boolean): Done {
  const h = c.s.get(id); if (!h || isThing(h) || !toCheck(h)) return { ok: false }; if (!right) return deleted(c, id);
  const ch = c.s.commit(c.w.me, [{ ...h, from: h.from!.map(({ maybe: _, ...s }) => s) }]); return { ok: true, change: ch.at };
}
export function deleted(c: Ctx, id: Id, also?: Id[], by?: Id, sure = false): Done {
  const end = by ? L.forGood : '', save = (recs: Rec[]): Done => { const at = c.s.commit(c.w.me, recs, by ? { from: by } : undefined); return at.ops.length ? { ok: true, change: at.at } : { ok: false }; };
  // That words of it once went to a model stays known, and nothing about them, as when something is forgotten: these words are forgotten later, when nobody asks any more.
  const take = (ids: Id[], more: Rec[] = []): Done => { const went = ids.some((x) => sentOf(c.s.get(x)).length > 0), d = save([...off(c, ids), ...more]); if (d.ok && went && !c.s.find(WENT)) c.s.commit('vidura', [wentMark()]); return d; };
  if (also) { const ids = also.filter((x) => among(c, x)), d = ids.length ? take([...new Set(ids.flatMap((x) => withIt(c, x, true, by)))]) : { ok: false }; return d.ok ? { ...d, line: L.deletedToo(ids.length) } : d; }
  if (id.startsWith(STOP)) { const t = c.s.find(id.slice(STOP.length)), all = t ? takes(c, t) : [], ids = new Set(all.map((x) => x.id)), d = save([...all.map((x) => ({ ...x, state: 'dropped' as const, closed: c.now })), ...c.s.between(c.today, addDays(c.today, 400)).filter((x) => ids.has(x.thing ?? '') && x.state === 'planned' && !!x.moves?.length).map((x) => ({ ...x, state: 'skipped' as const }))]); return d.ok ? { ...d, line: L.rings.off(t!.name) } : d; }
  if (id.startsWith(SURE)) return deleted(c, id.slice(SURE.length), undefined, by, true);
  const h = happening(c, id), of = c.s.find(h ? h.thing : id); if (inCalendar(h)) return { ok: false, line: L.inCalendar };
  // The task or the bill that it paid stays as it is: only the money is taken out of the sums.
  if (h && payment(c, h)) { const sum = sumOf(h), d = take(withIt(c, h.id, true, by)); return d.ok ? { ...d, line: [L.deleted([nameOf(c.s, h) || L.aPayment, sum && c.f.money(sum.n, sum.unit)].filter(Boolean).join(', ')), end].filter(Boolean).join(' ') } : d; }
  if (h && alone(c, h)) { const name = nameOf(c.s, h), who = untold(c, [h]), d = take(withIt(c, h.id, true, by)); return d.ok ? { ...d, line: [L.deleted(name), end, who !== undefined && L.untold(who)].filter(Boolean).join(' ') } : d; }
  if (!of || !open(c, of)) return { ok: false }; const ask = asked(of); if (ask && !sure) return { ok: false, line: ask };
  const hours = isDose(c.s, of) && of.serves ? c.s.things('rhythm').filter((t) => t.serves === of.serves) : [of], list = hours.flatMap((t) => c.s.touching(t.id).filter((x) => x.thing === t.id && x.act === 'do'));
  // Only this one: a turn that is left out. The rule goes on, and does not ask for that day again.
  if (h && of.role === 'rhythm') { const who = untold(c, [h]), d = h.state === 'planned' ? save([{ ...h, state: 'skipped' }]) : { ok: false }; return d.ok ? { ...d, line: [L.deletedOne(of.name, spoken(c.f, h.when.day, c.today)), who !== undefined && L.untold(who)].filter(Boolean).join(' ') } : d; }
  if (of.role === 'note') {
    const ids = withIt(c, of.id, true, by), all = new Set(ids), { left } = wordsBehind(c, ids, by), from = c.s.witnessedBy(of.id).filter((r) => !all.has(r.id) && among(c, r.id)), 
      // What was not to be brought up does not come up again because its memory is gone: the sentence behind it stays, and stays unsaid.
      hush = isMemory(of) && isQuiet(c, of) ? line(c, of).flatMap((t) => t.from ?? []).map((x) => c.s.get(x.id)).filter((r): r is Happening => !!r && !isThing(r) && !all.has(r.id)).map((r) => ({ ...r, quiet: true as const, format: FORMAT })) : [], d = take(ids, hush), said = stillSaid(c, left); if (!d.ok) return d;   // looked at afterwards, or what has just gone would be named as something that stays
    // What came from it stays, and that is said, with one button for all that the line has named.
    const made = left.flatMap((x) => c.s.witnessedBy(x.id)).filter((r) => !all.has(r.id) && among(c, r.id)), too = [...new Set([...left, ...made, ...from].map((r) => r.id))], names = [...new Set(from.map((r) => (isThing(r) ? r.name : nameOf(c.s, r))).filter(Boolean))];
    return { ...d, line: [L.deleted(of.sealed ? '' : keptForThem(of) ? goesBy(of.id, 'address') ? factText(c, of) : called(c, of) : of.name), end, names.length ? L.madeStays(names) : '', said?.text].filter(Boolean).join(' '), ...(too.length ? { too: { label: L.delToo(too.length), ids: too } } : {}) };
  }
  const done = list.filter((x) => x.state === 'done'), spent = done.filter((x) => !paid(x)), minutes = spent.reduce((n, x) => n + (x.when.minutes ?? 0), 0), stays = done.filter(paid);
  // A payment that stays keeps the name it had from the task, or it would stand in the entries without one.
  const pill = isDose(c.s, of), last = by && pill ? L.forGoodPill : end, plan = planOf(c.s, of), who = untold(c, list.filter((x) => x.state === 'planned')), d = take(withIt(c, of.id, false), stays.filter((x) => !x.text).map((x) => ({ ...x, text: of.name }))); if (!d.ok) return d;
  const rest = plan ? c.s.things('task').filter((t) => t.state !== 'done' && t.state !== 'dropped' && planOf(c.s, t)?.id === plan.id).length : 0;
  return { ...d, line: [pill ? L.deleted(of.name) : of.role === 'rhythm' ? L.deletedAll(of.name, spent.length) : L.deleted(of.name), pill ? L.historyToo : '', last, minutes && of.role === 'task' ? L.hoursGo(c.f.minutes(minutes)) : '', stays.length ? L.paidStays : '', plan ? L.planLeft(plan.name, rest) : '', who !== undefined && L.untold(who)].filter(Boolean).join(' ') };
}
