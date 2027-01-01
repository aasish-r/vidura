// Every message between a device and its vault. The server (workers/vault) and the client (packages/sync) both build on this file.
//
// One rule for all of them: `POST /v1/<call>`, a CBOR body in, a CBOR body out. No id is ever in an address, so none can be in a log.
// Signed-in calls carry `Authorization: Bearer <token>`. The token names the vault, so the Worker finds the object without a list.
// A token alone only reads, and what it reads is locked. Every other signed-in call also carries `X-Proof`: the holder's signature, by its key
// in the vault's ring, over the call, the session and the bytes of the body (`prove` in @vidura/crypto). So a stolen token writes, deletes and spends nothing.
//
// The server answers in two ways:
//   200 with a body   the call was understood. A refusal the client can act on is a body too: { no: 'gap' }
//   any other status  429 and 503 mean "resting": try later (Retry-After in seconds, if known). 401: sign in again.
//                     410: this version of the protocol is no longer spoken, the app must be updated. Others: try later.
import { CLOSED_PHONE } from './closed-phone.ts';
export { CLOSED_PHONE };
import { DAY_LINK } from './day-link.ts';
import { TO_THE_MINUTE } from './to-the-minute.ts';
import type { Bytes, Signed } from '@vidura/crypto/server';

/** How big things may be. The client keeps to these, and the server refuses more. */
export const LIMITS = {
  box: 1_100_000,                 // one locked box, part of a snapshot or part of a file, in bytes
  push: 100,                      // boxes in one push
  body: 4_000_000,                // one request
  pull: 1_000_000,                // bytes in one answer to a pull; one box more than this is still sent
  parts: 200,                     // parts in one snapshot
  file: 25_000_000, fileParts: 25,
  note: 8_192,                    // one note in a linking mailbox
  // One change to a ring. rules.ts gives every field a size, so the largest is known: a removal that leaves 31 of 32 holders has 50,375 bytes, and the
  // largest of any kind 53,849. This is a twentieth more than that. packages/crypto/test/sizes.test.ts makes both and holds them to it.
  ringChange: 56_500,
  rings: 8_000_000,               // all changes to both rings: some 2,000 newcomers. Each device fetches them in one answer
  vault: 100_000_000,             // bytes in one vault, the changes to its rings among them
  lone: 5_000_000,                // the same, while a single device is the only holder: nobody could open it without that device
  boxesADay: 2_000, newHoldersADay: 7, /** of those, kept for whoever is in properly: a key that nobody has confirmed cannot use up the day */ keptForHer: 2, linksADay: 20,
  /** A link into a group that waits for a day counts as so many of those: ten in a day for one group. What may lie in its notes is small too (`dayNoteFits` in server.ts), so a group can leave some 100 KB in a day and no more. */
  dayLink: 2,
  writesADay: 3_000,              // everything else that writes a row: parts of a file or a snapshot, reminders, changes to a ring
  /** What several people share is a vault of its own (docs/decisions/212). A person makes eight, and each month one more may be made. It is small, and more devices come into it in a day. */
  shelves: 8, shelf: 10_000_000, shelfHoldersADay: 24,
  /** A vault that began without an invite holds less and makes fewer groups for as long as it is new (TIMES.fresh), so that making many of them gains nobody much room. */
  fresh: 20_000_000, freshShelves: 2,
  reminders: 200, reminder: 4_096, // waiting for one device, and the bytes in one
  list: 262_144,                  // all that a closed phone is to ring, in one locked piece
} as const;
/** Requests in a minute. `address`: before signing in, from one address (on IPv6, one network). `link`: the same, for looking into a mailbox, which two devices
 *  in one home do every other second. `session`: for one signed-in session, so that nobody else's requests use up its minute. */
export const PER_MINUTE = { address: 60, link: 120, session: 600 } as const;
/** `near`: so long after another device was in use nobody who came in as a guest gets a key by waiting. `again`: a device signs in anew after this, so the server knows by what it keeps
 *  anyway who has come by, give or take these days. */
export const TIMES = { near: 30 * 86_400_000, again: 5 * 86_400_000, challenge: 2 * 60_000, session: 90 * 86_400_000, mailbox: 10 * 60_000, /** A link into a group, from the moment it is made, with every step that follows. */ dayLink: 86_400_000, spentCode: 86_400_000,
  /** So long a vault that began without an invite counts as new, and so long one is kept that nobody ever wrote in. */
  fresh: 7 * 86_400_000, unused: 30 * 86_400_000,
  /** A file whose parts stopped coming goes away after this long, counted in whole days. */
  halfFile: 2 * 86_400_000,
  /** A reminder's hour is a multiple of this many seconds, so the server learns roughly when and not exactly. */
  reminderStep: TO_THE_MINUTE ? 60 : 300 } as const;

