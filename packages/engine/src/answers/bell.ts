import type { Asks } from '../api.ts';
import { addDays, type Future, instant, isThing, noDay, type Rec, sideOf, type Thing, tooNew, wallAt, weigh, livedOn, digitsOf } from '@vidura/core';
import { type Asked, judge } from '@vidura/assistant/habit';
import { count } from '@vidura/assistant/lines';
import type { TaskViews } from '../views/tasks.ts';
import type { Ctx, Impl } from '../views/types.ts';
import { spoken, upper } from '../format.ts';
import { L, SEALS } from '../lines.ts';
import { READ } from '../opens.ts';
import { paysOf } from '../pays.ts';
import { sealedValues } from '../sealed.ts';
import { askApart } from '../apart.ts';
import { title } from '../commands.ts';
import { BOTH, notes } from '../both-said.ts';
import { futureCard } from './futures.ts';
import { taskRow } from './rows.ts';
import { type OpenLook, openLooks } from '../look-open.ts';

export const ASIDE = 'aside';
/** One day of the coach's step. */
export const stepDayId = (step: Thing, day: string): string => `${step.id}@${day}`;
/** Whether the step in play was kept is asked in the evening of its day, once, and never the day after: a day nobody spoke of stays unknown. */
export function stepTonight(c: Ctx): Thing | undefined { if (!c.coach || (c.now.slice(0, 10) === c.today && c.now.slice(11) < '20:00')) return undefined; const s = c.s.things('rhythm').find((r) => r.by === 'vidura' && r.state === 'open' && !!r.rule && r.rule.from <= c.today && !!c.s.find(r.serves)?.line), h = s && c.s.get(stepDayId(s, c.today)); return s && !(h && !isThing(h) && h.state !== 'planned') ? s : undefined; }
/** What a record that cannot be worked out was: its own words, or else the sentence it came from. */
export function asideWords(c: Ctx, r: Rec): string { const o = r as unknown as Record<string, unknown>, own = [o.text, o.name].find((x) => typeof x === 'string' && x.trim()), from = Array.isArray(r.from) ? c.s.get(String((r.from[0] as { id?: unknown } | undefined)?.id)) : undefined; return String(own ?? (from && !isThing(from) ? from.text : undefined) ?? ''); }
const asideName = (c: Ctx, r: Rec): string => (r.sealed ? '' : title(asideWords(c, r)));
/** One line for all that a newer Vidura wrote, because one update shows them all. It has no button: forgetting them here would take them from the device that can read them. */
function newer(c: Ctx, all: Rec[]) {
  if (!all.length) return []; const names = all.map((r) => asideName(c, r)).filter(Boolean).slice(0, 3);
  return [{ id: `${ASIDE}:newer`, title: all.length === 1 ? L.aside(names[0] ?? '') : L.asideMany(upper(count(all.length)), names), asks: { paper: 'newer', key: ASIDE, text: L.asideNewer(all.length > 1), options: [] } }];
}
/** One line for each other record that no page can show. Forgetting it, and saying it again if it matters, is the one step out. */
const unread = (c: Ctx) => { const all = c.s.aside(); return [...newer(c, all.filter(tooNew)), ...all.filter((r) => !tooNew(r)).slice(0, 5).map((r) => { const name = L.aside(asideName(c, r)); return { id: `${ASIDE}:${r.id}`, title: name, asks: { paper: r.id, key: ASIDE, text: L.asideAsk, options: [{ key: 'forget', label: L.forgetNumber }] } }; })]; };
/** What was said to two devices and stands once now. It is told once, and "They are two" brings the other one back. */
const both = (c: Ctx) => notes(c).filter((q) => q.state === 'open' && !(q.question!.expires! <= c.now)).flatMap((q) => {
  const t = c.s.find(q.question!.of), p = t && paysOf(c, t); if (!t || t.state === 'dropped') return []; const more = p ? c.f.money(p.n, p.unit) : t.rule?.at ? c.f.clock(`${c.today}T${t.rule.at}`) : '';
  return [{ id: q.id, title: L.bothSaid(t.name, more), asks: { paper: q.id, key: BOTH, text: L.countOnce, options: [{ key: 'one', label: L.isOne }, { key: 'two', label: L.areTwo }] } }];
});
/** What waits for the person. The count on the bell and the list behind it both come from here. */
export function waiting(c: Ctx): { questions: Thing[]; tasks: Thing[]; papers: { id: string; title: string; asks: Asks }[]; apart: string[]; looks: OpenLook[]; count: number } {
  const questions = c.s.things('question').filter((t) => t.state === 'open' && t.question?.kind !== BOTH && !(t.question?.expires && t.question.expires <= c.now)).sort((a, b) => ((a.question?.expires ?? '9') + a.id < (b.question?.expires ?? '9') + b.id ? -1 : 1));
  const tasks = noDay(c.s, c.w.me, c.today).filter((t) => t.due && t.due.day <= addDays(c.today, 4)).sort((a, b) => (a.due!.day + a.id < b.due!.day + b.id ? -1 : 1));
  // Kinds that two devices sealed without knowing of each other. Only the name of the kind stands here, and never a value.
  const papers = [...askApart(c), ...unread(c), ...both(c)], apart = Object.keys(SEALS).filter((k) => sealedValues(c.s, k).length > 1);
  const looks = openLooks(c); return { questions, tasks, papers, apart, looks, count: (c.coach?.line ? 1 : 0) + looks.length + questions.length + tasks.length + papers.length + apart.length + (c.place.eight ? 1 : 0) + (c.place.told?.filter((t) => t.fresh).length ?? 0) };
}
/** "Hotstar, 1499": a payment that is on record as a reminder has its sum in the name. */
export const SUM = /,\s*([^\d\s,]{0,4}\s?(\d[\d,]*(?:\.\d+)?)(?:\s?[A-Z]{3})?)\s*$/u;
/** The ways of a question, weighed against life as it is now and not as it was when the question was made. */
export function waysOf(c: Ctx, q: Thing): { key: string; f: Future }[] {
  const of = q.question!.of, name = c.s.find(c.s.between(c.today, addDays(c.today, 60)).find((h) => h.id === of)?.thing)?.name ?? c.s.find(of)?.name;
  return q.question!.ways.map((p, i) => { const f = weigh(c.w, p); return { key: `way:${i}`, f: { ...f, costs: !f.costs.length && p.drop?.length && !p.add?.length && name ? [{ k: 'without' as const, name: name.replace(SUM, '') }] : f.costs } }; });
}
/** What Vidura thought beforehand. It is locked in the record and only read once the question is answered. */
export const guessed = (q: Thing): string | undefined => { const g = q.question?.guess?.replace(/^sealed:/, ''); return g ? q.question!.ways.find((w) => w.label.toLowerCase().replace(/ /g, '-') === g)?.label ?? g : undefined; };
const BLOCK = 20, ENOUGH = 10;                                                 // before ten answers a record says nothing
/** The last answers to questions of this kind, oldest first: was the guess right? */
const rights = (c: Ctx, kind: string): boolean[] => c.s.things('question').filter((t) => t.question?.kind === kind && t.question.right !== undefined).sort((a, b) => ((a.closed ?? '') + a.id < (b.closed ?? '') + b.id ? -1 : 1)).map((t) => t.question!.right!);
export const record = (c: Ctx, kind: string): boolean[] => rights(c, kind).slice(-BLOCK);

