// Sync, joined to the records. A change and the parcel that will carry it are written in one transaction, and so are a row from the server and what it held.
import { type Change, mergeOf, openChange, packChange, deviceOf, type Id, type Stamp, wallAt } from '@vidura/core';
import { b64, type Passkeys, Sealed, unb64 } from '@vidura/crypto';
import { Account, type Clockwork, Shut, Loop, MemoryStore, Offline, type Open, type Seeds, type State, type Statement, type Store, Sync, sqlStore, tagOf, type Transport, Unopenable } from '@vidura/sync';
import type { Status } from './api.ts';
import { L } from './lines.ts';
import { deviceName } from './device-name.ts';
import { whoCame } from './told.ts';
import { spokenAt } from './format.ts';
import { keep, kept, type Life } from './saved.ts';
import type { In, Out as Answer } from '@vidura/sync/protocol';
import type { Sql } from './sql.ts';
import type { Ctx, Place } from './views/types.ts';

/** What the pages say on a device that came in with a key nobody has confirmed, and about it. It comes with the vault, because without one there is no such device. */
const OF = {
  withoutGuest: (number: string) => `It can be made here in seven days, if no other device of yours has been in use for thirty. Is one in use? Then open Vidura there, choose this device under Your devices, and say that it is yours. Its number is ${number}.`,
  myNumber: (number: string) => `This device came in with a key that nobody has confirmed. Say on another device of yours that it is yours. Its number is ${number}.`,
  yours: 'This device came in with a key that nobody has confirmed. Is it yours?',
  number: (n: string) => `Number ${n}`,
  early: 'These records were begun with an early version of Vidura, and a new device cannot open them. Begin anew while this one does: choose Forget everything under You, and come back with a new invite.',
  eight: 'You made a key on paper here, and I do not know yet whether you have it. Type its last eight letters, so that I know. Until then it lets a device in and no more.',
};
const guestHere = (p: Place) => p.devices?.find((d) => d.thisOne && d.guest);
/** The part of three pages that is about such devices: the key on paper, your devices, and one device. */
export const GUESTS = {
  early: OF.early,
  recovery: (p: Place) => { const me = guestHere(p); return { ...(p.came ? { came: p.came } : {}), ...(p.eight ? { eight: OF.eight } : {}), ...(me ? { without: OF.withoutGuest(me.number ?? '') } : {}) }; },
  devices: (p: Place) => { const me = guestHere(p); return p.early ? { line: OF.early } : me ? { line: OF.myNumber(me.number ?? '') } : {}; },
  /** The number of a guest is never shown on another device: it is read from its own screen. */
  device: (p: Place, d: NonNullable<Place['devices']>[number]) => ({ ...(d.key && !d.thisOne ? { key: L.keys.keyToo } : {}), ...(d.number && (d.thisOne || !d.guest) ? { number: OF.number(d.number) } : {}), ...(d.guest && !d.thisOne && !guestHere(p) ? { guest: OF.yours } : {}) }),
};

