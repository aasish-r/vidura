import { addDays, type Future, type Happening, instant, isDose, isThing, noDay, type Rec, isWork, type Thing, tooNew, weigh, livedOn } from '@vidura/core';
import { isRepeat } from '../bank.ts';
import { count } from '@vidura/assistant/lines';
import type { TaskViews } from '../views/tasks.ts';
import type { Asks } from '../api.ts';
import { ENDS, HERE, isOff, noticeKey, sign } from '../bell-off.ts';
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

/** Is a key on paper still to be confirmed? With Google as the one way in nobody is asked about one (issue 171). */
const eightOf = (c: Ctx): boolean => !!c.place.eight && c.place.own !== 'google';
export const ASIDE = 'aside';
/** What a record that cannot be worked out was: its own words, or else the sentence it came from. */
export function asideWords(c: Ctx, r: Rec): string { const o = r as unknown as Record<string, unknown>, own = [o.text, o.name].find((x) => typeof x === 'string' && x.trim()), from = Array.isArray(r.from) ? c.s.get(String((r.from[0] as { id?: unknown } | undefined)?.id)) : undefined; return String(own ?? (from && !isThing(from) ? from.text : undefined) ?? ''); }
const asideName = (c: Ctx, r: Rec): string => (r.sealed ? '' : title(asideWords(c, r)));
/** One line for all that a newer Vidura wrote, because one update shows them all. It has no button: forgetting them here would take them from the device that can read them. */
function newer(c: Ctx, all: Rec[]) {
  if (!all.length) return []; const names = all.map((r) => asideName(c, r)).filter(Boolean).slice(0, 3);
  return [{ key: `${ASIDE}:newer:${sign(...all.map((r) => r.id).sort())}`, id: `${ASIDE}:newer`, title: all.length === 1 ? L.aside(names[0] ?? '') : L.asideMany(upper(count(all.length)), names), asks: { paper: 'newer', key: ASIDE, text: L.asideNewer(all.length > 1), options: [] } }];
}
/** One line for each other record that no page can show. Forgetting it, and saying it again if it matters, is the one step out. */
const unread = (c: Ctx): PaperRow[] => { const all = c.s.aside(), old = all.filter((r) => !tooNew(r)), off = (r: Rec) => isOff(c, `${ASIDE}:${r.id}`); return [...newer(c, all.filter(tooNew)), ...[...old.filter(off).slice(0, 5), ...old.filter((r) => !off(r)).slice(0, 5)].map((r) => { const name = L.aside(asideName(c, r)); return { key: `${ASIDE}:${r.id}`, id: `${ASIDE}:${r.id}`, title: name, asks: { paper: r.id, key: ASIDE, text: L.asideAsk, options: [{ key: 'forget', label: L.forgetNumber }] } }; })]; };
/** What was said to two devices and stands once now. It is told once, and "They are two" brings the other one back. */
const both = (c: Ctx) => notes(c).filter((q) => q.state === 'open' && !(q.question!.expires! <= c.now)).flatMap((q) => {
  const t = c.s.find(q.question!.of), p = t && paysOf(c, t); if (!t || t.state === 'dropped') return []; const more = p ? c.f.money(p.n, p.unit) : t.rule?.at ? c.f.clock(`${c.today}T${t.rule.at}`) : '';
  return [{ id: q.id, title: L.bothSaid(t.name, more), asks: { paper: q.id, key: BOTH, text: L.countOnce, options: [{ key: 'one', label: L.isOne }, { key: 'two', label: L.areTwo }] } }];
});
/** Who came or went since yesterday, and was not this person's own first key. */
const freshOf = (c: Ctx): number => c.place.told?.filter((t) => t.fresh).length ?? 0;
/** Everything that stands in the bell can be taken off it, by a key that names it as it stands now: a task whose last day moves asks again, and so does a paper that asks something else. */
const KEY = { task: (t: Thing) => `task:${t.id}:${t.due?.day ?? ''}`, look: (x: OpenLook) => `look:${x.id}`, step: (id: string) => `step:${id}`, ask: (q: Thing) => `ask:${q.id}`, decided: (q: Thing) => `decided:${q.id}:${q.closed}`,
  sealed: (c: Ctx, k: string) => `apart:${k}:${sign(...sealedValues(c.s, k).map((v) => v.at).sort())}`, eight: (c: Ctx) => `${HERE}eight:${c.place.ways?.find((w) => w.unsure)?.id ?? ''}`,
  /** The day of an end that nobody has read moves with today, and is no news. */ ends: (c: Ctx, e: NonNullable<Ctx['ends']>) => `${ENDS}${e.read ? e.day : 'open'}:${c.medicines ?? ''}:${sign(...e.names)}` };
