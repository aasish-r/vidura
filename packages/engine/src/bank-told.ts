/** What is only there for somebody whose bank has told of payments, by a paper or a mail (#128): is a payment that is said one of those, what was it for, for whom, and does it come every month? A file of its own, fetched in the quiet after an opening, or with a paper. */
import { accountUnit, type Effect, type Happening, type Id, isThing, type Rec, type Source } from '@vidura/core';
import { say, voiceFor } from '@vidura/assistant';
import { askedOn, closes, doubt, TAP, teach } from '@vidura/money';
import type { Ctx } from './views/types.ts';
import { packOf } from './place.ts';

export { closes, explain } from '@vidura/money';
export { answerRepeat, repeatAsked, repeated } from './comes-again.ts';

const known = (c: Ctx, unit: string) => ({ s: c.s, me: c.w.me, pack: packOf(unit), today: c.today });
/**
 * A tick on something that was to be paid: where the bank told of that payment before, it is the same one and stands once, and that is said. Taken off again, both stand as they did: the bill is open, and the bank's payment is a record of its own.
 * After thirty days the history no longer says what was joined, and the bank's word stays with the bill.
 */
export function tickedToo(c: Ctx, next: Rec[], done: boolean): { next: (Rec | { id: Id; gone: true })[]; line?: string } {
  if (!done) return { next: next.flatMap((r) => apartAgain(c, r)) };
  const unit = accountUnit(c.s), h = next.find((r): r is Happening => 'act' in r && r.state === 'done' && r.effects.some((e) => e.kind === 'moves')), is = unit && h ? closes(h, known(c, unit)) : undefined; if (!is?.told) return { next };
  return { next: [...next.filter((r) => r !== h), ...is.records], line: say('bankHasIt', { amount: c.f.money(is.told.n, is.told.unit) }, voiceFor(c.address)) };
}
function apartAgain(c: Ctx, r: Rec): Rec[] {
  const was = c.s.get(r.id); if (!was || isThing(was) || was.state !== 'done') return [r];
  const ops = c.s.history.get(c.s.wrote(r.id, 'state') ?? '')?.ops ?? [], of = (f: string) => ops.find((o) => o.id === r.id && o.f === f), had = new Set(((of('from')?.was ?? []) as Source[]).map((s) => s.id));
  // What the bank told since the tick goes with its payment too.
  const told = was.from?.filter((s) => s.as !== 'said' && s.as !== 'note' && !had.has(s.id)) ?? [], ids = new Set(told.map((s) => s.id));
  const gone = ops.map((o) => (o.f === 'gone' && o.v === true ? c.s.recs.get(o.id) : undefined)).find((x): x is Happening => !!x?.gone && !isThing(x) && !!x.from?.length && x.from.every((s) => ids.has(s.id))); if (!gone) return [r];
  const { from, ...bare } = r as Happening, rest = from!.filter((s) => !ids.has(s.id)), legs = of('effects')?.was as Effect[] | undefined, { gone: _, ...bank } = gone;
  return [{ ...bare, ...(rest.length ? { from: rest } : {}), ...(legs ? { effects: legs } : {}) }, { ...bank, from: told } as Happening];
}
/** "For you, or a gift?", as it is drawn (Entries): one entry at the most, and none after one was answered today. */
export function unsure(c: Ctx): { id: Id; asks: { text: string; options: { key: string; label: string }[] } } | undefined {
  const unit = accountUnit(c.s); if (!unit) return undefined; const k = known(c, unit), d = doubt(k, askedOn(k)); return d && { id: d.id, asks: { text: 'For you, or a gift?', options: d.ways.map((x) => ({ key: x.line, label: x.name })) } };
}
/** What an entry was for, tapped: it goes to that line, and the shop is remembered. */
export const taught = (c: Ctx, h: Happening, unit: string, into: Id): Rec[] => teach(known(c, accountUnit(c.s) ?? unit), h.id, into, { id: `${TAP}${h.id}`, at: c.now });
