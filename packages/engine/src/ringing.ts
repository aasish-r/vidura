// May Vidura say that it will ring? Only where the phone has said yes. Where nothing can ring, the answer itself says so, because a small line under it was not read (#65).
import { addDays, isDose, isThing, type Rec } from '@vidura/core';
import { say, voiceFor } from '@vidura/assistant/lines';
import { ownHour } from './agenda.ts';
import { rings } from './open-hour.ts';
import type { Ctx } from './views/types.ts';

/** Nothing can ring here, and no phone of theirs does it. cannot: a page in a browser. no: notifications are off for Vidura on this phone. */
export const silence = (c: Ctx): 'cannot' | 'no' | undefined => !rings(c) ? undefined : c.place.kind === 'web' ? 'cannot' : c.place.ring === 'no' ? 'no' : undefined;
/** Not asked yet, not known yet, or another device's to do: then the answer says where the thing stands, and promises nothing. */
export const promises = (c: Ctx): boolean => c.place.kind === 'phone' && c.place.ring === 'yes';
/** Would a phone still ring for this? The same rule as for what does ring. */
export function toRing(c: Ctx, r: Rec): boolean {
  if (isThing(r)) return r.state !== 'dropped' && r.state !== 'done' && (isDose(c.s, r) ? !!r.rule?.at && !(r.rule.until && `${r.rule.until}T${r.rule.at}` <= c.now) : (r.rule ? c.s.between(c.today, addDays(c.today, 21)) : c.s.touching(r.id)).some((h) => h.thing === r.id && toRing(c, h)));
  return r.state === 'planned' && !!r.when.start && r.when.start > c.now && (isDose(c.s, r) || ownHour(c, r));
}
const ASKS = [['ringsNot', 'whenFor'], ['ringsNotFor', 'isItFor'], ['ringsWhich', 'whichFor'], ['remindWhat', 'whatFor']] as const, GAP = '\u0000';
/** A question of Vidura's as it is asked here. "This does not ring yet. When shall I remind you?" is a promise. Where nothing can ring the question says so, and only the hour is asked for. */
export function askedHere(c: Ctx, said: string, text: string): string {
  const hush = silence(c); if (!hush) return text; const v = voiceFor('', said);
  for (const [ring, plain] of ASKS) { const [a, b] = say(ring, { thing: GAP }, v).split(GAP), i = text.indexOf(a), end = b === undefined ? i + a.length : text.indexOf(b, i + a.length); if (i >= 0 && end >= 0) return `${text.slice(0, i)}${say(hush === 'no' ? 'phoneSilent' : 'pageSilent', {}, v)} ` + say(plain, { thing: text.slice(i + a.length, end) }, v) + text.slice(b === undefined ? end : end + b.length); }
  return text;
}