type PaperRow = { id: string; title: string; asks: Asks; key: string };
/** All papers and doubts that ask something. Those that only this device has are remembered here. */
function papersOf(c: Ctx): PaperRow[] {
  const keyed = (kind: string, rows: { id: string; title: string; asks: Asks }[]): PaperRow[] => rows.map((p) => ({ ...p, key: `${kind}:${p.id}` })), repeats = keyed('repeat', c.bank?.repeated(c) ?? []);
  return [...(c.papers?.() ?? []).map(({ mark, ...p }) => ({ ...p, key: `${HERE}paper:${p.id}:${p.asks.key}:${mark ?? ''}` })), ...askApart(c).map((p) => ({ ...p, key: `${p.id}:${sign(...p.asks.options.map((o) => `${o.key} ${c.s.find(o.key)?.name ?? ''}`))}` })), ...unread(c), ...keyed('said', both(c)),
    // One at a time. Those that were put away stand in front of it, or the next would never be asked.
    ...repeats.filter((p) => isOff(c, p.key)), ...repeats.filter((p) => !isOff(c, p.key)).slice(0, 1)];
}
const byAge = (a: Thing, b: Thing): number => ((a.question?.expires ?? '9') + a.id < (b.question?.expires ?? '9') + b.id ? -1 : 1);
/** Every open question, also one that was taken off the bell. What rings and what stands on the page of a thing go by this: the bell is a list, and clearing a list silences nothing. */
export const openQuestions = (c: Ctx): Thing[] => c.s.things('question').filter((t) => t.state === 'open' && t.question?.kind !== BOTH && !isRepeat(t) && !(t.question?.expires && t.question.expires <= c.now)).sort(byAge);
/** What waits for the person. The count on the bell and the list behind it both come from here. */
export function waiting(c: Ctx): { questions: Thing[]; tasks: Thing[]; papers: PaperRow[]; away: { papers: PaperRow[]; questions: Thing[] }; eight: boolean; apart: string[]; looks: OpenLook[]; step?: NonNullable<NonNullable<Ctx['coach']>['line']>; count: number } {
  const open = openQuestions(c), questions = open.filter((t) => !isOff(c, KEY.ask(t)));
  const tasks = noDay(c.s, c.w.me, c.today).filter((t) => t.due && t.due.day <= addDays(c.today, 4) && !isOff(c, KEY.task(t))).sort((a, b) => (a.due!.day + a.id < b.due!.day + b.id ? -1 : 1));
  // Kinds that two devices sealed without knowing of each other. Only the name of the kind stands here, and never a value.
  const every = papersOf(c), papers = every.filter((p) => !isOff(c, p.key)), apart = Object.keys(SEALS).filter((k) => sealedValues(c.s, k).length > 1 && !isOff(c, KEY.sealed(c, k))), eight = eightOf(c) && !isOff(c, KEY.eight(c));
  const looks = openLooks(c).filter((x) => !isOff(c, KEY.look(x))), step = c.coach?.line && !isOff(c, KEY.step(c.coach.line.id)) ? c.coach.line : undefined;
  return { questions, tasks, papers, away: { papers: every.filter((p) => isOff(c, p.key)), questions: open.filter((t) => isOff(c, KEY.ask(t))) }, eight, apart, looks, ...(step ? { step } : {}), count: (step ? 1 : 0) + looks.length + questions.length + tasks.length + papers.length + apart.length + (eight ? 1 : 0) + freshOf(c) };
}
/** The one line on top: about the medicines here, or else about the locked copy. Put away, the next one has its place. */
function noticeOf(c: Ctx): (NonNullable<TaskViews['bell']['out']['notice']> & { unread?: true }) | undefined {
  if (c.ends && !isOff(c, KEY.ends(c, c.ends))) return { off: [KEY.ends(c, c.ends)], text: c.medicines === 'still' ? L.medicines.silent : c.ends.read ? L.medicines.ended(c.f.day(c.ends.day, { long: true })) : L.medicines.ends(c.f.day(c.ends.day, { long: true })), ...(c.ends.read ? { go: { to: 'health' as const } } : { unread: true as const, tap: { turn: READ, key: 'read', label: L.medicines.read } }) };
  const text = c.place.notice; return text && !isOff(c, noticeKey(text)) ? { off: [noticeKey(text)], text, go: { to: 'devices' as const } } : undefined;
}
/** What the number on the bell says. */
export const bellCount = (c: Ctx): number => waiting(c).count + (noticeOf(c)?.unread ? 1 : 0);
/** Is it about a medicine that rings here? Then it is said that it goes on. */
const ofDose = (c: Ctx, id: string | undefined): boolean => { const r = c.s.get(id ?? ''); return !!r && !c.medicines && isDose(c.s, r); };
/** The ways of a question, weighed against life as it is now and not as it was when the question was made. */
export function waysOf(c: Ctx, q: Thing): { key: string; f: Future }[] {
  const of = q.question!.of, name = c.s.find(c.s.between(c.today, addDays(c.today, 60)).find((h) => h.id === of)?.thing)?.name ?? c.s.find(of)?.name;
  return q.question!.ways.map((p, i) => { const f = weigh(c.w, p); return { key: `way:${i}`, f: { ...f, costs: !f.costs.length && p.drop?.length && !p.add?.length && name ? [{ k: 'without' as const, name }] : f.costs } }; });
}
/** What Vidura thought beforehand. It is locked in the record and only read once the question is answered. */
export const guessed = (q: Thing): string | undefined => { const g = q.question?.guess?.replace(/^sealed:/, ''); return g ? q.question!.ways.find((w) => w.label.toLowerCase().replace(/ /g, '-') === g)?.label ?? g : undefined; };
const BLOCK = 20, ENOUGH = 10;                                                 // before ten answers a record says nothing
/** The last answers to questions of this kind, oldest first: was the guess right? */
export const record = (c: Ctx, kind: string, last = BLOCK): boolean[] => c.s.things('question').filter((t) => t.question?.kind === kind && t.question.right !== undefined).sort((a, b) => ((a.closed ?? '') + a.id < (b.closed ?? '') + b.id ? -1 : 1)).slice(-last).map((t) => t.question!.right!);

