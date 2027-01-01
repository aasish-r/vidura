// A link into a group that waits for a day (docs/decisions/279). What of it lies where, and what each device of the two people does by itself whenever Vidura is open there. The exchange itself, note by note, is in
// packages/sync/src/account.ts; here it is kept, looked at, ended and told. Whoever invites has it in their own vault, so any of their devices can answer. Whoever was invited has it on the one device on which they said yes.
import { b64, mailboxName, unb64 } from '@vidura/crypto';
import { LinkFailed, Offline, Refused, Resting, SaidNo, type Waits } from '@vidura/sync';
import { keep, kept } from './saved.ts';
import { firmly } from './sql.ts';
import type { NotShared, Offer, One, ShelfPerson, Wanted } from './shelf.ts';
import type { Mine } from './shelf-whose.ts';

/** In the inviter's own vault, on their record of the group: the secret of the link, the key that is not in it, what was said first, when it ends, and what stands behind the `#`. `for`: whom it is meant for, which nobody else hears. */
interface Kept { s: string; k: string; o: string; u: number; /** When it was made, by the clock of the device that made it. */ c: number; said: string; for?: Wanted }
/** On the device of whoever was invited, in its list of groups, until they are in. `said`: what stands behind the `#`. `yes`: they said that the digits are the same. `no`: they said no, and the server has not heard it yet. */
export interface Guest { said?: string; until?: number; yes?: true; no?: true }
type Listed = { n: number; sid?: string; as?: string } & Guest;
/** How far an invite of this person's has come, as the page of the group says it. */
export interface Invited { until: number; answered: boolean; digits: boolean; for?: Wanted }
/** How far one has come that this person said yes to. */
export interface Coming { n: number; offer: Offer; until: number; answered: boolean; digits: boolean; yes: boolean }
interface Lent {
  sql: One['sql']; clock(): number; random(n: number): Uint8Array; refresh(): void; over(): boolean; wait(ms: number): Promise<void>; after(ms: number, f: () => void): unknown; most: number;
  all(): One[]; list(): Listed[]; put(all: Listed[]): void; begin(n: number): Promise<One>; next(): number; drop(n: number): void; mineOf(sid: string): Mine | undefined; note(sid: string, set: Partial<Mine>): void;
  people(one: One): ShelfPerson[]; turn<T>(work: () => Promise<T>): Promise<T>; /** The offer as it goes into the link. */ says(one: One, secret: Uint8Array, until: number): string; read(link: string): { secret: Uint8Array; offer: Offer } | undefined;
  /** Lets somebody in by `work`, and remembers whom it was meant for. */ admits(one: One, wanted: Wanted | undefined, work: () => Promise<void>): Promise<void>; /** This device is in. */ arrives(one: One, name: string, shelf: string): Promise<string>; No: typeof NotShared;
}
type Bytes = Uint8Array<ArrayBuffer>;
const DAY = 86_400_000, MINUTE = 60_000, PIN = 'pin', DROPS = 'drops', MADE = 'link', DONE = 'linksdone', bytes = (s: string): Bytes => unb64(s) as Bytes, nameOf = (s: string): string => b64(mailboxName(bytes(s)));
const later = (e: unknown): boolean => e instanceof Offline || e instanceof Resting;