/** Every answered question that had a guess or could have one, oldest first, for the arithmetic in the assistant's habit.ts. Answered by the person although Vidura had done it: they took it back, and that is a miss. */
export const answersOf = (c: Ctx): Asked[] => c.s.things('question').filter((t) => t.question!.kind !== BOTH && t.question!.answer !== undefined && t.question!.ways.length > 0).sort((a, b) => ((a.closed ?? '') + a.id < (b.closed ?? '') + b.id ? -1 : 1)).map((t) => { const q = t.question!, g = guessed(t); return { kind: q.kind, day: (t.closed ?? c.now).slice(0, 10), answer: q.answer!, ...(g ? { guess: g } : {}), ...(q.checked ? { checked: true as const } : {}), ...(q.auto && q.right !== undefined ? { undone: true as const } : {}) }; });
/** Asked once for each twenty answers that the person gave themselves, and only where a guess had been sealed. */
const earned = (c: Ctx, kind: string): boolean => { const stop = c.s.find(`ask:${kind}`); return (!stop || stop.text === 'lost') && !/ · (?:above|unknown)$/.test(kind) && judge(rights(c, kind).map((r) => ({ kind, day: c.today, answer: 'y', guess: r ? 'y' : 'n' }))).is === 'offer'; };

/** "Hotstar renews tomorrow" is no longer true once it was let go. */
function lapsed(c: Ctx, q: Thing): string | undefined { const h = c.s.get(q.question!.of ?? ''), t = h && !isThing(h) && h.state === 'skipped' ? c.s.find(h.thing) : undefined; return renewal(q) && t && h && !isThing(h) ? `${t.name.replace(SUM, '')} lapses ${spoken(c.f, h.when.day, c.today)}` : undefined; }
/** renewal<2000, or renewal · streaming · <2000: the kind of a question, said in words. */
export const kindText = (c: Ctx, kind: string): string => { const [first, about, band = ''] = kind.split(' · '), [what, below = band.replace('<', '')] = first.split('<'), money = c.s.things().find((t) => t.line?.kind === 'account')?.line?.unit ?? (c.country === 'IN' ? 'INR' : undefined); return `${what}s${about ? ` of ${L.abouts[about] ?? about}` : ''}${+below && money ? ` under ${c.f.money(+below * 10 ** digitsOf(money), money)}` : ''}`; };
const renewal = (q: Thing) => q.question!.kind.startsWith('renewal');
export const bellViews: Pick<Impl<TaskViews>, 'bell'> = {
  bell(c) {
    const { questions, tasks, papers, apart, looks } = waiting(c), n = (c.coach?.line ? 1 : 0) + looks.length + questions.length + tasks.length + papers.length + apart.length + (c.place.eight ? 1 : 0) + (c.ends && !c.ends.read ? 1 : 0), decided = c.s.things('question').filter((t) => t.state === 'done' && t.question!.ways.length > 0 && !!t.closed && livedOn(c.w, t.closed) === c.today);
    const days = (q: Thing) => { const e = q.question?.expires?.slice(0, 10); return !e ? undefined : e <= addDays(c.today, 1) ? L.decideToday : `${L.decideBy} ${c.f.day(e, { from: c.today })}`; };
    return {
      ...(c.ends ? { notice: { text: c.medicines === 'still' ? L.medicines.silent : c.ends.read ? L.medicines.ended(c.f.day(c.ends.day, { long: true })) : L.medicines.ends(c.f.day(c.ends.day, { long: true })), ...(c.ends.read ? { go: { to: 'health' as const } } : { tap: { turn: READ, key: 'read', label: L.medicines.read } }) } } : c.place.notice ? { notice: { text: c.place.notice, go: { to: 'devices' as const } } } : {}),
      ...(c.place.told ? { told: { rows: c.place.told.map(({ fresh: _, ...row }) => row), foot: L.keys.told.foot } } : {}),
      line: !n ? decided.length ? L.nothingMore : L.bellEmpty : L.bell(n, !!decided.length), tasks: [...(c.place.eight ? [{ id: 'eight', name: L.recoveryKey, note: L.keys.eightAsk, go: { to: 'recovery' as const } }] : []), ...apart.map((k) => ({ id: `apart:${k}`, name: L.keys.twoSealed(SEALS[k]), note: L.keys.twoWhich, go: { to: 'sealed' as const } })), ...(c.coach?.line ? [{ id: `step:${c.coach.line.id}`, name: L.oneStep(c.coach.line.name), note: L.stepFor, go: { to: 'line' as const, id: c.coach.line.id } }] : []), ...tasks.map((t) => taskRow(c, t)), ...looks.map((x) => ({ id: `look:${x.id}`, name: x.name, note: L.notInPlan, right: x.due === c.today ? L.todayLast : x.due < c.today ? L.wasDue(c.f.day(x.due, { from: c.today })) : L.byDay(c.f.day(x.due, { from: c.today })), ...(x.due <= c.today ? { tone: 'attention' as const } : {}), go: { to: 'turn' as const, id: x.id } }))],
      questions: [
        ...papers.map((p) => ({ ...p, futures: [] })),
        ...questions.map((q) => ({ id: q.id, ...(days(q) ? { when: days(q)! } : {}), title: q.name, ...(guessed(q) && !q.question!.auto ? { guess: L.guessSealed } : {}), ...(q.question!.auto ? { note: L.tookBack } : c.s.find(`ask:${q.question!.kind}`)?.text === 'lost' ? { note: L.askAgain } : q.question!.checked ? { note: L.checking } : {}),
          futures: waysOf(c, q).map(({ key, f }) => futureCard(c, f, key, { ...(renewal(q) ? { next: f.costs.some((x) => x.k === 'without') ? L.cancelYourself : L.renewsItself } : {}) })) })),
        ...decided.map((q) => {
          const change = [...c.s.history.fresh()].filter((x) => x.ops.some((o) => o.id === q.id && o.f === 'state' && o.v === 'done')).at(-1)?.at, g = guessed(q), right = record(c, q.question!.kind), stop = `ask:${q.question!.kind}`;
          return { id: q.id, title: lapsed(c, q) ?? q.name, futures: [], ...(change ? { decided: { change, ...(q.question!.auto ? { by: L.decidedForYou } : {}), ...(g ? { guess: { text: g, ...(right.length >= ENOUGH ? { right, note: L.guessNote(right.filter(Boolean).length, right.length, q.question!.kind.includes(' · ') ? kindText(c, q.question!.kind) : '') } : {}) } } : {}),
            ...(q.question!.auto === undefined && earned(c, q.question!.kind) ? { offer: { id: stop, line: L.stopAsking(c.address ? `, ${c.address}` : ''), options: [{ key: 'stop', label: 'Stop asking' }, { key: 'keep', label: 'Keep asking' }] } } : {}) } } : {}) };
        }),
      ],
    };
  },
};
/** A task the week had no room for, at the hour its key names. The key is the hour itself, so what is chosen is what was drawn even if life has moved since. */
export function waysToPlace(c: Ctx, t: Thing, key: string): Future | undefined {
  const at = /^at:(\d{4}-\d\d-\d\dT\d\d:\d\d)$/.exec(key)?.[1]; if (!at || t.role !== 'task' || !t.minutes || instant(at, c.w.zone) <= c.w.now) return undefined;
  return weigh(c.w, { label: at, add: [{ name: t.name, when: { day: at.slice(0, 10), start: at, minutes: t.minutes }, ...(sideOf(c.s, t) === 'work' ? { into: t.id } : {}) }] });
}