/** What lapses only when the person cancels it: it stands on their list with its last day, whoever decided it. `name`: without its sum. */
export const errand = (c: Ctx, name: string, h: Happening, t: Thing): Thing => ({ id: `cancel:${h.id}`, role: 'task', name: `Cancel ${name}`, by: 'vidura', via: 'worked', made: c.now, state: 'open', ...(t.parent ? { parent: t.parent } : {}), due: { day: addDays(h.when.day, h.when.day > c.today ? -1 : 0) } });
/** "Hotstar, 1499": the name without its sum, and the sum if there is one. */
export const SUM = /,\s*([^\d\s,]{0,4}\s?(\d[\d,]*(?:\.\d+)?)(?:\s?[A-Z]{3})?)\s*$/u;
export const bare = (name: string): string => { const m = SUM.exec(name); return m ? name.slice(0, m.index) : name; };
/** The same task for somebody who chose "Let it lapse" as for somebody who was not asked. Nothing for a question of another kind, or one that renews. */
export function lapsing(c: Ctx, q: Thing, label: string): Thing[] { const h = c.s.between(c.today, addDays(c.today, 60)).find((x) => x.id === q.question!.of), t = h && c.s.find(h.thing); return renewal(q) && q.question!.ways.find((w) => w.label === label)?.drop?.length && h && t ? [errand(c, bare(t.name), h, t)] : []; }

