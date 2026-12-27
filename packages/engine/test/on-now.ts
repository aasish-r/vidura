// A focus begun in a test, as the one reader or a button would begin it: the name, what stands before it, and an end or none.
import type { Clock, Id, Wall } from '@vidura/core';
import { type FocusAct, focusRecs } from '../src/focus-record.ts';
import type { createEngine } from '../src/host.ts';

type Engine = ReturnType<typeof createEngine>;
export const act = (e: Engine, x: FocusAct): { change: string; before?: string } | undefined => e.change(() => { const c = e.ctx(), did = focusRecs(c, x, c.id); return did && { change: c.s.commit(c.w.me, did.recs).at, ...(did.before ? { before: `${did.before.name} ${did.before.minutes}` } : {}) }; });
export const begin = (e: Engine, name: string, until?: Clock, thing?: Id) => act(e, { do: 'begin', name, art: 'the', from: e.ctx().now as Wall, ...(until ? { until: `${e.ctx().now.slice(0, 10)}T${until}` as Wall } : {}), ...(thing ? { thing } : {}) });
export const stop = (e: Engine, at?: Wall) => { const h = [...e.ctx().s.haps()].filter((x) => x.focus && x.state === 'planned').at(-1)!; return act(e, { do: 'end', id: h.id, at: at ?? (e.ctx().now as Wall) }); };
