/** What is only there for somebody whose bank has told of payments, by a paper or a mail (#128): is a payment that is said one of those, what was it for, for whom, and does it come every month? A file of its own, fetched in the quiet after an opening, or with a paper. */
import { accountUnit, type Happening, type Id, type Rec } from '@vidura/core';
import { askedOn, doubt, TAP, teach } from '@vidura/money';
import type { Ctx } from './views/types.ts';
import { packOf } from './place.ts';

export { explain } from '@vidura/money';
export { answerRepeat, repeatAsked, repeated } from './comes-again.ts';

const known = (c: Ctx, unit: string) => ({ s: c.s, me: c.w.me, pack: packOf(unit), today: c.today });
/** "For you, or a gift?", as it is drawn (Entries): one entry at the most, and none after one was answered today. */
export function unsure(c: Ctx): { id: Id; asks: { text: string; options: { key: string; label: string }[] } } | undefined {
  const unit = accountUnit(c.s); if (!unit) return undefined; const k = known(c, unit), d = doubt(k, askedOn(k)); return d && { id: d.id, asks: { text: 'For you, or a gift?', options: d.ways.map((x) => ({ key: x.line, label: x.name })) } };
}
/** What an entry was for, tapped: it goes to that line, and the shop is remembered. */
export const taught = (c: Ctx, h: Happening, unit: string, into: Id): Rec[] => teach(known(c, accountUnit(c.s) ?? unit), h.id, into, { id: `${TAP}${h.id}`, at: c.now });
