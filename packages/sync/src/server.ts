// The decisions the server makes, as functions without storage. The Worker calls these, and so does the vault in memory that the
// tests use, so what is tested is what runs. test/suite.ts asks both the same questions.
import { type Member, type Ring, RingError, type Signed, TooNew, counted, epochOf, equal, hasSpare, lapsed, mayInSealed, nextRing, ownerId, quarter } from '@vidura/crypto/server';
import { LIMITS, SHELF, TIMES, type No, type TicketKind } from './protocol.ts';

/** What the server remembers of one device: its last number, and the first 16 bytes of the SHA-256 of that box. */
export interface Seat { lastN: number; lastSum: Uint8Array | null }
export const boxSum = async (box: Uint8Array): Promise<Uint8Array> => new Uint8Array(await crypto.subtle.digest('SHA-256', new Uint8Array(box))).slice(0, 16);

/** Which of these boxes to store: all from index `from` on. None if `from` is the length: it was all here already. */
export function takePush(seat: Seat | undefined, epoch: number, items: { n: number; box: Uint8Array; sum: Uint8Array }[]): No | { from: number } {
  const last = seat?.lastN ?? 0;
  if (items.some((x, i) => x.n < 1 || (i > 0 && x.n !== items[i - 1].n + 1))) return { no: 'bad' };
  // An honest device sends everything that was not acknowledged, so its list reaches at least the last box we have.
  // If it does not, or that box has other bytes, two devices are writing under one number.
  if (items[items.length - 1].n < last) return { no: 'copy', lastN: last };
  const mine = items.find((x) => x.n === last);
  if (mine && seat?.lastSum && !equal(mine.sum, seat.lastSum)) return { no: 'copy', lastN: last };
  const from = items.findIndex((x) => x.n > last);
  if (from < 0) return { from: items.length };
  if (items[from].n !== last + 1) return { no: 'gap', lastN: last };
  for (const x of items.slice(from)) {
    let e = 0;
    try { e = epochOf(x.box); } catch { return { no: 'bad' }; }
    if (e !== epoch) return { no: e < epoch ? 'old-key' : 'bad', lastN: last, epoch };
  }
  return { from };
}

/** May this device start a snapshot? It must cover more than the last one, and nothing that is not here. `next` is the box that would come
 *  right after it, `epoch` the key's number now. That box may not be under an older key: whoever reads the snapshot first, and then a box
 *  under the key before it, must take that for a box slipped in by someone who was taken out. The device reads on, and folds again. */
export const takeFold = (head: number, covered: number, upto: number, parts: number, epoch: number, next?: Uint8Array): No | null =>
  upto > head || parts < 1 || parts > LIMITS.parts ? { no: 'bad' } : upto <= covered ? { no: 'behind' } : next && epochOf(next) < epoch ? { no: 'old-key', epoch } : null;

// ---- the rings ----

export interface Rings { vault: Ring | null; sealed: Ring | null }
export interface Changes { vault: Signed[]; sealed: Signed[] }
/** `came`: who was let into the vault. `went`: who is out of it, and signed out in the same step. `anew`: the sealed ring starts over, so the old chain goes.
 *  `counted`: the changes that need room and a part of the day's allowance, and their bytes. */
export interface Taken { vault: Ring; sealed: Ring | null; came: Member[]; went: string[]; anew: boolean; counted: { changes: number; bytes: number }; /** A key that nobody has confirmed let somebody in. */ strange: boolean }
/** What one change takes up. */
export const sizeOf = (c: Signed): number => c.body.length + c.sig.length;
/**
 * Taking a holder out, saying that a paper key is written down, or stopping one that was asked for, never waits for room or for tomorrow. It is judged change by change, so nothing
 * else rides along in the same request. Each can happen once for a holder or for one time of asking, and that was counted: so what goes uncounted has an end.
 */