/** `seeds`: where this device keeps its keys. `host`: the app's full host name. `clockwork`: timers, for tests. */
/** `transport` may be a promise of one, so that nobody without a vault loads what only a vault needs. */
export type Out = 'removed' | 'forgotten';
export interface VaultSetup { /** The lock with which a device comes back whose own key has gone. */ back?: Passkeys; seeds: Seeds; transport: Transport | (() => Promise<Transport>); host: string; clockwork?: Clockwork; wait?: (ms: number) => Promise<void>; /** As in `Setup` of @vidura/sync. */ first?: () => string }
/** Nobody answered, or the server asks for a rest. */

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
  status(c: Ctx): Pick<Status, 'sync' | 'lastSynced' | 'stopped' | 'goOn' | 'copy' | 'lock' | 'alone'>;
  /** Lock one fact with the second key, or open it. 'finger': the lock has to be opened first. It is shut again after each. */
  /** 'offline': another device changed the lock, and this one has to hear of it first. 'lost': nothing opens what was sealed before. With `anew`, because the person said so, the lock starts again and that stays shut for ever. */
  conceal(id: Id, value: string, anew?: boolean, open?: Open): Promise<{ locked: string } | 'finger' | 'lost' | 'offline'>;
  /** `some`: a value that nothing opens any more comes back empty, and does not stop the others. */
  reveal(facts: { id: Id; locked: string }[], some?: boolean, open?: Open): Promise<string[] | 'finger'>;
  /** One piece of the copy does not open, and the person said to go on without it. */
  goOn(): Promise<boolean>;
  /** Copying has stopped, and the person asks to look once more. false: it stops at the same place. */
  again(): Promise<boolean>;
  /** What the pages say about a device nobody has confirmed. */
  guests: typeof GUESTS;
  /** Who came and who went, in words (told.ts). */
  whoCame: typeof whoCame;
  /** The number of a device that is in. */
  devOf(holder: Id): number | undefined;
  /** What a closed phone needs to see that something is new (news.ts), and up to where this device has it all. */
  reading(): { token: string; space: Uint8Array; epoch: number; key: Uint8Array; after: number } | undefined;
  /** Leaves hours for a browser, or takes them away, and says which wait there now. undefined: nothing is to ring in it, or the server said no. */
  remind(what: In<'remind'>): Promise<number[] | undefined>;
  /** Leaves the list of what is to ring on a closed phone, or only asks what lies there (phone-rings.ts). undefined: the server said no. */
  leave(what: In<'leave'>): Promise<Answer<'leave'> | undefined>;
  /** The server's key, which a browser asks for before it may ring. */
  pushKey(): Promise<Uint8Array | undefined>;
  /** Where this browser is reached. null: it rings no more, and what waits is dropped. false: the server said no. */
  reach(url: string | null): Promise<boolean>;
  /** The way of files to the server and back: files-far.ts, which comes when there is a file. */
  files(): { sync: Sync; account: Account };
  /** When this device last had everything and had sent everything, in milliseconds. */
  copied(): number | undefined;
  /** Copying has stopped, and this is why. */
  stopped(): string | undefined;
  /** This device is not in any more: another one shut it out, or everything was forgotten. */
  out(): Out | undefined;
  /** And comes in once more, with a lock that opens the same records. What was written here meanwhile goes with it. */
  comeBack(p: Passkeys): Promise<boolean | null>;
  /** Whose device sent something that was no box or no change of ours, and when that was first met here. It counts as nothing, and copying goes on. */
  odd(): { id: string; at: number }[];
  /** The server has answered, and nothing is being asked now: what others wrote up to then is here. */
  heard(): boolean;
  /** How many changes made here the server does not have yet. */
  unsent(): number;
}
interface Around { /** How copying stands, after each round: for the diary of this device. */ stood?(how: string, unsent: number): void; /** The connection is back, or this device has just come in. */ up?(): void; sql?: Sql; clock(): number; life(): Life; refresh(): void; /** Write what the records took in, and these, in one transaction. */ land(more: Statement[]): void }

const SAID: Partial<Record<State, Status['sync']>> = { none: 'none', synced: 'synced', waiting: 'waiting', offline: 'offline', resting: 'resting' };

/** The records are gone, and with them whatever a round was still to do. */
export class Ended extends Error { override name = 'Ended'; }
/** There is no server to listen to any more: it would only be asked again and again. */
const GONE = new Set<State>(['removed', 'forgotten']);
const moment = (c: Ctx, ms: number): string => { const w = wallAt(Math.floor(ms / 60_000), c.w.zone); return `${w.slice(0, 10) === c.now.slice(0, 10) ? '' : `${spokenAt(c.f, w, c.now)}, `}${c.f.clock(w)}`; };