/** "Hotstar renews tomorrow" is no longer true once it was let go, and "it lapses" only when they have cancelled it: until then the line says who has to act. */
function lapsed(c: Ctx, q: Thing): string | undefined {
  const h = c.s.get(q.question!.of ?? ''), t = h && !isThing(h) && h.state === 'skipped' ? c.s.find(h.thing) : undefined; if (!renewal(q) || !t || !h || isThing(h)) return undefined;
  const day = spoken(c.f, h.when.day, c.today), todo = c.s.find(`cancel:${h.id}`), name = bare(t.name); return !todo ? L.letGo(name) : todo.state === 'done' ? L.lapses(name, day) : L.cancelIt(name, spoken(c.f, todo.due?.day ?? h.when.day, c.today), day);
}
const renewal = (q: Thing) => q.question!.kind.startsWith('renewal');
export const bellViews: Pick<Impl<TaskViews>, 'bell'> = {
  bell(c) {
    const { questions, tasks, papers, away, eight, apart, looks, step } = waiting(c), notice = noticeOf(c), n = (step ? 1 : 0) + looks.length + questions.length + tasks.length + papers.length + apart.length + (eight ? 1 : 0) + (notice?.unread ? 1 : 0), news = freshOf(c), told = c.place.told ?? [];
    const decided = c.s.things('question').filter((t) => t.state === 'done' && !!t.question!.ways.length && !!t.closed && livedOn(c.w, t.closed) === c.today && !isOff(c, KEY.decided(t)));
    const days = (q: Thing) => { const e = q.question?.expires?.slice(0, 10); return !e ? undefined : e <= addDays(c.today, 1) ? L.decideToday : `${L.decideBy} ${c.f.day(e, { from: c.today })}`; };
    const asked = (q: Thing) => ({ id: q.id, ...(days(q) ? { when: days(q)! } : {}), title: q.name, ...(guessed(q) ? { guess: L.guessSealed } : {}), ...c.coach?.why(c, q),
      futures: waysOf(c, q).map(({ key, f }) => futureCard(c, f, key, { ...(renewal(q) ? { next: f.costs.some((x) => x.k === 'without') ? L.cancelYourself : L.renewsItself } : {}) })) }), paper = ({ key: _, ...p }: PaperRow) => ({ ...p, futures: [] });
    const dose = questions.some((q) => ofDose(c, q.question!.of)) || papers.some((p) => p.asks.key === BOTH && ofDose(c, c.s.find(p.id)?.question?.of));
    return {
      ...(notice ? { notice: { text: notice.text, off: notice.off, ...(notice.go ? { go: notice.go } : {}), ...(notice.tap ? { tap: notice.tap } : {}) } } : {}),
      ...(told.length ? { told: { rows: told.map(({ fresh: _, ...row }) => row), foot: L.keys.told.foot } } : {}),
      ...(dose || papers.length || told.length ? { foot: L.offOnly(dose, !!told.length) } : {}),
      ...(away.papers.length || away.questions.length ? { away: [...away.papers.map(paper), ...away.questions.map(asked)] } : {}),
      line: !n && news ? L.bellNew(news) : !n ? decided.length ? L.nothingMore : L.bellEmpty : L.bell(n, !!decided.length), tasks: [...(eight ? [{ off: [KEY.eight(c)], id: 'eight', name: L.recoveryKey, note: L.keys.eightAsk, go: { to: 'recovery' as const } }] : []), ...apart.map((k) => ({ off: [KEY.sealed(c, k)], id: `apart:${k}`, name: L.keys.twoSealed(SEALS[k]), note: L.keys.twoWhich, go: { to: 'sealed' as const } })), ...(step ? [{ ...c.coach!.row(step), off: [KEY.step(step.id)] }] : []), ...tasks.map((t) => ({ ...taskRow(c, t), off: [KEY.task(t)] })), ...looks.map((x) => ({ id: `look:${x.id}`, name: x.name, note: L.notInPlan, right: x.due === c.today ? L.todayLast : x.due < c.today ? L.wasDue(c.f.day(x.due, { from: c.today })) : L.byDay(c.f.day(x.due, { from: c.today })), ...(x.due <= c.today ? { tone: 'attention' as const } : {}), off: [KEY.look(x)], go: { to: 'turn' as const, id: x.id } }))],
      questions: [
        ...papers.map((p) => ({ ...paper(p), off: [p.key] })),
        ...questions.map((q) => ({ ...asked(q), off: [KEY.ask(q)] })),
        ...decided.map((q) => {
          const change = [...c.s.history.fresh()].filter((x) => x.ops.some((o) => o.id === q.id && o.f === 'state' && o.v === 'done')).at(-1)?.at, g = guessed(q), right = record(c, q.question!.kind), stop = `ask:${q.question!.kind}`;
          return { id: q.id, off: [KEY.decided(q)], title: lapsed(c, q) ?? q.name, futures: [], ...(change ? { decided: { change, ...c.coach?.by(q), ...(g ? { guess: { text: g, ...(right.length >= ENOUGH ? { right, note: c.coach?.right(c, q, right.filter(Boolean).length, right.length) ?? L.guessNote(right.filter(Boolean).length, right.length) } : {}) } } : {}),
            ...(c.coach?.earned(c, q) ? { offer: { id: stop, line: L.stopAsking(c.address ? `, ${c.address}` : ''), options: [{ key: 'stop', label: 'Stop asking' }, { key: 'keep', label: 'Keep asking' }] } } : {}) } } : {}) };
        }),
      ],
    };
  },
};
/** All that can be taken off as it stands there now, and nothing else. */
export const bellKeys = (c: Ctx): Set<string> => { const v = bellViews.bell(c, {}) as TaskViews['bell']['out']; return new Set([...v.notice?.off ?? [], ...v.told?.rows.flatMap((r) => r.off ?? []) ?? [], ...v.tasks.flatMap((r) => r.off ?? []), ...v.questions.flatMap((q) => q.off ?? [])]); };
/** A task the week had no room for, at the hour its key names. The key is the hour itself, so what is chosen is what was drawn even if life has moved since. */
export function waysToPlace(c: Ctx, t: Thing, key: string): Future | undefined {
  const at = /^at:(\d{4}-\d\d-\d\dT\d\d:\d\d)$/.exec(key)?.[1]; if (!at || t.role !== 'task' || !t.minutes || instant(at, c.w.zone) <= c.w.now) return undefined;
  return weigh(c.w, { label: at, add: [{ name: t.name, when: { day: at.slice(0, 10), start: at, minutes: t.minutes }, ...(isWork(t) ? { into: t.id } : {}) }] });
}
