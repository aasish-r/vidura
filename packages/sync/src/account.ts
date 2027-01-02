// Who may open this vault, and this device's place in it: starting, signing in, a passkey, a paper key, linking a laptop,
// taking a lost phone out. Everything here is a change to a keyring (see @vidura/crypto); this file does the errands.
//
// There are two rings. `vault` opens the records. `sealed` opens the few values behind a fingerprint, and lets in only holders of
// the vault. It is made with the first sealed value, or with the first second holder, whichever is sooner, so that who joins the
// vault can join both. It may also be missing, or shut for good on this device: a phone whose fingerprints changed has lost its key
// to it. Then the vault goes on without it, and a passkey or a paper key lets the phone back in.
//
// Two rules for every step here. A device can be stopped between any two writes, and finds its way in at the next start: a new key
// is kept beside the old one before anyone hears of it, and one write of the store says which of them counts. And what changes both
// rings goes to the server as one call. test/stops.test.ts stops each step at every place.
//
// And one gate: whatever changes who can open the records passes `#gate`, which asks for the lock afresh, and `#change` sends no such change without
// what the gate gave. A no, a closed sheet or silence is never taken for "there is no lock". test/gate.test.ts tries every step at a shut gate.
import {
  type Bytes, type Holder, type Kind, Lock, type Member, NewerKey, PRF_INPUT, type PasskeyAnswer, type Passkeys, type Ring, RingError, QUARTER, RULES, type Sealed, type Signed, type Told, UNSURE, type Which, type With, add, answerTo, apply, askPaper, b64, BARE, boundAs, boundIn, commitment, concat, confirm, googlesId, isGoogles, counted, create,
  derive, deviceId, digits, equal, groupPrint, hasSpare, holder, kem, known, keepKey, keptKey, isBare, isBound, cameWith, knows, numberOf, isFirst, isLock, kept, keyOf, lapsed, leadsTo, lockValue, mailboxName, waitOf, mayInSealed, mayErase, memberEntry, memberOf, nameSealed, newDeviceSeed, newLinkSecret, newMemberId, newRecoverySecret, openNote, openValue, ownerId, packRing, paperHolder, paperName, paperNote, parseRecovery,
  passkeyHolder, prove, rand, isTheirs, readPaperNote, recoveryText, remove, replay, saysOfItself, sealNote, signIn, stopPaper, text, unb64, unpackRing, utf8,
} from '@vidura/crypto';
import { decode, encode } from './cbor.ts';
import { tagOf } from './merge.ts';
import { type Call, type In, type No, Offline, type Ok, type Out, type Pass, Resting, SignedOut, TIMES, type Transport, type Why, isNo } from './protocol.ts';
import type { Store } from './store.ts';

/** What a phone's `load` and `save` throw, known by its message, because it comes from another thread: the person closed the prompt, or the finger did not fit. It says nothing about whether the key is still there. */
export class Declined extends Error { constructor() { super('cancelled'); } }
const declined = (e: unknown): boolean => (e as Error | undefined)?.message === 'cancelled';

/** Where this device's two seeds live: the Android Keystore, or IndexedDB (browser.ts in the engine). */
export interface Seeds {
  /** Gives back what was saved, byte for byte. 'sealed' asks for a fingerprint. null: there is none here. Throws `Declined` when the person said no, and
   *  anything else when it is there and will never open again: Android lets go of such a key when a fingerprint is added. */
  load(which: Which): Promise<Bytes | null>;
  /** All or nothing. 'vault' may be two seeds, 64 bytes: the one in use, and one this device is about to change to. */
  save(which: Which, seed: Bytes): Promise<void>;
  /** Only where no fingerprint can guard a key: in a browser. Takes the sealed seed away for good. See "a bare device" below. */
  drop?(which: 'sealed'): Promise<void>;
  /** Only on a phone: its own lock, asked now. A finger, a face or its code. 'none': the phone itself says that no lock is set up on it. Everything else that is not a yes is a no. */
  prove?(why?: LockFor): Promise<'yes' | 'no' | 'none'>;
}
/** What the phone's lock is asked for, so that its prompt can say it: who may open, or everything forgotten. */
export type LockFor = 'ways' | 'forget';
export interface Setup { store: Store; seeds: Seeds; transport: Transport; /** The app's full host name. */ host: string; wait?: (ms: number) => Promise<void>; /** This device's clock. The server's word puts it right. */ now?: () => number; /** What this device is called in a ring that it begins, where that says something. */ first?: () => string }

/** The vault has gone: "Forget everything" was said on another device. */
export class Forgotten extends Error {}
/** This device is no longer in the ring. It may keep what it has, and can fetch nothing. */
export class Removed extends Error {}
export class Refused extends Error { readonly why: Why; constructor(why: Why) { super(why); this.why = why; } }
/** Nobody answered in time, or the notes do not fit together. Start again with a new code. */
export class LinkFailed extends Error {}
/** The person said no on the device that is in. */
export class SaidNo extends LinkFailed {}
/** This device belongs to a vault, and its own key has gone. What it holds is untouched. */
export class KeyLost extends Error {}
/** The sealed values stay shut: no fingerprint was given, or this device was never let in. `lost`: this device's own key to them has gone, so asking again will not help. */
export class Shut extends Error { readonly lost: boolean; constructor(lost = false) { super('sealed'); this.lost = lost; } }
/** This device is a copy of another one, and may take a place of its own only when somebody opens its lock. */
export class Copied extends Error {}
/** The vault has a new key, and what was locked with it for this device does not open, or does not lead back to the key before it. So this device keeps the old
 *  one, and writes nothing under the new. `by`: who signed that change. Sync stops on it, as on any ring that does not fit. */
export class Strange extends RingError { readonly by: string; constructor(by: string) { super('ring: a new key that does not open here'); this.by = by; } }
/** That is not the number of this device. `alike`: another one has the same, so it says nothing about either. */
export class NotThat extends Error { readonly alike: boolean; constructor(alike: boolean) { super('not that device'); this.alike = alike; } }
/** This key on paper is not confirmed yet, because `ids` came in with it and nobody has said whose they are. */
export class CameIn extends Error { readonly ids: string[]; constructor(ids: string[]) { super('came in with that key'); this.ids = ids; } }
/** This value was locked with a ring that is no longer there. Nobody can open it: it has to be told again. */
export class Unopenable extends Error {}

/** One line of "Who can open this". Names are the app's: it keeps them as records, by `id`. `unsure`: a paper key nobody has said they wrote down, which
 *  does not count as a way in. `sealed`: it opens the sealed values too. */
export interface HolderLine { id: string; kind: Kind; me: boolean; /** Six digits that this device shows too. A name can be written by anybody who is in. */ number: string; /** It came in with a key that nobody has confirmed, and nobody has vouched for it. */ guest?: true; unsure?: true; /** Google keeps this one. */ google?: true; /** The phone's app, and no browser. */ app?: true; sealed: boolean; /** When it came, in milliseconds, to the quarter hour. */ since: number; /** An unconfirmed key on paper ends then, if nobody confirms it. */ until?: number }
/** Somebody came or went, or asked for a key on paper. `at`: when, in milliseconds. `heard`: when this device learned of it. */
export interface Heard extends Omit<Told, 'at'> { at: number; heard: number }
/** A key on paper that was asked for on the device `by`. It can be made there from `from` until `until`. */
export interface Asked { by: string; me: boolean; at: number; from: number; until: number; ready: boolean }

/**
 * A bare device is one that cannot keep a key behind a fingerprint: a browser. Its id says so, and everyone who holds the ring can see it.
 * It has a key to the sealed ring only to let the first others in, and nothing is sealed while it does: whoever seals first takes it out,
 * and the ring's key changes in the same step. From then on a passkey that is touched, or a paper key that is typed, opens the ring there.
 */
const idFor = (seeds: Seeds, seed: Bytes): string => (seeds.drop ? BARE : '') + deviceId(seed);
/** A place in the sealed ring that nobody has had. ownerId() says whose it is. */
const sealedId = (id: string): string => `${id}+${b64(rand(6))}`;

/** A link that waits for a day, as the inviter keeps it in their own vault. `key` is not in the link (`answerTo` in @vidura/crypto). `until`: by the server's clock. */
export interface Waits { secret: Bytes; key: Bytes; old1: Bytes; until: number; /** How far the ring was when the link was made: whoever was in by then does not come in by it. */ n: number }
/** How far such a link has come. `waits`: nobody has answered. `answered`: somebody has, and the digits are not there yet. `over`: it can never let anybody in any more. */
export type Answers = { is: 'waits' | 'answered' | 'over' } | { is: 'digits'; digits: string; /** The device that would come in. */ who: string; letIn(still: () => boolean): Promise<void> };
/** What the newcomer has bound themselves to. It lies with this device's own keys, so the next start goes on with it, and nothing in it is ever made a second time for the same link.
 *  `old2`: the number that was answered, kept before anything is shown for it. `shown`: the entry itself lies at the server. */
interface Bound { link: Bytes; old1: Bytes; new2: Bytes; sealed: Bytes; placed: boolean; old2: Bytes | null; shown: boolean; /** The first note as it lies there: the fingerprint of `new2`, and the name. */ new1: Bytes }

const pause = (ms: number) => new Promise<void>((done) => { setTimeout(done, ms); });
const cbor = (v: unknown) => encode(v) as Bytes;
const isIn = (note: unknown): boolean => note instanceof Uint8Array && equal(note as Bytes, utf8('in'));
const SLOTS = ['old1', 'new1', 'old2', 'new2', 'old3'] as const;
type Slot = typeof SLOTS[number];

/** What the gate gave: leave for one change of who can open the records. `lock`: what was touched or typed, which signs the change too. `opens`: what opens the
 *  sealed ring, if anything does. `waited`: nobody stopped the key on paper that was asked for here three days ago. */
class Leave { readonly lock: By | null; readonly opens: Opener | null; readonly waited: boolean;
  constructor(o: { lock?: By | null; opens?: Opener | null; waited?: boolean } = {}) { this.lock = o.lock ?? null; this.opens = o.opens ?? null; this.waited = !!o.waited; }
  /** The same leave, once the ring it was to make is there. */
  made(): Leave { return new Leave({ lock: this.lock, opens: this.opens && { me: this.opens.me, h: this.opens.h }, waited: this.waited }); }
}
interface Rings { vault: Ring; sealed: Ring | null }
/** What one touch, or one typed key, opened: the lock itself, what opens the sealed ring, and what could begin a new one. It is taken out in the moment it is
 *  looked at, before anything is waited for, so two things that begin together do not both have it. */
export interface Open { readonly proof: Holder | null; readonly opener: Holder | null; readonly sealer: Holder | null }
/** Who makes a change: a holder, and the id it has in that ring. */
interface By { me: string; h: Holder }
/** The same for the sealed ring. `born`: there is none yet, or a new one takes the place of `over`. It goes out with the change that names it. */
interface Opener extends By { born?: { op: Signed; ring: Ring; key: Bytes; over: string | null } }

