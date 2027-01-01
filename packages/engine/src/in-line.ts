// The pieces of one medicine, one after the other (docs/decisions/255). Small and by itself: it is needed after every sentence and every meeting of two devices, and the rest about changes (every-turn.ts) only with a sentence.
import { addDays, type Day, EVENED, type Id, isDose, keptCopy, type Rule, type Thing } from '@vidura/core';
import type { Ctx } from './views/types.ts';

/** A change from a later day on leaves pieces that follow each other, and each names the one that it takes over from (`replaces`). An Undo of an older change, or a word said on another device meanwhile, breaks that line: a medicine would ring at both hours, be silent for some days, or ring again after it was stopped. So the whole line is laid out anew, from what the person said: on each day the piece counts that was said last of those that have begun, and it ends the day before the next one. What was stopped after a piece was said takes that piece along. */
export function inLine(c: Ctx): Thing[] {
  const raw = new Map<Id, Thing>(); for (const r of c.s.recs.values()) if ('role' in r && r.role === 'rhythm' && r.rule) raw.set(r.id, r); if (![...raw.values()].some((t) => t.replaces)) return [];
  // What it was before a change for good (medicine-past.ts) is no piece of it.
  const up = (t: Thing): Thing | undefined => { let p = raw.get(t.replaces ?? ''); for (let n = 0; keptCopy(c.s, p) && n < 99; n++) p = raw.get(p!.replaces ?? ''); return p; };
  const ours = (t: Thing, f: string): boolean => { const w = c.s.wrote(t.id, f), x = w ? c.s.history.get(w) : undefined; return x?.say === EVENED && x.by === 'vidura'; }, ended = (t: Thing) => t.state === 'dropped' && !ours(t, 'state'), day = (t: Thing) => t.rule!.from;
  const lines = new Map<Id, Thing[]>(), first = (t: Thing): Thing => { let r = t; for (let p = up(r), n = 0; p && n < 99; p = up(r), n++) r = p; return r; }; for (const t of raw.values()) { const k = first(t).id, had = lines.get(k); if (had) had.push(t); else lines.set(k, [t]); }
  return [...lines.values()].filter((all) => all.length > 1).flatMap((all) => {
    // Its last day as it was said. One that only made room for the next piece is none: that piece may have been taken back.
    const end = (t: Thing, until: Day | undefined, n = 0): Day | undefined => { const by = until && n < 99 ? all.find((x) => x !== t && addDays(day(x), -1) === until && !ended(x)) : undefined; if (!by) return until; const cut = by.gone ? c.s.history.get(c.s.wrote(by.id, 'role') ?? '')?.ops.find((o) => o.id === t.id && o.f === 'rule')?.was as Rule | undefined : undefined; return cut ? end(t, cut.until, n + 1) : end(by, by.rule!.until, n + 1); };
    const over = (t: Thing): boolean => { for (let p = up(t), n = 0; p && n < 99; p = up(p), n++) if (!p.gone && ended(p) && (p.closed ?? '') > (t.made ?? '')) return true; return false; };
    let next: Day | undefined; return all.filter((t) => !t.gone && !ended(t) && isDose(c.s, t)).sort((a, b) => (`${a.made ?? ''} ${day(a)} ${a.id}` > `${b.made ?? ''} ${day(b)} ${b.id}` ? -1 : 1)).flatMap((t): Thing[] => {
      const { state, closed: _, ...on } = t, last = [end(t, t.rule!.until), next && addDays(next, -1)].filter((d): d is Day => !!d).sort()[0]; if (over(t) || (last && last < day(t))) return state === 'dropped' ? [] : [{ ...t, state: 'dropped', closed: c.now }];
      next = day(t); const { until, ...rule } = t.rule!; return until === last && state !== 'dropped' ? [] : [{ ...(state === 'dropped' ? on : t), rule: { ...rule, ...(last ? { until: last } : {}) } } as Thing];
    });
  });
}
export function keepInLine(c: Ctx): void { const put = inLine(c); if (put.length) c.s.commit('vidura', put, { say: EVENED }); }