const always = (before: Ring | null, s: { ring: Ring; in: Member[]; out: string[] }): boolean =>
  !!before && !s.in.length && (s.out.length > 0 || s.ring.unsure.length < before.unsure.length || (!!before.asked && !s.ring.asked));
/** What a change says of itself, read before anything is checked. */
const says = (c: Signed): { n?: unknown; at?: unknown; kind?: unknown; by?: unknown; waited?: unknown } => { try { return JSON.parse(new TextDecoder().decode(c.body)) as object ?? {}; } catch { return {}; } };
/** Changes to the vault's ring carry their hour, and days are counted from it. So it has to be ours, give or take a quarter.
 *  Naming the sealed ring tells nobody anything, and may have been done before there was a server to ask. */
const onTime = (c: Signed, now: number): boolean => Math.abs(Number(says(c).at) - quarter(now)) <= 1;

/** Which holders have been here lately, by what is kept anyway: when each signed in, and on which day it last sent something. */
export const usedLately = (now: number, signedIn: { member: string; since: number }[], sent: { dev: number; day: number }[], ring: Ring): Set<string> => {
  const at = now - TIMES.near - TIMES.again, byDev = new Map([...ring.joined].map(([id, n]) => [n, id]));
  return new Set([...signedIn.filter((s) => s.since > at).map((s) => s.member), ...sent.filter((d) => (d.day + 1) * 86_400_000 > at).map((d) => byDev.get(d.dev) ?? '')]);
};
/** `used`: who has been here lately. */
/** May these changes be stored? All of them or none. `by` is the holder whose session it is; a vault that is being made has none, and what happened before it had a server has the device's own hours. */
/** `opens`: what this vault is for. */
export async function takeRings(kept: Rings, changes: Changes, now: number, by?: string, used: ReadonlySet<string> = new Set(), opens: string[] = []): Promise<Taken | No> {
  let { vault, sealed } = kept, anew = false, strange = false; const came: Member[] = [], counted = { changes: 0, bytes: 0 };
  const count = (before: Ring | null, s: Parameters<typeof always>[1], c: Signed) => { if (!always(before, s)) { counted.changes++; counted.bytes += sizeOf(c); } };
  if (!changes.vault.length && !changes.sealed.length) return { no: 'bad' };
  if (by === undefined && changes.vault.some((c) => says(c).kind === 'ask')) return { no: 'bad' };      // nobody waited in front of us
  try {
    for (const c of changes.vault) {
      if (vault && says(c).n !== vault.n + 1) return { no: 'behind' };
      if (by !== undefined && says(c).kind !== 'sealed' && !onTime(c, now)) return { no: 'clock', now };
      const { kind, waited } = says(c), was = vault;
      if (was && by !== undefined && (kind === 'ask' || waited) && was.guests.has(by) && [...was.members.values()].some((m) => m.kind === 'device' && m.id !== by && used.has(m.id) && !was.guests.has(m.id))) return { no: 'near' };
      const s = await nextRing(vault, c);
      if (by !== undefined && s.by !== by) return { no: 'bad' };                       // a session speaks for one holder
      // Until something else opens the vault too, one lost device loses everything. So it stays alone. Whoever comes in with a key on paper has that something in hand.
      if (vault && s.in.some((m) => m.kind === 'device') && !hasSpare(vault) && vault.members.get(s.by)?.kind === 'device') return { no: 'lone' };
      // `id+...` is a holder's second place in the sealed ring, and never a holder of the vault.
      if (s.in.some((m) => ownerId(m.id) !== m.id)) return { no: 'bad' };
      if (!s.in.every((m) => mayHold(opens, m)) || (was && !mayChange(opens, was.members.get(s.by)!, kind, s.in))) return { no: 'bad' };
      if (s.in.length && vault?.unsure.includes(s.by)) strange = true;
      count(vault, s, c); vault = s.ring; came.push(...s.in);
    }
    if (!vault) return { no: 'bad' };
    for (const c of changes.sealed) {
      const { n } = says(c);
      if (n === 0) { if (anew || sealed?.ring === vault.sealed) return { no: 'behind' }; sealed = null; anew = true; } else if (!sealed || n !== sealed.n + 1) return { no: 'behind' };
      if (!mayInSealed(vault, says(c))) return { no: 'bad' };
      const s = await nextRing(sealed, c, 'sealed');
      if (s.ring.sealed || s.in.some((m) => !vault!.members.has(ownerId(m.id)))) return { no: 'bad' };
      count(sealed, s, c); sealed = s.ring;
    }
  } catch (e) { if (e instanceof RingError || e instanceof TooNew) return { no: 'bad' }; throw e; }
  // A stranger's ring in this place would keep the person's own out for ever, so the vault's ring says which one it is.
  if ((sealed?.ring ?? null) !== vault.sealed) return { no: 'bad' };
  const { members } = vault;
  return { vault, sealed, came, went: [...kept.vault?.members.keys() ?? []].filter((id) => !members.has(id)), anew, counted, strange };
}
/** What several people share is held by devices, and by the one key on paper that lets in each person's next one. Nothing else comes in there, and nothing else signs in. */
export const mayHold = (opens: string[], m: Member): boolean => !opens.includes(SHELF) || m.kind === 'device' || m.kind === 'paper';
/** The key on paper of such a vault lets in a device, and that is all. A device goes by being taken out, so that the key changes in the same step. */
const mayChange = (opens: string[], by: Member, kind: unknown, came: Member[]): boolean => !opens.includes(SHELF) || (by.kind === 'device' ? ['add', 'remove', 'sure', 'sealed', 'ask', 'stop'].includes(kind as string) : kind === 'add' && came.every((m) => m.kind === 'device'));
/** Which calls each holder may make there: whoever is no device yet reads the ring, and comes in. */
export const mayAsk = (opens: string[], m: Member, call: string): boolean => !opens.includes(SHELF) || m.kind === 'device' || call === 'ring' || call === 'ringAdd';
/** The very same changes were stored last, so their answer was lost. `last`: the signature of each ring's newest change. */
export const isRepeat = (last: { vault?: Uint8Array; sealed?: Uint8Array }, c: Changes): boolean =>
  c.vault.length + c.sealed.length > 0 && (['vault', 'sealed'] as const).every((w) => { const mine = c[w].at(-1), have = last[w]; return !mine || (!!have && equal(mine.sig, have)); });