/** Several changes to one ring, each on top of the last. */
class Draft {
  readonly ops: Signed[] = []; ring: Ring; readonly which: Which; #key: Bytes; readonly #by: By; readonly #with: With;
  constructor(which: Which, ring: Ring, key: Bytes, by: By, more: With) { this.which = which; this.ring = ring; this.#key = key; this.#by = by; this.#with = more; }
  static async of(which: Which, ring: Ring, by: By, more: With): Promise<Draft> { return new Draft(which, ring, (await Lock.open(ring, by.me, by.h)).key, by, more); }
  static born(b: NonNullable<Opener['born']>, by: By, more: With): Draft { const d = new Draft('sealed', b.ring, b.key, by, more); d.ops.push(b.op); return d; }
  #put(op: Signed): void { this.ring = apply(this.ring, op, this.which); this.ops.push(op); }
  /** Nothing happens to one who has been here: that is our own change, whose answer was lost. */
  async letIn(m: Member): Promise<void> { if (!this.ring.past.has(m.id)) this.#put(await add(this.ring, this.#by.h, this.#by.me, this.#key, m, this.#with)); }
  async takeOut(ids: string[], lock: By | null = null): Promise<void> {
    const left = ids.filter((id) => this.ring.members.has(id) && id !== this.#by.me); if (!left.length) return;
    const r = await remove(this.ring, this.#by.h, this.#by.me, this.#key, left, lock ? { ...this.#with, lock: { id: lock.me, h: lock.h } } : this.#with); this.#key = r.key; this.#put(r.op);
  }
  sure(ids: string[]): void { const left = ids.filter((id) => this.ring.unsure.includes(id)); if (left.length) this.#put(confirm(this.ring, this.#by.h, this.#by.me, left, this.#with)); }
  vouch(id: string): void { this.#put(confirm(this.ring, this.#by.h, this.#by.me, [id], this.#with)); }
  name(sealed: string): void { if (this.ring.sealed !== sealed) this.#put(nameSealed(this.ring, this.#by.h, this.#by.me, sealed, this.#with)); }
  ask(): void { this.#put(askPaper(this.ring, this.#by.h, this.#by.me, this.#with)); }
  stop(): void { if (this.ring.asked) this.#put(stopPaper(this.ring, this.#by.h, this.#by.me, this.#with)); }
}
type Edit = (v: Draft, s: Draft | null) => Promise<void> | void;
/** Work out one change to one ring or both. Whoever opens the sealed ring also takes out those who are no longer in the vault. */
async function draft(have: Rings, by: By, opens: Opener | null, edit: Edit, at: number, leave?: Leave): Promise<{ v: Draft; s: Draft | null }> {
  const v = await Draft.of('vault', have.vault, by, { at, ...(leave?.lock ? { lock: { id: leave.lock.me, h: leave.lock.h } } : {}), ...(leave?.waited ? { waited: true } : {}) }); let s: Draft | null = null;
  if (opens?.born) { if ((have.sealed?.ring ?? null) !== opens.born.over) throw new Refused('behind'); s = Draft.born(opens.born, opens, { at }); v.name(s.ring.ring); }
  else if (opens && have.sealed?.members.has(opens.me)) s = await Draft.of('sealed', have.sealed, opens, { at });
  await edit(v, s);
  if (s) await s.takeOut([...s.ring.members.keys()].filter((id) => !v.ring.members.has(ownerId(id))));
  if (s?.ops.some((c) => !mayInSealed(v.ring, says(c)))) throw new Shut();              // the server would refuse it, and so would every other device
  return { v, s };
}
const says = (c: Signed): { kind?: unknown; by?: unknown; n?: unknown; at?: unknown; waited?: unknown } => JSON.parse(text(c.body)) as object;
/** Keys on paper that one after them has replaced. */
const replaced = ({ members, joined, unsure }: Ring): string[] => {
  const papers = [...members.values()].filter((m) => m.kind === 'paper'), newest = Math.max(-1, ...papers.filter((m) => !unsure.includes(m.id)).map((m) => joined.get(m.id)!));
  return papers.filter((m) => joined.get(m.id)! < newest).map((m) => m.id);
};
/** The person wrote this paper key down, so it counts from now on and those before it stop working. One that came later is not touched. A browser or a guest
 *  takes them out only with a lock behind it, and the new key is one from here on: `by`, where it is still at hand. Otherwise they go when the lock is opened next. */
const sureOf = async (v: Draft, id: string, me: string, by: By | null): Promise<void> => { const came = v.ring.unsure.includes(id) ? cameWith(v.ring, [id]) : []; if (came.length) throw new CameIn(came); v.sure([id]); if (by || !isBound(v.ring, me)) await v.takeOut(replaced(v.ring), by); };
/** Would this change who can open the records? */
const moves = (was: Ring, now: Ring): boolean => was.members.size !== now.members.size || [...now.members.keys()].some((id) => !was.members.has(id));

/** Read what is new in both rings. A chain that does not follow from the one we hold is refused, so nobody can put us back in time, and so is a sealed ring that the vault's does not name. */
async function readRings(ask: (which: Which, after: number) => Promise<Signed[]>, vault: Ring | null, sealed: Ring | null, turned?: (r: Ring, by: string) => void, waited?: (was: Ring, c: { by?: unknown; at?: unknown }) => void): Promise<Rings> {
  for (let tries = 0; ; tries++) {
    const now = (await ask('vault', vault?.n ?? -1)).reduce<Ring | null>((s, c) => { const r = apply(s, c), op = says(c); if (s && op.kind === 'add' && op.waited) waited?.(s, op); if (s && r.epoch !== s.epoch) turned?.(r, String(says(c).by)); return r; }, vault);
    if (!now) throw new RingError('ring: empty');
    if (!now.sealed) return { vault: now, sealed: null };
    const from = sealed?.ring === now.sealed ? sealed : null;
    try {
      const other = (await ask('sealed', from?.n ?? -1)).reduce<Ring | null>((s, c) => { if (!mayInSealed(now, says(c))) throw new RingError('ring: a guest changed the key of what is sealed'); return apply(s, c, 'sealed'); }, from);
      if (other?.ring === now.sealed) return { vault: now, sealed: other };
      throw new RingError('ring: not the sealed ring that the vault names');
    } catch (e) { if (!(e instanceof RingError) || tries > 1) throw e; }       // replaced between the two questions: ask again
    vault = now;
  }
}

const NOTHING: Open = { proof: null, opener: null, sealer: null };
export class Account {
  readonly #s: Setup; #me: string; #holder: Holder; #seed: Bytes; #lock: Lock; #vault: Bytes | null; #token: string | null; #sealed: Ring | null;
  /** What was just touched or typed, until `shut`. Never written down. */
  #opener: Holder | null = null;
  /** The same, as it stands in the ring of the records: proof that whoever asks has a lock of this vault. */
  #proof: Holder | null = null;
  /** And as it would stand in the sealed ring, also where it does not. */
  #sealer: Holder | null = null;
  /** How far the server's clock is ahead of this one. */
  #ahead = 0;
  /** When this device heard of each change to the ring. Kept in the slot `heard` too. */
  #heard: Map<number, number>;
  /** This device's own key to the sealed ring was asked for and has gone. */
  #lost = false;
  /** The paper key that is on the screen. It passed the gate, so the word that it is on paper needs no second one, for an hour. `opens`: itself, in the sealed ring. */
  #fresh: { id: string; h: Holder; opens: Opener | null; until: number } | null = null;
  private constructor(s: Setup, me: string, h: Holder, seed: Bytes, lock: Lock) {
    this.#s = s; this.#me = me; this.#holder = h; this.#seed = seed; this.#lock = lock;
    this.#vault = s.store.slot('vault') ?? null;
    const t = s.store.slot('token'), r = s.store.slot('ring.sealed'), b = s.store.slot('heard');
    this.#heard = new Map(b ? decode(b) as [number, number][] : []);
    this.#token = t ? text(t) : null; this.#sealed = r ? unpackRing(r) : null;
  }

  /** Open what this device has, or start a new vault that lives only here until `begin`. Needs no network.
   *  `back`: a lock that opens these records, for a device whose own key has gone. It comes in once more with it, and what is here stays. */
  static async open(s: Setup, back?: Passkeys): Promise<Account> {
    const seeds = await s.seeds.load('vault'), kept = s.store.slot('ring.vault'), mine = s.store.slot('me');
    if (seeds && kept && mine) {
      const ring = unpackRing(kept), me = text(mine), entry = ring.members.get(me);
      // Two seeds: this device was stopped while it changed from one to the other. The store says which of them it is.
      for (let at = 0; at + 32 <= seeds.length; at += 32) {
        if (!entry) break; const seed = seeds.slice(at, at + 32), h = known(seed, unb64(entry.kem)); if (entry.sign !== b64(h.signPub)) continue;
        const slot = s.store.slot('key'), key = slot && keptKey(ring, h, slot), lock = key ? new Lock(ring, key) : await Lock.open(ring, me, h); if (!key) s.store.write({ slots: { key: keepKey(ring, h, lock.key) } });
        if (seeds.length > 32 && !s.store.slot('coming')) try { await s.seeds.save('vault', seed); } catch { /* the next start does it */ }
        return new Account(s, me, h, seed, lock);
      }
    }
    // The vault is there and this device's key to it is not. A new ring here would pass for the vault's own, and be refused for ever.
    if (s.store.slot('vault') && !back) throw new KeyLost('no key');
    const fresh = newDeviceSeed(), h = await holder(fresh), g = await create(h, 'device', s.first?.() ?? idFor(s.seeds, fresh), (s.now ?? Date.now)());
    // Nothing is written before the lock has opened them: if it does not, this device is as it was.
    if (back) { const here = new Account(s, g.me, h, fresh, new Lock(g.state, g.key)); if (!await here.comeBack(back)) throw new KeyLost('no key'); return here; }
    await s.seeds.save('vault', fresh);
    s.store.write({ slots: { me: utf8(g.me), key: keepKey(g.state, h, g.key), 'ring.vault': packRing(g.state), 'new.vault': cbor([g.op]), 'ring.sealed': null, 'new.sealed': null, coming: null, opens: null } });
    return new Account(s, g.me, h, fresh, new Lock(g.state, g.key));
  }

  get lock(): Lock { return this.#lock; }
  get vault(): Bytes | null { return this.#vault; }
  /** The number this device writes under. */
  get dev(): number { return this.#lock.ring.joined.get(this.#me)!; }
  /** The numbers of the other devices that belong here now. */
  others(): number[] { const { members, joined } = this.#lock.ring; return [...members.values()].filter((m) => m.kind === 'device' && m.id !== this.#me).map((m) => joined.get(m.id)!); }
  get holders(): HolderLine[] {
    const { members, unsure, since, guests } = this.#lock.ring, inside = new Set([...this.#sealed?.members.keys() ?? []].map(ownerId));
    return [...members.values()].filter((m) => !this.#over(m.id)).map((m) => ({ id: m.id, kind: m.kind, me: m.id === this.#me, number: numberOf(this.#lock.ring, m), ...(guests.has(m.id) ? { guest: true as const } : {}), ...(isGoogles(m.id) ? { google: true as const } : {}), ...(m.kind === 'device' && !isBare(m.id) ? { app: true as const } : {}), sealed: inside.has(m.id), since: since.get(m.id)! * QUARTER, ...(unsure.includes(m.id) ? { unsure: true as const, ...(hasSpare(this.#lock.ring) ? { until: (since.get(m.id)! + UNSURE) * QUARTER } : {}) } : {}) }));
  }
  /** The hour, as the server has it. */
  now(): number { return (this.#s.now ?? Date.now)() + this.#ahead; }
  /** Who came and who went, the newest last. It is read from the signed changes, so every device has the same, and none can take a line away. */
  get told(): Heard[] {
    const { ring } = this.#lock, over = ring.unsure.filter((id) => this.#over(id)).map((id): Heard => { const at = (ring.since.get(id)! + UNSURE) * QUARTER, who = { id, kind: 'paper' as const }; return { n: ring.joined.get(id)! + 0.5, at, heard: at, did: 'remove', who: [who], by: who, lapsed: true }; });
    return [...ring.told.map((t) => ({ ...t, at: t.at * QUARTER, heard: this.#heard.get(t.n) ?? t.at * QUARTER })), ...over].sort((a, b) => a.at - b.at || a.n - b.n);
  }
  /** Nobody confirmed this key in time, so it opens nothing any more. It stands in the ring until a device comes that may take it out. */
  #over(id: string): boolean { return this.#lock.ring.unsure.includes(id) && lapsed(this.#lock.ring, id, Math.floor(this.now() / QUARTER)); }
  /** Who signed a new key of the vault that does not open here. Copying has stopped on it. */
  get strange(): string | undefined { const b = this.#s.store.slot('strange'); return b ? text(b) : undefined; }
  /** The key on paper that this device came in with before it was confirmed. It is good now, and that device knows it: whoever shuts it out is asked whether the key goes too. */
  keyBehind(id: string): string | undefined { const { vouched, unsure, members } = this.#lock.ring, key = vouched.get(id); return key !== undefined && members.has(key) && !unsure.includes(key) ? key : undefined; }
  /** Who came in with a key on paper that is not confirmed yet. It is confirmed only when somebody has said whose they are. */
  get unanswered(): string[] { const { ring } = this.#lock; return ring.guests.has(this.#me) ? [] : cameWith(ring, ring.unsure.filter((id) => !this.#over(id))); }
  /** This passkey or key on paper was used here, is the right one, and does not open the records any more. On a new device it would be of no use. */
  get hollow(): string | undefined { const b = this.#s.store.slot('hollow'), id = b && text(b); return id && this.#lock.ring.members.has(id) ? id : undefined; }
  /** This vault was begun under older rules, and a device that is new to it refuses it. Those that are in go on. */
  get early(): boolean { const b = this.#s.store.slot('asNew'); return !!b && text(b) === `${this.#rules} no`; }
  get #rules(): string { return `${RULES} ${this.#lock.ring.ring}`; }
  /** Read both rings once from the first change on, as a new device does, and keep what came of it. true: something new is known. Only the very changes that this device holds the end of count: a server that hands out others has shown nothing about this vault. */
  async asNew(): Promise<boolean> {
    const { ring } = this.#lock, inner = this.#sealed, was = this.#s.store.slot('asNew'); if (!this.#vault || (was && text(was).startsWith(`${this.#rules} `))) return false;
    const read = async (which: Which, to: Ring): Promise<Signed[] | null> => { const r = await this.call('ring', { which, after: -1 }); if (isNo(r)) return null; const mine = r.changes.slice(0, to.n + 1); return leadsTo(mine, to) ? mine : null; };
    const outer = await read('vault', ring), second = inner && await read('sealed', inner); if (!outer || (inner && !second) || this.#lock.ring.ring !== ring.ring) return false;
    let good = true;
    try { const now = replay(outer); second?.reduce<Ring | null>((s, c) => { if (!mayInSealed(now, says(c))) throw new RingError('ring: a guest changed the key of what is sealed'); return apply(s, c, 'sealed'); }, null); } catch (e) { if (!(e instanceof RingError)) throw e; good = false; }
    this.#s.store.write({ slots: { asNew: utf8(`${this.#rules} ${good ? 'yes' : 'no'}`) } }); return true;
  }
  /** The word that a key is on paper waits here for the next round. */
  get remembered(): boolean { return !!this.#s.store.slot('wrote'); }
  get asked(): Asked | undefined {
    const a = this.#lock.ring.asked, time = a && waitOf(this.#lock.ring, a.by), from = a && (a.at + time!.from) * QUARTER, until = a && (a.at + time!.until) * QUARTER, now = this.now(); if (!a || now >= until!) return undefined;
    return { by: a.by, me: a.by === this.#me, at: a.at * QUARTER, from: from!, until: until!, ready: now >= from! };
  }
  /** Whose tag is this, at the end of a stamp? For "another version, from your laptop". */
  holderOf(tag: string): string | undefined { return [...this.#lock.ring.joined].find(([, n]) => tagOf(n) === tag)?.[0]; }
  /** A secret that each device in this vault makes alike, whenever it came in: from the first key there was. */
  alike(what: string): Bytes { const { ring, key } = this.#lock; return derive(keyOf(ring, key, 1), `vidura/1/alike/${what}`); }
  /** This device says of itself whose it is, among several people in one ring (docs/decisions/238). */
  saysMine(person: string, name: string): string { return saysOfItself(this.#holder, this.#lock.ring.ring, this.#me, person, name); }
  /** Has that device said so? One that has gone is asked too. */
  said(device: string, person: string, name: string, sig: unknown): boolean { const { ring } = this.#lock; return (ring.past.get(device) ?? []).some((m) => m.kind === 'device' && isTheirs(m.sign, ring.ring, device, person, name, sig)); }
  /** Who let a device in: the first one of all has nobody. undefined: it is no longer known. */
  letInBy(device: string): { kind: Kind; id: string } | null | undefined { const { ring } = this.#lock; return ring.joined.get(device) === 0 ? null : ring.told.find((t) => t.did === 'add' && t.who.some((w) => w.id === device))?.by; }
  /** Losing this device would lose everything. While true, the app should offer the paper key today, and nothing can be linked: the
   *  server lets a second device in only when a passkey or a paper key could open the vault too, and says 'lone' until then. */
  get alone(): boolean { return counted(this.#lock.ring).length <= 1; }
  /** Is there a lock that has to be opened by hand before who can open the records is changed here? A phone asks for its own by itself. */
  get guarded(): boolean { return this.#byHand && !this.#first; }
  /** Is there no lock to ask for yet? */
  get #first(): boolean { return isFirst(this.#lock.ring, this.#me); }
  /** This device came in with a key on paper that nobody has confirmed. It reads and writes, and changes nothing about who else may. */
  get guest(): boolean { return this.#lock.ring.guests.has(this.#me); }
  /** A browser, or a device that came in with a key nobody has confirmed: its own finger says nothing about whose vault this is. */
  get #byHand(): boolean { return !!this.#s.seeds.drop || this.#lock.ring.guests.has(this.#me); }
  /** Does this device open the sealed values by itself, after a fingerprint? If not, a passkey or a paper key has to. */
  get opensSealed(): boolean { return !this.#s.seeds.drop && !this.#lost && (!this.#sealed || this.holders.some((h) => h.me && h.sealed)); }
  /** Nothing opens the sealed values any more: a phone's own key to them has gone and it was the only one, or in a browser nobody is left in the vault who could. */
  get sealedGone(): boolean { return !!this.#sealed && (this.#s.seeds.drop ? !this.holders.some((h) => h.sealed) : this.#lost && !this.holders.some((h) => !h.me && h.sealed && !isBare(h.id))); }

  // ---- the server ----

  #beginning: { code: string; done: Promise<void> } | undefined;
  /** Give the vault a place on the server. Safe to repeat: the same ring gets the same vault. An app that wakes while it is being given one, with the same invite, waits for that and does not ask beside it. */
  begin(code: string): Promise<void> {
    if (this.#beginning?.code === code) return this.#beginning.done;
    const now = { code, done: this.#begin(code).finally(() => { if (this.#beginning === now) this.#beginning = undefined; }) }; this.#beginning = now; return now.done;
  }
  async #begin(code: string): Promise<void> {
    if (this.#vault) return;
    const unsent = (w: Which) => { const b = this.#s.store.slot(`new.${w}`); return b ? decode(b) as Signed[] : []; }, before = !!this.#s.store.slot('began');
    this.#s.store.write({ slots: { began: utf8('1') } });
    const mine = { vault: unsent('vault'), sealed: unsent('sealed') }, r = await this.#s.transport.call('begin', { code, ring: mine.vault, sealed: mine.sealed });
    if (isNo(r)) throw new Refused(r.no);
    if (before) {
      // An earlier answer may have been lost, and the rings may have changed here since. What is there then lacks the rest.
      const as = await this.#session(this.#holder, r.vault); if ('no' in as) throw new Refused(as.no);
      const has = await Promise.all((['vault', 'sealed'] as const).map(async (which) => { const x = await this.#s.transport.call('ring', { which, after: -1 }, as); if (isNo(x)) throw new Refused(x.no); return x.changes; }));
      const same = has[1].length > 0 && b64(has[1][0].sig) === b64(mine.sealed[0]?.sig ?? new Uint8Array()), rest = { vault: mine.vault.slice(has[0].length), sealed: same ? mine.sealed.slice(has[1].length) : mine.sealed };
      if (rest.vault.length + rest.sealed.length) { const x = await this.#s.transport.call('ringAdd', rest, as); if (isNo(x)) throw new Refused(x.no); }
    }
    this.#s.store.write({ slots: { vault: r.vault, 'new.vault': null, 'new.sealed': null, began: null } });
    this.#vault = r.vault;
  }
  /** What goes with a call: the token, and a signature over the call itself, without which it only reads. */
  #pass(h: Holder, token: string): Pass { return { token, prove: (call, body) => prove(h, token, call, body) }; }
  async #session(h: Holder, vault: Bytes): Promise<Pass | No> {
    const c = await this.#s.transport.call('challenge', { vault });
    if (isNo(c)) return c;
    const r = await this.#s.transport.call('session', { vault, key: h.signPub, challenge: c.challenge, sig: signIn(h, this.#s.host, vault, c.challenge) });
    if (isNo(r)) return r;
    this.#hour(r.now); return this.#pass(h, r.token);
  }
  #hour(now: number): void { this.#ahead = now - (this.#s.now ?? Date.now)(); }
  /** A signed-in call. Signs in when it has to. */
  async call<K extends Call>(call: K, body: In<K>): Promise<Out<K> | No> {
    if (!this.#vault) throw new Error('no vault yet');
    const drop = () => { this.#token = null; this.#s.store.write({ slots: { token: null } }); };
    // Now and then it signs in anew, so that the server knows who has been here lately without keeping anything for it.
    if (this.#token && Math.abs(this.now() - (this.#signed().at(-1) ?? 0)) > TIMES.again) this.#token = null;
    for (let again = false; ; again = true) {
      if (!this.#token) {
        const t = await this.#session(this.#holder, this.#vault);
        if ('no' in t) {
          if (t.no === 'gone') throw new Forgotten('the vault has gone');
          if (t.no === 'unknown') throw new Removed('not in the ring');
          throw new Refused(t.no);
        }
        this.#token = t.token; this.#s.store.write({ slots: { token: utf8(t.token), signed: cbor([...this.#signed(), this.now()].slice(-8)) } });
      }
      let r: Out<K> | No;
      try { r = await this.#s.transport.call(call, body, this.#pass(this.#holder, this.#token)); } catch (e) {
        // Too many requests in this session, and perhaps not all of them ours. The next try signs in again, and has a minute of its own.
        if (e instanceof Resting) drop();
        if (!(e instanceof SignedOut)) throw e;
        drop(); if (again) throw e; continue;
      }
      if (!isNo(r) || r.no !== 'proof' || again) return r;
      drop();
    }
  }
  /** For a look while the app is closed: a token, which only reads, and the key of today. undefined: it is not signed in, or this device is alone. */
  get reading(): { token: string; space: Uint8Array; epoch: number; key: Uint8Array } | undefined { return this.#token && this.#vault ? { token: this.#token, space: this.#lock.space, ...this.#lock.reading } : undefined; }
  /** Hear about new boxes while the app is open. When the line breaks it is opened again, after longer and longer gaps. */
  listen(heard: (head: number, ring?: number) => void): () => void {
    let hush = () => {}, over = false, misses = 0;
    // A line that ends is opened again. If the next one is refused as well, without a word, this device may have been taken out: that is asked once, by a look at everything, or the page would go on as if it were in.
    const later = () => { if (misses === 1) heard(0, Infinity); void (this.#s.wait ?? pause)(Math.min(300_000, 2000 * 2 ** misses++)).then(start); };
    const start = () => {
      if (over || !this.#s.transport.listen) return;
      if (!this.#token) { later(); return; }              // the next call signs in
      hush = this.#s.transport.listen(this.#token, (l) => { misses = 0; heard(l.head, l.ring); }, () => { if (!over) later(); });
    };
    start();
    return () => { over = true; hush(); };
  }

  // ---- the rings ----

  /** The server mentioned the number of the ring's newest change. */
  async follow(n: number): Promise<void> { if (n > this.#lock.ring.n) await this.refresh(); }
  /** Fetch and check what changed. */
  async refresh(): Promise<void> {
    const { ring } = this.#lock, turns: { r: Ring; by: string }[] = [], now = await readRings(async (which, after) => { const r = await this.call('ring', { which, after }); if (isNo(r)) throw new Refused(r.no); return r.changes; }, ring, this.#sealed, (r, by) => { turns.push({ r, by }); }, (was, c) => { this.#wasNear(was, c); });
    if (!now.vault.members.has(this.#me)) throw new Removed('taken out of the ring');
    if (turns.length && !await this.#fits(now.vault)) {
      let by = turns.at(-1)!.by; for (const t of turns) if (!await this.#fits(t.r)) { by = t.by; break; }
      this.#s.store.write({ slots: { strange: utf8(by) } }); throw new Strange(by);
    }
    if (this.strange) this.#s.store.write({ slots: { strange: null } });
    // Asked while the answer was on its way: another step may have moved on already.
    if (this.#lock.ring === ring && (now.vault !== ring || now.sealed !== this.#sealed)) await this.#keep(now);
    await this.#gone();
  }
  /** A guest made a key by waiting. While a device of the person's own is in use nobody gets one that way, and this device knows best when it was. The server says no to it too. */
  #wasNear(was: Ring, { by, at }: { by?: unknown; at?: unknown }): void {
    if (typeof by !== 'string' || by === this.#me || !was.guests.has(by) || !was.members.has(this.#me) || was.guests.has(this.#me)) return;
    const then = Number(at) * QUARTER, last = Math.max(...this.#signed().filter((t) => t < then)); if (then - last < TIMES.near) throw new RingError('ring: a guest did not wait for the devices in use');
  }
  /** When this device last signed in, by the server's clock: the newest few. */
  #signed(): number[] { const b = this.#s.store.slot('signed'); return b ? decode(b) as number[] : []; }
  /** Is the key of this ring really there for this device, and does it lead back to the one it has? The one who made it could have written anything into another's place. */
  async #fits(r: Ring): Promise<boolean> {
    await kem();                                                                       // a file that did not come is no other key, and nobody is named for it
    try { const { key } = await Lock.open(r, this.#me, this.#holder); return equal(keyOf(r, key, this.#lock.epoch), this.#lock.key); } catch { return false; }
  }
  /** One write for both rings, and believed only after it. */
  async #keep(now: Rings, slots: Record<string, Bytes | null> = {}): Promise<void> {
    const lock = now.vault === this.#lock.ring ? this.#lock : await Lock.open(now.vault, this.#me, this.#holder);
    const { n } = this.#lock.ring, hour = this.now(), heard = new Map(now.vault.told.flatMap((t): [number, number][] => { const at = t.n > n ? hour : this.#heard.get(t.n); return at === undefined ? [] : [[t.n, at]]; }));
    if (now.vault.n > n) slots = { ...slots, heard: cbor([...heard]) };
    this.#s.store.write({ slots: { ...slots, ...(lock === this.#lock ? {} : { key: keepKey(now.vault, this.#holder, lock.key) }), 'ring.vault': packRing(now.vault), 'ring.sealed': now.sealed ? packRing(now.sealed) : null } });
    this.#lock = lock; this.#sealed = now.sealed; this.#heard = heard;
  }
  /**
   * The gate. Asks for the lock afresh, and gives leave for one change of who can open the records. In a browser the lock is a passkey that is touched or a
   * key on paper that is typed (`unlock`). On a phone it is that, or the phone's own. Shut: it did not open, whatever the reason, and nothing may be changed.
   * There are two ways past it, and neither follows from a no:
   * - Nothing opens the records yet but this one device, and it has no lock of its own to ask. That is a browser, or a phone that says itself that none is set up.
   * - `paper`: a key on paper was asked for here, three days have gone by on the server's clock, every device said so, and nobody stopped it.
   * `quiet`: nobody is looking, so no prompt.
   */
  async #gate(o: { paper?: true; quiet?: true } = {}, open = o.quiet ? NOTHING : this.take()): Promise<Leave> {
    const lock = this.#lockIn(open), opener = open.opener && this.#sealed && memberOf(this.#sealed, open.opener);
    if (lock) return new Leave({ lock, opens: opener ? { me: opener.id, h: open.opener! } : null });
    // A key that is no lock opens no gate, whatever else it opens: from here on it is as if nothing had been touched.
    let none = this.#byHand;
    if (!none && !o.quiet) {
      // The finger that opens the sealed ring is the phone's lock as well, so in most cases it is asked for once.
      try { return new Leave({ opens: await this.#openSealed(NOTHING) }); } catch (e) { if (!(e instanceof Shut)) throw e; }
      let said: 'yes' | 'no' | 'none' = 'no'; try { said = await this.#s.seeds.prove?.() ?? 'no'; } catch { /* unclear is no */ }
      if (said === 'yes') return new Leave(); none = said === 'none';
    }
    if (this.#vault) await this.refresh();                                 // another device may have made a lock meanwhile, or stopped the wait
    if ((none || o.quiet) && this.#first) return new Leave({ opens: none ? await this.#openSealed(NOTHING).catch((e: unknown) => { if (e instanceof Shut) return null; throw e; }) : null });
    if (o.paper && this.asked?.me && this.asked.ready) return new Leave({ waited: true });
    if (o.quiet) throw new Copied('a copy'); throw new Shut();
  }

  /**
   * The lock, for what changes no ring and is as weighty: taking everything along, and forgetting everything. Works without a connection. Where neither this
   * device nor the vault has a lock, nobody is held back from their own records. Shut: there is one, and it did not open.
   */
  async assure(why: LockFor, open = this.take()): Promise<void> {
    if (this.#lockIn(open)) return; const spare = hasSpare(this.#lock.ring);
    if (!this.#s.seeds.drop) {
      let said: 'yes' | 'no' | 'none' = 'no'; try { said = await this.#s.seeds.prove?.(why) ?? 'no'; } catch { /* unclear is no */ }
      if (said === 'no') throw new Shut(); if (said === 'yes' && !(this.guest && spare)) return;          // a guest's own finger says nothing about whose vault this is
    }
    if (spare) throw new Shut();
  }

  /** Change the rings, in one step. If another device was quicker, look again and decide again. An edit that finds nothing left to do changes nothing.
   *  `leave`: from the gate. Without it no change of who can open the records goes out, whatever the edit says. */
  async #change(edit: Edit, leave: Leave | null, opens: Opener | null = leave?.opens ?? null, more: Record<string, Bytes | null> = {}): Promise<void> {
    for (let tries = 0; tries < 5; tries++) {
      const { v, s } = await draft({ vault: this.#lock.ring, sealed: this.#sealed }, { me: this.#me, h: this.#holder }, opens, edit, this.now(), leave ?? undefined), sealed = s?.ops ?? [], slots: Record<string, Bytes | null> = { ...more };
      if (!v.ops.length && !sealed.length) { if (Object.keys(more).length) this.#s.store.write({ slots: more }); return; }
      if (!leave && moves(this.#lock.ring, v.ring)) throw new Shut();
      if (this.#vault) {
        const r = await this.call('ringAdd', { vault: v.ops, sealed });
        if (isNo(r)) { if (r.no === 'clock' && r.now !== undefined) { this.#hour(r.now); continue; } if (r.no !== 'behind') throw new Refused(r.no); await this.refresh(); continue; }
      } else {
        const unsent = (w: Which) => { const b = this.#s.store.slot(`new.${w}`); return b ? decode(b) as Signed[] : []; };
        slots['new.vault'] = cbor([...unsent('vault'), ...v.ops]);
        if (sealed.length) slots['new.sealed'] = cbor(opens?.born ? sealed : [...unsent('sealed'), ...sealed]);
      }
      return this.#keep({ vault: v.ring, sealed: s?.ring ?? this.#sealed }, { ...slots, ...(opens?.born ? { opens: utf8('1') } : {}) });
    }
    throw new Refused('behind');
  }

  // ---- sealed values ----

  /**
   * The passkey that was just touched, or the paper key that was just typed, is the lock: it opens the sealed values, and the gate, until `shut`. false: it is
   * not one of this vault's. One that opens the records and not what is sealed opens the gate alone (`half`).
   * Works offline for a holder this device has heard of. A phone that lost its own key to them gets a new one here.
   */
  async unlock(by: PasskeyAnswer | string): Promise<boolean> {
    await kem();
    this.shut();
    const secret = typeof by === 'string' ? parseRecovery(by) : null, of = async (w: Which) => (typeof by === 'string' ? secret && await paperHolder(secret, w) : by.prf && await passkeyHolder(by.prf, w)), h = await of('sealed'), mine = await of('vault');
    if (!h || !mine) return false;
    const known = () => !!memberOf(this.#lock.ring, mine) && !!this.#sealed && !!memberOf(this.#sealed, h);
    if (!known() && this.#vault) try { await this.refresh(); } catch (e) { if (!memberOf(this.#lock.ring, mine)) throw e; /* no connection, or this device was shut out: what it knew of this lock stands here */ }
    const lock = memberOf(this.#lock.ring, mine); if (!lock) return false;
    this.#proof = mine; this.#sealer = h;
    // It is the right key, and does it find the records too? Whoever made the last new key could have written anything into its place, and only this key can tell.
    if (isLock(this.#lock.ring, lock)) { const there = await Lock.open(this.#lock.ring, lock.id, mine).then((l) => equal(l.key, this.#lock.key), () => false), was = this.hollow; if (!there && was !== lock.id) this.#s.store.write({ slots: { hollow: utf8(lock.id) } }); else if (there && was === lock.id) this.#s.store.write({ slots: { hollow: null } }); }
    const m = this.#sealed && memberOf(this.#sealed, h);
    if (m) this.#opener = h;
    if (m && !this.opensSealed && !this.#s.seeds.drop) try { await this.#comeBack({ me: m.id, h }); } catch { /* no fingerprint, or no connection: the next time then. It is open for now all the same */ }
    // Whoever types a paper key, on a device that was in before it was made, has it on paper.
    if (typeof by === 'string' && this.#lock.ring.unsure.includes(lock.id) && this.#before(lock.id) && this.#mayConfirm(lock.id)) try { await this.#wrote(lock.id, { me: lock.id, h: mine }); } catch (e) { if (e instanceof CameIn) { this.shut(); throw e; } /* remembered, and done with the next round */ }
    await this.#sweep({ me: lock.id, h: mine }, m ? { me: m.id, h } : null);
    return true;
  }
  /** What a browser or a guest could not take out without a lock: keys on paper that were replaced, or that nobody confirmed in time. A key among them does not take itself out. */
  async #sweep(by: By, opens: Opener | null): Promise<void> {
    const old = (r: Ring) => [...new Set([...replaced(r), ...r.unsure.filter((id) => this.#over(id))])], { ring } = this.#lock, m = ring.members.get(by.me);
    if (!m || !isLock(ring, m) || !isBound(ring, this.#me) || !old(ring).length || old(ring).includes(by.me)) return;
    try { await this.#change((v) => v.takeOut(old(v.ring)), new Leave({ lock: by, opens })); } catch { /* no connection: the next time then */ }
  }
  shut(): void { this.take(); }
  /** What was opened, for one thing. After this it is shut. */
  take(): Open { const open = { proof: this.#proof, opener: this.#opener, sealer: this.#sealer }; this.#opener = null; this.#proof = null; this.#sealer = null; return open; }
  #lockIn({ proof }: Open): By | undefined { const m = proof && memberOf(this.#lock.ring, proof); return m && isLock(this.#lock.ring, m) ? { me: m.id, h: proof! } : undefined; }
  /** What was touched or typed opens the records, and not what is sealed. */
  get half(): boolean { return !!this.#proof && !this.#opener; }
  /** A new key to the sealed ring for this device, let in by whoever opened it. The old one, which nobody has any more, goes. */
  async #comeBack(opens: Opener): Promise<void> {
    const seed = newDeviceSeed(), h = await holder(seed), id = sealedId(this.#me);
    await this.#s.seeds.save('sealed', seed);
    await this.#change(async (_, s) => {
      if (!s) throw new Shut();
      await s.letIn(memberEntry(s.ring.ring, h, 'device', id)); await s.takeOut([...s.ring.members.keys()].filter((x) => ownerId(x) === this.#me && x !== id));
    }, null, opens);
    this.#lost = false; this.#opens();
  }

  /** The second lock. Asks for the fingerprint. `write`: something is to be sealed, so no bare device may be left inside. */
  async sealed(write = false, open = this.take()): Promise<Lock> {
    if (this.#s.seeds.drop && !open.opener) throw new Shut();
    const opens = await this.#openSealed(open);
    if (opens.born || write) await this.#change(async (_, s) => { if (!s) throw new Shut(); if (write) await s.takeOut([...s.ring.members.keys()].filter(isBare)); }, null, opens);
    await this.#gone();
    return Lock.open(this.#sealed!, opens.me, opens.h);
  }
  /** Lock one value with the second key. It is kept in the field `field` of the record `record`, and opens nowhere else. */
  async conceal(record: string, field: string, v: Sealed, by = this.take()): Promise<Bytes> { return lockValue(await this.sealed(true, by), record, field, v); }
  async reveal(record: string, field: string, box: Bytes, by = this.take()): Promise<Sealed> {
    const open = async () => { const lock = await this.sealed(false, by); try { return openValue(lock, record, field, box); } catch (e) { throw e instanceof NewerKey ? e : new Unopenable('locked with another ring'); } };
    try { return await open(); } catch (e) { if (!(e instanceof NewerKey) || !this.#vault) throw e; }
    await this.refresh();                                                  // the sealed ring changed alone, and nobody told us
    try { return await open(); } catch (e) { throw e instanceof NewerKey ? new Unopenable('locked with another ring') : e; }
  }
  /** Nothing opens the sealed values any more (`sealedGone`), and the person knows. A new ring takes the place of the old one: what was sealed before stays shut for ever. */
  /** What comes back opens the new one, for what the lock was opened for. */
  async sealAnew(open = this.take()): Promise<Open> {
    if (!this.sealedGone) return open; const over = this.#sealed!.ring;
    if (!this.#s.seeds.drop) { await this.#change(() => {}, null, await this.#bear(over)); this.#lost = false; return open; }
    // A browser keeps no key to it. The new ring begins with the passkey that was touched or the key on paper that was typed, and they stand behind the change.
    const { lock } = await this.#gate({}, open), mine = open.sealer; if (!lock || !mine) throw new Shut();
    const g = await create(mine, this.#lock.ring.members.get(lock.me)!.kind, lock.me, this.now());
    await this.#change(() => {}, new Leave({ lock }), { me: g.me, h: mine, born: { op: g.op, ring: g.state, key: g.key, over } }); return { ...open, opener: mine };
  }
  /** Out of the sealed ring: then a browser's key to it goes as well. */
  async #gone(): Promise<void> { if (this.#s.seeds.drop && this.#sealed && ![...this.#sealed.members.keys()].some((id) => ownerId(id) === this.#me)) await this.#s.seeds.drop('sealed'); }
  /** A new sealed ring, not told to anyone yet. Its seed is kept first. */
  async #bear(over: string | null): Promise<Opener> {
    const seed = newDeviceSeed(), h = await holder(seed);
    try { await this.#s.seeds.save('sealed', seed); } catch (e) { if (declined(e)) throw new Shut(); this.#lost = true; throw new Shut(true); }        // no fingerprint is known to this phone
    this.#lost = false;
    const g = await create(h, 'device', over ? sealedId(this.#me) : this.#me);
    return { me: g.me, h, born: { op: g.op, ring: g.state, key: g.key, over } };
  }
  /** Who opens the sealed ring here and now: what was touched or typed, or this device after a fingerprint. If there is no such ring yet, one that is ready to be made. */
  async #openSealed(open: Open): Promise<Opener> {
    if (!this.#sealed && this.#vault) await this.refresh();                // another device may have made it
    if (!this.#sealed) { if (this.#s.seeds.drop && !this.#first) throw new Shut(); return this.#bear(null); }
    const by = open.opener && memberOf(this.#sealed, open.opener);
    if (by) return { h: open.opener!, me: by.id };
    if (this.#lost) throw new Shut(true);
    if (![...this.#sealed.members.keys()].some((id) => ownerId(id) === this.#me)) throw new Shut(!this.#s.seeds.drop);
    let seed: Bytes | null;
    try { seed = await this.#s.seeds.load('sealed'); } catch (e) { if (declined(e)) throw new Shut(); this.#lost = true; throw new Shut(true); }
    // Stopped just after it came in, this device never kept one. Otherwise the person said no.
    if (!seed) { this.#lost = !this.#s.store.slot('opens'); throw new Shut(this.#lost); }
    const h = await holder(seed), mine = memberOf(this.#sealed, h);
    // Stopped after the new key was kept and before the ring heard of it, or a copy of another device that has a new id now.
    if (!mine || ownerId(mine.id) !== this.#me) { this.#lost = true; throw new Shut(true); }
    this.#opens();
    return { h, me: mine.id };
  }
  /** Remember that this device has a key to the sealed ring, so that no answer is known to be a no. */
  #opens(): void { if (!this.#s.store.slot('opens')) this.#s.store.write({ slots: { opens: utf8('1') } }); }

  // ---- more ways in ----

  /** Make a passkey that opens the vault. false: it can sign in but gives no secret, so it would open nothing and was not added. Whether it opens the sealed values too is in `holders`. */
  async addPasskey(p: Passkeys, google = false): Promise<{ credential: Bytes; host: string; id: string } | false> {
    const leave = await this.#gate(), made = await p.create(this.#needVault(), PRF_INPUT);
    if (!made.prf) return false;
    const id = google ? googlesId() : newMemberId(), h = await passkeyHolder(made.prf, 'vault'), s = await passkeyHolder(made.prf, 'sealed');
    await this.#change(async (v, sealed) => { await v.letIn(memberEntry(v.ring.ring, h, 'passkey', id)); await sealed?.letIn(memberEntry(sealed.ring.ring, s, 'passkey', id)); }, leave);
    return { credential: made.credential, host: made.host, id };
  }
  /**
   * A new paper key. Show the text once, and call `wroteDown` when the person says so: until then it opens the vault, counts for nothing, and the one
   * before it goes on working. One that nobody wrote down goes when the next is made.
   * It opens the sealed values too if the lock that was opened for it does; that is in `holders`.
   */
  async newPaper(): Promise<string> {
    const vault = this.#needVault(), leave = await this.#gate({ paper: true }), secret = newRecoverySecret(), id = newMemberId(), h = await paperHolder(secret, 'vault'), s = await paperHolder(secret, 'sealed');
    // The note at the door first. A key in the ring that finds no vault would be worse than a note that nobody asks for.
    const r = await this.call('paperPut', { id, name: paperName(secret), note: paperNote(secret, vault) });
    if (isNo(r)) throw new Refused(r.no);
    await this.#change(async (v, sealed) => {
      if (!leave.waited) await v.takeOut(v.ring.unsure.filter((x) => x !== id));       // the word that it is on paper ends those before it
      await v.letIn(memberEntry(v.ring.ring, h, 'paper', id)); await sealed?.letIn(memberEntry(sealed.ring.ring, s, 'paper', id));
    }, leave);
    this.#fresh = { id, h, opens: this.#sealed?.members.has(id) ? { me: id, h: s } : null, until: this.now() + 3_600_000 };
    return recoveryText(secret);
  }
  /** No lock is at hand. A key on paper can be made here in three days, and every device says so until then. */
  async askPaper(): Promise<void> {
    this.#needVault(); await this.refresh(); if (this.#first) throw new Error('nothing to wait for');
    if (this.asked) return;
    await this.#change((v) => { v.ask(); }, null);
  }
  /** On any device, and with no lock: this only keeps somebody out. */
  /** false: the key had been made before the stop arrived. Then it is among the holders, and has to be taken out like any other. The server puts the two in
   *  one order, and what is answered here is read from its ring and not from what was sent. */
  async stopPaper(): Promise<boolean> {
    const n = this.#lock.ring.told.findLast((t) => t.did === 'ask')?.n ?? Infinity;
    await this.refresh(); await this.#change((v) => { v.stop(); }, null);
    return !this.#lock.ring.told.some((t) => t.waited && t.n > n);
  }
  /** The person says that this guest is a device of their own, and types the number that stands on it. Names are not enough: a guest may write them, also those of others. It passes the gate, because from then on it may do what this one may. */
  async vouch(id: string, number: string): Promise<void> {
    const said = number.replace(/\D/g, ''), alike = [...this.#lock.ring.members.values()].filter((m) => m.kind === 'device' && numberOf(this.#lock.ring, m) === said).map((m) => m.id);
    if (!alike.includes(id) || alike.length > 1) throw new NotThat(alike.includes(id)); const leave = await this.#gate(); await this.#change((v) => { if (v.ring.guests.has(id)) v.vouch(id); }, leave, null);
  }
  /** The person has the paper key on paper. Written here first, so that it is done with the next round if there is no connection now. */
  async wroteDown(id = this.#fresh?.id ?? this.#lock.ring.unsure[0]): Promise<void> {
    if (!id) return;
    let leave: Leave | null = null;
    // It ends the keys before it, so it is not for whoever happens to sit here: the key was made here just now, or the lock is asked for.
    if (this.#fresh?.id !== id || this.now() > this.#fresh.until) leave = await this.#gate();
    if (!this.#before(id)) throw new Refused('bad');
    if (lapsed(this.#lock.ring, id, Math.floor(this.now() / QUARTER))) throw new Refused('unknown');
    // A key that another device made is confirmed only with the lock that was opened just now, so it cannot wait for a better connection.
    if (this.#mayConfirm(id)) await this.#wrote(id, leave?.lock ?? null); else await this.#change((v) => sureOf(v, id, this.#me, leave?.lock ?? null), leave);
  }
  async #wrote(id: string, by: By | null): Promise<void> { this.#s.store.write({ slots: { wrote: utf8(id) } }); await this.#sayWrote(by); }
  /** A browser or a guest says so without a lock only of a key that it made itself. */
  #mayConfirm(id: string): boolean { return !isBound(this.#lock.ring, this.#me) || this.#lock.ring.makers.get(id) === this.#me; }
  /** Was this device in before that key was made? One that came in with it does not confirm it. */
  #before(id: string): boolean { return this.#first || this.dev < (this.#lock.ring.joined.get(id) ?? -1); }
  /** What a step before this left to do. Sync asks at the start of every round. */
  async finish(): Promise<void> {
    if (!this.#vault) return; try { await this.#sayWrote(); } catch (e) { if (!(e instanceof CameIn)) throw e; /* the page asks whose they are */ }
    // A key on paper that nobody confirmed in a day goes. Whichever phone comes first does it, or a browser when its lock is opened next.
    const hour = () => Math.floor(this.now() / QUARTER), old = (r: Ring) => r.unsure.filter((id) => lapsed(r, id, hour()));
    if (old(this.#lock.ring).length && !isBound(this.#lock.ring, this.#me)) await this.#change((v) => v.takeOut(old(v.ring)), new Leave());
  }
  async #sayWrote(by: By | null = null): Promise<void> {
    const b = this.#s.store.slot('wrote'); if (!b) return;
    const id = text(b), fresh = this.#fresh?.id === id ? this.#fresh : null, opens = fresh?.opens ?? null; by ??= fresh && { me: id, h: fresh.h };
    try { await this.#change((v) => (v.ring.members.has(id) ? sureOf(v, id, this.#me, by) : undefined), new Leave(), opens, { wrote: null }); } catch (e) {
      if (!(e instanceof RingError || e instanceof CameIn) || e instanceof Strange) throw e;
      this.#s.store.write({ slots: { wrote: null } }); if (e instanceof CameIn) throw e;                     // the rules say no, and will say it tomorrow too. The key stays as it was
    }
    this.#fresh = null;
  }
  #needVault(): Bytes { if (!this.#vault) throw new Error('no vault yet'); return this.#vault; }

  /**
   * Take holders out: a lost phone, an old paper key. The key changes in the same step, so they open nothing written from now on.
   * Shut: nobody opened the lock, and nothing was changed. The key on paper opens it, so whoever lost a phone and came in with that shuts the phone out at once.
   * false: done for the records, but what opened the lock does not open the sealed ring. Call again with something that does.
   */
  /** `who` may be a question: then it is asked anew of the ring each time before the change goes out, because another device may have changed it meanwhile. */
  async remove(who: string[] | (() => string[])): Promise<boolean> {
    const now = () => (typeof who === 'function' ? who() : who); if (now().includes(this.#me)) throw new Error('a device cannot take itself out');
    const leave = await this.#gate(), mine = leave.opens && ownerId(leave.opens.me);
    // Whoever came in with a key that nobody has confirmed knows it, so that key goes with them, and everybody else who came in with it and is not said to be hers.
    await this.#change((v) => { const ids = now(); return v.takeOut([...new Set([...ids, ...ids.flatMap((id) => { const key = knows(v.ring, id); return key ? [key, ...cameWith(v.ring, [key])] : []; })])]); }, leave);
    // A passkey that closes itself stays in the sealed ring until something else is sealed. It reaches nothing there.
    return this.sealedGone || this.#left().every((id) => ownerId(id) === mine);
  }
  /** Those who are still in the sealed ring and no longer in the vault. They reach nothing, because the server knows them no more. */
  #left(): string[] { return [...this.#sealed?.members.keys() ?? []].filter((id) => !this.#lock.ring.members.has(ownerId(id))); }

  /**
   * This device turned out to be a copy of another (a restored backup). It takes a new key and a new number, and leaves the old
   * ones to the other. If the other one is gone, the person can take it out of the list like any lost device.
   * Refused 'lone' when nothing but this one device opens the vault: a paper key must be made first, and then this works.
   * It lets one more device in, so it passes the gate. Sync calls it when nobody is looking, and then says `Copied`; `asks`: the person is there.
   */
  async renew(asks = false): Promise<void> {
    const leave = await this.#gate(asks ? {} : { quiet: true }); await this.refresh();
    const next = await this.#next(this.#lock.ring.ring);
    await this.#change((v) => v.letIn(memberEntry(v.ring.ring, next.h, 'device', next.id)), leave, null);
    // Its sealed key stays under the old id, which it can no longer use: sealed values are shut here until a passkey or paper key opens them.
    await this.#become(this.#needVault(), next, { vault: this.#lock.ring, sealed: this.#sealed });
  }

  /** Forget everything, everywhere. The app then wipes this device. false: only that is left to do, and the copy stays with the others. */
  async erase(open = this.take()): Promise<boolean> {
    if (!this.#vault) return false;
    await this.refresh();                                                  // a device that is out has no say over the copy, whatever it can open
    const lock = this.#lockIn(open), { ring } = this.#lock;
    // With a key that nobody confirmed this device says nothing about the whole vault.
    if (!lock && this.guest) { if (hasSpare(ring)) throw new Shut(); return false; }
    if (!lock && !mayErase(ring, this.#me)) throw new Shut();
    let r: Ok | No;
    if (mayErase(ring, this.#me)) r = await this.call('erase', { sure: true });
    else {
      // The lock signs for it: a challenge of the server's, and then the call itself.
      const as = await this.#session(lock!.h, this.#vault); if ('no' in as) { if (as.no === 'gone') throw new Forgotten('the vault has gone'); throw new Refused(as.no); }
      r = await this.#s.transport.call('erase', { sure: true }, as);
    }
    if (isNo(r) && r.no !== 'unknown') throw new Refused(r.no);
    return true;
  }

  // ---- coming in from outside ----

  /** The key this device will have in the ring `ring`. It is kept beside the one in use before anyone hears of it. After a stop it is the same one, so nobody is let in twice. */
  async #next(ring: string): Promise<{ seed: Bytes; h: Holder; id: string }> {
    const slot = this.#s.store.slot('coming'), kept = slot && text(slot) === ring ? await this.#s.seeds.load('vault') : null; let seed: Bytes | null = kept?.length === 64 ? kept.slice(32) : null;
    if (!seed) { seed = newDeviceSeed(); await this.#s.seeds.save('vault', concat(this.#seed, seed)); this.#s.store.write({ slots: { coming: utf8(ring) } }); }
    return { seed, h: await holder(seed), id: idFor(this.#s.seeds, seed) };
  }
  /** From here on this device is `next`. One write says so. Before it the old key counts, after it the new one, and both are there. */
  async #become(vault: Bytes, next: { seed: Bytes; h: Holder; id: string }, rings: Rings, sealed?: { seed: Bytes; h: Holder }): Promise<void> {
    const lock = await Lock.open(rings.vault, next.id, next.h);
    this.#s.store.write({ slots: { me: utf8(next.id), key: keepKey(rings.vault, next.h, lock.key), vault, token: null, coming: null, opens: null, wrote: null, began: null, heard: null, strange: null, hollow: null, signed: null, bound: null, 'ring.vault': packRing(rings.vault), 'ring.sealed': rings.sealed ? packRing(rings.sealed) : null, 'new.vault': null, 'new.sealed': null } });
    this.#me = next.id; this.#holder = next.h; this.#seed = next.seed; this.#lock = lock; this.#vault = vault; this.#token = null; this.#sealed = rings.sealed; this.#lost = false; this.#fresh = null; this.#heard = new Map();
    // This device is in. If it is stopped here, the next start tidies the first, and a passkey or a paper key puts back the second.
    try { await this.#s.seeds.save('vault', next.seed); } catch { /* the next start does it */ }
    if (sealed && rings.sealed && memberOf(rings.sealed, sealed.h)) try { await this.#s.seeds.save('sealed', sealed.seed); this.#opens(); } catch { this.#lost = true; }
  }

  /** Open the vault on this device with a passkey. null: cancelled. false: this passkey gives no secret, so use another way. */
  async enterWithPasskey(p: Passkeys): Promise<boolean | null> {
    const a = await p.get(PRF_INPUT);
    if (!a) return null;
    if (!a.prf) return false;
    await this.#enter(a.vault, await passkeyHolder(a.prf, 'vault'), await passkeyHolder(a.prf, 'sealed'));
    return true;
  }
  /** This device was in and is not any more: it was taken out, or its own key has gone. With a lock that opens the same records it comes in as a new one, and what was written here meanwhile goes with it, as after `renew`.
   *  null and false as in `enterWithPasskey`. A lock of other records is refused: what is here would be mixed with somebody else's. */
  async comeBack(p: Passkeys): Promise<boolean | null> {
    const a = await p.get(PRF_INPUT); if (!a) return null; if (!a.prf) return false;
    if (!equal(a.vault, this.#needVault())) throw new Refused('unknown');
    await this.#come(a.vault, await passkeyHolder(a.prf, 'vault'), await passkeyHolder(a.prf, 'sealed')); return true;
  }
  /** Was there ever a key at Google for these records? By the ring as this device has it, those that have gone included. */
  get hadGoogle(): boolean { return [...this.#lock.ring.past].some(([id, all]) => isGoogles(id) && all.some((m) => m.kind === 'passkey')); }
  /** Is there one now? Whoever comes in chooses the name of its own place, so the name alone says nothing: a device is no key. */
  get hasGoogle(): boolean { return this.holders.some((h) => h.google && h.kind === 'passkey'); }
  /** No other device was ever in here, so whatever there is was written on this one. A key at Google or on paper writes nothing. */
  get onlyHere(): boolean { return [...this.#lock.ring.past].every(([id, all]) => id === this.#me || all.every((m) => m.kind !== 'device')); }
  /** Does this lock open any records? It signs in with it, and nobody comes in. false: nothing any more. */
  async opensAny(p: Passkeys): Promise<boolean> {
    const a = await p.get(PRF_INPUT); if (!a?.prf) return false; const as = await this.#session(await passkeyHolder(a.prf, 'vault'), a.vault);
    if (!('no' in as)) return true; if (as.no === 'unknown' || as.no === 'gone') return false; throw new Refused(as.no);
  }
  /** Open the vault on this device with the paper key as typed. false: mistyped, or no longer in use. */
  async enterWithPaper(typed: string): Promise<boolean> {
    const secret = parseRecovery(typed);
    if (!secret) return false;
    const r = await this.#s.transport.call('find', { name: paperName(secret) });
    if (isNo(r)) return false;
    await this.#enter(readPaperNote(secret, r.note), await paperHolder(secret, 'vault'), await paperHolder(secret, 'sealed'));
    return true;
  }
  /** Come in as a holder that already belongs, and let this device in beside it. Work already done here is kept: Sync gives it the new number. */
  async #enter(vault: Bytes, h: Holder, s: Holder): Promise<void> {
    this.#mustBeNew(); return this.#come(vault, h, s);
  }
  async #come(vault: Bytes, h: Holder, s: Holder): Promise<void> {
    const as = await this.#session(h, vault);
    if ('no' in as) throw new Refused(as.no);
    const read = () => this.#read(as);
    for (let have = await read(), tries = 0; ; have = await read(), tries++) {
      const by = memberOf(have.vault, h), other = have.sealed && memberOf(have.sealed, s); if (!by) throw new Refused('unknown');
      if (have.vault.members.has(this.#me)) return;                                     // it is in after all, and needs no second place
      const next = await this.#next(have.vault.ring), seed = newDeviceSeed(), sealed = { seed, h: await holder(seed) };
      const d = await draft(have, { me: by.id, h }, other ? { me: other.id, h: s } : null, async (v, x) => {
        // What came in is the lock itself. A new key on paper is not confirmed by it: that is said on a device that was in before.
        await v.letIn(memberEntry(v.ring.ring, next.h, 'device', next.id));
        if (!x || this.#s.seeds.drop) return;
        await x.takeOut([...x.ring.members.keys()].filter((id) => ownerId(id) === next.id));
        await x.letIn(memberEntry(x.ring.ring, sealed.h, 'device', sealedId(next.id)));
      }, this.now());
      const changes = { vault: d.v.ops, sealed: d.s?.ops ?? [] };
      if (changes.vault.length + changes.sealed.length) {
        const r = await this.#s.transport.call('ringAdd', changes, as);
        if (isNo(r)) { if (r.no === 'clock' && r.now !== undefined) this.#hour(r.now); else if (r.no !== 'behind') throw new Refused(r.no); if (tries > 4) throw new Refused(r.no); continue; }
      }
      return this.#become(vault, next, { vault: d.v.ring, sealed: d.s?.ring ?? have.sealed }, sealed);
    }
  }
  /** Both rings from their first change on, as a new device sees them. */
  #read(as: Pass): Promise<Rings> {
    return readRings(async (which, after) => { const r = await this.#s.transport.call('ring', { which, after }, as); if (isNo(r)) throw new Refused(r.no); return r.changes; }, null, null);
  }
  #mustBeNew(): void { if (this.#vault) throw new Error('this device already has a vault'); }

  // ---- linking: the same secret on both devices, from a QR code ----

  /** While two devices meet, a network that drops for a moment and a server that rests are waited out, for as long as the code is good. */
  async #patiently<T>(ask: () => Promise<T | undefined>, stop?: AbortSignal, quick = false): Promise<T> {
    for (let waited = 0, missed = 0, looks = 0; waited < TIMES.mailbox;) {
      if (stop?.aborted) throw new LinkFailed('stopped');
      let rest = quick && looks++ < 12 ? 300 : waited < 60_000 ? 2_000 : 4_000;
      try { const got = await ask(); if (got !== undefined) return got; missed = 0; } catch (e) {
        if (e instanceof Resting) rest = 10_000; else if (!(e instanceof Offline) || ++missed > 10) throw e;
      }
      await (this.#s.wait ?? pause)(rest); waited += rest;
    }
    throw new LinkFailed('nobody answered');
  }
  async #put(secret: Bytes, slot: Slot, msg: Bytes, stop?: AbortSignal): Promise<void> {
    const body = { name: mailboxName(secret), slot, body: sealNote(secret, slot, msg) };       // the same bytes each time, so that a lost answer is no second note
    const r = await this.#patiently(() => this.#s.transport.call('linkPut', body), stop);
    if (isNo(r)) throw new LinkFailed(r.no);
  }
  async #look(secret: Bytes, slot: Slot): Promise<Bytes | undefined> {
    const r = await this.#s.transport.call('linkGet', { name: mailboxName(secret), slot });
    if (!isNo(r)) { try { return openNote(secret, slot, r.body); } catch { throw new LinkFailed('not ours'); } }
    if (r.no !== 'wait' && r.no !== 'unknown') throw new LinkFailed(r.no);     // unknown: the old device has not scanned the code yet
    return undefined;
  }
  /** The first note waits for a person. Those between are written by the other device at once, so for a few seconds it is asked often. */
  #get(secret: Bytes, slot: Slot, stop?: AbortSignal): Promise<Bytes> { return this.#patiently(() => this.#look(secret, slot), stop, slot !== 'old1'); }
  /** On the device that is already in. `stop`: the person went away. Show the digits, ask, and only then `letIn`. */
  async linkOther(secret: Bytes, stop?: AbortSignal): Promise<{ digits: string; letIn: () => Promise<void>; refuse: () => Promise<void> }> {
    const vault = this.#needVault(); if (this.alone) await this.refresh(); if (this.alone) throw new Refused('lone');
    let leave = await this.#gate(); const opens = !!leave.opens;
    if (leave.opens?.born) { await this.#change(() => {}, leave); leave = leave.made(); }        // the newcomer agrees to a ring that is there
    const old1 = cbor([vault, this.#lock.ring.ring, opens ? this.#sealed!.ring : null]), opened = await this.call('linkOpen', { name: mailboxName(secret) });
    if (isNo(opened)) throw new Refused(opened.no);
    await this.#put(secret, 'old1', old1, stop);
    const new1 = await this.#get(secret, 'new1', stop), old2 = rand(32);
    await this.#put(secret, 'old2', old2, stop);
    const new2 = await this.#get(secret, 'new2', stop);
    if (!kept(secret, new1, new2)) throw new LinkFailed('changed its mind');
    const { entry, sealed } = this.#entry(new2);
    return {
      digits: digits(secret, { old1, new1, old2, new2 }),
      letIn: async () => {
        await this.#admit(entry, sealed, leave); await this.#put(secret, 'old3', utf8('in'), stop);
      },
      // The person said no. The other device is told that, and nothing else. Sealed like every note and as long as `in`, so the server cannot tell the two apart. Nobody waits for it.
      refuse: async () => { await this.#s.transport.call('linkPut', { name: mailboxName(secret), slot: 'old3', body: sealNote(secret, 'old3', utf8('no')) }); },
    };
  }
  /** On the new device. `come` finishes once the person has said yes on the other one. `refused`: they said no there before anybody said yes here. */
  async linkHere(secret: Bytes, stop?: AbortSignal): Promise<{ digits: string; come: () => Promise<void>; refused: () => Promise<boolean> }> {
    this.#mustBeNew();
    const old1 = await this.#get(secret, 'old1', stop), [vault, ring, sealedRing] = decode(old1) as [Bytes, string, string | null];
    const next = await this.#next(ring), seed = newDeviceSeed(), sealed = { seed, h: await holder(seed) };
    const new2 = cbor([memberEntry(ring, next.h, 'device', next.id), sealedRing && memberEntry(sealedRing, sealed.h, 'device', sealedId(next.id))]), new1 = commitment(secret, new2);
    await this.#put(secret, 'new1', new1, stop);
    const old2 = await this.#get(secret, 'old2', stop);
    await this.#put(secret, 'new2', new2, stop);
    const saidNo = (note: Bytes | undefined): boolean => !!note && new TextDecoder().decode(note) === 'no'; let coming = false;
    return {
      digits: digits(secret, { old1, new1, old2, new2 }),
      refused: () => this.#patiently(async () => { if (coming) return false; const note = await this.#look(secret, 'old3'); return note && saidNo(note); }, stop),
      come: async () => {
        coming = true;
        // The ring itself says when this device is in. The note only says it sooner: the other device may have been stopped before it could leave one.
        let looks = 0;
        const as = await this.#patiently(async () => {
          const note = await this.#look(secret, 'old3'); if (!note && ++looks % 5) return undefined;
          const s = await this.#session(next.h, vault); if (!('no' in s)) return s;
          if (s.no !== 'unknown') throw new LinkFailed(s.no);
          if (saidNo(note)) throw new SaidNo('they said no');           // asked after the ring, because the ring is what counts
          return undefined;
        }, stop), got = await this.#patiently(() => this.#theirs(as, ring, sealedRing), stop);
        await this.#become(vault, next, got, sealed);
      },
    };
  }
  #entry(new2: Bytes): { entry: Member; sealed: Member | null } {
    const [entry, sealed] = decode(new2) as [Member, Member | null];
    if (entry.kind !== 'device' || entry.role !== 'owner' || (sealed && ownerId(sealed.id) !== entry.id)) throw new LinkFailed('not a device'); return { entry, sealed };
  }
  /** `last`: asked each time directly before the change goes out, and what it throws holds it back. */
  #admit(entry: Member, sealed: Member | null, leave: Leave, last: () => void = () => {}): Promise<void> {
    return this.#change(async (v, s) => {
      await v.letIn(entry); if (s && sealed && !isBare(entry.id)) { await s.letIn(sealed); await s.takeOut([...s.ring.members.keys()].filter((id) => ownerId(id) === entry.id && id !== sealed.id)); }       // from an earlier try
      last();
    }, leave);
  }
  /** Our consent was to these two rings. A server that shows us others is caught here. */
  async #theirs(as: Pass, ring: string, sealedRing: string | null): Promise<Rings> {
    const got = await this.#read(as).catch((e: unknown) => { throw e instanceof RingError ? new LinkFailed('another vault') : e; });
    if (got.vault.ring !== ring || (sealedRing && got.sealed?.ring !== sealedRing)) throw new LinkFailed('another vault'); return got;
  }

  // ---- a link into a group that waits for a day (docs/decisions/279) ----
  // The same five notes, the same digits. What is new is that the two are seldom there together, so each step is one look, can be stopped anywhere and is taken again by the next start. Two rules carry it:
  // nobody shows their own part before the other's is kept on the disk, and what is kept is never changed for something else. Whatever does not fit ends the link.

  /** One note as it lies there. `gone`: there is no such mailbox. What does not open was left by somebody without the link, or was changed on its way: it is `strange`, and the place is used up. */
  async #peek(secret: Bytes, slot: Slot): Promise<Bytes | 'none' | 'gone' | 'strange'> {
    const r = await this.#s.transport.call('linkGet', { name: mailboxName(secret), slot });
    if (!isNo(r)) { try { return openNote(secret, slot, r.body); } catch { return 'strange'; } }
    if (r.no === 'wait') return 'none'; if (r.no === 'unknown') return 'gone'; throw new LinkFailed(r.no);
  }
  /** Leaves a note, or finds that it lies there already: an answer that was lost, or another device of this person. What lies there is only compared and never taken over. */
  async #leaves(secret: Bytes, slot: Slot, msg: Bytes): Promise<'mine' | 'another' | 'gone'> {
    const same = (was: Bytes | string) => (was instanceof Uint8Array && equal(was, msg) ? 'mine' as const : was === 'gone' ? 'gone' as const : 'another' as const), was = await this.#peek(secret, slot); if (was !== 'none') return same(was);
    const r = await this.#s.transport.call('linkPut', { name: mailboxName(secret), slot, body: sealNote(secret, slot, msg) });
    return !isNo(r) ? 'mine' : r.no === 'unknown' ? 'gone' : r.no === 'taken' ? same(await this.#peek(secret, slot)) : 'another';
  }
  /** On a device that is in: opens the mailbox for a day. What comes back is kept by the caller before the link is shown. */
  async linkWaits(): Promise<Waits> {
    const vault = this.#needVault(); if (this.alone) await this.refresh(); if (this.alone) throw new Refused('lone');
    const leave = await this.#gate(); if (leave.opens?.born) await this.#change(() => {}, leave);
    this.#token = null;                                                    // it signs in anew, so that the hour is the server's of this moment and not this device's own
    const signed = await this.call('ring', { which: 'vault', after: this.#lock.ring.n }); if (isNo(signed)) throw new Refused(signed.no);
    const secret = newLinkSecret(), until = this.now() + TIMES.dayLink, opened = await this.call('linkOpen', { name: mailboxName(secret), day: true }); if (isNo(opened)) throw new Refused(opened.no);
    const old1 = cbor([vault, this.#lock.ring.ring, this.#sealed?.ring ?? null]); if (await this.#leaves(secret, 'old1', old1) !== 'mine') throw new LinkFailed('not ours');
    return { secret, key: rand(32), old1, until, n: this.#lock.ring.n };
  }
  /** One look at it, on any device of the inviter. `pinned`: the answer that this link already has, as this person's devices know it. `pin` has to keep a first one on the disk before it returns, where a power cut does not undo it. `letIn` asks `still` once more in the last moment: it may have been taken back meanwhile. */
  async linkLook(w: Waits, pinned: Bytes | undefined, pin: (new1: Bytes) => void): Promise<Answers> {
    const over = { is: 'over' as const }; if (this.now() >= w.until) return over;
    const new1 = await this.#peek(w.secret, 'new1'); if (new1 === 'none') return pinned ? over : { is: 'waits' };
    const bound = new1 instanceof Uint8Array ? boundIn(new1) : undefined; if (!(new1 instanceof Uint8Array) || !bound || (pinned && !equal(pinned, new1))) return over;
    if (!pinned) pin(new1);
    const old2 = answerTo(w.key, w.old1, new1), of = b64(new1); if (!this.#answered.has(of)) { if (await this.#leaves(w.secret, 'old2', old2) !== 'mine') return over; this.#answered.add(of); }
    const last = await this.#peek(w.secret, 'old3'); if (last !== 'none' && !isIn(last)) return over;                                                   // a no, from either side
    const new2 = await this.#peek(w.secret, 'new2'); if (new2 === 'none') return { is: 'answered' }; if (!(new2 instanceof Uint8Array) || !kept(w.secret, bound.commit, new2)) return over;
    let it: { entry: Member; sealed: Member | null }; try { it = this.#entry(new2); } catch { return over; }
    const before = (): boolean => (this.#lock.ring.joined.get(it.entry.id) ?? Infinity) <= w.n; if (before()) return over;
    return { is: 'digits', digits: digits(w.secret, { old1: w.old1, new1, old2, new2 }), who: it.entry.id, letIn: async (still) => {
      // That place is written once. Whoever of this person's devices comes first has it: this yes, or a no on another one (`linkNo`). So a yes and a no at the same moment are never both told as done.
      if (this.now() >= w.until || await this.#leaves(w.secret, 'old3', utf8('in')) !== 'mine') throw new LinkFailed('over');
      const leave = await this.#gate(), [vault, ring, sealedRing] = decode(w.old1) as [Bytes, string, string | null]; await this.refresh(); if (before()) throw new LinkFailed('in already');
      if (!equal(vault, this.#needVault()) || ring !== this.#lock.ring.ring || (this.#sealed?.ring ?? null) !== sealedRing) throw new LinkFailed('another ring');      // they agreed to the rings of then
      await this.#admit(it.entry, it.sealed, leave, () => { if (!still() || this.now() >= w.until) throw new LinkFailed('over'); });
    } };
  }
  /** Takes it off the server at once: taken back, answered with no, or somebody is in. */
  async linkDrop(secret: Bytes): Promise<void> { const r = await this.call('linkDrop', { name: mailboxName(secret) }); if (isNo(r)) throw new Refused(r.no); }

  /** The answers to which this device has left its number already, so that a look costs one question less. */
  readonly #answered = new Set<string>();
  #bound(): Bound | undefined { const b = this.#s.store.slot('bound'); return b ? decode(b) as unknown as Bound : undefined; }
  #bind(b: Bound): Bound { this.#s.store.write({ slots: { bound: cbor(b) }, firm: true }); return b; }
  /** One look on the device of whoever was invited, once they have said yes. `used`: somebody else answered first. */
  async linkAnswer(secret: Bytes, name = '', print?: Bytes): Promise<{ is: 'answered' | 'used' | 'over' } | { is: 'digits'; digits: string }> {
    this.#mustBeNew(); let b = this.#bound();
    if (!b) {
      const old1 = await this.#peek(secret, 'old1'); if (!(old1 instanceof Uint8Array) || (print && !equal(print, groupPrint(old1)))) return { is: 'over' }; const [, ring, sealedRing] = decode(old1) as [Bytes, string, string | null], next = await this.#next(ring), sealed = newDeviceSeed(), h = await holder(sealed);
      const new2 = cbor([memberEntry(ring, next.h, 'device', next.id), sealedRing && memberEntry(sealedRing, h, 'device', sealedId(next.id))]); b = this.#bind({ link: mailboxName(secret), old1, sealed, placed: false, old2: null, shown: false, new2, new1: boundAs(secret, new2, name) });
    }
    if (!equal(b.link, mailboxName(secret))) throw new LinkFailed('another link');
    if (!b.placed) { const how = await this.#leaves(secret, 'new1', b.new1); if (how !== 'mine') return { is: how === 'gone' ? 'over' : 'used' }; b = this.#bind({ ...b, placed: true }); }
    if (!b.old2) { const old2 = await this.#peek(secret, 'old2'); if (old2 === 'none') return { is: 'answered' }; if (!(old2 instanceof Uint8Array) || old2.length !== 32) return { is: 'over' }; b = this.#bind({ ...b, old2 }); }
    if (!b.shown) { if (await this.#leaves(secret, 'new2', b.new2) !== 'mine') return { is: 'over' }; b = this.#bind({ ...b, shown: true }); }
    return { is: 'digits', digits: digits(secret, { old1: b.old1, new1: b.new1, old2: b.old2!, new2: b.new2 }) };
  }
  /** The answer of this device lies at the server. `linkShown`: the digits stand fast too. */
  get linkPlaced(): boolean { return !!this.#bound()?.placed; }
  get linkShown(): boolean { return !!this.#bound()?.shown; }
  /** Has the inviter let this device in? `enter`: then it goes in, which is only asked for after the person here has said that the digits are the same. `over`: no, and the link is gone. */
  async linkCome(secret: Bytes, enter: () => boolean): Promise<'in' | 'not yet' | 'over'> {
    const b = this.#bound(); if (!b?.shown || !equal(b.link, mailboxName(secret))) throw new LinkFailed('no digits yet'); const [vault, ring, sealedRing] = decode(b.old1) as [Bytes, string, string | null], next = await this.#next(ring);
    // Asked again after the mailbox is found gone: it goes only after the ring has let somebody in.
    for (let gone = false; ; gone = true) {
      const as = await this.#session(next.h, vault);
      if (!('no' in as)) { if (!enter()) return 'in'; const got = await this.#theirs(as, ring, sealedRing); if (!enter()) return 'in'; await this.#become(vault, next, got, { seed: b.sealed, h: await holder(b.sealed) }); return 'in'; }
      if (as.no !== 'unknown') return 'over'; if (gone) return 'over'; if (await this.#peek(secret, 'old1') !== 'gone') return 'not yet';
    }
  }
  /** Somebody said no, on either side, and the other only hears that it is over. `another`: a yes of one of the inviter's devices was there before it. `gone`: the link is over already. */
  linkNo(secret: Bytes): Promise<'mine' | 'another' | 'gone'> { return this.#leaves(secret, 'old3', utf8('no')); }
}
