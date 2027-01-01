// What the engine lends to the shelves, with the lock before whatever changes who is in, and
// the way from a sentence to a shelf: what a sentence may see of it, and the three things it may do (docs/decisions/212).
import { isDose, isThing, type Store, type Thing } from '@vidura/core';
import type { Hands } from '@vidura/assistant';
import type { Options } from './host.ts';
import { NotShared, type Shelves, shelvesOf } from './shelf.ts';
import type { Sql } from './sql.ts';
import type { Vault } from './vault.ts';
import type { Ctx } from './views/types.ts';

export interface Lends { o: Omit<Options, 'sql' | 'joins'> & { sql: Sql; joins: NonNullable<Options['joins']> }; vault(): Vault | undefined; joined(): Promise<Vault>; unlock(open: ReturnType<Vault['account']['take']> | undefined): Promise<unknown>; ctx(): Ctx; own(): Store; change(work: () => void): void; refresh(): void }
export type Gathered = Shelves & { outOfAll(): Promise<void> };
export async function gather({ o, ...h }: Lends): Promise<Gathered> {
  const { joins } = o, s = shelvesOf({
    sql: o.sql, transport: async () => (typeof joins.transport === 'function' ? joins.transport() : joins.transport), host: joins.host, clock: o.clock, random: o.random, zone: o.zone, ...(joins.clockwork ? { clockwork: joins.clockwork } : {}), ...(joins.wait ? { wait: joins.wait } : {}), ctx: h.ctx, own: h.own, refresh: h.refresh, change(work) { h.change(() => { work(h.own()); }); },
    async code() { const r = await (await h.joined()).account.call('shelf', {}); if (!('no' in r)) return r.code; if (r.no === 'full') return undefined; throw new Error(r.no); },
    holders() { const v = h.vault(), all = v?.heard() ? v.account.holders : [], mine = all.find((x) => x.me); return mine && { me: mine.id, all: all.map((x) => x.id) }; },
    alike(what) { const v = h.vault(); return v?.heard() ? v.account.alike(what) : undefined; },
  });
  await s.start(); let asked = -Infinity; const asks = async () => { if (!await h.unlock(h.vault()?.account.take())) throw new NotShared('finger'); asked = o.clock(); };
  // A link that waits for a day is answered hours after it was made, by whoever holds the phone then. So the lock is asked for again before somebody is let in or goes in.
  const still = async () => { const ago = o.clock() - asked; if (ago < 0 || ago > 600_000) await asks(); };
  return { ...s, /** Everything here is emptied: what is shared stays with the others, and this person goes from it, as far as somebody answers. */ async outOfAll() { for (const x of s.day.comings()) await s.day.leaveIt(x.n); for (const x of s.all()) if (!x.over) await s.leave(x.id).catch(() => {}); s.end(); }, async make(...a) { await asks(); return s.make(...a); }, async join(...a) { await asks(); return s.join(...a); }, async takeOut(...a) { await asks(); return s.takeOut(...a); }, async invite(...a) { await asks(); return s.invite(...a); },
    day: { ...s.day, async invite(...a) { await asks(); return s.day.invite(...a); }, async join(...a) { await asks(); return s.day.join(...a); }, async agree(...a) { await still(); return s.day.agree(...a); }, async come(...a) { await still(); return s.day.come(...a); } } };
}

export const sharedBy = (all: Shelves, ctx: () => Ctx): Hands['shelves'] => (all.all().every((x) => x.over) ? undefined : {
  /** As it is now: what was put there a moment ago stands in it. */
  get all() { return all.all(); },
  async add(on, things) { return all.add(on, things); },
  async ask(on, id, of) { return all.ask(on, id, of); },
  async mark(on, id, how) { return all.mark(on, id, how); },
  call(on, as) { all.call(on, as); },
  callOne(on, who, as) { all.callOne(on, who, as); },
  /** A copy of something of their own. What somebody else wrote, what is locked, a medicine, and whatever speaks of a body, of money or of a secret stays. */
  async copy(on, id) {
    const c = ctx(), t = c.s.get(id) as Thing | undefined; if (!t || !isThing(t) || !['task', 'note', 'known'].includes(t.role) || t.sealed || t.locked || t.with || t.via === 'read' || t.about || t.does?.length || isDose(c.s, t as never)) return undefined;
    const { mayGo } = await import('@vidura/assistant/shelf-said'), { holder: _, ...own } = t; return mayGo(`${t.name}\n${t.text ?? ''}`, [...c.s.things('line')].filter((l) => l.line?.unit === 'dose')) ? all.add(on, [own]) : undefined;
  },
});