/** A key on paper that nobody confirmed in time signs in no more, and what it signed in before ends. */
export const over = (ring: Ring, id: string, now: number): boolean => lapsed(ring, id, quarter(now));

// ---- the notes that lead a key on paper to its vault ----

/** `id`: the key it is for, in the ring or on its way there. `who`: the holder that left it. */
export interface Note { id: string; name: Uint8Array; who: string | null }
/** May this note be left? A key that is in the ring keeps the one it came with, and one that is on its way is its maker's. The same one again is a lost answer. */
export function mayLeave(ring: Ring, kept: Note[], n: Note): boolean {
  if (ring.members.has(n.id) && !kept.some((p) => p.id === n.id && equal(p.name, n.name))) return false;
  return !kept.some((p) => { const id = p.id === n.id, name = equal(p.name, n.name); return (id || name) && (ring.members.has(p.id) ? !(id && name) : p.who !== n.who); });
}
/** Is this a note whose key never came? Whoever left it takes it along with the next, and so does anyone once that holder is out. */
export const isLeft = (ring: Ring, p: Note, by: string): boolean => !ring.members.has(p.id) && (p.who === by || !ring.members.has(p.who ?? ''));

/** What may lie in each note of a mailbox that waits for a day. The longest that a device of ours leaves is `new2`, the newcomer's own line with its public keys: some 4 KB. */
const DAY_NOTE: Record<string, number> = { old1: 512, new1: 320, old2: 128, new2: 6_144, old3: 128 };
export const dayNoteFits = (slot: string, size: number): boolean => size <= (DAY_NOTE[slot] ?? 0);

