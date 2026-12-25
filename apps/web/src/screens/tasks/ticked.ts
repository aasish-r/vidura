import type { Out } from '@vidura/engine';

type Group = Out<'tasks'>['groups'][number];

/** A task ticked on this page stays where it was, ticked, until the page is opened again: a list that jumps under a finger
 *  makes the next tap a wrong one. The engine's list has already let it go, so it is put back in its old place here. */
export function withTicked(before: Group[], now: Group[], ticked: ReadonlySet<string>): Group[] {
  const listed = new Set(now.flatMap((g) => g.rows.map((r) => r.id)));
  const out = now.map((g) => ({ ...g, rows: [...g.rows] }));
  for (const [i, g] of before.entries()) {
    const missing = g.rows.map((row, at) => ({ row, at })).filter(({ row }) => ticked.has(row.id) && !listed.has(row.id));
    if (!missing.length) continue;
    let home = out.find((o) => o.id === g.id);
    if (!home) { home = { ...g, rows: [] }; out.splice(i, 0, home); }
    for (const { row, at } of missing) home.rows.splice(at, 0, { ...row, tick: 'done' });
  }
  return out;
}
