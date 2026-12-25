// Who came and who went, in words. The ring's signed changes say it, so every device has the same lines and none can take one away.
import type { Day } from '@vidura/core';
import { type Format, inWords, spoken } from './format.ts';
import { L } from './lines.ts';
import type { Vault } from './vault.ts';
import type { Place } from './views/types.ts';

const DAY = 864e5, STAYS = 14 * DAY, T = L.keys.told;

/** The name of a device, as it is shown. Whoever is in may write one, so it is short, and at most two signs of a number stand in it, in any script: the six that somebody is asked for never do. */
export const deviceName = (name: string | undefined): string => { let left = 2; return (name ?? '').replace(/\p{N}/gu, (n) => (left-- > 0 ? n : '')).replace(/\s+/g, ' ').trim().slice(0, 24).trim() || L.keys.aDevice; };
/** Everything was saved to a file: when, on which device, and when this one learned of it. */
export interface Saved { id: string; at: number; heard: number; where: string; /** What else there is to say about it. */ more?: string }
export function whoCame(vault: Vault | undefined, nameOf: (id: string) => string, f: Format, day: (ms: number) => Day, today: Day, clock: number, saved: Saved[]): Pick<Place, 'told' | 'asked'> {
  type Told = NonNullable<Place['told']>[number]; const now = vault?.account.now() ?? clock, isFresh = (heard: number) => (day(heard) >= day(now - DAY) ? { fresh: true as const } : {}), all: { at: number; row: Told }[] = [];
  for (const x of saved) if (now - x.heard <= STAYS) all.push({ at: x.at, row: { id: x.id, name: T.saved, note: [x.where ? T.on(x.where) : '', x.more ?? ''].filter(Boolean).join('. '), right: f.day(day(x.at), { from: today }), ...isFresh(x.heard) } });
  const newest = (): Told[] => all.sort((a, b) => b.at - a.at).map((x) => x.row);
  if (!vault?.account.vault) return all.length ? { told: newest() } : {};
  const { account } = vault, here = new Map(account.holders.map((h) => [h.id, h]));
  for (const t of account.told) {
    if (now - t.heard > STAYS) continue;
    const by = t.by.kind === 'device' ? nameOf(t.by.id) : '', right = f.day(day(t.at), { from: today }), fresh = isFresh(t.heard);
    t.who.forEach((w, i) => {
      const it = here.get(w.id), name = w.kind === 'device' ? nameOf(w.id) : '', row = (words: string, note: string, more: object = fresh) => { all.push({ at: t.at + t.n / 1000, row: { id: `told:${t.n}:${i}`, name: words, note, right, ...more } }); };
      if (t.did === 'remove') row(w.kind === 'device' ? T.out(name) : w.kind === 'passkey' ? T.closed : T.ended, t.lapsed ? T.lapsed : by ? T.from(by) : '');
      else if (t.did === 'ask') row(T.asked, T.on(name));
      else if (t.did === 'stop' && t.times) row(t.times === 1 ? T.askedOften('once') : T.askedOften(t.times === 2 ? 'twice' : `${inWords(t.times)} times`), T.on(name));
      else if (t.did === 'stop') row(T.stopped, by ? T.from(by) : '');
      // This device's own coming in is no news here. It stands there all the same.
      else row(w.kind === 'device' ? T.came(name) : w.kind === 'passkey' ? T.added : T.made, w.kind === 'device' ? by ? T.letIn(by) : t.by.kind === 'paper' ? T.withPaper : T.withPasskey : t.waited ? T.waited(by) : T.on(by),
        { ...(it?.me ? {} : fresh), ...(it && !it.me ? { go: { to: 'device' as const, id: w.id } } : {}) });
    });
  }
  // What a device sent that nobody can read counts as nothing, here and everywhere, so it is said once and stops nobody.
  for (const x of vault.odd()) if (now - x.at <= STAYS) all.push({ at: x.at, row: { id: `odd:${x.id}`, name: T.odd(nameOf(x.id)), note: T.oddMore, right: f.day(day(x.at), { from: today }), ...isFresh(x.at), ...(here.has(x.id) ? { go: { to: 'device' as const, id: x.id } } : {}) } });
  const a = account.asked, where = a && !a.me ? nameOf(a.by) : undefined;
  return { ...(all.length ? { told: newest() } : {}), ...(a ? { asked: { line: a.ready ? L.keys.askedReady(where) : L.keys.asked(where, spoken(f, day(a.from), today)), here: a.me, ready: a.ready } } : {}) };
}
