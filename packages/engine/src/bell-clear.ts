// The press that takes lines off the bell, and the one that brings them back. Fetched with the first press: an opening needs neither.
import type { Id, Thing } from '@vidura/core';
import type { Done } from './api.ts';
import { bellViews } from './answers/bell.ts';
import { ENDS, isHere, NOTICE, noticeKey, offAt, type OffHere } from './bell-off.ts';
import { run } from './commands.ts';
import { L } from './lines.ts';
import type { TaskViews } from './views/tasks.ts';
import type { Ctx } from './views/types.ts';

/** More than anybody has. The oldest leave first, and their lines are long over by then. */
const MOST = 1000;
const withOff = (had: OffHere, keys: string[], press: string): OffHere => [...had.filter(([k]) => !keys.includes(k)), ...keys.map((k): [string, string] => [k, press])].slice(-MOST);

const offBell = (c: Ctx, key: string): Thing => ({ id: offAt(key), role: 'service', name: 'bell', by: c.w.me, via: 'said', made: c.now, state: 'done' });
/** What this was about is over: another notice stands there or none, and medicines ring again. If the same thing happens once more, it is said once more. `known`: that no notice stands there is sure. */
export const overNow = (had: OffHere, now: string | undefined, known: boolean, ends: boolean): OffHere => had.filter(([k]) => (k.startsWith(NOTICE) ? (now === undefined ? !known : k === noticeKey(now)) : ends || !k.startsWith(ENDS)));

/** All that can be taken off as it stands there now, and nothing else. */
const bellKeys = (c: Ctx): Set<string> => { const v = bellViews.bell(c, {}) as TaskViews['bell']['out']; return new Set([...v.notice?.off ?? [], ...v.told?.rows.flatMap((r) => r.off ?? []) ?? [], ...v.tasks.flatMap((r) => r.off ?? []), ...v.questions.flatMap((q) => q.off ?? [])]); };
/** `together`: a change of the records and of what this device remembers, in one transaction. `has`: does this press still stand? */
export interface Clearing { ctx(): Ctx; change<T>(work: () => T): T; together<T>(work: () => T, next: (had: OffHere) => OffHere): T; press(): Id; has(press: string): boolean }
export const clearing = (o: Clearing) => ({
  /** What the page showed goes off together, and comes back together. The records' half is a change like any other, in the same transaction. */
  off(keys: string[]): Done {
    const there = bellKeys(o.ctx()), all = [...new Set(keys)].filter((k) => there.has(k)), here = all.filter(isHere), rest = all.filter((k) => !isHere(k)), press = o.press(); if (!all.length) return { ok: false };
    const mark = (): string => { const c = o.ctx(); return rest.length ? c.s.commit(c.w.me, rest.map((k) => offBell(c, k))).at : ''; }; if (!here.length) return { ok: true, change: o.change(mark) };
    return { ok: true, change: `bell:${press}:${o.together(mark, (had) => withOff(had, here, press))}` };
  },
  back(at: string): Done {
    const [, press, real] = /^bell:([^:]*):(.*)$/.exec(at) ?? []; if (press === undefined || !o.has(press)) return { ok: false, line: L.tooOld };
    const d = o.together((): Done => (real ? run(o.ctx(), { do: 'undo', change: real }) : { ok: true }), (had) => had.filter(([, p]) => p !== press)); return d.ok ? { ok: true } : d;
  },
});
