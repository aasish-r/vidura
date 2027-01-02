// A payment that keeps coming back is only ever a question, asked once (packages/money/src/ahead.ts). Their yes makes it something that comes again; a no is kept, and nobody asks again.
import { addDays, type Happening, type Id, isThing, type Rec, type Thing } from '@vidura/core';
import type { Asks } from './api.ts';
import { mailsOf } from './behind.ts';
import { cleanName } from '@vidura/money/clean-name';
import type { Ctx } from './views/types.ts';
import { REPEATS } from './bank.ts';
import { commitTo } from '@vidura/money';

/** A payment that came three months in a row, or a year apart. It is asked once. */
const SAYS = { month: (n: string) => `${n} left in each of the last months. Does it go on every month?`, year: (n: string) => `${n} left about a year apart. Does it go on every year?`, yes: { month: 'Every month', year: 'Every year' }, no: 'No', kept: (name: string, day: string) => `${name} stands among what is coming, next on ${day}.`, fine: 'Noted. I will not ask about it again.' };
type Every = 'month' | 'year';
/** `kind` says how often: a record of today can be read by every version, and no field was added for it. */
const everyOf = (q: Thing): Every | undefined => (q.question?.kind === `${REPEATS}:month` ? 'month' : q.question?.kind === `${REPEATS}:year` ? 'year' : undefined);
/** The question, filed with the paper that brought it to light. */
export const repeatAsked = (c: Pick<Ctx, 'now' | 'today'>, r: { id: Id; payee: string; every: Every; seen: Id[] }): Rec => ({ id: r.id, role: 'question', name: r.payee, by: 'vidura', via: 'worked', made: c.now, state: 'open', question: { kind: `${REPEATS}:${r.every}`, ways: [], of: r.seen.at(-1)!, expires: `${addDays(c.today, 14)}T04:00` } });
/** For the bell, which asks one at a time. */
export function repeated(c: Ctx): { id: Id; title: string; asks: Asks }[] {
  const all: { id: Id; title: string; asks: Asks }[] = [];
  for (const q of c.s.things('question')) {
    const every = q.state === 'open' && !(q.question!.expires && q.question!.expires <= c.now) ? everyOf(q) : undefined, h = every && c.s.get(q.question!.of ?? ''), out = h && !isThing(h) ? h.effects.find((e) => e.kind === 'moves' && e.n! > 0) : undefined;
    const mail = mailsOf(c, h as Happening)[0];
    if (every && out) all.push({ id: q.id, title: cleanName(q.name), asks: { paper: q.id, key: REPEATS, text: SAYS[every](c.f.money(out.n!, out.unit!)), ...(mail ? { mails: [mail] } : {}), options: [{ key: 'yes', label: SAYS.yes[every] }, { key: 'no', label: SAYS.no }] } });
  }
  return all;
}
/** Their answer. Yes: from the next one on it stands among what is coming, and the real one takes its place when it comes. */
export function answerRepeat(c: Ctx, id: Id, key: string): { ok: boolean; change?: string; line?: string } {
  const q = c.s.find(id), every = q?.state === 'open' ? everyOf(q) : undefined, h = every && c.s.get(q!.question!.of ?? ''); if (!q || !every || !h || isThing(h) || (key !== 'yes' && key !== 'no')) return { ok: false };
  const from = h.effects.find((e) => e.kind === 'moves' && e.n! < 0), to = h.effects.find((e) => e.kind === 'moves' && e.n! > 0), done: Thing = { ...q, state: 'done', closed: c.now, question: { ...q.question!, answer: key } }; if (!from || !to) return { ok: false };
  const made = key === 'yes' ? commitTo({ s: c.s, me: c.w.me, pack: { country: '', unit: to.unit!, noise: [], shops: [], issuers: [] }, today: c.today }, { id: q.id, payee: q.name, n: to.n!, unit: to.unit!, every, seen: [], account: from.thing, line: to.thing, day: h.when.day }) : [];
  const ch = c.s.commit(c.w.me, [...made, done]), next = made.length ? c.s.between(c.today, addDays(c.today, 400)).find((x) => x.thing === made[0].id && x.state === 'planned')?.when.day : undefined;
  return { ok: true, change: ch.at, line: next ? SAYS.kept(q.name, c.f.day(next, { long: true, from: c.today })) : SAYS.fine };
}