// ---- what a vault may hold, and what a day gives ----

/** While one device alone opens it, a vault stays small: nobody could open it without that device. */
export const roomFor = (ring: Ring, opens: string[] = [], fresh = false): number => (counted(ring).length <= 1 ? LIMITS.lone : opens.includes(SHELF) ? LIMITS.shelf : fresh ? LIMITS.fresh : LIMITS.vault);
/** Is this vault still new? `born`: when it began without an invite, to the hour. Undefined for all others, which never count as new. */
export const isFresh = (born: number | undefined, now: number): boolean => born !== undefined && now - born < TIMES.fresh;
/** The hour in which a vault began. The changes to its ring say that more exactly already. */
export const hourOf = (now: number): number => Math.floor(now / 3_600_000) * 3_600_000;
/** How many shared vaults this one has made lately, one more now. Each month that went by takes one off. null: as many as there may be, or it is such a vault itself, or eight would make eight more each. */
export interface Made { n: number; month: number }
export function makesShelf(kept: Made | undefined, opens: string[], now: number, fresh = false): Made | null { const d = new Date(now), month = d.getUTCFullYear() * 12 + d.getUTCMonth(), n = kept ? Math.max(0, kept.n - Math.max(0, month - kept.month)) : 0; return opens.includes(SHELF) || n >= (fresh ? LIMITS.freshShelves : LIMITS.shelves) ? null : { n: n + 1, month }; }
export { mayErase } from '@vidura/crypto/server';
/** May a vault of `all` bytes, `rings` of them changes to its two rings, take `more` of those? They are never folded, and a device fetches them in one answer,
 *  so they have a limit of their own beside that of the vault. Not `lone`: what ends that is a change to the ring. */
export const ringsFit = (all: number, rings: number, more: number): boolean => all + more <= LIMITS.vault && rings + more <= LIMITS.rings;
export type Spent = TicketKind | 'holders' | 'links' | 'writes';
export type Allowance = Record<Spent | 'day', number>;
const MOST = { holders: LIMITS.newHoldersADay, links: LIMITS.linksADay, writes: LIMITS.writesADay } as const, /** How many tickets go out at a time. A page holds them in memory alone, so what it did not use is lost when it is closed: a few, or an app that is opened often uses up a day without a word (the first release, 31 December 2026). */
  BATCH = { read: 10, words: 5, paper: 10 } as const;
/** Up to `n` of today's allowance, and what is written down after. All or nothing, except tickets, which come in batches. null: the day's are gone. */
export function spendOf(kept: Allowance | undefined, day: number, what: Spent, n: number, tickets?: number, opens: string[] = []): { got: number; next: Allowance } | null {
  const a = kept?.day === day ? kept : { day, read: 0, words: 0, paper: 0, holders: 0, links: 0, writes: 0 }, left = (tickets ?? (what === 'holders' && opens.includes(SHELF) ? LIMITS.shelfHoldersADay : MOST[what as keyof typeof MOST])) - a[what];
  const got = tickets === undefined ? n : Math.min(BATCH[what as TicketKind], left);
  return got <= 0 || got > left ? null : { got, next: { ...a, [what]: a[what] + got } };
}

// The address of a push service comes from a client. Without this list the server would send requests wherever it was told.
const SERVICES = [/^fcm\.googleapis\.com$/, /^updates\.push\.services\.mozilla\.com$/, /^(?:[a-z0-9-]+\.)?push\.apple\.com$/, /^[a-z0-9-]+\.notify\.windows\.com$/];
export function goodEndpoint(url: string): boolean {
  const u = URL.parse(url);
  return !!u && u.protocol === 'https:' && u.port === '' && !u.username && !u.password && SERVICES.some((s) => s.test(u.hostname));
}
