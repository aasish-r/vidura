// The answer to "was said on two devices", under the bell. Fetched with that answer: an opening does not need it.
import { EVENED, type Id, occ } from '@vidura/core';
import { BOTH, dayOf, loserOf, marks, pastOf, rawThing, two, write } from './both-said.ts';
import type { Ctx } from './views/types.ts';

/** "Right", or "They are two". */
export function answerBoth(c: Ctx, id: Id, key: string): { ok: boolean; change?: string } {
  const q = c.s.find(id); if (q?.question?.kind !== BOTH || q.state !== 'open' || (key !== 'one' && key !== 'two')) return { ok: false };
  if (key === 'two') {
    // What went over goes back: one of them was marked, and not both.
    const to = c.s.find(q.question.of!), t = rawThing(c, loserOf(q)); two(c, q); if (to && t) {
      const p = pastOf(c, [to, t]), m = marks(c, to, [to], p);
      // Also where it was marked before the link, and nobody here can see that change: the day was only ever written by this file.
      const ours = [...p.of].filter(([k, xs]) => k === occ(to.id, k.slice(to.id.length + 1)) && !!dayOf(c, k) && xs.some((x) => x.ops.some((o) => o.id === k && o.f === 'act')) && xs.every((x) => x.say === EVENED)).map(([k]) => k), all = new Set(ours);
      write(c, { set: m.set.filter((x) => !all.has(x.id)), gone: [...new Set([...m.gone, ...ours])] });
    }
  }
  const ch = c.s.commit(c.w.me, [{ ...q, state: 'done', closed: c.now, question: { ...q.question, answer: key } }]); return { ok: true, ...(key === 'two' ? { change: ch.at } : {}) };
}
