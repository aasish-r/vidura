// Sync, joined to the records. A change and the parcel that will carry it are written in one transaction, and so are a row from the server and what it held.
import { type Change, mergeOf, openChange, packChange, deviceOf, type Id, type Stamp, wallAt, livedOn } from '@vidura/core';
import { b64, hash, Sealed, unb64 } from '@vidura/crypto';
import { Account, type Clockwork, Fault, Forgotten, Full, Outdated, Refused, Removed, Resting, SignedOut, Shut, Loop, MemoryStore, Offline, type Seeds, type State, type Statement, type Store, Sync, sqlStore, tagOf, type Transport, Unopenable } from '@vidura/sync';
import type { Status } from './api.ts';
import { L } from './lines.ts';
import { spoken } from './format.ts';
import { keep, kept, type Life } from './saved.ts';
import type { In } from '@vidura/sync/protocol';
import type { Sql } from './sql.ts';
import type { Ctx } from './views/types.ts';

/** `seeds`: where this device keeps its keys. `host`: the app's full host name. `clockwork`: timers, for tests. */
/** `transport` may be a promise of one, so that nobody without a vault loads what only a vault needs. */
export interface VaultSetup { seeds: Seeds; transport: Transport | (() => Promise<Transport>); host: string; clockwork?: Clockwork; wait?: (ms: number) => Promise<void> }
/** Nobody answered, or the server asks for a rest. */
export type Later = 'offline' | 'resting';
export interface Vault {
  readonly account: Account;
  /** Take in and send, now. Also after `account.begin` or after this device was let in: from then on it goes by itself. */
  go(): Promise<void>;
  stop(): void;
  /** Everything was forgotten. A round that still waits for the server ends when it comes back: it reads nothing, writes nothing and takes nothing in any more. */
  end(): void;
  now(): number;
  /** These were just written here. Answers with what must be written in the same transaction. */
  send(changes: Change[]): Statement[];
  /** The records were read from disk again, because a write failed. */
  reopened(): void;
  status(c: Ctx): Pick<Status, 'sync' | 'lastSynced' | 'stopped' | 'copy' | 'lock' | 'alone'>;
  /** Lock one fact with the second key, or open it. 'finger': the lock has to be opened first. It is shut again after each. */
  /** 'offline': another device changed the lock, and this one has to hear of it first. 'lost': nothing opens what was sealed before. With `anew`, because the person said so, the lock starts again and that stays shut for ever. */
  conceal(id: Id, value: string, anew?: boolean): Promise<{ locked: string } | 'finger' | 'lost' | 'offline'>;
  /** `some`: a value that nothing opens any more comes back empty, and does not stop the others. */
  reveal(facts: { id: Id; locked: string }[], some?: boolean): Promise<string[] | 'finger'>;
  /** One piece of the copy does not open, and the person said to go on without it. */
  goOn(): Promise<boolean>;
  /** Copying has stopped, and the person asks to look once more. false: it stops at the same place. */
  again(): Promise<boolean>;
  /** The number of a device that is in. */
  devOf(holder: Id): number | undefined;
  /** Leaves hours for a browser, or takes them away, and says which wait there now. undefined: nothing is to ring in it, or the server said no. */
  remind(what: In<'remind'>): Promise<number[] | undefined>;
  /** The server's key, which a browser asks for before it may ring. */
  pushKey(): Promise<Uint8Array | undefined>;
  /** Where this browser is reached. null: it rings no more, and what waits is dropped. false: the server said no. */
  reach(url: string | null): Promise<boolean>;
  /** One part of a file goes out, locked. 'full': the vault has no room for it. 'bad': what lies there does not go with it. */
  filePart(id: Id, i: number, parts: number, text: Uint8Array): Promise<'ok' | 'full' | 'bad' | Later>;
  /** The whole file, opened here. undefined: a part of it is missing, or does not open. Never said when only nobody answered. */
  fileGet(id: Id): Promise<Uint8Array | undefined | Later>;
  /** These are deleted at the server, whole or not, whoever sent them. */
  fileDrop(ids: Id[]): Promise<boolean>;
  /** When this device last had everything and had sent everything, in milliseconds. */
  copied(): number | undefined;
  /** Copying has stopped, and this is why. */
  stopped(): string | undefined;
  /** The server has answered, and nothing is being asked now: what others wrote up to then is here. */
  heard(): boolean;
}
interface Around { /** The connection is back, or this device has just come in. */ up?(): void; sql?: Sql; clock(): number; life(): Life; refresh(): void; /** Write what the records took in, and these, in one transaction. */ land(more: Statement[]): void }

const SAID: Partial<Record<State, Status['sync']>> = { none: 'none', synced: 'synced', waiting: 'waiting', offline: 'offline', resting: 'resting' };

