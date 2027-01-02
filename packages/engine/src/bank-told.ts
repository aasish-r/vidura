/** What is only there for somebody whose bank has told of payments, by a paper or a mail (#128): is a payment that is said one of those, what was it for, for whom, and does it come every month? A file of its own, fetched in the quiet after an opening, or with a paper. */
import { accountUnit, type Happening, type Id, type Rec } from '@vidura/core';
import { say, voiceFor } from '@vidura/assistant';
import { askedOn, closes, doubt, parted, TAP, teach } from '@vidura/money';
import type { Ctx } from './views/types.ts';
import { packOf } from './place.ts';

export { closes, explain } from '@vidura/money';
export { answered, hasName, nameAsk, nameHere, namesApart, namesEven } from './name-asks.ts';
export { answerRepeat, repeatAsked, repeated } from './comes-again.ts';

const known = (c: Ctx, unit: string) => ({ s: c.s, me: c.w.me, pack: packOf(unit), today: c.today });
/** A tick on something that was to be paid: where the bank told of that payment before, it is the same one and stands once, and that is said. Taken off again, the bill is open and the bank's payment stands by itself. */
export function tickedToo(c: Ctx, next: Rec[], done: boolean): { next: Rec[]; line?: string } {
  const unit = accountUnit(c.s), h = next.find((r): r is Happening => 'act' in r && (!done || (r.state === 'done' && r.effects.some((e) => e.kind === 'moves')))); if (!unit || !h) return { next };
  if (!done) return { next: [...next.filter((r) => r !== h), ...parted(known(c, unit), h)] };
  const is = closes(h, known(c, unit)); return is.told ? { next: [...next.filter((r) => r !== h), ...is.records], line: say('bankHasIt', { amount: c.f.money(is.told.n, is.told.unit) }, voiceFor(c.address)) } : { next };
}
/** "For you, or a gift?", as it is drawn (Entries): one entry at the most, and none after one was answered today. */
export function unsure(c: Ctx): { id: Id; asks: { text: string; options: { key: string; label: string }[] } } | undefined {
  const unit = accountUnit(c.s); if (!unit) return undefined; const k = known(c, unit), d = doubt(k, askedOn(k), !!c.names); return d && { id: d.id, asks: { text: 'For you, or a gift?', options: d.ways.map((x) => ({ key: x.line, label: x.name })) } };
}
/** What an entry was for, tapped: it goes to that line, and the shop is remembered. */
export const taught = (c: Ctx, h: Happening, unit: string, into: Id): Rec[] => teach(known(c, accountUnit(c.s) ?? unit), h.id, into, { id: `${TAP}${h.id}`, at: c.now });