/** Why the server said no. Each is something the client knows how to deal with. */
export type Why =
  | 'near'        // ringAdd: a guest waits for a key on paper, and another device has been in use lately. It is vouched for there, and not by waiting
  | 'code'        // begin: the invite code is unknown or already used by someone else. Without a code: nobody new comes in without an invite now
  | 'tomorrow'    // begin without a code: enough new people came today, in all or from this address
  | 'unknown'     // there is no such vault, note or mailbox. session: this holder is not in the ring
  | 'proof'       // session: the signature or the challenge is not good. Any call that is not in READS: it is not signed by this session's holder
  | 'lone'        // linkOpen, ringAdd of a device: not before a passkey, or a paper key that has been written down, can open the vault too
  | 'old-key'     // the vault's key has changed: fetch the ring, lock again, resend. foldStart: read on first, boxes under the old key are left
  | 'gap'         // push: a box before these never arrived
  | 'copy'        // push: another device is using this device's number
  | 'clock'       // ringAdd: the change says another hour than ours. `now` is ours: make it again
  | 'behind'      // ringAdd: someone changed the ring first. fold: a newer snapshot exists
  | 'gone'        // part, foldPart: this snapshot has been replaced. session: the vault was forgotten
  | 'wait'        // linkGet: nothing there yet
  | 'taken'       // linkPut: someone else already left that note
  | 'bad'         // it breaks a rule, or a part of a fold is missing. Sending it again will not help
  | 'full';       // over a limit
export interface No { no: Why; lastN?: number; epoch?: number; now?: number }

export type Ringed = 'vault' | 'sealed';
/** One stored box. `dev` is the number of the ring change that let the device in (Ring.joined). It is set from the session, never from the message. */
export interface Row { seq: number; dev: number; n: number; box: Bytes }

export interface Calls {
  // ---- before signing in ----
  /** Make a vault. `ring` and `sealed` are the two rings, everything from the first change on, under the rules of ringAdd. Sending the same again gives the same vault, so a lost answer costs nothing.
   *  `code`: empty for whoever comes without an invite (docs/decisions/244). The server says by a setting of its own whether that opens anything. */
  begin: { in: { code: string; ring: Signed[]; sealed: Signed[] }; out: { vault: Bytes } };
  /** One use, two minutes. */
  challenge: { in: { vault: Bytes }; out: { challenge: Bytes } };
  /** `key` is the holder's signing key as the ring lists it: a passkey and a paper key know nothing else about themselves.
   *  `sig` is signIn(...) from @vidura/crypto. 'unknown' when this holder is not in the ring, or no longer; 'gone' when the vault was forgotten. */
  session: { in: { vault: Bytes; key: Bytes; challenge: Bytes; sig: Bytes }; out: { token: string; until: number; now: number } };
  /** Which vault does this paper key open? The answer is locked with the paper key. */
  find: { in: { name: Bytes }; out: { note: Bytes } };
  /** Leave or fetch one note while linking. A slot is written once. The mailbox itself is opened by a signed-in device (linkOpen). */
  linkPut: { in: { name: Bytes; slot: string; body: Bytes }; out: Ok };
  linkGet: { in: { name: Bytes; slot: string }; out: { body: Bytes } };
  /** The server's public Web Push key, for `applicationServerKey`. */
  pushKey: { in: Ok; out: { key: Bytes } };

