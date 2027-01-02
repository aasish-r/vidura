// Whose device is whose on a shelf (docs/decisions/238). It reads, and writes nothing: shelf.ts does that.
import type { Id, Store, Thing } from '@vidura/core';
import { hasLeft, isKeyed, isTheirs, QUARTER } from '@vidura/crypto';
import type { Account } from '@vidura/sync';

/**
 * The record in the person's own vault. `door`: the shelf's key on paper, which lets their next device in. `dev_…`: which holder of the shelf each of their devices is. `key`: this person's own key
 * there, and `who` is made of it. `self`: the name they gave. `is_…`: whose device each of the others is, and `nm_…` what they are called, from the first time it was known. `was_…`: what this person was called there before.
 * An older version keeps all this and shows none of it.
 */
export type Mine = Thing & { door: string; who: Id; key?: string; self?: string; over?: 'left' | 'out'; called?: string; /** A link that waits for a day, and the one answer to it (shelf-waits.ts). Empty: there is none. */ wait?: string; pin?: string; /** The answer that this person let in with a tap, written as `pin` is: it is good for that one and no other. */ yes?: string; /** Who came in by the last one (`Came` in shelf-waits.ts). */ came?: string; [dev: `dev_${string}`]: Id | undefined; [is: `is_${string}`]: Id | undefined; [nm: `nm_${string}`]: string | undefined; [was: `was_${string}`]: boolean | undefined; /** What this person calls one of the others: "sister". */ [as: `as_${string}`]: string | undefined; /** Who that is among the people on their own record. */ [on: `on_${string}`]: Id | undefined; /** Names that are nobody's here, or somebody's who is not in yet (`Unmet`), as JSON. */ unmet?: string };
/** Asked once who "Amma" is: nobody there, or not in yet. `of`: who was in then. With somebody new it is asked again. `turn`: the answer that made it so, and its Undo takes this back too. */
export interface Unmet { name: string; is: 'none' | 'yet'; of: Id[]; turn?: Id }
/** What stands on the shelf for one device: whose it is and what they are called, said with the person's key (`sig`) and with the device's (`ok`). */
export type Says = Thing & { as?: unknown; sig?: unknown; ok?: unknown };
/** `sure`: this is known. If not, `id` is the device's own, and `says` is only what it writes. */
export interface Whose { id: Id; name: string; sure: boolean; says?: string }

/** Open, and nobody has it or was asked for it. */
export const waitsThere = (t: { role: string; done: boolean; holder?: unknown; asked?: unknown }): boolean => t.role === 'task' && !t.done && !t.holder && !t.asked;
export const WHO = 'who:', DEV = 'dev:', YES = 'yes:', BYE = 'bye:';
/** Whoever came in before that may have come with a version that knew no keys of persons: the device nobody has spoken for yet, and the person whose first device has gone. A group that this version made has no such time. */
export const UNTIL = Date.parse('2027-01-15T00:00:00Z');
const MADE = /^who:[\w-]{43}$/, pub = (who: Id): string => who.slice(WHO.length);
/** Is this the name of a key? */
export const byKey = (who: unknown): who is Id => typeof who === 'string' && MADE.test(who);

