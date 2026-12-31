// The first page after some years of records: the days around today, before the rest has been read.
import { addDays, UNDO_DAYS, wallAt } from '@vidura/core';
import type { Status } from './api.ts';
import { createEngine, type Options } from './host.ts';
import { glimpse, howMany, kept, MANY, reading, type Rows } from './saved.ts';
import type { Heard } from './opens.ts';
import type { Sql } from './sql.ts';

/** Does this device belong to a vault? Asked of the disk, before any key is there. */
const inVault = (sql: Sql): boolean => sql.all<{ n: number }>("SELECT count(*) AS n FROM sqlite_master WHERE name = 'sync_slot'")[0].n > 0 && sql.all<{ n: number }>("SELECT count(*) AS n FROM sync_slot WHERE name = 'vault'")[0].n > 0;
/** What is said of the state is only what these few records know: nothing of copies, keys or a model. `day` answers for yesterday and the week to come. */
export async function firstLook(sql: Sql, o: Options): Promise<{ status: Partial<Status>; day(d: string): Promise<unknown> | undefined }> {
  const today = wallAt(Math.floor(o.clock() / 60_000), o.zone).slice(0, 10), said = kept<Heard>(sql, 'opens'), e = createEngine({ ...o, ...(said?.decided ? { medicines: said.words.includes('medicines') } : {}), records: glimpse(sql, today, o.clock) });
  // It answers, and does nothing by itself. Without this it would fetch the rules for reading a sentence in front of the day that it is making.
  e.stop();
  const s = await new Promise<Status>((yes) => { const stop = e.status((x) => { yes(x); queueMicrotask(() => stop()); }); });
  const { moment, bell, address, initial, dayAt } = s; return { status: { moment, bell, address, initial, dayAt, ...(inVault(sql) ? { opening: true as const } : {}) }, day: (d) => d >= addDays(today, -1) && d <= addDays(today, 8) ? e.once('day', { day: d }) : undefined };
}
/**
 * Reads everything there is, and after some years, when that takes seconds, shows the days around today first. `breath` lets in what the page asks meanwhile.
 *
 * Until this is done there is no engine, and `Status.ready` is false. That is how anybody asks whether everything has been read. A part of the records
 * answers for the days around today and for nothing else: the agenda, a search, a sum, a command and a sentence wait in `serve` for the engine, and
 * nothing is written. So a stop in the middle leaves the records, and the rings the phone has, as they were.
 * `whole`: the old half of the history as well, because it did not come afterwards the last time.
 */
export async function readFirst(sql: Sql, o: Options, show: (s: Partial<Status>, day: (d: string) => Promise<unknown> | undefined) => void, breath: () => Promise<void>, whole = false): Promise<Rows | undefined> {
  if (howMany(sql) < MANY) return undefined;
  const l = await firstLook(sql, o); show(l.status, l.day); await breath();      // today is worked out and on its way before the long part begins
  for (const g = reading(sql, whole ? undefined : o.clock() - UNDO_DAYS * 86_400_000); ;) { const x = g.next(); if (x.done) return x.value; await breath(); }
}