/** The name of a file at the server. It is worked out from the record's own id, which is random and which the server never sees: so every device of the person knows it, and nobody else. */
export const fileName = (id: Id): Uint8Array => hash(new TextEncoder().encode(`vidura file ${id}`)).slice(0, 16) as Uint8Array;
/** The records are gone, and with them whatever a round was still to do. */
class Ended extends Error { override name = 'Ended'; }
/** Is it only that nobody answers now? Anything else is a mistake, and is thrown on. */
const notNow = (e: unknown): Later => { if (e instanceof Resting) return 'resting'; if (e instanceof Offline || e instanceof SignedOut || e instanceof Outdated || e instanceof Removed || e instanceof Forgotten || e instanceof Ended) return 'offline'; throw e; };
/** There is no server to listen to any more: it would only be asked again and again. */
const GONE = new Set<State>(['removed', 'forgotten']);
const moment = (c: Ctx, ms: number): string => { const w = wallAt(Math.floor(ms / 60_000), c.w.zone), day = livedOn(c.w, w); return `${day === c.today ? '' : `${spoken(c.f, day, c.today)}, `}${c.f.clock(w)}`; };

export async function openVault(o: VaultSetup & Around): Promise<Vault> {
  /** While a change of ours is being written, sync's rows wait here to go with it. */
  let gather: Statement[] | undefined, sync: Sync | undefined, loop: Loop | undefined, hush = () => {}, shown: Status['sync'] = 'none', merge = mergeOf(o.life().store, o.life());
  const landed = (more: Statement[]) => { const life = o.life(), joining = merge.joining(); if (joining) life.joining = joining; else delete life.joining; o.land(more); };
  let real: Store, over = false; const open = (): void => { if (over) throw new Ended(); };
  if (o.sql) { const { sql } = o; real = sqlStore((q, args) => sql.all(q, args), (mine) => { if (gather) gather.push(...mine); else { landed(mine); } }); }
  else { const memory = new MemoryStore(); real = { slot: (n) => memory.slot(n), pending: (n) => memory.pending(n), boxes: (n) => memory.boxes(n), waiting: () => memory.waiting(), write(w) { memory.write(w); if (!gather) landed([]); } }; }
  const store: Store = { slot(n) { open(); return real.slot(n); }, pending(n) { open(); return real.pending(n); }, boxes(n) { open(); return real.boxes(n); }, waiting() { open(); return real.waiting(); }, write(w) { open(); real.write(w); } };
  const account = await Account.open({ store, seeds: o.seeds, transport: typeof o.transport === 'function' ? await o.transport() : o.transport, host: o.host, now: o.clock, ...(o.wait ? { wait: o.wait } : {}) });
  /** What others wrote is drawn once a round has taken it in, and not after each of the small things sync keeps for itself. */
  type Whole = ConstructorParameters<typeof Sync>[0]['merge'];
  const face = { receive: (cs: Uint8Array[]) => { open(); merge.receive(cs); seen = true; }, parts: () => merge.parts(), join: (p: Uint8Array) => { open(); merge.join(p); seen = true; }, face: () => merge.face(), trim: (b: number) => { merge.trim(b); }, renumber: (t: string, u: Uint8Array[]) => merge.renumber(t, u), lack: (id: string, tags: string[]) => { merge.lack(id, tags); }, lacking: (ids: string[]) => { merge.lacking(ids); } } satisfies Record<keyof Whole, unknown> as Whole;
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
    const late = first ? [] : o.life().store.log.here().map(([, c]) => c).filter((c) => !c.old && c.at > last() && deviceOf(c.at) === o.life().store.device).sort((a, b) => (a.at < b.at ? -1 : 1));
    if (all.length) sync.add(all.map((change) => ({ at: openChange(change).at, change }))); else if (late.length) landed(send(late)); else landed([]);
    if (first) { told = o.life().store.seen.get(o.life().store.device) ?? ''; landed([keep('told', told)]); }
    loop = new Loop(sync, () => !!account.vault, (s) => { if (GONE.has(s.state)) { hush(); quiet = true; } else if (quiet && s.state === 'synced') hear(); seen = false; heard(s.state, s.last); o.refresh(); }, o.clockwork);
    let quiet = false; const hear = () => { quiet = false; hush = account.listen((head, ring) => loop?.heard(head, ring !== undefined && ring > account.lock.ring.n)); }; hear();
  }
  let copied = o.sql ? kept<number>(o.sql, 'copied') : undefined, was: State = 'none';
  /** Kept, because "Last locked copy: 9 days ago" has to be true after a restart too. */
  const heard = (state: State, at: number | undefined) => {
    if (state === 'synced' && at !== undefined) { const old = copied; copied = at; if (o.sql && (old === undefined || at - old > 60_000)) try { landed([keep('copied', at)]); } catch { /* the next round writes it */ } }
    if (state === 'synced' && was !== 'synced') o.up?.();
    if (state !== 'working') was = state;
  };
  const stopped = (): NonNullable<Status['stopped']> | undefined => { const s = loop?.status, kept = sync?.fault;
    // No answer is no all-clear: what stopped the copying stands until it has been looked at and fits.
    return !s || s.state === 'working' || SAID[s.state] ? kept ? kept === 'broken' ? 'broken' : 'fault' : undefined : s.what === 'broken' ? 'broken' : s.state as NonNullable<Status['stopped']>; };
  const words = (why: NonNullable<Status['stopped']>): string => (why === 'fault' && sync?.fault === 'refused' ? L.copy.refused(!!copied) : L.copy.stopped[why]);
  if (account.vault) begin();
  return {
    account,
    async conceal(id, value, anew) {
      const lock = async () => ({ locked: b64(await account.conceal(id, 'locked', new Sealed(value))) });
      try { return await lock(); } catch (e) {
        if (e instanceof Offline) return 'offline'; if (!(e instanceof Shut)) throw e; if (!account.sealedGone) return 'finger'; if (!anew) return 'lost';
        try { await account.sealAnew(); return await lock(); } catch (x) { if (x instanceof Shut) return 'finger'; if (x instanceof Offline) return 'offline'; throw x; }
      } finally { account.shut(); }
    },
    async reveal(facts, some) {
      try { const out: string[] = []; for (const f of facts) try { (await account.reveal(f.id, 'locked', unb64(f.locked))).use((v) => { out.push(v); }); } catch (e) { if (!some || !(e instanceof Unopenable)) throw e; out.push(''); } return out; }
      catch (e) { if (e instanceof Shut) return 'finger'; throw e; } finally { account.shut(); }
    },
    async goOn() { if (!sync?.goOn()) return false; await loop!.now(); return true; },
    async again() { if (!sync || !loop) return false; sync.retry(); await loop.now(); if (sync.fault && SAID[loop.status.state]) throw new Offline('nobody answered'); return !sync.fault; },
    stopped() { const why = stopped(); return why && words(why); },
    devOf: (holder) => { const { ring } = account.lock; return ring.members.has(holder) ? ring.joined.get(holder) : undefined; },
    async remind(what) { const r = await account.call('remind', what); return 'no' in r ? undefined : r.waits; }, async pushKey() { const r = await account.call('pushKey', {}); return 'no' in r ? undefined : r.key; }, async reach(url) { return !('no' in await account.call('endpoint', { url })); },
    async filePart(id, i, parts, text) { open(); try { await sync!.sendPart(fileName(id), i, parts, text); return 'ok'; } catch (e) { if (e instanceof Full) return 'full'; if (e instanceof Refused) return 'bad'; return notNow(e); } },
    async fileGet(id) { open(); try { return await sync!.getFile(fileName(id)) ?? undefined; } catch (e) { if (e instanceof Fault) return undefined; return notNow(e); } },
    async fileDrop(ids) { open(); try { return !('no' in await account.call('fileDrop', { files: ids.map(fileName) })); } catch (e) { notNow(e); return false; } },
    copied: () => copied, heard: () => loop?.status.state === 'synced' || loop?.status.state === 'waiting', now: () => sync?.now() ?? o.clock(),
    async go() { if (!sync) { if (!account.vault) return; begin(); } await loop!.now(); },
    stop() { hush(); loop?.stop(); }, end() { over = true; hush(); loop?.stop(); },
    send: (changes) => (sync && changes.length ? send(changes) : []),
    reopened() { merge = mergeOf(o.life().store, o.life()); sync?.reread(); },
    status(c) {
      const s = loop?.status, web = !!o.seeds.drop, gone = account.sealedGone,
        // In a browser that begins afresh, what opens the records is what the new lock begins with.
        ways = new Set(account.holders.filter((h) => h.sealed || (web && gone && !h.unsure)).map((h) => h.kind));
      // A phone that lost its own key to the sealed values asks like a browser, until a passkey or a paper key lets it back in. Where nothing opens them, it may start again.
      const lock = account.opensSealed || (gone && !web) ? 'here' as const : ways.has('passkey') ? 'passkey' as const : ways.has('paper') ? 'paper' as const : 'none' as const, base = { lock, ...(account.vault && account.alone ? { alone: true as const } : {}) };
      if (!s) return { sync: 'none', copy: L.copy.none, ...base }; shown = SAID[s.state] ?? (s.state === 'working' ? shown === 'none' ? 'waiting' : shown : 'waiting');
      // Counted now. The loop's own word is from before the newest change was on the disk, or from before it at all.
      const n = sync?.waiting ?? s.waiting; if (n && shown === 'synced') shown = 'waiting';
      const why = stopped();
      const last = copied === undefined ? undefined : moment(c, copied);
      const copy = why === 'update' && c.place.kind === 'phone' ? L.copyNeedsApp : why ? words(why) : shown === 'synced' && last && !sync?.differs ? L.copy.last(last) : [n ? L.copy.waiting(n) : last ? L.copy.last(last) : L.copy.soon, n && sync?.refused ? last ? L.copy.last(last) : L.copy.notYet : '', shown === 'resting' ? L.copy.rests(c.f.clock(wallAt(Math.floor((Math.floor(o.clock() / 864e5) + 1) * 1440), c.w.zone))) : '', shown === 'offline' && n ? L.copy.offline : '', sync?.differs ? L.copy.differs : ''].filter(Boolean).join(' ');
      return { sync: shown, copy, ...base, ...(why ? { stopped: why } : {}), ...(last === undefined ? {} : { lastSynced: last }) };
    },
  };
}
