// What the pages show of the coach and of an earned trust (#128, decision 210). It is handed to them as `c.coach` once the coach's file is there, so the first day and Track carry none of it.
import { addDays, type Day, digitsOf, history, ideas, isThing, judge as judgeStep, path, sizeOf, startOf, type StepDay, type Thing } from '@vidura/core';
import { type Asked, judge } from '@vidura/assistant/habit';
import { guessed, record } from './answers/bell.ts';
import { BOTH } from './both-said.ts';
import { S } from './step-lines.ts';
import { halfOf, named, offered } from './step-offer.ts';
import type { Coach, Ctx } from './views/types.ts';

/** One day of the coach's step. */
export const stepDayId = (step: Thing, day: string): string => `${step.id}@${day}`;
const marked = (c: Ctx, step: Thing): boolean => { const h = c.s.get(stepDayId(step, c.today)); return !!h && !isThing(h) && h.state !== 'planned'; };
/** Every answered question that had a guess or could have one, oldest first, for the arithmetic in the assistant's habit.ts. Answered by the person although Vidura had done it: they took it back, and that is a miss. */
export const answersOf = (c: Ctx): Asked[] => c.s.things('question').filter((t) => t.question!.kind !== BOTH && t.question!.answer !== undefined && t.question!.ways.length > 0).sort((a, b) => ((a.closed ?? '') + a.id < (b.closed ?? '') + b.id ? -1 : 1)).map((t) => { const q = t.question!, g = guessed(t); return { kind: q.kind, day: (t.closed ?? c.now).slice(0, 10), answer: q.answer!, ...(g ? { guess: g } : {}), ...(q.checked ? { checked: true as const } : {}), ...(q.auto && q.right !== undefined ? { undone: true as const } : {}) }; });
/** renewal · streaming · <2000, or renewal<2000 as it was at first: the kind of a question, said in words. */
const kind = (c: Ctx, k: string): string | undefined => { const [first, about, last] = k.split(' · '), [what, old] = first.split('<'), band = old ? `<${old}` : last; if (!about && !old) return undefined; const money = c.s.things().find((t) => t.line?.kind === 'account')?.line?.unit ?? (c.country === 'IN' ? 'INR' : undefined), below = band?.startsWith('<') ? +band.slice(1) : 0; return `${what}s${about ? ` of ${S.abouts[about] ?? about}` : ''}${below && money ? ` under ${c.f.money(below * 10 ** digitsOf(money), money)}` : ''}`; };
/** How the step in play does, by core's rule. */
function verdict(c: Ctx, t: Thing, s: Thing) {
  const from = s.rule!.from, values = (a: Day, b: Day) => history(c.s, t, 'day', a, b).map((p) => p.v), days = c.s.touching(s.id).filter((h) => h.thing === s.id && h.when.day <= c.today).sort((a, b) => (a.when.day < b.when.day ? -1 : 1)).map((h): StepDay => ({ day: h.when.day, kept: h.state === 'planned' ? null : h.state === 'done' }));
  return judgeStep(days, values(addDays(from, -28), addDays(from, -1)), values(from, c.today), sizeOf(c.s, s), !t.target || t.target.value >= (startOf(c.s, t, c.today)?.v ?? -Infinity)).is;
}
const inPlay = (c: Ctx, line?: string): Thing | undefined => c.s.things('rhythm').find((r) => r.by === 'vidura' && r.state === 'open' && !!r.rule && (line ? r.serves === line : !!c.s.find(r.serves)?.line));

export const pages: Omit<Coach, 'line'> = {
  row: (line) => ({ id: `step:${line.id}`, name: S.row(line.name), note: S.rowNote, go: { to: 'line', id: line.id } }),
  /** Whether the step in play was kept is asked in the evening of its day, once, and never the day after: a day nobody spoke of stays unknown. */
  tonight(c) { const early = c.now.slice(0, 10) === c.today && c.now.slice(11) < '20:00', s = early ? undefined : inPlay(c); return s && s.rule!.from <= c.today && !marked(c, s) ? [{ id: s.id, said: s.name, text: S.today, options: [{ key: 'kept', label: S.kept }, { key: 'missed', label: S.missed }], stays: true }] : []; },
  why(c, q) { const note = q.question!.auto ? S.tookBack : c.s.find(`ask:${q.question!.kind}`)?.text === 'lost' ? S.askAgain : q.question!.checked ? S.checking : undefined; return note ? { note } : {}; },
  by: (q) => (q.question!.auto ? { by: S.decidedForYou } : {}),
  right(c, q, n, of) { const on = kind(c, q.question!.kind); return on && S.right(n, of, on); },
  /** Offered once for each twenty answers that the person gave themselves, and only where a guess had been sealed. */
  earned(c, q) { const k = q.question!.kind, stop = c.s.find(`ask:${k}`); return q.question!.auto === undefined && (!stop || stop.text === 'lost') && !/ · (?:above|unknown)$/.test(k) && judge(record(c, k, Infinity).map((r) => ({ kind: k, day: c.today, answer: 'y', guess: r ? 'y' : 'n' }))).is === 'offer'; },
  kind, size: (c, s) => sizeOf(c.s, s),
  step(c, t, s) { const half = verdict(c, t, s) === 'smaller' ? halfOf(s) : undefined; return { ...(half ? { half: { key: 'smaller', label: S.half(c.f.minutes(half)) } } : {}), ...(s.rule!.from <= c.today && !marked(c, s) ? { today: { text: S.today, options: [{ key: 'kept', label: S.kept }, { key: 'missed', label: S.missed }] } } : {}) }; },
  /** A step to try. For the one line that is chosen, or on a line whose step did not do it: there another one may take its place. */
  offer(c, t) {
    if (!t.target) return undefined; const now = inPlay(c, t.id), is = now && verdict(c, t, now); if (now ? is !== 'smaller' && is !== 'other' : offered(c)?.id !== t.id) return undefined;
    const p = path(c.s, t, c.today), by = c.f.day(t.target.by), all = ideas(c.s, t, c.today).map((x) => named(c, t, x)).filter((x) => x.name !== now?.name);
    return { id: `step:${t.id}`, line: now ? S.another : p && p.short > 0 ? S.ask(t.name, c.f.amount(p.short, t.line!.unit, { decimals: t.decimals }), by) : S.askOnly(t.name, by), ideas: all.map((x) => ({ key: `take:${x.name}`, name: x.name, why: x.why })), take: S.take, own: { label: S.own, button: S.ownButton }, ...(now ? {} : { rest: S.notNow }) };
  },
};
/** One evening's answer about the step. The day has the same id on every device, and saying it again changes it. */
export function stepDay(c: Ctx, step: Thing, kept: boolean): { ok: boolean; change?: string; line?: string } { if (step.by !== 'vidura' || step.state !== 'open' || !step.rule || c.today < step.rule.from) return { ok: false }; const ch = c.s.commit(c.w.me, [{ id: stepDayId(step, c.today), act: 'do', by: c.w.me, via: 'said', thing: step.id, slot: c.today, when: { day: c.today }, state: kept ? 'done' : 'skipped', effects: [] }]); return ch.ops.length ? { ok: true, change: ch.at, line: S.noted } : { ok: true, line: S.noted }; }
