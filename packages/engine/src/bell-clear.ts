// The press that takes lines off the bell, and the one that brings them back. Fetched with the first press: an opening needs neither.
import type { Id, Thing } from '@vidura/core';
import type { Done } from './api.ts';
import { bellViews } from './answers/bell.ts';
import { isHere, NOTICE, noticeKey, offAt, type OffHere } from './bell-off.ts';
import { run } from './commands.ts';
import { keep, type Statement } from './saved.ts';
import { L } from './lines.ts';
import type { TaskViews } from './views/tasks.ts';
import type { Ctx } from './views/types.ts';

/** More than anybody has. The oldest leave first, and their lines are long over by then. */
const MOST = 1000;
const withOff = (had: OffHere, keys: string[], press: string): OffHere => [...had.filter(([k]) => !keys.includes(k)), ...keys.map((k): [string, string] => [k, press])].slice(-MOST);

const offBell = (c: Ctx, key: string): Thing => ({ id: offAt(key), role: 'service', name: 'bell', by: c.w.me, via: 'said', made: c.now, state: 'done' });
/** What this was about is over: another notice stands there, or none. If the same thing happens once more, it is said once more. `known`: that none stands there is sure. */
export const overNow = (had: OffHere, now: string | undefined, known: boolean): OffHere => had.filter(([k]) => !k.startsWith(NOTICE) || (now === undefined ? !known : k === noticeKey(now)));


/** All that can be taken off as it stands there now, and nothing else. */
const bellKeys = (c: Ctx): Set<string> => { const v = bellViews.bell(c, {}) as TaskViews['bell']['out']; return new Set([...v.notice?.off ?? [], ...v.told?.rows.flatMap((r) => r.off ?? []) ?? [], ...v.tasks.flatMap((r) => r.off ?? []), ...v.questions.flatMap((q) => q.off ?? [])]); };
/** `had`, `put`: what this device remembers, while it runs. `sure`: the server has answered, or there is none, so that no notice stands there is known. */
export interface Clearing { ctx(): Ctx; change<T>(work: () => T, more?: () => Statement[]): T; press(): Id; had(): OffHere; put(next: OffHere): void; sure(): boolean }
export function clearing(o: Clearing) {
  /** A change of the records and of what this device remembers, in one transaction. */
  const together = <T>(work: () => T, next: (had: OffHere) => OffHere): T => { const had = o.had(); try { return o.change(work, () => { const now = next(had); o.put(now); return [keep('bellOff', now)]; }); } catch (e) { o.put(had); throw e; } };
  return {
    /** What the page showed goes off together, and comes back together. The records' half is a change like any other, in the same transaction. */
    off(keys: string[]): Done {
      const there = bellKeys(o.ctx()), all = [...new Set(keys)].filter((k) => there.has(k)), here = all.filter(isHere), rest = all.filter((k) => !isHere(k)), press = o.press(); if (!all.length) return { ok: false };
      const mark = (): string => { const c = o.ctx(); return rest.length ? c.s.commit(c.w.me, rest.map((k) => offBell(c, k))).at : ''; }; if (!here.length) return { ok: true, change: o.change(mark) };
      return { ok: true, change: `bell:${press}:${together(mark, (had) => withOff(had, here, press))}` };
    },
    back(at: string): Done {
      const [, press, real] = /^bell:([^:]*):(.*)$/.exec(at) ?? []; if (!o.had().some(([, p]) => p === press)) return { ok: false, line: L.tooOld };
      const d = together((): Done => (real ? run(o.ctx(), { do: 'undo', change: real }) : { ok: true }), (had) => had.filter(([, p]) => p !== press)); return d.ok ? { ok: true } : d;
    },
    /** A notice that is over is forgotten here, so that the next one of its kind is said again. */
    over(now: string | undefined): void { const next = (had: OffHere) => overNow(had, now, o.sure()); if (next(o.had()).length < o.had().length) together(() => {}, next); },
  };
}
