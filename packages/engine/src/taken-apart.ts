// A medicine was told on two devices that had not met: on the first before its hour, on the second after it. The second has no turn for today, so "took it" there is a dose that stands by itself, and the
// turn of the first would ring for a tablet that was taken (decisions 181 and 187). Nothing is written for it: the turn is only not rung, so an Undo of that dose lets it ring again.
import { deviceOf, fold, type Happening, type Id, isDose, type Thing, timeOf } from '@vidura/core';
import type { Ctx } from './views/types.ts';

/** The one that stays and the one that went, where two medicines became one (both-said.ts). `at`: when that was written. */
const joined = (c: Ctx): { stays: Id; went: Id; at: number }[] => c.s.things('question').flatMap((q) => { const k = q.question; return k?.kind === 'both' && k.of && k.answer !== 'two' ? [{ stays: k.of, went: q.id.slice('both:'.length).replace(/~\d+$/, ''), at: timeOf(c.s.wrote(q.id, 'role') ?? '0') }] : []; });
/** Is the turn `h` a tablet that was taken already, and told on the device that knew of no turn that day? Only where the medicine has one hour a day, and only of what was told before the two met: afterwards a "took it" ticks the turn itself. */
export function takenApart(c: Ctx): (h: Happening) => boolean {
  const all = joined(c); if (!all.length) return () => false;
  const told = (id: Id) => c.s.wrote(id, 'role'), nameOf = (id: Id | undefined): string => fold((c.s.asWritten(id ?? '') as Thing | undefined)?.name.trim() ?? '');
  /** Which medicine was taken. The line it counted on went with the medicine that went, and then the dose bears the name itself. One that was left out counts nothing and says so. */
  const taken = (x: Happening): string => { const e = x.effects.find((y) => y.unit === 'dose'); return e ? nameOf(e.thing) : x.effects.length || x.text?.endsWith(', left out') ? '' : fold(x.text?.trim() ?? ''); };
  return (h) => {
    const pair = h.slot && all.find((x) => x.stays === h.thing), t = pair ? c.s.find(pair.stays) : undefined; if (!pair || !t?.serves || !isDose(c.s, t)) return false;
    if (c.s.things('rhythm').some((x) => x.id !== t.id && x.state !== 'dropped' && !!x.rule?.at && isDose(c.s, x) && nameOf(x.serves) === nameOf(t.serves) && (x.about ?? '') === (t.about ?? ''))) return false;
    // The later one has no turn on its first day. Which of the two stayed is up to their ids.
    const [a, b] = [told(pair.stays), told(pair.went)]; if (!a || !b) return false; const later = deviceOf(timeOf(a) > timeOf(b) ? a : b), first = deviceOf(timeOf(a) > timeOf(b) ? b : a); if (later === first) return false;
    return c.s.between(h.slot!, h.slot!).some((x) => { const at = x.act === 'do' && x.state === 'done' && !x.thing && !x.slot && x.via === 'said' ? c.s.wrote(x.id, 'act') : undefined; return !!at && deviceOf(at) === later && timeOf(at) < pair.at && (x.about ?? c.w.me) === (t.about ?? c.w.me) && taken(x) === nameOf(t.serves); });
  };
}
