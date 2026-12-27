// The coach's next step (the philosophy, "A coach, little by little"; #128, decision 210). One line gets one small step, worked out from what is on record or said in the person's own words. No model is asked.
// The step itself is the only thing that is stored: a rhythm by Vidura that serves the line. How it goes is worked out each time (core's coach.ts).
import { addDays, type Id, ideas, type Thing } from '@vidura/core';
import { danger, meant, sealed } from '@vidura/assistant';
import { inSentence } from './answers/rows.ts';
import type { Done } from './api.ts';
import { S } from './step-lines.ts';
import { halfOf, named, offerId, STEPS } from './step-offer.ts';
import { medicinesOf } from './turns.ts';
import type { Ctx } from './views/types.ts';

export { askRenewals, renewing } from './renewals.ts';
export { offered } from './step-offer.ts';
export { pages, stepDay } from './coach-view.ts';
/** Takes a step on for a line, or puts the coach to rest. `take:<name>`: one of those that were offered. `own:<words>`: their own. The one in play gives way. */
export function answerOffer(c: Ctx, id: Id, key: string): Done {
  const t = c.s.find(id.slice(offerId('').length)); if (!t?.target || !t.line) return { ok: false };
  const old = c.s.things('rhythm').find((r) => r.by === 'vidura' && r.state === 'open' && !!r.rule && !!c.s.find(r.serves)?.line);
  if (key === 'rest') { if (old) return { ok: false }; const ch = c.s.commit(c.w.me, [{ id: c.id(), role: 'question', name: t.name, by: c.w.me, via: 'said', made: c.now, state: 'done', closed: c.now, question: { kind: STEPS, of: t.id, ways: [], answer: 'rest' } }]); return { ok: true, change: ch.at, line: S.rests }; }
  if (old && old.serves !== t.id) return { ok: false, line: S.oneOnly };
  const own = (key.startsWith('own:') ? key.slice(4) : undefined)?.replace(/\s+/g, ' ').trim(), idea = own === undefined ? ideas(c.s, t, c.today).map((x) => named(c, t, x)).find((x) => key === `take:${x.name}`) : undefined; if (own === undefined && !idea) return { ok: false };
  if (own !== undefined) {
    if (own.length < 3 || own.length > 120) return { ok: false, line: S.length };
    // The words of a bad moment get the page that answers them, and a tablet or something secret is no step.
    const pills = medicinesOf(c); if (danger(own, pills)) return { ok: false, care: true }; if (sealed(own).length) return { ok: false, line: S.secret }; if (meant(own, pills).length || /\b(?:tablets?|pills?|medicines?|dose|insulin|goli|dawa\w*)\b/i.test(own)) return { ok: false, line: S.medicine };
  }
  return { ...begin(c, t, own ?? idea!.name, idea?.minutes, old), line: S.taken };
}
/** It begins today where the evening has not come yet, so that its first evening asks about a day that had it. */
function begin(c: Ctx, t: Thing, name: string, minutes: number | undefined, old: Thing | undefined): Done {
  const from = c.now.slice(0, 10) === c.today && c.now.slice(11) < '12:00' && !(old && old.rule!.from === c.today) ? c.today : addDays(c.today, 1);
  const ch = c.s.commit(c.w.me, [...(old ? [{ ...old, state: 'dropped' as const, closed: c.now, rule: { ...old.rule!, until: c.today } }] : []), { id: c.id(), role: 'rhythm', name: name.charAt(0).toUpperCase() + name.slice(1).replace(/\.$/, ''), by: 'vidura', via: 'worked', made: c.now, state: 'open', serves: t.id, ...(minutes ? { minutes } : {}), ...(old ? { replaces: old.id } : {}), rule: { freq: 'day', from } } as Thing]);
  return { ok: true, change: ch.at };
}
export function smaller(c: Ctx, step: Thing): Done { const t = c.s.find(step.serves), n = halfOf(step); return t && n && n < step.minutes! ? { ...begin(c, t, S.least(c.f.minutes(n), inSentence(t.name)), n, step), line: S.taken } : { ok: false }; }