export interface Around { s: Store; account: Account; mine: Mine | undefined; /** What was found to hold, by its text. */ held: Map<string, boolean>; line(s: unknown): string }
export type Known = ReturnType<typeof whoseOn>;
export function whoseOn({ s, account, mine, held, line }: Around) {
  const { ring, past, since, members, joined, went, mustRotate } = account.lock.ring, me = account.holders.find((h) => h.me)?.id, own = new Set<unknown>([me, ...Object.entries(mine ?? {}).filter(([k]) => k.startsWith('dev_')).map(([, v]) => v)]), done = new Map<Id, Whose>();
  const once = (k: string, look: () => boolean): boolean => { const had = held.get(k); if (had !== undefined) return had; if (held.size > 500) held.clear(); const is = look(); held.set(k, is); return is; };
  /** Whose device wrote this field last. */
  const wrote = (id: Id, f: string): Id | undefined => { const tag = s.wrote(id, f)?.slice(11); return tag === undefined ? undefined : tag === s.device ? me : account.holderOf(tag); };
  /** What a device writes about itself. What another one wrote there is not its word. */
  const claimed = (device: Id): Id | undefined => { const who = s.find(DEV + device)?.about; return typeof who === 'string' && wrote(DEV + device, 'about') === device ? who : undefined; };
  /** The person's word for a device. `both`: the device has said the same with its own key. */
  const word = (device: Id): { who: Id; as: string; both: boolean } | undefined => {
    const t = s.find(YES + device) as Says | undefined, who = t?.about; if (!t || !byKey(who) || typeof t.as !== 'string') return undefined; const { as, sig, ok } = t as { as: string; sig?: unknown; ok?: unknown };
    if (!once(`${device} ${who} ${as} ${String(sig)}`, () => isTheirs(pub(who), ring, device, pub(who), as, sig))) return undefined;
    return { who, as, both: ok !== undefined && once(`${device} ${who} ${as} ${String(ok)} ok`, () => account.said(device, pub(who), as, ok)) };
  };
  const spoken = (device: Id) => { const w = word(device); return w && (w.both || claimed(device) === w.who) ? w : undefined; };
  /** Let in by somebody who stood beside it, and not with the key on paper that everybody there knows. */
  const met = (device: Id): boolean => { const by = account.letInBy(device); return by === null || by?.kind === 'device'; };
  const always = isKeyed(account.lock.ring), early = (device: Id): boolean => !always && (since.get(device) ?? 0) * QUARTER < UNTIL;
  /** The key on paper brings somebody's next device, and nobody new: one device of this person, here or gone, was let in by somebody who stood beside it. */
  const began = (who: Id): boolean => [...past.keys()].some((d) => { const is = mine?.[`is_${d}`]; return (byKey(is) ? is : spoken(d)?.who) === who && (met(d) || account.letInBy(d) === undefined); });
  const devices = () => account.holders.filter((h) => h.kind === 'device').map((h) => h.id);
  /** A person from the version before, who has no key yet: the one device that wrote them down. */
  const before = (device: Id): Id | undefined => {
    const who = claimed(device); if (!who || byKey(who) || who === mine?.who || mine?.[`was_${who}`] || s.find(who)?.role !== 'person' || wrote(who, 'role') !== device || !met(device)) return undefined;
    return devices().some((d) => d !== device && ((claimed(d) === who && met(d)) || mine?.[`is_${d}`] === who)) ? undefined : who;
  };
  function look(device: Id): Whose {
    if (own.has(device)) return { id: mine?.who ?? DEV + device, name: line(mine?.self ?? s.find(mine?.who)?.name), sure: true };
    // Looked at once, and not at every opening: a signature takes some milliseconds.
    const was = mine?.[`is_${device}`], called = mine?.[`nm_${was}`]; if (byKey(was) && called) return { id: was, name: line(called), sure: true }; const said = spoken(device);
    const id = byKey(was) ? was : said && said.who !== mine?.who && (early(device) || began(said.who)) ? said.who : was ?? before(device), about = claimed(device);
    if (id) { const by = byKey(id) ? undefined : wrote(id, 'name'); return { id, name: line(mine?.[`nm_${id}`] ?? (said?.who === id ? said.as : by && (by === device || claimed(by) === id) ? s.find(id)?.name : '')), sure: true }; }
    return { id: DEV + device, name: '', sure: false, says: line(said?.as ?? s.find(about)?.name) };
  }
  const whose = (device: Id): Whose => { const had = done.get(device); if (had) return had; const w = look(device); done.set(device, w); return w; };
  /** In, and nobody has said whose. */
  const unspoken = (): Id[] => devices().filter((id) => !whose(id).sure && !(mine && spoken(id)?.who === mine.who));
  /** A device of a person from the version before, who has no key yet. */
  const older = (id: Id): boolean => { const about = claimed(id); return early(id) && !!about && !byKey(about) && s.find(about)?.role === 'person'; };
  return {
    whose, wrote, word, claimed,
    /** They have left: said with their key, or, by a version before, from one of their devices. */
    left: (who: Id, theirs: Id[]): boolean => { const sig = (s.find(BYE + who) as Says | undefined)?.sig, by = s.find(who)?.state === 'dropped' ? wrote(who, 'state') : undefined; return (byKey(who) && sig !== undefined && once(`${who} ${String(sig)} bye`, () => hasLeft(ring, pub(who), sig))) || (by !== undefined && theirs.includes(by)); },
    /** Those that go with whoever has these: nobody has spoken for them, and it was no device that stays which let them in. However many there are, one behind the other. Where the key on paper did it, nobody knows who. */
    with: (theirs: Id[]): Id[] => {
      const gone = new Set(theirs); for (const id of unspoken()) { if (gone.has(id)) continue; const by = account.letInBy(id); if (by?.kind === 'device' ? !gone.has(by.id) && (members.has(by.id) || older(id)) : by?.kind === 'paper' && older(id)) continue; gone.add(id); }      // whoever lets in stands before whoever is let in
      return [...gone].filter((id) => !theirs.includes(id));
    },
    /** Whatever here is neither a device nor the key on paper of those who are in: one that a device made which is in, after the last one went. */
    strange: (): Id[] => [...members.values()].filter((m) => m.kind !== 'device' && !(m.kind === 'paper' && !mustRotate && joined.get(m.id)! > went && ((by) => by?.kind === 'device' && members.has(by.id))(account.letInBy(m.id)))).map((m) => m.id),
  };
}
