// Who came and who went, in words. The ring's signed changes say it, so every device has the same lines and none can take one away.
import type { Day } from '@vidura/core';
import { type Format, spoken } from './format.ts';
import { L } from './lines.ts';
import type { Vault } from './vault.ts';
import type { Place } from './views/types.ts';

const DAY = 864e5, STAYS = 14 * DAY, T = L.keys.told;

export function whoCame(vault: Vault | undefined, nameOf: (id: string) => string, f: Format, day: (ms: number) => Day, today: Day, /** How many records stand as somebody left them who came in with an account alone. */ changed = 0): Pick<Place, 'told' | 'asked'> {
  if (!vault?.account.vault) return {};
  const { account } = vault, now = account.now(), here = new Map(account.holders.map((h) => [h.id, h])), out: NonNullable<Place['told']> = [], guests = new Set(account.came.values()), did = (w: { id: string }, note: string) => (changed && guests.has(w.id) ? [note, L.keys.guest.count(changed)].filter(Boolean).join('. ') : note);
  for (const t of account.told) {
    if (now - t.heard > STAYS) continue;
    const by = t.by.kind === 'device' ? nameOf(t.by.id) : '', right = f.day(day(t.at), { from: today }), fresh = day(t.heard) >= day(now - DAY) ? { fresh: true as const } : {};
    t.who.forEach((w, i) => {
      const it = here.get(w.id), name = w.kind === 'device' ? nameOf(w.id) : '', row = (words: string, note: string, more: object = fresh) => { out.push({ id: `told:${t.n}:${i}`, name: words, note, right, ...more }); };
      if (t.did === 'remove') row(w.kind === 'device' ? T.out(name) : w.kind === 'passkey' ? T.closed : w.kind === 'account' ? T.accountClosed : T.ended, did(w, t.lapsed ? T.lapsed : by ? T.from(by) : ''), { ...fresh, ...(changed && guests.has(w.id) ? { go: { to: 'device' as const, id: w.id } } : {}) });
      else if (t.did === 'ask') row(T.asked, T.on(name));
      else if (t.did === 'stop') row(T.stopped, by ? T.from(by) : '');
      // This device's own coming in is no news here. It stands there all the same.
      else row(w.kind === 'device' ? T.came(name) : w.kind === 'passkey' ? T.added : w.kind === 'account' ? T.accountAdded : T.made, did(w, w.kind === 'device' ? by ? T.letIn(by) : t.by.kind === 'paper' ? T.withPaper : t.by.kind === 'account' ? T.withAccount : T.withPasskey : t.waited ? T.waited(by) : T.on(by)),
        { ...(it?.me ? {} : fresh), ...((it && !it.me) || (changed && guests.has(w.id)) ? { go: { to: 'device' as const, id: w.id } } : {}) });
    });
  }
  const a = account.asked, where = a && !a.me ? nameOf(a.by) : undefined;
  return { ...(out.length ? { told: out.reverse() } : {}), ...(a ? { asked: { line: a.ready ? L.keys.askedReady(where) : L.keys.asked(where, spoken(f, day(a.from), today)), here: a.me, ready: a.ready } } : {}) };
}
