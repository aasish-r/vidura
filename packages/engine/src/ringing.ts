// May Vidura say that it will ring? Only where the phone has said yes. Where nothing can ring, the answer itself says so, because a small line under it was not read (#65).
import { addDays, isDose, isThing, type Rec, type Wall } from '@vidura/core';
import { say, voiceFor } from '@vidura/assistant/lines';
import { ringsAt } from './agenda.ts';
import { rings } from './open-hour.ts';
import type { Ctx } from './views/types.ts';

/** Nothing can ring here, and no phone of theirs does it. cannot: a page in a browser. no: notifications are off for Vidura on this phone. */
/** `other`: not of a medicine. That is all a page rings for, and only with a locked copy, because our server wakes it (149). */
export const silence = (c: Ctx, other?: boolean): 'cannot' | 'no' | undefined => !rings(c) ? undefined : c.place.kind === 'web' && !(other && c.place.vault && c.place.ring) ? 'cannot' : c.place.ring === 'no' ? 'no' : undefined;
/** Why this does not ring here, if it would ring on a phone. */
export const mute = (c: Ctx, r: Rec): 'cannot' | 'no' | undefined => (toRing(c, r) ? silence(c, !isDose(c.s, r)) : undefined);
/** Not asked yet, not known yet, or another device's to do: then the answer says where the thing stands, and promises nothing. */
export const promises = (c: Ctx): boolean => c.place.kind === 'phone' && c.place.ring === 'yes';
/** Would a phone still ring for this? The same rule as for what does ring. */
export const toRing = (c: Ctx, r: Rec): boolean => nextRing(c, r) !== undefined;
/** And when it does, the next time. */
export function nextRing(c: Ctx, r: Rec): Wall | undefined {
  if (!isThing(r)) { const at = isDose(c.s, r) ? r.act === 'do' && r.state === 'planned' ? r.when.start : undefined : ringsAt(c, r); return at && at > c.now ? at : undefined; }
  if (r.state === 'dropped' || r.state === 'done') return undefined;
  const all = (r.rule ? c.s.between(c.today, addDays(r.rule.from > c.today ? r.rule.from : c.today, 32)) : c.s.touching(r.id)).filter((h) => h.thing === r.id); for (const h of all) { const at = nextRing(c, h); if (at) return at; } return undefined;
}
const ASKS = [['ringsNot', 'whenFor'], ['ringsNotFor', 'isItFor'], ['ringsWhich', 'whichFor'], ['remindWhat', 'whatFor']] as const, GAP = '\u0000';
/** A question of Vidura's as it is asked here. "This does not ring yet. When shall I remind you?" is a promise. Where nothing can ring the question says so, and only the hour is asked for. */
export function askedHere(c: Ctx, said: string, text: string): string {
  const hush = silence(c); if (!hush) return text; const v = voiceFor('', said);
  for (const [ring, plain] of ASKS) { const [a, b] = say(ring, { thing: GAP }, v).split(GAP), i = text.indexOf(a), end = b === undefined ? i + a.length : text.indexOf(b, i + a.length); if (i >= 0 && end >= 0) return `${text.slice(0, i)}${say(hush === 'no' ? 'phoneSilent' : 'pageSilent', {}, v)} ` + say(plain, { thing: text.slice(i + a.length, end) }, v) + text.slice(b === undefined ? end : end + b.length); }
  return text;
}
