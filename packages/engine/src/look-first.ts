// The first page after some years of records: the days around today, before the rest has been read.
import { addDays, wallAt } from '@vidura/core';
import type { Status } from './api.ts';
import { createEngine, type Options } from './host.ts';
import { glimpse } from './saved.ts';
import type { Sql } from './sql.ts';

/** What is said of the state is only what these few records know: nothing of copies, keys or a model. `day` answers for yesterday and the week to come. */
export async function firstLook(sql: Sql, o: Options): Promise<{ status: Partial<Status>; day(d: string): Promise<unknown> | undefined }> {
  const today = wallAt(Math.floor(o.clock() / 60_000), o.zone).slice(0, 10), e = createEngine({ ...o, records: glimpse(sql, today, o.clock) });
  const s = await new Promise<Status>((yes) => { const stop = e.status((x) => { yes(x); queueMicrotask(() => stop()); }); });
  const { moment, bell, address, initial, dayAt } = s; return { status: { moment, bell, address, initial, dayAt }, day: (d) => d >= addDays(today, -1) && d <= addDays(today, 8) ? e.once('day', { day: d }) : undefined };
}
