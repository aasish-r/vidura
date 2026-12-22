// Sync, joined to the records. A change and the parcel that will carry it are written in one transaction, and so are a row from the server and what it held.
import { type Change, mergeOf, openChange, packChange, deviceOf, type Stamp, wallAt } from '@vidura/core';
import { Account, type Clockwork, Loop, MemoryStore, type Seeds, type State, type Statement, type Store, Sync, sqlStore, tagOf, type Transport } from '@vidura/sync';
import type { Status } from './api.ts';
import { spoken } from './format.ts';
import { keep, kept, type Life } from './saved.ts';
import type { Sql } from './sql.ts';
import type { Ctx } from './views/types.ts';

/** `seeds`: where this device keeps its keys. `host`: the app's full host name. `clockwork`: timers, for tests. */
export interface VaultSetup { seeds: Seeds; transport: Transport; host: string; clockwork?: Clockwork; wait?: (ms: number) => Promise<void> }
export interface Vault {
  readonly account: Account;
  /** Take in and send, now. Also after `account.begin` or after this device was let in: from then on it goes by itself. */
  go(): Promise<void>;
  stop(): void;
  now(): number;
  /** These were just written here. Answers with what must be written in the same transaction. */
  send(changes: Change[]): Statement[];
  /** The records were read from disk again, because a write failed. */
  reopened(): void;
  status(c: Ctx): Pick<Status, 'sync' | 'lastSynced' | 'stopped'>;
}
interface Around { sql?: Sql; clock(): number; life(): Life; refresh(): void; /** Write what the records took in, and these, in one transaction. */ land(more: Statement[]): void }

const SAID: Partial<Record<State, Status['sync']>> = { none: 'none', synced: 'synced', waiting: 'waiting', offline: 'offline', resting: 'resting' };

/** There is no server to listen to any more: it would only be asked again and again. */
const GONE = new Set<State>(['removed', 'forgotten']);
const moment = (c: Ctx, ms: number): string => { const w = wallAt(Math.floor(ms / 60_000), c.w.zone), day = w.slice(0, 10); return `${day === c.today ? '' : `${spoken(c.f, day, c.today)}, `}${c.f.clock(w)}`; };

export async function openVault(o: VaultSetup & Around): Promise<Vault> {
  /** While a change of ours is being written, sync's rows wait here to go with it. */
  let gather: Statement[] | undefined, sync: Sync | undefined, loop: Loop | undefined, hush = () => {}, shown: Status['sync'] = 'none', merge = mergeOf(o.life().store, o.life());
  const landed = (more: Statement[]) => { const life = o.life(), joining = merge.joining(); if (joining) life.joining = joining; else delete life.joining; o.land(more); };
  let store: Store;
  if (o.sql) { const { sql } = o; store = sqlStore((q, args) => sql.all(q, args), (mine) => { if (gather) gather.push(...mine); else { landed(mine); } }); }
  else { const memory = new MemoryStore(); store = { slot: (n) => memory.slot(n), pending: (n) => memory.pending(n), boxes: (n) => memory.boxes(n), waiting: () => memory.waiting(), write(w) { memory.write(w); if (!gather) landed([]); } }; }
  const account = await Account.open({ store, seeds: o.seeds, transport: o.transport, host: o.host, ...(o.wait ? { wait: o.wait } : {}) });
  /** What others wrote is drawn once a round has taken it in, and not after each of the small things sync keeps for itself. */
  const face = { receive: (cs: Uint8Array[]) => { merge.receive(cs); seen = true; }, parts: () => merge.parts(), join: (p: Uint8Array) => { merge.join(p); seen = true; }, face: () => merge.face(), trim: (b: number) => { merge.trim(b); }, renumber: (t: string, u: Uint8Array[]) => merge.renumber(t, u) } as ConstructorParameters<typeof Sync>[0]['merge'];
  let seen = false; const draw = () => { if (seen) { seen = false; o.refresh(); } };

  /** The newest change of mine that was handed to sync. */
  let told = ''; const last = (): Stamp => (o.sql ? kept<Stamp>(o.sql, 'told') : told) ?? '';
  const send = (changes: Change[]): Statement[] => {
    gather = []; told = changes.at(-1)!.at;
    try { sync!.add(changes.map((c) => ({ at: c.at, change: packChange(c) })), changes.some((c) => c.forget)); return [...gather, keep('told', told)]; } finally { gather = undefined; }
  };

  function begin(): void {
    // Used alone until now: everything here goes in under the number this device was given.
    const first = !store.slot('sync'), all = first ? face.renumber(tagOf(account.dev), o.life().store.retold().map(packChange) as never) : [];
    sync = new Sync({ store, merge: face, account, now: o.clock, onEarly: draw, onWork: () => loop?.work() });
    // Something may have been said between the start of the engine and the moment the keys were there. It is in the log, and is sent now.
    const late = first ? [] : [...o.life().store.log.values()].filter((c) => !c.old && c.at > last() && deviceOf(c.at) === o.life().store.device).sort((a, b) => (a.at < b.at ? -1 : 1));
    if (all.length) sync.add(all.map((change) => ({ at: openChange(change).at, change }))); else if (late.length) landed(send(late)); else landed([]);
    if (first) { told = o.life().store.seen.get(o.life().store.device) ?? ''; landed([keep('told', told)]); }
    loop = new Loop(sync, () => !!account.vault, (s) => { if (GONE.has(s.state)) hush(); seen = false; o.refresh(); }, o.clockwork); hush = account.listen((head) => loop?.heard(head));
  }
  if (account.vault) begin();
  return {
    account, now: () => sync?.now() ?? o.clock(),
    async go() { if (!sync) { if (!account.vault) return; begin(); } await loop!.now(); },
    stop() { hush(); loop?.stop(); },
    send: (changes) => (sync && changes.length ? send(changes) : []),
    reopened() { merge = mergeOf(o.life().store, o.life()); sync?.reread(); },
    status(c) {
      const s = loop?.status; if (!s) return { sync: 'none' }; shown = SAID[s.state] ?? (s.state === 'working' ? shown === 'none' ? 'waiting' : shown : 'waiting');
      const stopped = s.state !== 'working' && !SAID[s.state] ? { stopped: s.state as NonNullable<Status['stopped']> } : {};
      return { sync: shown, ...stopped, ...(s.last === undefined ? {} : { lastSynced: moment(c, s.last) }) };
    },
  };
}
