import type { Out } from '@vidura/engine';

type Group = Out<'tasks'>['groups'][number];

/** What was ticked or deleted on this page stays where it was, ticked or as the line that says so, until the page is opened again: a list that jumps under a finger
 *  makes the next tap a wrong one. The engine's list has already let it go, so it is put back in its old place here. */
export function withTicked(before: Group[], now: Group[], ticked: ReadonlySet<string>, gone: { has(id: string): boolean } = new Set<string>()): Group[] {
  const listed = new Set(now.flatMap((g) => g.rows.map((r) => r.id)));
  // What repeats stays listed after its tick, with its next time, and so it stays in its place too: also under "Today", when its next turn is another day.
  now = held(before, now, ticked);
  const out = now.map((g) => { const old = before.find((x) => x.id === g.id && x.rows.some((r) => r.of || ticked.has(r.id)))?.rows.map((r) => r.id) ?? [], at = (id: string) => (old.includes(id) ? old.indexOf(id) : old.length); return { ...g, rows: [...g.rows].sort((a, b) => (a.id !== b.id && old.length ? at(a.id) - at(b.id) : 0)) }; });
  for (const [i, g] of before.entries()) {
    const missing = g.rows.map((row, at) => ({ row, at })).filter(({ row }) => (ticked.has(row.id) || gone.has(row.id)) && !listed.has(row.id));
    if (!missing.length) continue;
    let home = out.find((o) => o.id === g.id);
    if (!home) { home = { ...g, rows: [] }; out.splice(i, 0, home); }
    for (const { row, at } of missing) home.rows.splice(at, 0, gone.has(row.id) ? row : { ...row, tick: 'done' });
  }
  return out;
}
/** A row that was ticked here and has gone to another group comes back to the one where the finger left it, as it reads now. */
function held(before: Group[], now: Group[], ticked: ReadonlySet<string>): Group[] {
  const was = (id: string) => before.find((g) => g.rows.some((r) => r.id === id)), moved = now.flatMap((g) => g.rows.filter((r) => ticked.has(r.id) && was(r.id) && was(r.id)!.id !== g.id)); if (!moved.length) return now;
  const out = now.map((g) => ({ ...g, rows: g.rows.filter((r) => !moved.includes(r)) })).filter((g) => g.rows.length);
  for (const r of moved) { const home = was(r.id)!, there = out.find((g) => g.id === home.id); if (there) there.rows.push(r); else out.splice(before.indexOf(home), 0, { ...home, rows: [r] }); }
  return out;
}
/** The same for a plain list. */
export function withGone<T extends { id: string }>(before: T[], now: T[], gone: { has(id: string): boolean }): T[] {
  const listed = new Set(now.map((x) => x.id)), out = [...now];
  for (const [at, x] of before.entries()) if (gone.has(x.id) && !listed.has(x.id)) out.splice(at, 0, x);
  return out;
}