  // ---- signed in ----
  /** Boxes in order. Ones the server already has are skipped, so the same push can be sent again and again. All or nothing. */
  push: { in: { items: { n: number; box: Bytes }[] }; out: { head: number; now: number; ring: number } };
  /** What came after `after`. If a snapshot covers more than that, `snap` is set and `rows` is empty: fetch the parts, then pull again after `upto`. */
  pull: { in: { after: number; max: number }; out: { head: number; now: number; ring: number; rows: Row[]; snap?: Snap } };
  part: { in: { snap: number; i: number }; out: { box: Bytes } };
  /** Folding. Nothing changes for anyone until foldEnd, which swaps in one step or not at all. */
  foldStart: { in: { upto: number; parts: number }; out: { snap: number } };
  foldPart: { in: { snap: number; i: number; box: Bytes }; out: Ok };
  foldEnd: { in: { snap: number }; out: Ok };
  /** `ring` in the answers to push and pull is the number of the vault ring's newest change. When it is ahead of the device's own, ask here. */
  ring: { in: { which: Ringed; after: number }; out: { changes: Signed[] } };
  /**
   * Changes to one ring or to both, in one step or not at all. The rules, beside those of a ring (rules.ts in @vidura/crypto):
   * changes to the vault's ring are signed by the holder who is signed in; the sealed ring is the one the vault's ring names, so a new one comes with
   * the change that names it, and takes the place of the last; and only holders of the vault may be let into it. Each change says when it was made, by our clock.
   */
  ringAdd: { in: { vault: Signed[]; sealed: Signed[] }; out: Ok };
  /** `day`: it waits for a day and not for ten minutes. Only a vault that several people share may ask for that, so a person's own next device never gets one. */
  linkOpen: { in: { name: Bytes } | { name: Bytes; day: true }; out: Ok };
  /** Ends a mailbox that waits for a day, with all that lies in it: taken back, answered with no, or somebody is in. One that lives ten minutes is left alone. There is none: that is as good. */
  linkDrop: { in: { name: Bytes }; out: Ok };
  /** Where `find` looks. `id` is the holder the paper key is, or is about to be: leave the note first, and let the key in after, so that a key in the ring can
   *  always be used. The note goes when the holder leaves the ring, and one whose holder never came goes with the next that the same holder leaves. 'taken': it is
   *  for a key that came with another one, or that somebody else is bringing. */
  paperPut: { in: { id: string; name: Bytes; note: Bytes }; out: Ok };
  filePut: { in: { file: Bytes; i: number; parts: number; box: Bytes }; out: Ok };
  fileGet: { in: { file: Bytes; i: number }; out: { box: Bytes; parts: number } };
  fileDrop: { in: { files: Bytes[] }; out: Ok };
  /** Today's tickets for the relay, some at a time. 'full' when the day's are gone. `day` counts from 1970 in UTC: a ticket is good for that day only. */
  tickets: { in: { kind: TicketKind }; out: { day: number; tickets: string[] } };
  /** Where this browser's push service listens, or null to stop and drop what is waiting. */
  endpoint: { in: { url: string | null }; out: Ok };
  /** What is to ring in a browser: this one, or another of the same vault, `dev` as in Ring.joined. Any device may leave an hour there and take one away, so that what was moved or marked on one does not ring on another.
   *  `id` is a number of the devices' own, and setting it again replaces it. `at` is in seconds. `body` is a whole RFC 8291 message, already locked to that browser's push key. The answer names all that waits there
   *  now, so whoever only wants to know sends nothing. 'unknown' when that browser has no endpoint. */
  remind: { in: { dev?: number; set: { id: number; at: number; body: Bytes }[]; drop: number[] }; out: { waits: number[] } };
  /** Drop every reminder waiting for another device. A phone that joins says this for each browser, so that a tablet never rings twice.
   *  A browser puts back what is still its to ring when it is next opened and has caught up. `dev` as in Ring.joined. */
  silence: { in: { dev: number }; out: Ok };
  /** All that is to ring on a phone whose app is closed, for the phone with this number: one piece, locked to that phone, in place of the last one. Any other device leaves it once it has read what the rest wrote (docs/decisions/248).
   *  `mark` is a number of the devices' own, made from what the piece says. `soon`: the phone is woken for it, and otherwise it is told when it wakes by itself. Without a piece it is only asked. The answer says what lies there, and what the phone last gave as a
   *  sign that it had opened one (`got`, empty when it never did). 'unknown' when no such device is in. */
  leave: { in: { dev: number } | { dev: number; mark: Bytes; body: Bytes; soon: boolean }; out: { mark: Bytes; got: Bytes } };
  /** The phone's own half: is there a newer piece than the one with this number? `got`: the sign from inside the last one it opened. It changes nothing but that sign, and one that is made up is seen for what it is by every device, so a token is enough. */
  left: { in: { after: number; got: Bytes }; out: { n: number; body?: Bytes } };
  /** What the owner of the service has opened for this vault, such as help with choices. `decided`: false for a vault that is older than this call and has had no code since. That is no "no". `code`: one that was given for it, used up here by a vault that exists already; empty: only asked.
   *  'code': it opens nothing, or somebody else has used it. An invite that opens nothing is not used up by this. */
  opens: { in: { code: string }; out: { opens: string[]; decided: boolean } };
  /** An invite for a vault that several people share, good for a day. 'full': this person has made as many as there may be for now. 'bad': asked by such a vault itself. It gets no tickets either: `tickets` answers 'full'. */
  shelf: { in: Ok; out: { code: string } };
  /** Forget everything. The vault, its files and its notes are deleted at once, and its invite cannot be used again. */
  erase: { in: { sure: true }; out: Ok };
}
export type TicketKind = 'read' | 'words' | 'paper';
export type Ok = Record<string, never>;
export interface Snap { id: number; upto: number; parts: number }
export type Call = keyof Calls;
export type In<K extends Call> = Calls[K]['in'];
export type Out<K extends Call> = Calls[K]['out'];