export function waitsOf(o: Lent) {
  /** Digits that are there, by the number of the group on this device. Never on the disk: they are worked out anew from what is. */
  const met = new Map<number, { of: string; digits: string; who?: string; letIn?: (still: () => boolean) => Promise<void> }>(); let looked = -Infinity, timed = false;
  const drawn = (one: One) => { delete one.at; o.refresh(); };
  const waitOf = (sid: string): Kept | undefined => { const w = o.mineOf(sid)?.wait; if (!w) return undefined; try { const k = JSON.parse(w) as Kept; return [k.s, k.k, k.o, k.said].every((x) => typeof x === 'string') && Number.isSafeInteger(k.u) && Number.isSafeInteger(k.c) ? k : undefined; } catch { return undefined; } };
  /** The one answer that this link has: `its name . the answer`. First on this device, then in the person's own vault for their others. */
  const pinIn = (v: unknown, of: string): string | undefined => (typeof v === 'string' && v.startsWith(`${of}.`) ? v : undefined);

  /** Its day is over, by the server's hour or by this device's own clock. The server is asked for the hour, and could say the same one for ever. */
  const past = (one: One, w: Kept): boolean => one.vault.now() >= w.u || o.clock() >= w.c + DAY;

  // ---- whoever invites

  const dropLater = (one: One, w: Kept) => { one.sql.transaction([keep(DROPS, [...(kept<[string, number][]>(one.sql, DROPS) ?? []).filter(([s]) => s !== w.s), [w.s, w.u]])]); };
  /** What is over goes off the server. Without a connection with the next look, and after its day it has gone by itself. */
  async function sweep(one: One): Promise<void> {
    for (const [s, u] of kept<[string, number][]>(one.sql, DROPS) ?? []) { if (one.vault.now() < u) try { await one.vault.account.linkDrop(bytes(s)); } catch (e) { if (!(e instanceof Refused)) return; } one.sql.transaction([keep(DROPS, (kept<[string, number][]>(one.sql, DROPS) ?? []).filter(([x]) => x !== s))]); }
  }
  /** For good, here and for this person's other devices. */
  function ends(one: One, w: Kept): void { dropLater(one, w); met.delete(one.n); if (waitOf(one.sid!)?.s === w.s) o.note(one.sid!, { wait: '', pin: '' }); drawn(one); }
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
    const r = await one.vault.account.linkLook({ secret: bytes(w.s), key: bytes(w.k), old1: bytes(w.o), until: w.u } satisfies Waits, pin ? bytes(pin.slice(of.length + 1)) : undefined, (new1) => { const p = `${of}.${b64(new1)}`; firmly(one.sql, () => { one.sql.transaction([keep(PIN, p)]); }); o.note(sid, { pin: p }); });
    if (waitOf(sid)?.s !== w.s) { met.delete(one.n); return; }                                                        // taken back while the server was asked
    if (r.is === 'over') ends(one, w); else if (r.is === 'digits') { met.set(one.n, { of, digits: r.digits, who: r.who, letIn: r.letIn }); if (had !== r.digits) drawn(one); } else if (!pin && r.is === 'answered') drawn(one);
  }

  // ---- whoever was invited

  const guestOf = (n: number): Listed & { said: string; until: number } | undefined => o.list().find((x) => x.n === n && !x.sid && x.said !== undefined) as never, oneOf = (n: number): One | undefined => o.all().find((x) => x.n === n);
  const secretOf = (said: string): Bytes => o.read(`#${said}`)!.secret as Bytes;
  const spent = (): [string, number][] => { const t = o.clock(); return (kept<[string, number][]>(o.sql, DONE) ?? []).filter(([, u]) => u > t); }, linkOf = (said: string): string => b64(mailboxName(secretOf(said)));
  /** This link is used up on this device: they are in, or said no, or it is over. It is never answered a second time here, or whoever stands between could try again. */
  const use = (said: string): void => { const of = linkOf(said); firmly(o.sql, () => { o.sql.transaction([keep(DONE, [...spent().filter(([x]) => x !== of), [of, o.clock() + 2 * DAY]])]); }); };
  function done(n: number): void { const g = guestOf(n); met.delete(n); if (g) use(g.said); o.drop(n); o.refresh(); }
  /** One look. `used` and `over`: it is gone from this device. */
  async function lookIn(one: One): Promise<'waits' | 'used' | 'over' | { sid: string }> {
    const g = guestOf(one.n); if (!g) return 'over'; const secret = secretOf(g.said), { account } = one.vault, in_ = async () => { use(g.said); const sid = await o.arrives(one, g.as ?? '', o.read(`#${g.said}`)!.offer.shelf); met.delete(one.n); return { sid }; };
    if (g.no) { if (one.vault.now() < g.until) try { await account.linkNo(secret); } catch (e) { if (later(e)) return 'waits'; } done(one.n); return 'over'; }
    if (account.vault) return in_();                                                                                 // stopped between coming in and writing it down
    if (one.vault.now() >= g.until && !account.linkShown) { done(one.n); return 'over'; }
    const r = await account.linkAnswer(secret); if (r.is === 'used' || r.is === 'over') { done(one.n); return r.is; } if (r.is !== 'digits') return 'waits';
    if (met.get(one.n)?.digits !== r.digits) { met.set(one.n, { of: '', digits: r.digits }); o.refresh(); }
    // They may have been let in just before the day was over. Then the place is theirs, and there is one day more to say yes in.
    const how = await account.linkCome(secret, () => { const x = guestOf(one.n); return !!x?.yes && !x.no; }); if (how === 'in' && account.vault) return in_(); if (how === 'over' || one.vault.now() >= g.until + (how === 'in' ? DAY : 0)) { done(one.n); return 'over'; } return 'waits';
  }

  /** Each waiting one is looked at, now and then while Vidura is open. `soon`: now, whenever the last look was. */
  async function round(soon = false): Promise<void> {
    if (!soon && o.clock() - looked < MINUTE / 3) return; looked = o.clock();
    for (const one of o.all()) { if (o.over()) return; try { if (one.sid) { await sweep(one); await look(one); } else if (guestOf(one.n)) await lookIn(one); } catch (e) { if (e instanceof LinkFailed) { const w = one.sid ? waitOf(one.sid) : undefined; if (w) ends(one, w); else if (guestOf(one.n)) done(one.n); } } }
    if (timed || !o.all().some((x) => (x.sid ? waitOf(x.sid) : guestOf(x.n)))) return; timed = true; o.after(MINUTE, () => { timed = false; if (!o.over()) void o.turn(() => round()); });
  }
  /** Looks again and again while a page stands open: often in the first minutes, and then ever more rarely. */
  async function until<T>(stop: AbortSignal, ask: () => Promise<T | undefined>): Promise<T> {
    for (let waited = 0; ;) { if (stop.aborted) throw new LinkFailed('stopped'); let rest = waited < MINUTE ? 3_000 : waited < 5 * MINUTE ? 5_000 : 15_000; try { const got = await o.turn(ask); if (got !== undefined) return got; } catch (e) { if (!later(e)) throw e; rest = 10_000; } if (stop.aborted) throw new LinkFailed('stopped'); await o.wait(rest); waited += rest; }
  }

  return {
    round, look: (sid: string): Invited | undefined => { const w = waitOf(sid), one = o.all().find((x) => x.sid === sid); if (!w || !one || past(one, w)) return undefined; const of = nameOf(w.s); return { until: w.u, answered: !!(pinIn(kept(one.sql, PIN), of) ?? pinIn(o.mineOf(sid)?.pin, of)), digits: met.get(one.n)?.of === of, ...(w.for ? { for: w.for } : {}) }; },
    /** The link of this group: the one that waits, or a new one. `anew`: the old one ends, and only once the new one is there. */
    invite: (one: One, base: string, anew: boolean, wanted?: Wanted): Promise<string> => o.turn(async () => {
      const was = waitOf(one.sid!), good = was && !past(one, was); if (good && !anew) return `${base}/with#${was.said}`; if (o.people(one).filter((p) => !p.unsure).length >= o.most) throw new o.No('many');
      const a = await one.vault.account.linkWaits(), w: Kept = { s: b64(a.secret), k: b64(a.key), o: b64(a.old1), u: a.until, c: o.clock(), said: o.says(one, a.secret, a.until), ...(wanted ? { for: wanted } : {}) };
      if (was) dropLater(one, was); met.delete(one.n); o.note(one.sid!, { wait: JSON.stringify(w), pin: '', came: '' }); one.sql.transaction([keep(MADE, [w.s, w.u])]); drawn(one); await sweep(one).catch(() => {}); void o.turn(() => round(true)); return `${base}/with#${w.said}`;
    }),
    /** Taken back, or the digits are not the same. Nobody comes in by it on this device from this moment on, whenever the server hears of it, and on this person's others as soon as they do. */
    /** What came of it: `in`: somebody had been let in by it before, here or by another device of this person. `unknown`: it is over here, and without the server nobody can say whether somebody had. */
    async takeBack(one: One): Promise<'back' | 'in' | 'unknown'> {
      const w = waitOf(one.sid!), who = met.get(one.n)?.who ?? (w ? undefined : o.mineOf(one.sid!)?.came), inside = () => one.vault.account.holders.filter((h) => h.kind === 'device').map((h) => h.id), had = new Set(inside()); if (w) ends(one, w);
      return o.turn(async () => { try { await one.vault.account.refresh(); } catch { return who !== undefined && inside().includes(who) ? 'in' : 'unknown'; } finally { void sweep(one).catch(() => {}); } return inside().some((id) => id === who || !had.has(id)) ? 'in' : 'back'; });
    },
    /** Before this person leaves the group. */
    async leaves(one: One): Promise<void> { const w = waitOf(one.sid!); if (w) ends(one, w); await sweep(one).catch(() => {}); },
    digits: (one: One, stop: AbortSignal): Promise<string> => until(stop, async () => { await look(one); const m = met.get(one.n); if (m) return m.digits; if (!waitOf(one.sid!)) throw new LinkFailed('over'); return undefined; }),
    /** They are the same. `seen`: the digits that stood on the page. */
    agree: (one: One, seen: string): Promise<void> => o.turn(async () => {
      const m = met.get(one.n), w = waitOf(one.sid!); if (!m?.letIn || !w || m.of !== nameOf(w.s) || m.digits !== seen) throw new LinkFailed('over'); if (o.people(one).filter((p) => !p.unsure).length >= o.most) throw new o.No('many');
      if (past(one, w)) { ends(one, w); throw new LinkFailed('over'); }
      const still = (): boolean => waitOf(one.sid!)?.s === w.s && !past(one, w); try { await o.admits(one, w.for, () => m.letIn!(still)); } catch (e) { if (!later(e)) ends(one, w); throw e; } o.note(one.sid!, { came: m.who! }); ends(one, w); await sweep(one).catch(() => {}); await one.vault.go().catch(() => {});
    }),

    own: (link: string): boolean => { const r = o.read(link); return !!r && o.all().some((x) => x.sid && waitOf(x.sid)?.s === b64(r.secret as Bytes)); },
    comings: (): Coming[] => o.list().flatMap((x) => { const g = guestOf(x.n), one = g && oneOf(x.n); return g && one && !g.no ? [{ n: g.n, offer: o.read(`#${g.said}`)!.offer, until: g.until, answered: one.vault.account.linkPlaced, digits: met.has(g.n), yes: !!g.yes }] : []; }),
    /** "Join". Answers with its number on this device. What cannot reach the server now goes on with the next look. */
    join: (link: string, name: string): Promise<number> => o.turn(async () => {
      const r = o.read(link), said = link.slice(link.indexOf('#') + 1); if (!r?.offer.until) throw new o.No('link'); const same = o.list().find((x) => !x.sid && x.said !== undefined && linkOf(x.said) === b64(mailboxName(r.secret as Bytes))); if (same && !same.no) return same.n; const t = o.clock();
      if (o.all().some((x) => x.sid && waitOf(x.sid)?.s === b64(r.secret as Bytes))) throw new o.No('own'); if (r.offer.until <= t || same || spent().some(([x]) => x === b64(mailboxName(r.secret as Bytes)))) throw new o.No('ended');
      const n = o.next(); o.put([...o.list(), { n, as: name, said, until: Math.min(r.offer.until, t + DAY) }]); const one = await o.begin(n);
      let how: Awaited<ReturnType<typeof lookIn>>; try { how = await lookIn(one); } catch (e) { if (!later(e)) { done(n); throw e; } how = 'waits'; } if (how === 'used') throw new o.No('used'); if (how === 'over') throw new o.No('ended'); o.refresh(); void o.turn(() => round(true)); return n;
    }),
    theirs: (n: number, stop: AbortSignal): Promise<string> => until(stop, async () => { const one = oneOf(n); if (!one) throw new LinkFailed('over'); const how = await lookIn(one); if (how === 'used' || how === 'over') throw new LinkFailed(how); return met.get(n)?.digits; }),
    /** They are the same, said by whoever was invited. It is kept, so they come in also when the page is closed before the other one says it. Answers with the group. */
    async come(n: number, seen: string, stop: AbortSignal): Promise<string> {
      if (met.get(n)?.digits !== seen || !guestOf(n)) throw new LinkFailed('over'); o.put(o.list().map((x) => (x.n === n ? { ...x, yes: true as const } : x))); o.refresh();
      return until(stop, async () => { const one = oneOf(n); if (!one) throw new SaidNo('over'); if (one.sid) return one.sid; const how = await lookIn(one); if (how === 'over' || how === 'used') throw new SaidNo('over'); return typeof how === 'object' ? how.sid : undefined; });
    },
    /** No, or no longer. It ends here at once, and the other side hears it as soon as the server does. */
    async leaveIt(n: number): Promise<void> { if (!guestOf(n)) return; met.delete(n); use(guestOf(n)!.said); o.put(o.list().map((x) => { const { yes: _, ...rest } = x; return x.n === n ? { ...rest, no: true as const } : x; })); o.refresh(); const one = oneOf(n); if (one) await o.turn(() => lookIn(one)).catch(() => {}); },
  };
}
