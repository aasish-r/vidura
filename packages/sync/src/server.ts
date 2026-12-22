// The decisions the server makes, as functions without storage. The Worker calls these, and so does the vault in memory that the
// tests use, so what is tested is what runs. test/suite.ts asks both the same questions.
import { type Member, type Ring, RingError, type Signed, TooNew, counted, epochOf, equal, hasSpare, lapsed, nextRing, ownerId, quarter } from '@vidura/crypto/server';
import { LIMITS, type No, type TicketKind } from './protocol.ts';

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
/** `came`: who was let into the vault. `went`: who is out of it, and signed out in the same step. `anew`: the sealed ring starts over, so the old chain goes. */
export interface Taken { vault: Ring; sealed: Ring | null; came: Member[]; went: string[]; anew: boolean }
/** What a change says of itself, read before anything is checked. */
const says = (c: Signed): { n?: unknown; at?: unknown; kind?: unknown } => { try { return JSON.parse(new TextDecoder().decode(c.body)) as object ?? {}; } catch { return {}; } };
/** Changes to the vault's ring carry their hour, and days are counted from it. So it has to be ours, give or take a quarter.
 *  Naming the sealed ring tells nobody anything, and may have been done before there was a server to ask. */
const onTime = (c: Signed, now: number): boolean => Math.abs(Number(says(c).at) - quarter(now)) <= 1;

/** May these changes be stored? All of them or none. `by` is the holder whose session it is; a vault that is being made has none, and what happened before it had a server has the device's own hours. */
export async function takeRings(kept: Rings, changes: Changes, now: number, by?: string): Promise<Taken | No> {
  let { vault, sealed } = kept, anew = false; const came: Member[] = [];
  if (!changes.vault.length && !changes.sealed.length) return { no: 'bad' };
  if (by === undefined && changes.vault.some((c) => says(c).kind === 'ask')) return { no: 'bad' };      // nobody waited in front of us
  try {
    for (const c of changes.vault) {
      if (vault && says(c).n !== vault.n + 1) return { no: 'behind' };
      if (by !== undefined && says(c).kind !== 'sealed' && !onTime(c, now)) return { no: 'clock', now };
      const s = await nextRing(vault, c);
      if (by !== undefined && s.by !== by) return { no: 'bad' };                       // a session speaks for one holder
      // Until something else opens the vault too, one lost device loses everything. So it stays alone. Whoever comes in with a key on paper has that something in hand.
      if (vault && s.in.some((m) => m.kind === 'device') && !hasSpare(vault) && vault.members.get(s.by)?.kind === 'device') return { no: 'lone' };
      vault = s.ring; came.push(...s.in);
    }
    if (!vault) return { no: 'bad' };
    for (const c of changes.sealed) {
      const { n } = says(c);
      if (n === 0) { if (anew || sealed?.ring === vault.sealed) return { no: 'behind' }; sealed = null; anew = true; } else if (!sealed || n !== sealed.n + 1) return { no: 'behind' };
      const s = await nextRing(sealed, c, 'sealed');
      if (s.ring.sealed || s.in.some((m) => !vault!.members.has(ownerId(m.id)))) return { no: 'bad' };
      sealed = s.ring;
    }
  } catch (e) { if (e instanceof RingError || e instanceof TooNew) return { no: 'bad' }; throw e; }
  // A stranger's ring in this place would keep the person's own out for ever, so the vault's ring says which one it is.
  if ((sealed?.ring ?? null) !== vault.sealed) return { no: 'bad' };
  const { members } = vault;
  return { vault, sealed, came, went: [...kept.vault?.members.keys() ?? []].filter((id) => !members.has(id)), anew };
}
/** The very same changes were stored last, so their answer was lost. `last`: the signature of each ring's newest change. */
export const isRepeat = (last: { vault?: Uint8Array; sealed?: Uint8Array }, c: Changes): boolean =>
  c.vault.length + c.sealed.length > 0 && (['vault', 'sealed'] as const).every((w) => { const mine = c[w].at(-1), have = last[w]; return !mine || (!!have && equal(mine.sig, have)); });

/** A key on paper that nobody confirmed in time signs in no more, and what it signed in before ends. */
export const over = (ring: Ring, id: string, now: number): boolean => lapsed(ring, id, quarter(now));

// ---- what a vault may hold, and what a day gives ----

/** While one device alone opens it, a vault stays small: nobody could open it without that device. */
export const roomFor = (ring: Ring): number => (counted(ring).length <= 1 ? LIMITS.lone : LIMITS.vault);
export type Spent = TicketKind | 'holders' | 'links' | 'writes';
export type Allowance = Record<Spent | 'day', number>;
const MOST = { holders: LIMITS.newHoldersADay, links: LIMITS.linksADay, writes: LIMITS.writesADay } as const, BATCH = { read: 50, words: 5, paper: 20 } as const;
/** Up to `n` of today's allowance, and what is written down after. All or nothing, except tickets, which come in batches. null: the day's are gone. */
export function spendOf(kept: Allowance | undefined, day: number, what: Spent, n: number, tickets?: number): { got: number; next: Allowance } | null {
  const a = kept?.day === day ? kept : { day, read: 0, words: 0, paper: 0, holders: 0, links: 0, writes: 0 }, left = (tickets ?? MOST[what as keyof typeof MOST]) - a[what];
  const got = tickets === undefined ? n : Math.min(BATCH[what as TicketKind], left);
  return got <= 0 || got > left ? null : { got, next: { ...a, [what]: a[what] + got } };
}

// The address of a push service comes from a client. Without this list the server would send requests wherever it was told.
const SERVICES = [/^fcm\.googleapis\.com$/, /^updates\.push\.services\.mozilla\.com$/, /^(?:[a-z0-9-]+\.)?push\.apple\.com$/, /^[a-z0-9-]+\.notify\.windows\.com$/];
export function goodEndpoint(url: string): boolean {
  const u = URL.parse(url);
  return !!u && u.protocol === 'https:' && u.port === '' && !u.username && !u.password && SERVICES.some((s) => s.test(u.hostname));
}