/** Calls only a holder of kind `device` may make: they write under its number, or cost something. A passkey or a paper key reads,
 *  changes the ring and erases. */
export const BY_DEVICE = new Set<Call>(['push', 'foldStart', 'foldPart', 'foldEnd', 'linkOpen', 'linkDrop', 'filePut', 'fileDrop', 'tickets', 'endpoint', 'remind', 'silence', 'leave', 'left', 'opens', 'shelf']);
/** The word beside an invite, and then beside the vault that it made, which says that several people share it. The owner cannot give it: OPENS does not have it. */
export const SHELF = 'shelf';
/** Every word there is for `opens`. The app knows no other, and the server makes none. */
export const OPENS = ['choices'] as const;
/** Said to everybody beside them, and no switch: nobody can give it or take it away, and this version does not read it. An app from before 1 January 2027 takes in no medicine without it, and ends the ones it has. It goes when no such app is in touch any more (docs/decisions/265). */
export const FOR_OLDER = ['medicines'] as const;
/** What a token alone may do: read what is locked. */
export const READS = new Set<Call>(['pull', 'part', 'ring', 'fileGet', ...(CLOSED_PHONE ? ['left' as const] : [])]);
/** Calls that work without a session. Everything else needs one. */
export const OPEN = new Set<Call>(['begin', 'challenge', 'session', 'find', 'linkPut', 'linkGet', 'pushKey']);

/** Pushed to an open screen when another device wrote something, or changed who can open the records. It carries only the number of the newest box, and of the ring's newest change. The first word on a line carries both.
 *  Open it with `new WebSocket('wss://<host>/v1/live', [LIVE, b64(vault)])`, then send the token as the first message: a token
 *  never goes into an address. Without a good one in 5 seconds the socket is closed with 4001. The text 'p' is answered with 'p'. */
export const LIVE = 'vidura.1';
export interface Live { head: number; ring?: number }

// ---- reading a message from outside ----
// A body must have exactly these parts. Anything more is refused, so a field that should never leave a device (a PRF value,
// a whole passkey reply) cannot ride along unnoticed.

type Check = (v: unknown) => boolean;
const num: Check = (v) => Number.isSafeInteger(v) && (v as number) >= 0 && (v as number) <= 0xffffffff;
const bytes = (min: number, max = min): Check => (v) => v instanceof Uint8Array && v.length >= min && v.length <= max;
const str = (max: number): Check => (v) => typeof v === 'string' && v.length > 0 && v.length <= max;
const one = (...of: unknown[]): Check => (v) => of.includes(v);
const list = (of: Check, max: number, min = 0): Check => (v) => Array.isArray(v) && v.length >= min && v.length <= max && v.every(of);
const obj = (parts: Record<string, Check>): Check => (v) => {
  if (!v || typeof v !== 'object' || Array.isArray(v) || v instanceof Uint8Array) return false;
  const o = v as Record<string, unknown>, keys = Object.keys(parts);
  return Object.keys(o).length === keys.length && keys.every((k) => Object.hasOwn(o, k) && parts[k](o[k]));
};
const id16 = bytes(16), vault = bytes(32), box = bytes(46, LIMITS.box), change = obj({ body: bytes(1, LIMITS.ringChange), sig: bytes(64) });
const note = bytes(1, LIMITS.note), changes = list(change, 8), ringed = one('vault', 'sealed'), slot = one('old1', 'new1', 'old2', 'new2', 'old3');