export async function openVault(o: VaultSetup & Around): Promise<Vault> {
  /** While a change of ours is being written, sync's rows wait here to go with it. */
  let gather: Statement[] | undefined, sync: Sync | undefined, loop: Loop | undefined, hush = () => {}, shown: Status['sync'] = 'none', merge = mergeOf(o.life().store, o.life());
  const landed = (more: Statement[]) => { const life = o.life(), joining = merge.joining(); if (joining) life.joining = joining; else delete life.joining; o.land(more); };
  let real: Store, over = false; const open = (): void => { if (over) throw new Ended(); };
  if (o.sql) { const { sql } = o; real = sqlStore((q, args) => sql.all(q, args), (mine) => { if (gather) gather.push(...mine); else { landed(mine); } }); }
  else { const memory = new MemoryStore(); real = { slot: (n) => memory.slot(n), pending: (n) => memory.pending(n), boxes: (n) => memory.boxes(n), waiting: () => memory.waiting(), write(w) { memory.write(w); if (!gather) landed([]); } }; }
  const store: Store = { slot(n) { open(); return real.slot(n); }, pending(n) { open(); return real.pending(n); }, boxes(n) { open(); return real.boxes(n); }, waiting() { open(); return real.waiting(); }, write(w) { open(); real.write(w); } };
  const account = await Account.open({ store, seeds: o.seeds, transport: typeof o.transport === 'function' ? await o.transport() : o.transport, host: o.host, now: o.clock, ...(o.first ? { first: o.first } : {}), ...(o.wait ? { wait: o.wait } : {}) }, o.back);
  /** What others wrote is drawn once a round has taken it in, and not after each of the small things sync keeps for itself. */
  type Whole = ConstructorParameters<typeof Sync>[0]['merge'];
  const face = { receive: (cs: Uint8Array[], from?: string[]) => { open(); seen = true; return merge.receive(cs, from); }, parts: () => merge.parts(), join: (p: Uint8Array) => { open(); seen = true; return merge.join(p); }, face: () => merge.face(), trim: (b: number) => { merge.trim(b); }, renumber: (t: string, u: Uint8Array[]) => merge.renumber(t, u), lack: (id: string, tags: string[]) => { merge.lack(id, tags); }, lacking: (ids: string[]) => { merge.lacking(ids); } } satisfies Record<keyof Whole, unknown> as Whole;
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
    loop = new Loop(sync, () => !!account.vault, (s) => { if (GONE.has(s.state)) { hush(); quiet = true; } else if (quiet && s.state === 'synced') hear(); seen = false; heard(s.state, s.last); if (s.state !== 'working' && s.state !== 'none') o.stood?.(SAID[s.state] ?? 'stopped', sync?.waiting ?? 0); o.refresh(); }, o.clockwork);
    let quiet = false; const hear = () => { quiet = false; hush = account.listen((head, ring) => loop?.heard(head, ring !== undefined && ring > account.lock.ring.n)); }; hear();
  }
  /** Kept, because the next opening may have no connection, and nobody is let in again by taking that away. Only an answer that fits takes it back. */
  let out = o.sql ? kept<Out>(o.sql, 'out') : undefined;
  const isOut = (now: Out | undefined) => { if (now === out) return; out = now; if (o.sql) try { landed([now ? keep('out', now) : { sql: "DELETE FROM kept WHERE k = 'out'" }]); } catch { /* the next look writes it */ } };
  let copied = o.sql ? kept<number>(o.sql, 'copied') : undefined, was: State = 'none';
  /** Kept, because "Last locked copy: 9 days ago" has to be true after a restart too. */
  const heard = (state: State, at: number | undefined) => {
    if (state === 'removed' || state === 'forgotten') isOut(state); else if (state === 'synced') isOut(undefined);
    if (state === 'synced' && at !== undefined) { const old = copied; copied = at; if (o.sql && (old === undefined || at - old > 60_000)) try { landed([keep('copied', at)]); } catch { /* the next round writes it */ } }
    if (state === 'synced' && was !== 'synced') { o.up?.(); void account.asNew().then((news) => { if (news && account.early) o.refresh(); }, () => { /* the next time there is a connection */ }); }
    if (state !== 'working') was = state;
  };
  const stopped = (): NonNullable<Status['stopped']> | undefined => { const s = loop?.status, kept = sync?.fault;
    // No answer is no all-clear: what stopped the copying stands until it has been looked at and fits.
    return !s || s.state === 'working' || SAID[s.state] ? out ?? (kept ? kept === 'broken' ? 'broken' : 'fault' : undefined) : s.what === 'broken' ? 'broken' : s.state as NonNullable<Status['stopped']>; };
  const said = (why: NonNullable<Status['stopped']>): string => {
    const by = why === 'fault' ? account.strange : undefined; if (by !== undefined) return L.copy.strange(deviceName(o.life().store.find(`holder:${by}`)?.name));
    if (why === 'fault' && sync?.fault === 'refused') return L.copy.refused(!!copied);
    return why === 'update' && sync?.canGoOn ? `${L.copy.stopped.update} ${L.copy.orWithout}` : L.copy.stopped[why];
  };
  if (account.vault) begin();
  return {
    guests: GUESTS, whoCame,
    account,
    async conceal(id, value, anew, open = account.take()) {
      const lock = async (by: Open) => ({ locked: b64(await account.conceal(id, 'locked', new Sealed(value), by)) });
      try { return await lock(open); } catch (e) {
        if (e instanceof Offline) return 'offline'; if (!(e instanceof Shut)) throw e; if (!account.sealedGone) return 'finger'; if (!anew) return 'lost';
        try { return await lock(await account.sealAnew(open)); } catch (x) { if (x instanceof Shut) return 'finger'; if (x instanceof Offline) return 'offline'; throw x; }
      }
    },
    async reveal(facts, some, open = account.take()) {
      try { const out: string[] = []; for (const f of facts) try { (await account.reveal(f.id, 'locked', unb64(f.locked), open)).use((v) => { out.push(v); }); } catch (e) { if (!some || !(e instanceof Unopenable)) throw e; out.push(''); } return out; }
      catch (e) { if (e instanceof Shut) return 'finger'; throw e; }
    },
    async goOn() { if (!sync?.goOn()) return false; await loop!.now(); return true; },
    async again() { if (!sync || !loop) return false; sync.retry(); await loop.now(); if (sync.fault && SAID[loop.status.state]) throw new Offline('nobody answered'); return !sync.fault; },
    stopped() { const why = stopped(); return why && said(why); }, out: () => out,
    async comeBack(p) { const inside = await account.comeBack(p); if (inside) isOut(undefined); return inside; },
    odd: () => [...sync?.odd ?? []].flatMap(([dev, at]) => { const id = account.holderOf(tagOf(dev)); return id === undefined ? [] : [{ id, at }]; }),
    devOf: (holder) => { const { ring } = account.lock; return ring.members.has(holder) ? ring.joined.get(holder) : undefined; },
    reading() { const r = !over && account.reading; return r && sync ? { ...r, after: sync.cursor } : undefined; },
    async leave(what) { const r = await account.call('leave', what); return 'no' in r ? undefined : r; },
    async remind(what) { const r = await account.call('remind', what); return 'no' in r ? undefined : r.waits; }, async pushKey() { const r = await account.call('pushKey', {}); return 'no' in r ? undefined : r.key; }, async reach(url) { return !('no' in await account.call('endpoint', { url })); },
    files() { open(); return { sync: sync!, account }; },
    copied: () => copied, heard: () => loop?.status.state === 'synced' || loop?.status.state === 'waiting', now: () => sync?.now() ?? o.clock(),
    unsent: () => sync?.waiting ?? 0,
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
      if (!s) return { sync: 'none', copy: L.copy.none, ...base }; shown = s.state === 'none' && account.vault ? 'waiting' : SAID[s.state] ?? (s.state === 'working' ? shown === 'none' ? 'waiting' : shown : 'waiting');
      // Counted now. The loop's own word is from before the newest change was on the disk, or from before it at all.
      const n = sync?.waiting ?? s.waiting; if (n && shown === 'synced') shown = 'waiting';
      const why = stopped();
      const last = copied === undefined ? undefined : moment(c, copied);
      const copy = why === 'update' && c.place.kind === 'phone' ? `${L.copyNeedsApp}${sync?.canGoOn ? ` ${L.copy.orWithout}` : ''}` : why ? said(why) : shown === 'synced' && last && !sync?.differs ? L.copy.last(last) : [n ? L.copy.waiting(n) : last ? L.copy.last(last) : L.copy.soon, n && sync?.refused ? last ? L.copy.last(last) : L.copy.notYet : '', shown === 'resting' ? L.copy.rests(c.f.clock(wallAt(Math.floor((Math.floor(o.clock() / 864e5) + 1) * 1440), c.w.zone))) : '', shown === 'offline' && n ? L.copy.offline : '', sync?.differs ? L.copy.differs : ''].filter(Boolean).join(' ');
      return { sync: shown, copy, ...base, ...(why ? { stopped: why } : {}), ...(sync?.canGoOn && (why === 'update' || why === 'broken') ? { goOn: true as const } : {}), ...(last === undefined ? {} : { lastSynced: last }) };
    },
  };
}
