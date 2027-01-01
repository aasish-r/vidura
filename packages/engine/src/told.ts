// Who came and who went, in words. The ring's signed changes say it, so every device has the same lines and none can take one away.
import type { Day } from '@vidura/core';
import { HERE } from './bell-off.ts';
import { type Format, inWords, spoken } from './format.ts';
import { L } from './lines.ts';
import type { Vault } from './vault.ts';
import type { Place } from './views/types.ts';

const DAY = 864e5, STAYS = 14 * DAY, BEGUN = 30 * 60_000, T = L.keys.told, G = L.keys.byGoogle;

/** The name of a device, as it is shown. Whoever is in may write one, so it is short, and at most two signs of a number stand in it, in any script: the six that somebody is asked for never do. */
export const deviceName = (name: string | undefined): string => { let left = 2; return (name ?? '').replace(/\p{N}/gu, (n) => (left-- > 0 ? n : '')).replace(/\s+/g, ' ').trim().slice(0, 24).trim() || L.keys.aDevice; };
export function whoCame(vault: Vault | undefined, nameOf: (id: string) => string, f: Format, day: (ms: number) => Day, today: Day, clock: number, google = false, isOff: (key: string) => boolean = () => false): Pick<Place, 'told' | 'everyone' | 'asked'> {
  type Told = NonNullable<Place['told']>[number]; const now = vault?.account.now() ?? clock, isFresh = (heard: number) => (day(heard) >= day(now - DAY) ? { fresh: true as const } : {}), all: { at: number; row: Told; came?: Day }[] = [];
  /** The newest first. Several devices on one day are one line at the place of the newest, so that the list does not alarm by its length; the line counts all of them, and it is news if one of them is. */
  const newest = (all: { at: number; row: Told; came?: Day }[]): Told[] => {
    const rows: Told[] = []; all.sort((a, b) => b.at - a.at);
    for (const [i, x] of all.entries()) {
      const same = x.came ? all.filter((y) => y.came === x.came) : []; if (same.length < 2) { rows.push(x.row); continue; } if (all.findIndex((y) => y.came === x.came) !== i) continue;
      rows.push({ id: `told:${x.came}`, name: T.cameMany(same.length), note: T.cameNote, right: x.row.right, ...(same.some((y) => y.row.fresh) ? { fresh: true as const } : {}), off: same.flatMap((y) => y.row.off), rows: same.map(({ row: { fresh: _, off: __, ...row } }) => row) });
    }
    return rows;
  };
  /** What was taken off goes before the days are put together: of two that came in on one day the second still has its line, by itself. */
  const both = (): Pick<Place, 'told' | 'everyone'> => { const left = all.filter((x) => !x.row.off.every(isOff)); return { ...(left.length ? { told: newest(left) } : {}), ...(all.length ? { everyone: newest(all) } : {}) }; };
  if (!vault?.account.vault) return {};
  const { account } = vault, here = new Map(account.holders.map((h) => [h.id, h]));
  // The very first key at Google is the one that this person made a minute ago, to begin with. It stands in the list and is no news (issue 177).
  // Only that one: the ring itself marks the first way in that a lone device adds (`first`), and it was within half an hour of the beginning. Every later key counts, whoever made it.
  const founding = (t: (typeof account.told)[number]): boolean => !!t.first && t.at - (here.get(t.by.id)?.since ?? -Infinity) <= BEGUN && t.who.every((w) => here.get(w.id)?.google);
  for (const t of account.told) {
    if (now - t.heard > STAYS) continue;
    const by = t.by.kind === 'device' ? nameOf(t.by.id) : '', right = f.day(day(t.at), { from: today }), fresh = founding(t) ? {} : isFresh(t.heard);
    t.who.forEach((w, i) => {
      const it = here.get(w.id), name = w.kind === 'device' ? nameOf(w.id) : '', row = (words: string, note: string, more: object = fresh, came?: Day) => { all.push({ at: t.at + t.n / 1000, ...(came ? { came } : {}), row: { off: [`${HERE}told:${t.n}:${t.at}:${t.did}:${t.times ?? ''}:${w.id}`], id: `told:${t.n}:${i}`, name: words, note, right, ...more } }); };
      if (t.did === 'remove') row(w.kind === 'device' ? T.out(name) : w.kind === 'passkey' ? google ? G.closed : T.closed : T.ended, t.lapsed ? T.lapsed : by ? T.from(by) : '');
      else if (t.did === 'ask') row(T.asked, T.on(name));
      else if (t.did === 'stop' && t.times) row(t.times === 1 ? T.askedOften('once') : T.askedOften(t.times === 2 ? 'twice' : `${inWords(t.times)} times`), T.on(name));
      else if (t.did === 'stop') row(T.stopped, by ? T.from(by) : '');
      // This device's own coming in is no news here. It stands there all the same.
      else row(w.kind === 'device' ? T.came(name) : w.kind === 'passkey' ? google ? G.added : T.added : T.made, w.kind === 'device' ? by ? T.letIn(by) : t.by.kind === 'paper' ? T.withPaper : google ? G.with : T.withPasskey : t.waited ? T.waited(by) : T.on(by),
        { ...(it?.me ? {} : fresh), ...(it && !it.me ? { go: { to: 'device' as const, id: w.id } } : {}) }, w.kind === 'device' && !it?.guest ? day(t.at) : undefined);      // whoever came with a key that nobody confirmed stands alone and is not one of several
    });
  }
  // What a device sent that nobody can read counts as nothing, here and everywhere, so it is said once and stops nobody.
  for (const x of vault.odd()) if (now - x.at <= STAYS) all.push({ at: x.at, row: { off: [`${HERE}odd:${x.id}:${x.at}`], id: `odd:${x.id}`, name: T.odd(nameOf(x.id)), note: T.oddMore, right: f.day(day(x.at), { from: today }), ...isFresh(x.at), ...(here.has(x.id) ? { go: { to: 'device' as const, id: x.id } } : {}) } });
  const a = account.asked, where = a && !a.me ? nameOf(a.by) : undefined;
  return { ...both(), ...(a ? { asked: { line: a.ready ? L.keys.askedReady(where) : L.keys.asked(where, spoken(f, day(a.from), today)), here: a.me, ready: a.ready } } : {}) };
}