const SHAPES: Record<Call, Check> = {
  begin: obj({ code: (v) => v === '' || str(40)(v), ring: list(change, 8, 1), sealed: changes }),
  challenge: obj({ vault }), session: obj({ vault, key: bytes(32), challenge: bytes(32), sig: bytes(64) }),
  find: obj({ name: id16 }), linkPut: obj({ name: id16, slot, body: note }), linkGet: obj({ name: id16, slot }),
  push: obj({ items: list(obj({ n: num, box }), LIMITS.push, 1) }), pull: obj({ after: num, max: num }), part: obj({ snap: num, i: num }),
  foldStart: obj({ upto: num, parts: num }), foldPart: obj({ snap: num, i: num, box }), foldEnd: obj({ snap: num }),
  ring: obj({ which: ringed, after: (v) => v === -1 || num(v) }), ringAdd: obj({ vault: changes, sealed: changes }),
  linkOpen: ((ten, day) => (v) => ten(v) || (DAY_LINK && day(v)))(obj({ name: id16 }), obj({ name: id16, day: one(true) })), linkDrop: obj({ name: id16 }), paperPut: obj({ id: str(40), name: id16, note }),
  filePut: obj({ file: id16, i: num, parts: num, box }), fileGet: obj({ file: id16, i: num }), fileDrop: obj({ files: list(id16, 1000, 1) }),
  opens: obj({ code: (v) => typeof v === 'string' && v.length <= 40 }), erase: obj({ sure: one(true) }), silence: obj({ dev: num }), pushKey: obj({}), shelf: obj({}), tickets: obj({ kind: one('read', 'words', 'paper') }),
  leave: ((ask, put) => (v) => ask(v) || put(v))(obj({ dev: num }), obj({ dev: num, mark: bytes(8), body: bytes(1, LIMITS.list), soon: (v) => typeof v === 'boolean' })), left: obj({ after: num, got: (v) => bytes(0)(v) || bytes(16)(v) }),
  endpoint: obj({ url: (v) => v === null || str(1024)(v) }),
  remind: ((what) => { const own = obj(what), other = obj({ ...what, dev: num }); return (v) => own(v) || other(v); })({ set: list(obj({ id: num, at: num, body: bytes(1, LIMITS.reminder) }), LIMITS.reminders), drop: list(num, LIMITS.reminders) }),
};
/** Behind the switch: without it nobody knows them. */
const HELD: ReadonlySet<string> = new Set([...(CLOSED_PHONE ? [] : ['leave', 'left']), ...(DAY_LINK ? [] : ['linkDrop'])]);
export const isCall = (name: string): name is Call => Object.hasOwn(SHAPES, name) && !HELD.has(name);
export const CALLS = (Object.keys(SHAPES) as Call[]).filter(isCall);
/** The server's first step on any body. False means answer { no: 'bad' } and look no further. */
export const fits = <K extends Call>(call: K, body: unknown): body is In<K> => SHAPES[call](body);

// ---- the way there ----

/** The network is not there, or the request did not come back. */
export { Offline } from '@vidura/crypto/server';
/** The server asked for a rest: a daily limit, or too many at once. */
export class Resting extends Error { readonly after?: number; constructor(afterMs?: number) { super('resting'); this.after = afterMs; } }
/** The session has ended. Sign in again. */
export class SignedOut extends Error {}
/** The server no longer speaks this version. The app must be updated, and nothing is lost meanwhile. */
export class Outdated extends Error {}

/** Who is asking. The token alone is enough to read; `prove` signs the bytes of one request, for everything else. */
export interface Pass { token: string; prove(call: Call, body: Bytes): string }

export interface Transport {
  /** Throws Offline, Resting, SignedOut or Outdated. A refusal comes back as a value, because the caller must deal with it. */
  call<K extends Call>(call: K, body: In<K>, as?: Pass | string): Promise<Out<K> | No>;
  /** Hear about new boxes while the screen is open. Optional: everything is correct without it. `ended`: the line is dead, and was not closed from here. */
  listen?(token: string, heard: (live: Live) => void, ended: () => void): () => void;
}
export const isNo = (r: object): r is No => 'no' in r;
/** What goes beside the body. A bare token is what a thief has: it reads. */
export const papersFor = (call: Call, body: Bytes, as?: Pass | string): { token?: string; proof?: string } =>
  as === undefined ? {} : typeof as === 'string' ? { token: as } : { token: as.token, ...(READS.has(call) ? {} : { proof: as.prove(call, body) }) };
