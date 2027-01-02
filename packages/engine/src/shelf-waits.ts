// A link into a group that waits for a day (docs/decisions/279), and the one tap that lets in whoever answered it (284). What of it lies where, and what each device of the two people does by itself whenever Vidura is open there. The exchange itself, note by note, is in
// packages/sync/src/account.ts; here it is kept, looked at, ended and told. Whoever invites has it in their own vault, so any of their devices can answer. Whoever was invited has it on the one device on which they said yes.
import { b64, boundIn, groupPrint, mailboxName, unb64 } from '@vidura/crypto';
import { type Answers, LinkFailed, Offline, Refused, Resting, type Waits } from '@vidura/sync';
import { keep, kept } from './saved.ts';
import { firmly } from './sql.ts';
import type { NotShared, Offer, One, ShelfPerson, Wanted } from './shelf.ts';
import type { Mine } from './shelf-whose.ts';
import { typedName } from './typed-name.ts';

/** In the inviter's own vault, on their record of the group: the secret of the link, the key that is not in it, what was said first, when it ends, and what stands behind the `#`. `for`: whom it is meant for, which nobody else hears. */
interface Kept { s: string; k: string; o: string; u: number; /** `n` in `Waits`. */ n: number; /** When it was made, by the clock of the device that made it. */ c: number; said: string; for?: Wanted }
/** On the device of whoever was invited, in its list of groups, until they are in. `said`: what stands behind the `#`. `yes`: they said yes to it, with "Join". `no`: they said no, and the server has not heard it yet. */
export interface Guest { said?: string; until?: number; yes?: true; no?: true }
type Listed = { n: number; sid?: string; as?: string } & Guest;
/** How far an invite of this person's has come, as the page of the group says it. */
/** `of`: the one answer there is, with the fingerprint of the keys that would come in and the name in it. A yes names it. `as`: the name that was typed, which proves nothing. `yes`: this person said yes to it, and it is done as soon as both phones were open once more. */
export interface Invited { until: number; answered: boolean; digits: boolean; of?: string; as?: string; yes?: true; for?: Wanted }
/** Who came in by a link: the device, the answer it gave, the name that was typed and when. */
export interface Came { who: string; of: string; as: string; at: number }
/** A yes of this person's that came to nothing while nobody looked. `late`: its day went by. `no`: it was taken back or answered with no. `used`: somebody else was first. */
export interface Ended { of: string; /** The number its row had until then. */ n: number; from: string; shelf: string; why: 'late' | 'no' | 'used'; at: number }
/** How far one has come that this person said yes to. */
export interface Coming { n: number; offer: Offer; until: number; answered: boolean; digits: boolean; as: string }
interface Lent {
  sql: One['sql']; clock(): number; random(n: number): Uint8Array; refresh(): void; over(): boolean; wait(ms: number): Promise<void>; after(ms: number, f: () => void): unknown; most: number;
  all(): One[]; list(): Listed[]; put(all: Listed[]): void; begin(n: number): Promise<One>; next(): number; drop(n: number): void; mineOf(sid: string): Mine | undefined; note(sid: string, set: Partial<Mine>): void;
  people(one: One): ShelfPerson[]; turn<T>(work: () => Promise<T>): Promise<T>; /** The offer as it goes into the link. */ says(one: One, secret: Uint8Array, until: number, print: Uint8Array): string; read(link: string): { secret: Uint8Array; offer: Offer } | undefined;
  /** Lets somebody in by `work`, and remembers whom it was meant for. */ admits(one: One, wanted: Wanted | undefined, work: () => Promise<void>): Promise<void>; /** This device is in. */ arrives(one: One, name: string, shelf: string): Promise<string>; No: typeof NotShared;
}
type Bytes = Uint8Array<ArrayBuffer>;
const DAY = 86_400_000, MINUTE = 60_000, PIN = 'pin', DROPS = 'drops', MADE = 'link', DONE = 'linksdone', OVER = 'linksover', bytes = (s: string): Bytes => unb64(s) as Bytes, nameOf = (s: string): string => b64(mailboxName(bytes(s)));
const later = (e: unknown): boolean => e instanceof Offline || e instanceof Resting;

export function waitsOf(o: Lent) {
  /** Digits that are there, by the number of the group on this device. Never on the disk: they are worked out anew from what is. */
  const met = new Map<number, { of: string; digits: string; who?: string }>(); let looked = -Infinity, timed = false;
  /** Links where a yes of another device of this person was there before a no of this one, and those for which this one has begun to let somebody in. */
  const taken = new Set<string>(), begun = new Set<string>();
  const drawn = (one: One) => { delete one.at; o.refresh(); };
  const waitOf = (sid: string): Kept | undefined => { const w = o.mineOf(sid)?.wait; if (!w) return undefined; try { const k = JSON.parse(w) as Kept; return [k.s, k.k, k.o, k.said].every((x) => typeof x === 'string') && Number.isSafeInteger(k.u) && Number.isSafeInteger(k.c) && Number.isSafeInteger(k.n) ? k : undefined; } catch { return undefined; } };
  /** The one answer that this link has: `its name . the answer`. First on this device, then in the person's own vault for their others. */
  const pinIn = (v: unknown, of: string): string | undefined => (typeof v === 'string' && v.startsWith(`${of}.`) ? v : undefined);

  /** The one answer as this device knows it. Two that differ: none. */
  const pinned = (one: One, w: Kept): string | undefined => { const of = nameOf(w.s), here = pinIn(kept(one.sql, PIN), of), there = pinIn(o.mineOf(one.sid!)?.pin, of); return here && there && here !== there ? undefined : here ?? there; };
  const asOf = (pin: string): string => typedName(boundIn(bytes(pin.slice(pin.indexOf('.') + 1)))?.name);
  const cameOf = (sid: string): Came | undefined => { try { const c = JSON.parse(o.mineOf(sid)?.came || 'null') as Came | null; return c && typeof c.who === 'string' && typeof c.of === 'string' && Number.isSafeInteger(c.at) ? { ...c, as: typedName(c.as) } : undefined; } catch { return undefined; } };
  const inside = (one: One): string[] => one.vault.account.holders.filter((h) => h.kind === 'device').map((h) => h.id), full = (one: One): boolean => o.people(one).filter((p) => !p.unsure).length >= o.most;

  /** This person's devices in the group. */
  const ownOf = (one: One): Set<unknown> => new Set([one.vault.account.holders.find((h) => h.me)?.id, ...Object.entries(o.mineOf(one.sid!) ?? {}).filter(([k, v]) => k.startsWith('dev_') && v).map(([, v]) => v)]);
  /** Its day is over, by the server's hour or by this device's own clock. The server is asked for the hour, and could say the same one for ever. */
  const past = (one: One, w: Kept): boolean => one.vault.now() >= w.u || o.clock() >= w.c + DAY;

  // ---- whoever invites

  const dropLater = (one: One, w: Kept) => { one.sql.transaction([keep(DROPS, [...(kept<[string, number][]>(one.sql, DROPS) ?? []).filter(([s]) => s !== w.s), [w.s, w.u]])]); };
  /** What is over goes off the server. Without a connection with the next look, and after its day it has gone by itself. */
  async function sweep(one: One): Promise<void> {
    for (const [s, u] of kept<[string, number][]>(one.sql, DROPS) ?? []) { if (one.vault.now() < u) try { if (await one.vault.account.linkNo(bytes(s)) === 'another') taken.add(s); await one.vault.account.linkDrop(bytes(s)); } catch (e) { if (!(e instanceof Refused)) return; } one.sql.transaction([keep(DROPS, (kept<[string, number][]>(one.sql, DROPS) ?? []).filter(([x]) => x !== s))]); }
  }
  /** For good, here and for this person's other devices. */
  function ends(one: One, w: Kept): void { dropLater(one, w); met.delete(one.n); if (waitOf(one.sid!)?.s === w.s) o.note(one.sid!, { wait: '', pin: '', yes: '' }); drawn(one); }
  /** The yes is carried out: these very keys come in, and no others. By whichever device of this person sees them first, also when the page is long closed. */
  async function lets(one: One, w: Kept, pin: string, r: Extract<Answers, { is: 'digits' }>): Promise<void> {
    const sid = one.sid!, still = (): boolean => waitOf(sid)?.s === w.s && o.mineOf(sid)?.yes === pin && !past(one, w);
    if (full(one)) { o.note(sid, { yes: '' }); drawn(one); return; } begun.add(w.s);
    // Another device of this person may have done it in the same moment. Then it is done.
    try { await o.admits(one, w.for, () => r.letIn(still)); } catch (e) { if (later(e)) throw e; if (!inside(one).includes(r.who)) { ends(one, w); throw e; } }
    // In, and let in by this person. Somebody whom another one let in meanwhile did not come by this link, whatever entry was put into it.
    const by = one.vault.account.letInBy(r.who)?.id, own = ownOf(one); if (!by || !own.has(by)) { ends(one, w); throw new LinkFailed('over'); }
    o.note(sid, { came: JSON.stringify({ who: r.who, of: pin, as: asOf(pin), at: one.vault.now() } satisfies Came) }); ends(one, w); await sweep(one).catch(() => {}); await one.vault.go().catch(() => {});
  }
  async function look(one: One): Promise<void> {
    const sid = one.sid!, w = o.mineOf(sid)?.over ? undefined : waitOf(sid), made = kept<[string, number] | null>(one.sql, MADE);
    // Two devices of this person made one at the same time. One of the two counts, and the other goes off the server.
    if (made && made[0] !== w?.s) { one.sql.transaction([keep(DROPS, [...(kept<[string, number][]>(one.sql, DROPS) ?? []).filter(([s]) => s !== made[0]), made]), keep(MADE, null)]); await sweep(one); }
    if (!w) { met.delete(one.n); return; }
    if (past(one, w)) { met.delete(one.n); if (one.vault.now() >= w.u || made?.[0] === w.s) ends(one, w); return; }        // a clock that goes wrong on one device ends nothing for the others
    const of = nameOf(w.s), here = pinIn(kept(one.sql, PIN), of), there = pinIn(o.mineOf(sid)?.pin, of), pin = here ?? there, had = met.get(one.n)?.digits;
    // Two devices of this person were given two different answers. An honest server cannot do that.
    if (here && there && here !== there) { ends(one, w); return; }
    if (!here && there) firmly(one.sql, () => { one.sql.transaction([keep(PIN, there)]); }); if (here && !there) o.note(sid, { pin: here });
    const r = await one.vault.account.linkLook({ secret: bytes(w.s), key: bytes(w.k), old1: bytes(w.o), until: w.u, n: w.n } satisfies Waits, pin ? bytes(pin.slice(of.length + 1)) : undefined, (new1) => { const p = `${of}.${b64(new1)}`; firmly(one.sql, () => { one.sql.transaction([keep(PIN, p)]); }); o.note(sid, { pin: p }); });
    if (waitOf(sid)?.s !== w.s) { met.delete(one.n); return; }                                                        // taken back while the server was asked
    if (r.is === 'over') ends(one, w); else if (r.is === 'digits') { met.set(one.n, { of, digits: r.digits, who: r.who }); if (had !== r.digits) drawn(one); const one_ = pinned(one, w); if (one_ && o.mineOf(sid)?.yes === one_) await lets(one, w, one_, r); } else if (!pin && r.is === 'answered') drawn(one);
  }

  // ---- whoever was invited

  const guestOf = (n: number): Listed & { said: string; until: number } | undefined => o.list().find((x) => x.n === n && !x.sid && x.said !== undefined) as never, oneOf = (n: number): One | undefined => o.all().find((x) => x.n === n);
  const secretOf = (said: string): Bytes => o.read(`#${said}`)!.secret as Bytes;
  const spent = (): [string, number][] => { const t = o.clock(); return (kept<[string, number][]>(o.sql, DONE) ?? []).filter(([, u]) => u > t); }, linkOf = (said: string): string => b64(mailboxName(secretOf(said)));
  /** This link is used up on this device: they are in, or said no, or it is over. It is never answered a second time here, or whoever stands between could try again. */
  const use = (said: string): void => { const of = linkOf(said); firmly(o.sql, () => { o.sql.transaction([keep(DONE, [...spent().filter(([x]) => x !== of), [of, o.clock() + 2 * DAY]])]); }); };
  function done(n: number): void { const g = guestOf(n); met.delete(n); if (g) use(g.said); o.drop(n); o.refresh(); }
  /** Told for a week, or until it is read. */
  const overs = (): Ended[] => (kept<Ended[]>(o.sql, OVER) ?? []).filter((x) => x.at > o.clock() - 7 * DAY), told = (of: string): Ended | undefined => { const all = overs(), it = all.find((x) => x.of === of || String(x.n) === of); if (it) { o.sql.transaction([keep(OVER, all.filter((x) => x !== it))]); o.refresh(); } return it; };
  /** One look. `used` and `over`: it is gone from this device. */
  async function lookIn(one: One): Promise<'waits' | 'used' | 'over' | { sid: string }> {
    if (one.sid) return { sid: one.sid }; const g = guestOf(one.n); if (!g) return 'over'; const secret = secretOf(g.said), { account } = one.vault, in_ = async () => { use(g.said); const sid = await o.arrives(one, g.as ?? '', o.read(`#${g.said}`)!.offer.shelf); met.delete(one.n); return { sid }; };
    if (g.no) { if (one.vault.now() < g.until) try { await account.linkNo(secret); } catch (e) { if (later(e)) return 'waits'; } done(one.n); return 'over'; }
    if (account.vault) return in_();                                                                                 // stopped between coming in and writing it down
    if (one.vault.now() >= g.until && !account.linkShown) { done(one.n); return 'over'; }
    const r = await account.linkAnswer(secret, g.as ?? '', o.read(`#${g.said}`)!.offer.print); if (r.is === 'used' || r.is === 'over') { done(one.n); return r.is; } if (r.is !== 'digits') return 'waits';
    if (met.get(one.n)?.digits !== r.digits) { met.set(one.n, { of: '', digits: r.digits }); o.refresh(); }
    // They may have been let in just before the day was over. Then the place is theirs, whenever they look.
    const how = await account.linkCome(secret, () => { const x = guestOf(one.n); return !!x?.yes && !x.no; }); if (how === 'in' && account.vault) return in_(); if (how === 'over' || one.vault.now() >= g.until + (how === 'in' ? DAY : 0)) { done(one.n); return 'over'; } return 'waits';
  }

  /** Each waiting one is looked at, now and then while Vidura is open. `soon`: now, whenever the last look was. */
  async function round(soon = false): Promise<void> {
    if (!soon && o.clock() - looked < MINUTE / 3) return; looked = o.clock();
    for (const one of o.all()) { if (o.over()) return; try { if (one.sid) { await sweep(one); await look(one); } else { const g = guestOf(one.n); if (g) { const { offer } = o.read(`#${g.said}`)!, of = linkOf(g.said), how = await lookIn(one); if (!g.no && (how === 'used' || how === 'over')) { o.sql.transaction([keep(OVER, [...overs().filter((x) => x.of !== of), { of, n: one.n, from: offer.from, shelf: offer.shelf, why: how === 'used' ? 'used' : one.vault.now() >= g.until ? 'late' : 'no', at: o.clock() } satisfies Ended])]); o.refresh(); } } } } catch (e) { if (e instanceof LinkFailed) { const w = one.sid ? waitOf(one.sid) : undefined; if (w) ends(one, w); else if (guestOf(one.n)) done(one.n); } } }
    if (timed || !o.all().some((x) => (x.sid ? waitOf(x.sid) : guestOf(x.n)))) return; timed = true; o.after(MINUTE, () => { timed = false; if (!o.over()) void o.turn(() => round()); });
  }
  /** Looks again and again while a page stands open: often in the first minutes, and then ever more rarely. */
  async function until<T>(stop: AbortSignal, ask: () => Promise<T | undefined>): Promise<T> {
    for (let waited = 0; ;) { if (stop.aborted) throw new LinkFailed('stopped'); let rest = waited < MINUTE ? 3_000 : waited < 5 * MINUTE ? 5_000 : 15_000; try { const got = await o.turn(ask); if (got !== undefined) return got; } catch (e) { if (!later(e)) throw e; rest = 10_000; } if (stop.aborted) throw new LinkFailed('stopped'); await o.wait(rest); waited += rest; }
  }

  return {
    round, overs, told, /** The group that such a yes has led into meanwhile. */ entered: (n: string): string | undefined => o.all().find((x) => String(x.n) === n)?.sid, came: (sid: string): Came | undefined => { const c = cameOf(sid), one = o.all().find((x) => x.sid === sid); return c && one && one.vault.now() - c.at < DAY && inside(one).includes(c.who) ? c : undefined; }, look: (sid: string): Invited | undefined => { const w = waitOf(sid), one = o.all().find((x) => x.sid === sid); if (!w || !one || past(one, w)) return undefined; const pin = pinned(one, w); return { until: w.u, answered: !!pin, digits: met.get(one.n)?.of === nameOf(w.s), ...(pin ? { of: pin, as: asOf(pin) } : {}), ...(pin && o.mineOf(sid)?.yes === pin ? { yes: true as const } : {}), ...(w.for ? { for: w.for } : {}) }; },
    /** The link of this group: the one that waits, or a new one. `anew`: the old one ends, and only once the new one is there. */
    invite: (one: One, base: string, anew: boolean, wanted?: Wanted): Promise<string> => o.turn(async () => {
      const was = waitOf(one.sid!), good = was && !past(one, was); if (good && !anew) return `${base}/with#${was.said}`; if (full(one)) throw new o.No('many');
      const a = await one.vault.account.linkWaits(), w: Kept = { s: b64(a.secret), k: b64(a.key), o: b64(a.old1), u: a.until, n: a.n, c: o.clock(), said: o.says(one, a.secret, a.until, groupPrint(a.old1)), ...(wanted ? { for: wanted } : {}) };
      if (was) dropLater(one, was); met.delete(one.n); o.note(one.sid!, { wait: JSON.stringify(w), pin: '', yes: '', came: '' }); one.sql.transaction([keep(MADE, [w.s, w.u])]); drawn(one); await sweep(one).catch(() => {}); void o.turn(() => round(true)); return `${base}/with#${w.said}`;
    }),
    /** Taken back, answered with no, or the digits are not the same. Nobody comes in by it on this device from this moment on, whenever the server hears of it, and on this person's others as soon as they do. */
    /** What came of it: `in`: somebody had been let in by it before, here or by another device of this person. `unknown`: it is over here, and without the server nobody can say whether somebody had. `other`: another device of this person was letting them in at this very moment. */
    async takeBack(one: One): Promise<'back' | 'in' | 'unknown' | 'other'> {
      const w = waitOf(one.sid!), who = met.get(one.n)?.who ?? (w ? undefined : cameOf(one.sid!)?.who), had = new Set(inside(one)); if (w) ends(one, w);
      return o.turn(async () => {
        // The no first, and then the look at who is in: whatever comes after the no finds it.
        try { await sweep(one); if (w && (kept<[string, number][]>(one.sql, DROPS) ?? []).some(([s]) => s === w.s)) throw new Offline('not heard'); await one.vault.account.refresh(); } catch { return who !== undefined && inside(one).includes(who) ? 'in' : 'unknown'; }
        return inside(one).some((id) => id === who || !had.has(id)) ? 'in' : w && taken.has(w.s) && !begun.has(w.s) && ownOf(one).size > 1 ? 'other' : 'back';
      });
    },
    /** Before this person leaves the group. */
    async leaves(one: One): Promise<void> { const w = waitOf(one.sid!); if (w) ends(one, w); await sweep(one).catch(() => {}); },
    /** The digits, as soon as both sides have shown their part, for whoever wants to compare. It asks nobody: `settles` and `comes` look while the page is open. */
    async digits(n: number, stop: AbortSignal): Promise<string> { for (;;) { const m = met.get(n); if (m) return m.digits; if (stop.aborted || !oneOf(n) || (oneOf(n)!.sid ? !waitOf(oneOf(n)!.sid!) : !guestOf(n))) throw new LinkFailed('over'); await o.wait(500); } },
    /** While the page of the invite stands open: who came in by the link that waits now. Throws when nobody can any more. */
    settles(one: One, stop: AbortSignal): Promise<Came> { const w = waitOf(one.sid!); return until(stop, async () => { await look(one); if (w && waitOf(one.sid!)?.s === w.s) return undefined; const c = cameOf(one.sid!); if (w && c?.of.startsWith(`${nameOf(w.s)}.`)) return c; throw new LinkFailed('over'); }); },
    /** "Let Asha in". `seen`: the answer that stood on the page (`of` in `Invited`). It is kept in the person's own vault and done at once if it can be: answers with who came in, or nothing when both phones have to be open once more. */
    agree: (one: One, seen: string): Promise<Came | undefined> => o.turn(async () => {
      const sid = one.sid!, w = waitOf(sid), done_ = (): Came | undefined => { const c = cameOf(sid); return c?.of === seen ? c : undefined; }; if (!w) { const c = done_(); if (c) return c; throw new LinkFailed('over'); }
      if (pinned(one, w) !== seen || !seen.startsWith(`${nameOf(w.s)}.`)) throw new LinkFailed('over'); if (past(one, w)) { ends(one, w); throw new LinkFailed('over'); } if (full(one)) throw new o.No('many');
      o.note(sid, { yes: seen }); drawn(one); try { await look(one); } catch (e) { if (!later(e)) throw e; } const c = done_(); if (!c && waitOf(sid)?.s !== w.s) throw new LinkFailed('over'); return c;
    }),

    own: (link: string): boolean => { const r = o.read(link); return !!r && o.all().some((x) => x.sid && waitOf(x.sid)?.s === b64(r.secret as Bytes)); },
    comings: (): Coming[] => o.list().flatMap((x) => { const g = guestOf(x.n), one = g && oneOf(x.n); return g && one && !g.no ? [{ n: g.n, offer: o.read(`#${g.said}`)!.offer, until: g.until, answered: one.vault.account.linkPlaced, digits: met.has(g.n), as: g.as ?? '' }] : []; }),
    /** "Join". Answers with its number on this device. What cannot reach the server now goes on with the next look. */
    join: (link: string, name: string): Promise<number> => o.turn(async () => {
      const r = o.read(link), said = link.slice(link.indexOf('#') + 1); if (!r?.offer.until || !r.offer.print) throw new o.No('link'); const same = o.list().find((x) => !x.sid && x.said !== undefined && linkOf(x.said) === b64(mailboxName(r.secret as Bytes))); if (same && !same.no) return same.n; const t = o.clock();
      if (o.all().some((x) => x.sid && waitOf(x.sid)?.s === b64(r.secret as Bytes))) throw new o.No('own'); if (r.offer.until <= t || same || spent().some(([x]) => x === b64(mailboxName(r.secret as Bytes)))) throw new o.No('ended');
      const n = o.next(); o.put([...o.list(), { n, as: name, yes: true as const, said, until: Math.min(r.offer.until, t + DAY) }]); const one = await o.begin(n);
      let how: Awaited<ReturnType<typeof lookIn>>; try { how = await lookIn(one); } catch (e) { if (!later(e)) { done(n); throw e; } how = 'waits'; } if (how === 'used') throw new o.No('used'); if (how === 'over') throw new o.No('ended'); o.refresh(); void o.turn(() => round(true)); return n;
    }),
    /** While their page stands open: the group, once they are in. Throws `used` or `over`. */
    comes(n: number, stop: AbortSignal): Promise<string> { const g = guestOf(n), of = g && linkOf(g.said); return until(stop, async () => { const one = oneOf(n), how = one ? await lookIn(one) : 'over'; if (how === 'used' || how === 'over') { if (of) told(of); throw new LinkFailed(how === 'over' && g && (one?.vault.now() ?? o.clock()) >= g.until ? 'late' : how); } return typeof how === 'object' ? how.sid : undefined; }); },
    /** No, or no longer. It ends here at once, and the other side hears it as soon as the server does. */
    async leaveIt(n: number): Promise<void> { if (!guestOf(n)) return; met.delete(n); use(guestOf(n)!.said); o.put(o.list().map((x) => { const { yes: _, ...rest } = x; return x.n === n ? { ...rest, no: true as const } : x; })); o.refresh(); const one = oneOf(n); if (one) await o.turn(() => lookIn(one)).catch(() => {}); },
  };
}
