// What people share: a vault of its own beside the person's, called a shelf (docs/decisions/212). It is made, locked, copied and forgotten by the code that does this for their own
// records. Its store is apart, so whatever comes from it, also something made up, can change that shelf and nothing else.
import { bareCall, callsOf, type Change, type Id, type Rec, type Stamp, isCallName, personCalled, type Store, type Thing, tooLarge, wallAt, withCalls } from '@vidura/core';
import { b64, keyedId, newLinkSecret, personOf, saysLeft, saysTheirs, unb64 } from '@vidura/crypto';
import type { Clockwork, Seeds, Transport } from '@vidura/sync';
import { keep, kept, type Life, load, save, type Statement } from './saved.ts';
import { apart, dropped } from './shelf-sql.ts';
import { BYE, DEV, type Known, type Mine, type Says, type Unmet, waitsThere, WHO, whoseOn, YES } from './shelf-whose.ts';
import type { Sql } from './sql.ts';
import type { Watched } from './news.ts';
import { openVault, type Vault } from './vault.ts';
import { type Came, type Guest, type Invited, waitsOf } from './shelf-waits.ts';
import type { Ctx } from './views/types.ts';

/** All that goes to others of a thing. Whatever is not named here stays: where it came from, the sentence, what stood there before, what it is about, which goal it serves. */
export const SHARED = ['role', 'name', 'text', 'state', 'due', 'minutes', 'holder', 'meant'] as const;
export const MOST_PEOPLE = 8, LONGEST_NAME = 200, LONGEST_TEXT = 2000;
const ROLES = new Set(['task', 'note', 'known']);

/** `name`: what this person calls them, or what they call themselves. `own`: what they call themselves, where that is something else. The others never hear of it. `unsure`: a device that nobody has spoken for, and `says` is the name it gives. */
export interface ShelfPerson { id: Id; name: string; own?: string; me: boolean; devices: Id[]; unsure?: true; says?: string; /** Who that is among the people on one's own record, and every word that leads there. */ is?: Id; calls?: string[]; /** The other names, as they were given. */ nicks?: string[]; /** Who let them into the group: the first of their devices came in by one of that person's. */ through?: Id }
/** `by`: who wrote it, known from the device it came from and not from what it says. `also`: other versions of its words, written apart, that nobody has settled. */
export interface ShelfItem { id: Id; role: 'task' | 'note' | 'known'; name: string; text?: string; done: boolean; holder?: ShelfPerson | null; /** Somebody was asked by name to take it, and has not said yes or no. */ asked?: ShelfPerson; by?: ShelfPerson; made: string; day?: string; /** The hour, where one was given with its day. */ at?: string; also?: string[] }
/** `over`: nothing new comes here any more. `left`: this person went. `out`: somebody took them out, or the shelf is gone. */
/** `called`: what this person calls it for themselves. The others never hear of it. */
export interface Shelf { id: string; name: string; called?: string; over?: 'left' | 'out'; people: ShelfPerson[]; items: ShelfItem[]; /** Names that were asked about, and that nobody here has. */ unmet?: { name: string; is: 'none' | 'yet' }[]; /** A link that waits for a day. */ invited?: Invited; /** Who came in by one within the last day, and is still in. */ came?: Came; waiting: number; /** Copying has stopped in this group alone, until somebody says how it goes on. */ stuck?: { why: 'broken' | 'update' | 'fault'; /** It is one piece that can be left out. */ goOn?: true } }
/** What a link says before anybody says yes. It was written by whoever sent it, and proves nothing. */
export interface Offer { from: string; shelf: string; /** How much stood there when it was sent. */ things?: number; /** It waits for a day and ends then, in milliseconds. Without it, it is good for ten minutes and while both are there. */ until?: number; /** Which group it leads to (`groupPrint`). Every link that waits for a day has it. */ print?: Uint8Array<ArrayBuffer> }
/** Somebody named in a sentence who is not in the group yet, by the name this person has for them, and what is asked of them once they are. */
export interface Wanted { as: string; of: Id[] }
export interface Meeting { digits: string; yes(): Promise<void>; no(): Promise<void> }
/** Why something was not done. `code`: the server took no invite. `full`: this person has made as many as there may be for now. `many`: eight people are there. `long`: longer than others would be shown. `over`: nothing goes there any more. `finger`: the lock did not open. `used`: somebody else answered this link first. `ended`: its day is over, or it was taken back or answered here already. `own`: it is this person's own. */
export class NotShared extends Error { override name = 'NotShared'; readonly why: 'code' | 'full' | 'many' | 'long' | 'over' | 'link' | 'none' | 'finger' | 'used' | 'ended' | 'own'; constructor(why: NotShared['why']) { super(why); this.why = why; } }

/** `meant`: a field of a shelf alone: the id there of the one person who is asked by name. An older app keeps it and shows nothing of it. */
export type Asking = Partial<Thing> & { meant?: Id };
interface Around {
  sql: Sql; transport(): Promise<Transport>; host: string; clock(): number; random(n: number): Uint8Array; zone: string; clockwork?: Clockwork; wait?: (ms: number) => Promise<void>;
  ctx(): Ctx; /** The person's own records, and one change to them. */ own(): Store; change(work: (s: Store) => void): void; /** Was the answer to this sentence undone? */ takenBack(turn: Id | undefined): boolean; refresh(): void;
  /** An invite for one more shelf, from the person's own vault. undefined: it gives none now. */
  code(): Promise<string | undefined>;
  /** Who is in the person's own vault, once the server has answered. undefined: not known now. */
  holders(): { me: Id; all: Id[] } | undefined;
  /** A secret that every device of this person makes alike, and nobody else. undefined: not known now. */
  alike(what: string): Uint8Array | undefined;
}
export interface One { n: number; sql: Sql; life: Life; vault: Vault; held: Map<string, boolean>; sid?: string; at?: { view: Shelf; for: string; names: string } }
/** `sid` is missing until the shelf is made or entered. `as`: the name this person is to be known by, for as long as it does not stand there. */
interface Listed extends Guest { n: number; sid?: string; as?: string }

const line = (s: unknown, most: number): string => { const x = typeof s === 'string' ? s.replace(/[\p{C}\p{Zl}\p{Zp}]+/gu, ' ').replace(/ {2,}/g, ' ').trim() : ''; return x.length > most ? `${x.slice(0, most - 1)}…` : x; };
/** Lines stay lines, and nothing that cannot be seen comes along. */
const words = (s: unknown): string => { const x = typeof s === 'string' ? s.replace(/[^\P{C}\n]/gu, '').trim() : ''; return x.length > LONGEST_TEXT ? `${x.slice(0, LONGEST_TEXT - 1)}…` : x; };
/** A field of one's own record of a group is named after a device or a person. The id of a browser begins with `~` and that of a person with `who:`, and no field may be named so (`goodName` in core/src/shape.ts):
 *  the person's other devices took the whole change for none, and with it went the key of the group (31 December 2026). On the record it stands under a name that passes, and is read as it was meant.
 *  Never one that begins with `dev_`: a device from before takes one it does not know for a device that was lost, and throws it out. */
const ILL = /^(as|on|is|nm|was|dev)_(who:|~)(.*)$/, WELL = /^(as|on|is|nm|was|dev)([wt])_(.*)$/;
export const wellNamed = (f: string): string => f.replace(ILL, (_, what: string, of: string, id: string) => `${what}${of === '~' ? 't' : 'w'}_${id}`), asMeant = (f: string): string => f.replace(WELL, (_, what: string, of: string, id: string) => `${what}_${of === 't' ? '~' : 'who:'}${id}`);
/** Whoever took somebody out makes the new key on paper. Stopped in between, and not back after this long, anybody else does. */
const HALF_HOUR = 1_800_000;
const own = (id: string): Id => `shelf:${id}`, DOOR = 'door', NAME = 'shelf';

/** The link that is sent. All of it stands behind the `#`, so no server gets it. */
export const linkOf = (base: string, secret: Uint8Array, offer: Offer): string => `${base}/with#${b64(new Uint8Array(secret))}.${b64(new TextEncoder().encode(JSON.stringify([line(offer.from, 80), line(offer.shelf, 80), offer.things ?? 0, ...(offer.until ? [offer.until] : [])])))}${offer.print ? `.${b64(offer.print)}` : ''}`;
export function readLink(link: string): { secret: Uint8Array; offer: Offer } | undefined {
  try {
    const [secret, said, which] = link.slice(link.indexOf('#') + 1).split('.'), key = unb64(secret), print = which ? unb64(which) : undefined, [from, shelf, things, until] = JSON.parse(new TextDecoder().decode(unb64(said))) as unknown[];
    return key.length === 32 ? { secret: key, offer: { from: line(from, 80), shelf: line(shelf, 80), ...(Number.isSafeInteger(things) && (things as number) >= 0 && (things as number) < 100_000 ? { things: things as number } : {}), ...(Number.isSafeInteger(until) && (until as number) > 0 ? { until: until as number } : {}), ...(print?.length === 16 ? { print: print as Uint8Array<ArrayBuffer> } : {}) } } : undefined;
  } catch { return undefined; }
}

export type Shelves = ReturnType<typeof shelvesOf>;
export function shelvesOf(o: Around) {
  const open = new Map<number, One>(); let over = false;
  const list = (): Listed[] => kept<Listed[]>(o.sql, 'shelves') ?? [], put = (next: Listed[]) => { o.sql.transaction([keep('shelves', next)]); };
  const written = (sid: string) => o.own().find(own(sid)) as Record<string, unknown> | undefined;
  const mineOf = (sid: string): Mine | undefined => { const w = written(sid); return w && { ...w, ...Object.fromEntries(Object.entries(w).filter(([f]) => WELL.test(f)).map(([f, v]) => [asMeant(f), v])) } as unknown as Mine; };
  const tag = () => Array.from(o.random(6), (x) => (x % 36).toString(36)).join(''), newId = (): Id => Array.from(o.random(16), (x) => (x % 32).toString(32)).join('');
  const now = (one?: One) => wallAt(Math.floor((one?.vault.now() ?? o.clock()) / 60_000), o.zone);

  // No search asks a shelf, so its words go into no index (`save`, the last word).
  async function begin(n: number, sid?: string): Promise<One> {
    const sql = apart(o.sql, n), clock = () => one.vault?.now() ?? o.clock(), one = { n, sql, held: new Map(), ...(sid ? { sid } : {}) } as One; one.life = load(sql, clock, tag);
    // The device's keys for this shelf lie under the lock of the file, as the records do. Whether it may be used is asked of the person before, by whoever calls: here nobody is asked again.
    const seeds: Seeds = { async load(w) { const s = kept<string>(sql, `seed.${w}`); return s === undefined ? null : unb64(s); }, async save(w, s) { sql.transaction([keep(`seed.${w}`, b64(s))]); }, async prove() { return 'yes'; } };
    one.vault = await openVault({ first: keyedId, seeds, transport: o.transport, host: o.host, clock: o.clock, sql, life: () => one.life, refresh() { delete one.at; if (!over) { o.refresh(); tendSoon(); } }, land(more) { save(sql, one.life, more, false); }, ...(o.clockwork ? { clockwork: o.clockwork } : {}), ...(o.wait ? { wait: o.wait } : {}) });
    open.set(n, one); return one;
  }
  const next = () => Math.max(0, ...list().map((x) => x.n)) + 1;
  const drop = (n: number) => { const one = open.get(n); one?.vault.end(); open.delete(n); dropped(o.sql, n); put(list().filter((x) => x.n !== n)); };
  const sidOf = (one: One): string => b64(one.vault.account.vault!).slice(0, 16);
  const by = (sid: string): One => { const one = [...open.values()].find((x) => x.sid === sid); if (!one) throw new NotShared('none'); return one; };
  /** One change on a shelf: memory, then the disk with the parcel that carries it, or nothing. */
  function change(one: One, work: (s: Store) => Change): Stamp {
    if (over) throw new NotShared('over'); const had = one.life.store.seen.get(one.life.store.device) ?? '';
    try { const c = work(one.life.store), all = one.life.store.written(had); if (all.some(tooLarge)) throw new NotShared('long'); save(one.sql, one.life, one.vault.send(all) as Statement[], false); return c.at; }
    catch (e) { one.life = load(one.sql, () => one.vault.now(), tag); one.vault.reopened(); throw e; } finally { delete one.at; o.refresh(); }
  }
  const holdersOf = (one: One) => one.vault.account.holders, meOf = (one: One) => holdersOf(one).find((h) => h.me)?.id;
  const known = (one: One): Known => whoseOn({ s: one.life.store, account: one.vault.account, mine: one.sid ? mineOf(one.sid) : undefined, held: one.held, line: (x) => line(x, 80) });
  const persons = (): Thing[] => [...o.own().things('person')].filter((t) => t.id !== o.ctx().w.me && !t.with && t.state !== 'dropped');
  /** Somebody who is in and has not said who they are stands there all the same, and so does a device that nobody has spoken for: by itself. */
  const people = (one: One, { whose } = known(one)): ShelfPerson[] => {
    const rec = one.sid ? mineOf(one.sid) : undefined, all = holdersOf(one).filter((h) => h.kind === 'device').map((d) => ({ d, w: whose(d.id) }));
    return [...Map.groupBy(all, (x) => x.w.id)].map(([id, xs]) => { const { name: own, sure, says } = xs.find((x) => x.w.name)?.w ?? xs[0].w, as = rec?.[`as_${id}`], p = o.own().find(rec?.[`on_${id}`]); return { id, name: as || own, ...(as && own && as !== own ? { own } : {}), ...(p?.role === 'person' ? { is: p.id, calls: callsOf(p, persons()), nicks: [p.name, ...p.callWords ?? []].filter((n) => ![own, as || own].some((x) => bareCall(x ?? '') === bareCall(n))) } : {}), me: id === rec?.who || xs.some((x) => x.d.me), devices: xs.map((x) => x.d.id), ...(sure ? {} : { unsure: true as const, ...(says ? { says } : {}) }), ...((by) => (by?.kind === 'device' && whose(by.id).id !== id ? { through: whose(by.id).id } : {}))(one.vault.account.letInBy(xs[0].d.id)) }; });
  };
  /** Whose device wrote this field. Somebody who has left is still named by what they wrote. */
  const writer = (all: ShelfPerson[], k: Known, id: Id): ShelfPerson | undefined => {
    const device = k.wrote(id, 'role'); if (!device) return undefined; const w = k.whose(device);
    return all.find((p) => p.devices.includes(device) || p.id === w.id) ?? (w.sure ? { id: w.id, name: w.name, me: false, devices: [] } : undefined);
  };
  /** Being asked is no yes: it stands "no one yet" until they take it. Whoever has gone is asked no more. */
  const askedOf = (t: Thing & { meant?: unknown }, all: ShelfPerson[]): { asked?: ShelfPerson } => { const p = t.role === 'task' && t.state !== 'done' && !t.holder ? all.find((x) => x.id === t.meant) : undefined; return p ? { asked: p } : {}; };
  const live = (t: Thing | undefined): t is Thing => !!t && !t.gone && ROLES.has(t.role) && typeof t.name === 'string';
  /** Whoever is in can send something that opens nowhere, or have a device that does. It is said on the page of the group, as for one's own records, and nothing is left out by itself (084). */
  const stuckOf = (one: One, mine: Mine | undefined): Pick<Shelf, 'stuck'> => { if (mine?.over || !one.vault.account.vault) return {}; const { stopped: why, goOn } = one.vault.status(o.ctx()); return !why || why === 'removed' || why === 'forgotten' ? {} : { stuck: { why: why === 'broken' || why === 'update' ? why : 'fault', ...(goOn ? { goOn } : {}) } }; };
  /** What was answered holds while the same people are in, and while that answer was not taken back. */
  const unmetAll = (mine: Mine | undefined): Unmet[] => { try { const x: unknown = JSON.parse(mine?.unmet ?? '[]'); return Array.isArray(x) ? x as Unmet[] : []; } catch { return []; } };
  const unmetOf = (mine: Mine | undefined, all: ShelfPerson[]): NonNullable<Shelf['unmet']> => unmetAll(mine).filter((u) => all.every((p) => p.me || u.of.includes(p.id)) && !o.takenBack(u.turn)).map(({ name, is }) => ({ name, is }));
  const namesNow = (sid: string): string => { const mine = mineOf(sid), on = new Set(Object.entries(mine ?? {}).filter(([k, v]) => k.startsWith('on_') && v).map(([, v]) => v)), un = unmetAll(mine).map((u) => o.takenBack(u.turn)); return on.size || un.length ? JSON.stringify([persons().map((p) => [p.id, p.name, p.text, p.callWords]), un]) : ''; };
  function view(one: One): Shelf {
    // What they call people stands in their own records, which may have changed while nothing here did.
    const names = namesNow(one.sid!); if (one.at?.names === names) return one.at.view; const s = one.life.store, k = known(one), all = people(one, k), mine = mineOf(one.sid!);
    const items = [...s.things()].filter(live).map((t): ShelfItem => {
      const text = words(t.text), also = [...s.versions(t.id, 'name'), ...s.versions(t.id, 'text')].map((v) => words(v.v)).filter(Boolean), by = writer(all, k, t.id);
      return { id: t.id, role: t.role as ShelfItem['role'], name: line(t.name, LONGEST_NAME) || '…', ...(text ? { text } : {}), done: t.state === 'done', ...(t.holder === undefined ? {} : { holder: all.find((p) => p.id === t.holder) ?? null }), ...askedOf(t, all), ...(by ? { by } : {}), made: line(t.made, 16), ...(typeof t.due?.day === 'string' ? { day: line(t.due.day, 10), ...(/^\d\d:\d\d$/.test(String(t.due.at ?? '')) ? { at: t.due.at as string } : {}) } : {}), ...(also.length ? { also } : {}) };
    }).sort((a, b) => (a.made + a.id < b.made + b.id ? -1 : 1));
    const v: Shelf = { id: one.sid!, name: line(s.find(NAME)?.name ?? mine?.name, 80), ...(mine?.called ? { called: mine.called } : {}), ...(mine?.over ? { over: mine.over } : {}), people: all, items, ...((u) => (u.length ? { unmet: u } : {}))(unmetOf(mine, all)), ...((i) => (i ? { invited: i } : {}))(mine?.over ? undefined : waits.look(one.sid!)), ...((c) => (c ? { came: c } : {}))(mine?.over ? undefined : waits.came(one.sid!)), waiting: one.vault.account.vault ? one.vault.unsent() : 0, ...stuckOf(one, mine) }; one.at = { view: v, for: v.id, names }; return v;
  }

  // ---- what each device sees to by itself, whenever something has come in
  /** The person's own record of a shelf. Fields and not a whole, so that two of their devices can each write their own. What was drawn of a shelf says some of it, so it is drawn anew. */
  const note = (sid: string, set: Partial<Mine>, more: Rec[] = []): Stamp => { const old = written(sid), to = Object.fromEntries(Object.entries(set).map(([f, v]) => [wellNamed(f), v])), changed = Object.entries(to).some(([k, v]) => old?.[k] !== v); if (changed) for (const x of open.values()) delete x.at; let at = ''; if (changed || more.length) o.change((s) => { at = s.commit(o.ctx().w.me, [...more, { id: own(sid), role: 'service', name: '', by: o.ctx().w.me, via: 'said', made: o.ctx().now, ...old, ...to } as unknown as Rec]).at; }); return at; };
  /**
   * From now on these names lead to this one: on the person's own record, so that every later sentence finds them, and here, so that it is known which member that is. One change, and one Undo takes back both.
   * Whoever is on record already as Amma is that one, and no second Amma is made. Somebody else who only has the name that this member gave stays apart: a friend called Divya is not the mother.
   */
  function nameThem(one: One, id: Id, said: string[]): Stamp {
    const sid = one.sid!, all = people(one), p = all.find((x) => x.id === id), names = said.map((x) => line(x, 80).replace(/^(?:my|our|the) /i, '')).filter(Boolean), [first] = names; if (!p || p.me || !first) return '';
    const own = p.own ?? p.name, there = persons(), made = (name: string): Thing => { const as = names.find(isCallName) ?? (own && !there.some((x) => bareCall(x.name) === bareCall(own)) ? own : name); return { id: newId(), role: 'person', name: as.replace(/^\p{Ll}/u, (c) => c.toUpperCase()), by: o.ctx().w.me, via: 'said', made: o.ctx().now } as Thing; };
    const byOwn = there.filter((x) => bareCall(x.name) === bareCall(own)), rec = (p.is ? there.find((x) => x.id === p.is) : undefined) ?? names.map((n) => personCalled(there, n)).find(Boolean) ?? (byOwn.length === 1 && !byOwn[0].text ? byOwn[0] : undefined) ?? made(first), calls = withCalls(rec, [...names, own], there);
    const mine = mineOf(sid), off = Object.fromEntries(all.filter((x) => x.id !== id && x.is === rec.id).flatMap((x) => [[`on_${x.id}`, ''], [`as_${x.id}`, '']]));
    return note(sid, { ...off, [`on_${id}`]: rec.id, ...(mine?.[`as_${id}`] ? {} : { [`as_${id}`]: bareCall(rec.name) === bareCall(own) || all.some((x) => x.id !== id && bareCall(x.name) === bareCall(rec.name)) ? first : p.is ? first : rec.name }), unmet: JSON.stringify(unmetAll(mine).filter((u) => !names.some((n) => bareCall(n) === bareCall(u.name)))) }, [{ ...rec, ...(calls.length ? { callWords: calls } : {}) } as Rec]);
  }
  /** Nobody in any group is called so, or they are not in this one yet. Kept for as long as the same people are in. */
  const nobodyHas = (sid: string, name: string, is: Unmet['is'], turn?: Id): Stamp => { const mine = mineOf(sid); return note(sid, { unmet: JSON.stringify([...unmetAll(mine).filter((u) => bareCall(u.name) !== bareCall(name)), { name: line(name, 80), is, of: people(by(sid)).filter((p) => !p.me).map((p) => p.id), ...(turn ? { turn } : {}) } satisfies Unmet].slice(-50)) }); };
  /**
   * One key on paper that lets a next device in. It is made anew after somebody was taken out, because they knew the old one. Two devices may make one at the same moment, and then the
   * last one counts at the server. So the device that made it keeps it until the shelf names it, and nobody else ever makes another in its place.
   */
  async function newDoor(one: One): Promise<void> {
    const { account } = one.vault; one.sql.transaction([keep('owes', true)]); const door = await account.newPaper(), before = new Set(holdersOf(one).filter((h) => h.kind === 'paper' && !h.unsure).map((h) => h.id)); await account.wroteDown();
    const of = holdersOf(one).find((h) => h.kind === 'paper' && !h.unsure && !before.has(h.id))?.id; if (of) one.sql.transaction([keep('made', { of, door }), keep('owes', false)]); hang(one);
  }
  /** The key I made is the one that counts, and the shelf does not say so yet. */
  const hang = (one: One): void => { const made = kept<{ of: Id; door: string }>(one.sql, 'made'); if (!made || !holdersOf(one).some((h) => h.id === made.of) || (doorOf(one) === made.door)) return; const who = mineOf(one.sid!)?.who ?? own(one.sid!); change(one, (s) => s.commit(who, [{ id: DOOR, role: 'service', name: DOOR, by: who, via: 'said', made: now(one), door: made.door } as unknown as Rec])); };
  const doorOf = (one: One): string | undefined => { const d = (one.life.store.find(DOOR) as { door?: unknown } | undefined)?.door; return typeof d === 'string' && d.length < 200 ? d : undefined; };
  async function tend(one: One): Promise<void> {
    const { account } = one.vault; if (!account.vault || !one.sid) return;
    // Stopped between coming in and saying who it is.
    const as = list().find((x) => x.n === one.n)?.as; if (as !== undefined && !o.own().get(own(one.sid)) && one.vault.heard()) person(one, one.sid, as);
    let mine = mineOf(one.sid); const id = meOf(one), said = one.vault.status(o.ctx()).stopped;
    if (said === 'removed' || said === 'forgotten') {
      // It had just come in, and had not told anybody yet whose it is. It comes in again with the next key.
      if (said === 'removed' && kept<boolean>(one.sql, 'fresh')) { drop(one.n); return; }
      // Said by a device that is still this person's. One that was lost is thrown out too, and says nothing about them.
      const at = o.holders(); if (mine && !mine.over && at?.all.includes(at.me)) note(one.sid, { over: 'out' }); return;
    }
    if (!mine || !id || !one.vault.heard()) return; const s = one.life.store;
    if (mine.over) { if (!one.vault.unsent()) one.vault.stop(); return; }
    keyed(one, mine); mine = mineOf(one.sid)!; speak(one, mine); if (kept<boolean>(one.sql, 'fresh') && !one.vault.unsent()) one.sql.transaction([keep('fresh', false)]);
    if (kept<boolean>(one.sql, 'owes') || (!holdersOf(one).some((h) => h.kind === 'paper' && !h.unsure) && (holdersOf(one).find((h) => h.kind === 'device')?.me || account.now() - (account.told.findLast((x) => x.did === 'remove')?.at ?? Infinity) > HALF_HOUR))) await newDoor(one); else hang(one);
    // A group from before: its key went out in a change that nobody could take. It is made anew once, because the same one would be no change and would not go out again.
    const w = written(one.sid)!, ill = Object.keys(w).filter((f) => ILL.test(f) && !(wellNamed(f) in w)); if (ill.some((f) => f.startsWith('dev_'))) await newDoor(one); if (ill.length) note(one.sid, Object.fromEntries(ill.map((f) => [f, w[f]])) as Partial<Mine>);
    greet(one); const door = doorOf(one), name = line(s.find(NAME)?.name, 80), at = o.holders(); note(one.sid, { ...(door ? { door } : {}), ...(name ? { name } : {}), ...(at ? { [`dev_${at.me}`]: id } : {}), ...learnt(one) });
    // Somebody who has gone, and a device of one's own that was taken out of one's own vault: they go from here too.
    const k = known(one), left = people(one, k).filter((p) => !p.me && !p.unsure && k.left(p.id, p.devices)).flatMap((p) => p.devices), gone = left.length ? [...left, ...k.with(left)] : k.strange();
    const lost = !at ? [] : Object.entries(mineOf(one.sid)!).filter(([k, v]) => k.startsWith('dev_') && typeof v === 'string' && v !== id && !at.all.includes(k.slice(4)) && holdersOf(one).some((h) => h.id === v)).map(([, v]) => v as Id);
    if (gone.length || lost.length) await out(one, [...gone, ...lost]);
  }
  /** Each person has a key of their own here, which lies in their own vault, and is called by it. Somebody from the version before gets one, and two of their devices that begin in the same moment make the same. */
  function keyed(one: One, mine: Mine): void {
    const sid = one.sid!, made = mine.key ? unb64(mine.key) : o.alike(`person ${sid}`); if (!made) return; const key = b64(made as Uint8Array<ArrayBuffer>), who = WHO + personOf(made as Uint8Array<ArrayBuffer>);
    note(sid, { key, who, self: mine.self ?? line(one.life.store.find(mine.who)?.name, 80), ...(mine.who === who ? {} : { [`was_${mine.who}`]: true }) });
  }
  /** What stands on the shelf about this person and each of their devices, written again where it is not so. What others were to know by the name before is hung on this one. */
  function speak(one: One, mine: Mine): void {
    const id = meOf(one)!, s = one.life.store, { who, self = '' } = mine, me = { by: who, via: 'said' as const, made: now(one) }, recs: Rec[] = [], k = known(one), { account } = one.vault, at = o.holders(), put = (r: object) => { recs.push({ role: 'service', name: '', ...me, ...r } as unknown as Rec); };
    if (!mine.key) { if (s.find(DEV + id)?.about !== who) change(one, (x) => x.commit(who, [{ role: 'service', name: '', ...me, id: DEV + id, about: who } as Rec])); return; }
    // Another one's word that this person has left is taken away. Their own stands.
    const p = s.find(who), by = p?.state === 'dropped' ? k.wrote(who, 'state') : undefined; if (p?.role !== 'person' || p.name !== self || (by && k.whose(by).id !== who)) { const { state: _, ...rest } = p ?? {} as Thing; put({ ...rest, id: who, role: 'person', name: self }); } if (s.find(DEV + id)?.about !== who) put({ id: DEV + id, about: who });
    const key = unb64(mine.key), { ring } = account.lock.ring, says = (device: Id, more: Partial<Says>) => { put({ id: YES + device, about: who, as: self, sig: saysTheirs(key, ring, device, self), ...more }); }, fits = (device: Id) => { const w = k.word(device); return w?.who === who && w.as === self ? w : undefined; };
    if (!fits(id)?.both) says(id, { ok: account.saysMine(who.slice(WHO.length), self) });
    for (const [f, d] of Object.entries(mine)) if (f.startsWith('dev_') && typeof d === 'string' && d !== id && at?.all.includes(f.slice(4)) && holdersOf(one).some((h) => h.id === d) && !fits(d)) says(d, {});
    const old = (x: unknown) => typeof x === 'string' && x !== who && !!mine[`was_${x}`]; for (const t of [...s.things()].filter(live) as Asking[]) if (old(t.holder) || old(t.meant)) recs.push({ ...t, ...(old(t.holder) ? { holder: who } : {}), ...(old(t.meant) ? { meant: who } : {}) } as unknown as Rec);
    if (recs.length) change(one, (x) => x.commit(who, recs));
  }
  /** Whose device each of the others is, kept in this person's own vault from the moment it is known. What they call somebody goes along when that one gets a key. */
  function learnt(one: One): Partial<Mine> {
    const mine = mineOf(one.sid!)!, k = known(one), set: Partial<Mine> = {}; for (const h of holdersOf(one)) {
      if (h.kind !== 'device' || h.me) continue; const w = k.whose(h.id); if (!w.sure || w.id === mine.who) continue; if (mine[`is_${h.id}`] !== w.id) set[`is_${h.id}`] = w.id; if (w.name && !mine[`nm_${w.id}`]) set[`nm_${w.id}`] = w.name;
      const was = mine[`is_${h.id}`], as = was && was !== w.id ? mine[`as_${was}`] : undefined; if (as && mine[`as_${w.id}`] === undefined) set[`as_${w.id}`] = as;
    } return set;
  }
  /**
   * The one who came in by a link that was meant for somebody: as soon as it is known whose device that is, they stand here by the name they were given, and are asked for what waited. It goes by the very
   * device that this phone let in. It is kept on this device alone, and somebody else who comes in meanwhile is asked for nothing.
   */
  function greet(one: One): void {
    const all = kept<(Wanted & { device: Id })[]>(one.sql, 'wanted'); if (!all?.length) return; const there = people(one);
    const left = all.filter(({ device, as, of }) => {
      if (!holdersOf(one).some((h) => h.id === device)) return false; const p = there.find((x) => !x.me && !x.unsure && x.devices.includes(device)); if (!p) return true;
      if (as && !there.some((x) => x.name.toLowerCase() === as.toLowerCase())) nameThem(one, p.id, [as]);
      const waits = view(one).items.filter((t) => of.includes(t.id) && waitsThere(t)).map((t) => ({ ...one.life.store.find(t.id)!, meant: p.id }) as Asking as Thing); if (waits.length) change(one, (s) => s.commit(mineOf(one.sid!)!.who, waits)); return false;
    }); if (left.length !== all.length) one.sql.transaction([keep('wanted', left)]);
  }
  /** Taken out in one step with every key on paper that they may know. The key of the shelf changes with it. Whoever leaves, leaves it whole. */
  async function out(one: One, ids: Id[], whose?: Id): Promise<void> {
    const { account } = one.vault; await account.refresh();
    // Only devices of people hold the key of a group, and its one key on paper. Looked up in the ring itself and anew for each try, because another device may change it at the same moment.
    const who = (): Id[] => { const { members } = account.lock.ring, k = known(one), named = [...ids, ...(whose ? people(one, k).find((p) => p.id === whose && !p.me)?.devices ?? [] : [])], odd = k.strange(), gone = new Set((named.some((id) => members.has(id)) || odd.length ? [...named, ...odd, ...k.with([...named, ...odd])] : []).filter((id) => members.has(id))); return gone.size ? [...gone, ...[...members.values()].filter((m) => m.kind !== 'device' && !gone.has(m.id)).map((m) => m.id)] : []; };
    if (!who().length) return; one.sql.transaction([keep('owes', true)]); await account.remove(who); await newDoor(one); await one.vault.go();
  }
  /** Shelves of this person that this device is not on yet: it lets itself in with the key in their own records. */
  async function enter(): Promise<void> {
    for (const t of [...o.own().things('service')] as Mine[]) {
      const sid = t.id.startsWith('shelf:') ? t.id.slice(6) : ''; if (!sid || t.over || t.gone || typeof t.door !== 'string' || list().some((x) => x.sid === sid)) continue;
      const n = next(); put([...list(), { n }]); let one: One | undefined;
      try { one = await begin(n); if (!await one.vault.account.enterWithPaper(t.door) || sidOf(one) !== sid) { drop(n); continue; } } catch (e) { if (open.has(n)) drop(n); throw e; }
      settled(one, sid); one.sql.transaction([keep('fresh', true)]); await one.vault.go(); if (one.vault.heard()) await tend(one).catch(() => {}); await one.vault.go();
    }
  }
  const settled = (one: One, sid: string) => { one.sid = sid; put(list().map((x) => { const { said: _, until: __, yes: ___, ...rest } = x; return x.n === one.n ? { ...rest, sid } : x; })); };
  /** Whatever changes who may open a shelf goes one after the other, or two of this device's own steps would each make a key at the same moment. */
  let last: Promise<unknown> = Promise.resolve(); const turn = <T>(work: () => Promise<T>): Promise<T> => { const p = last.then(work, work); last = p.catch(() => {}); return p; };
  let tending: Promise<void> | undefined, again = false;
  /** One round at a time. What cannot be done now, without a connection for example, is tried with the next thing that comes in. */
  const tendAll = (): Promise<void> => tending ??= turn(async () => { do { again = false; for (const one of [...open.values()]) if (!over) await tend(one).catch(() => {}); if (!over) await enter().catch(() => {}); if (!over) await waits.round().catch(() => {}); } while (again && !over); }).finally(() => { tending = undefined; });
  const tendSoon = () => { if (tending) again = true; else queueMicrotask(() => { if (!over) void tendAll(); }); };
  const person = (one: One, sid: string, name: string, more: Rec[] = []): void => { const key = o.random(32) as Uint8Array<ArrayBuffer>, who = WHO + personOf(key); note(sid, { who, key: b64(key), self: line(name, 80), door: doorOf(one) ?? '' }); if (more.length) change(one, (s) => s.commit(who, more.map((r) => ({ ...r, by: who }) as Rec))); speak(one, mineOf(sid)!); };
  const ready = (sid: string): { one: One; who: Id } => { const one = by(sid), mine = mineOf(sid); if (!mine || mine.over) throw new NotShared('over'); return { one, who: mine.who }; };
  const token = (sid: string, at: Stamp) => (at ? `${own(sid)}:${at}` : '');

  const admits = async (one: One, wanted: Wanted | undefined, work: () => Promise<void>): Promise<void> => { const had = new Set(holdersOf(one).map((h) => h.id)); await work(); const came = holdersOf(one).filter((h) => h.kind === 'device' && !had.has(h.id)); if (wanted && came.length === 1) one.sql.transaction([keep('wanted', [...kept<unknown[]>(one.sql, 'wanted') ?? [], { ...wanted, device: came[0].id }])]); };
  const offers = (one: One, more: Partial<Offer> = {}): Offer => ({ from: mineOf(one.sid!)?.self ?? one.life.store.find(mineOf(one.sid!)!.who)?.name ?? '', shelf: view(one).name, things: view(one).items.length, ...more });
  const arrives = async (one: One, name: string, shelf: string): Promise<string> => { const sid = sidOf(one); settled(one, sid); await one.vault.go(); note(sid, { name: line(one.life.store.find(NAME)?.name ?? shelf, 80) }); person(one, sid, name); await one.vault.go(); return sid; };
  const waits = waitsOf({ sql: o.sql, clock: o.clock, random: o.random, refresh: o.refresh, over: () => over, wait: o.wait ?? ((ms) => new Promise((yes) => { setTimeout(yes, ms); })), after: (ms, f) => (o.clockwork ? o.clockwork.after(ms, f) : setTimeout(f, ms)), most: MOST_PEOPLE,
    all: () => [...open.values()], list, put, begin, next, drop, mineOf, note, people, turn, says: (one, secret, until, print) => linkOf('', secret, offers(one, { until, print: print as Uint8Array<ArrayBuffer> })).split('#')[1], read: readLink, admits, arrives, No: NotShared });

  return {
    /** Opens what is on this device, after the first day stands there: one after the other, with room for everything else between two of them. Nobody waits for a connection here: what is new, and
     *  what this device is not on yet, comes behind it. */
    async start(): Promise<void> {
      for (const { n, sid, said } of list()) { if (open.has(n)) continue; await new Promise<void>((yes) => { setTimeout(yes, 0); }); if (over) return; const one = await begin(n, sid); if (!one.vault.account.vault) { if (said === undefined) drop(n); continue; } if (!sid) settled(one, sidOf(one)); if (!mineOf(one.sid!)?.over || one.vault.unsent()) void one.vault.go().catch(() => {}); }
      tendSoon();
    },
    all: (): Shelf[] => [...open.values()].filter((x) => x.sid && mineOf(x.sid)).map(view),
    /** One group more. Whoever is in makes it by themselves (`shelf` in protocol.ts). */
    async make(name: string, from: string): Promise<string> {
      // One that was given and not used yet is taken first, or a lost connection would cost one of eight.
      const had = kept<{ code: string; at: number }>(o.sql, 'shelfcode'), code = had && o.clock() - had.at < 72_000_000 ? had.code : await o.code(); if (!code) throw new NotShared('full'); o.sql.transaction([keep('shelfcode', { code, at: had?.code === code ? had.at : o.clock() })]);
      const spent = () => { o.sql.transaction([{ sql: "DELETE FROM kept WHERE k = 'shelfcode'" }]); }, n = next(); put([...list(), { n, as: from }]); const one = await begin(n); try { await one.vault.account.begin(code); } catch (e) { if (!one.vault.account.vault) drop(n); if ((e as { why?: string }).why !== 'code') throw e; spent(); throw new NotShared('code'); }
      spent();
      const sid = sidOf(one); settled(one, sid); note(sid, { name: line(name, 80), door: '' }); person(one, sid, from, [{ id: NAME, role: 'group', name: line(name, 80), by: own(sid), via: 'said', made: now(one) } as Rec]);
      await one.vault.go(); await turn(() => tend(one)); if (!doorOf(one)) throw new NotShared('none'); await one.vault.go(); return sid;
    },
    /** Lets one person in. `link` is to be shown or sent at once; `meeting` comes when somebody has opened it, and then both see the same digits. */
    async invite(sid: string, base: string, stop?: AbortSignal, wanted?: Wanted): Promise<{ link: string; meeting: Promise<Meeting> }> {
      const { one } = ready(sid); if (people(one).filter((p) => !p.unsure).length >= MOST_PEOPLE) throw new NotShared('many'); const secret = newLinkSecret();
      return { link: linkOf(base, secret, offers(one)), meeting: one.vault.account.linkOther(secret, stop).then((m) => ({ digits: m.digits, async yes() {
        await turn(() => admits(one, wanted, () => m.letIn())); await one.vault.go();
      }, no: () => m.refuse() })) };
    },
    /** A link that waits for a day, and the other side of it (shelf-waits.ts). */
    day: { ...waits, invite: (sid: string, base: string, anew: boolean, wanted?: Wanted) => waits.invite(ready(sid).one, base, anew, wanted), takeBack: async (sid: string) => waits.takeBack(ready(sid).one), digits: (of: string | number, stop: AbortSignal) => waits.digits(typeof of === 'number' ? of : ready(of).one.n, stop), settles: (sid: string, stop: AbortSignal) => waits.settles(ready(sid).one, stop), agree: (sid: string, seen: string) => waits.agree(ready(sid).one, seen) },
    /** The other side of it. `yes` waits until they have been let in, and answers with the shelf. */
    async join(link: string, name: string, stop?: AbortSignal): Promise<{ digits: string; yes(): Promise<string>; no(): void }> {
      const read = readLink(link); if (!read) throw new NotShared('link'); const n = next(); put([...list(), { n, as: name }]); const one = await begin(n);
      try {
        const m = await one.vault.account.linkHere(read.secret as Uint8Array<ArrayBuffer>, stop);
        return { digits: m.digits, no() { if (open.has(n) && !one.vault.account.vault) drop(n); }, async yes() { try { await m.come(); } catch (e) { drop(n); throw e; } return arrives(one, name, read.offer.shelf); } };
      } catch (e) { drop(n); throw e; }
    },
    /** Something new, or a copy of something of one's own: only what stands in `SHARED` is taken, whatever else is handed in. */
    add(sid: string, things: Asking[]): string {
      const { one, who } = ready(sid), as = newId(), recs = things.map((t, i) => { const x = Object.fromEntries(SHARED.flatMap((f) => (t[f] === undefined ? [] : [[f, t[f]]]))) as Asking; if (!ROLES.has(x.role ?? '')) x.role = 'note'; if (!x.name?.trim()) throw new NotShared('none'); if (x.name.length > LONGEST_NAME || (x.text?.length ?? 0) > LONGEST_TEXT) throw new NotShared('long'); if (x.role === 'task') { x.state ??= 'open'; x.holder = null; if (!people(one).some((p) => !p.me && p.id === x.meant)) delete x.meant; } else { delete x.holder; delete x.meant; } return { ...x, id: `${as}${String(i).padStart(3, '0')}`, by: who, via: 'said', made: now(one) } as Rec; });      // in the order they were said, on every device
      return token(sid, change(one, (s) => s.commit(who, recs)));
    },
    /** Asks one person by name to take it. Their phone may ring for that, and for nothing else (docs/decisions/212). */
    ask(sid: string, id: Id, of: Id): string { const { one, who } = ready(sid), t = one.life.store.find(id); if (!live(t) || t.role !== 'task' || !people(one).some((p) => !p.me && p.id === of)) throw new NotShared('none'); return token(sid, change(one, (s) => s.commit(who, [{ ...t, meant: of } as Asking as Thing]))); },
    /** `take`: I do it. `give`: nobody has it. Whichever it is, whoever was asked has their answer. */
    mark(sid: string, id: Id, how: 'done' | 'open' | 'take' | 'give'): string { const { one, who } = ready(sid), t = one.life.store.find(id); if (!live(t)) throw new NotShared('none'); return token(sid, change(one, (s) => s.commit(who, [{ ...t, meant: undefined, ...(how === 'done' || how === 'open' ? { state: how } : { holder: how === 'take' ? who : null }) } as Asking as Thing]))); },
    edit(sid: string, id: Id, set: { name?: string; text?: string }): string { const { one, who } = ready(sid), t = one.life.store.find(id); if (!live(t)) throw new NotShared('none'); if ((set.name?.length ?? 0) > LONGEST_NAME || (set.text?.length ?? 0) > LONGEST_TEXT) throw new NotShared('long');
      return token(sid, change(one, (s) => { const said = Object.entries(set).filter(([, v]) => v !== undefined); return said.some(([f]) => s.versions(id, f).length) ? s.settleAll(who, id, Object.fromEntries(said)) : s.commit(who, [{ ...t, ...set }]); })); },      // of two that were written apart the one they chose stands, also when it is the one on top. One change, or Undo would take back half of it
    /** Off the shelf for everybody. What somebody has read they have read. */
    forget(sid: string, id: Id): void { const { one, who } = ready(sid); if (!live(one.life.store.find(id))) throw new NotShared('none'); change(one, (s) => s.forget([id], who)); },
    /** The change that `add`, `mark` or `edit` answered with. */
    undo(change_: string): boolean { if (change_.includes('|')) return change_.split('|').reverse().map((x) => this.undo(x)).some(Boolean); const m = /^shelf:([\w-]{16}):(.+)$/.exec(change_); if (!m) return false; const { one, who } = ready(m[1]); if (m[2].startsWith('me:')) { let did = false; o.change((x) => { did = !!x.undo(m[2].slice(3), o.ctx().w.me).change; }); delete one.at; return did; } return !!change(one, (s) => s.undo(m[2], who).change); },
    /** What this person calls it for themselves: "home". Empty takes it away. It stays in their own vault. */
    call(sid: string, as: string): void { if (!mineOf(sid)) throw new NotShared('none'); note(sid, { called: line(as, 80) }); for (const x of open.values()) delete x.at; },
    /** What this person calls one of the others for themselves: "sister". Empty takes it away. It stays in their own vault too. */
    callOne(sid: string, who: Id, as: string): void {
      const one = by(sid), p = people(one).find((x) => x.id === who), names = as.split(/[,\n]/).map((x) => line(x, 80)).filter(Boolean); if (!mineOf(sid) || !p || p.me) throw new NotShared('none');
      // What is taken off the list leads to them no more. The person on record stays.
      const rec = p.is ? o.own().find(p.is) : undefined, left = (rec?.callWords ?? []).filter((w) => names.some((n) => bareCall(n) === bareCall(w))), keeps = rec && names.some((n) => bareCall(n) === bareCall(rec.name)); if (rec) { const { callWords: _, ...bare } = rec; note(sid, { [`as_${who}`]: keeps ? names[0] : '', ...(keeps ? {} : { [`on_${who}`]: '' }) } as object, [{ ...bare, ...(keeps && left.length ? { callWords: left } : {}) } as Rec]); } else note(sid, { [`as_${who}`]: '' } as object);
      if (names.length) nameThem(one, who, names);
    },
    /** "Who is Amma?" was answered: this one. Gives the change, for its Undo. */
    named(sid: string, who: Id, as: string): string { const { one } = ready(sid), at = nameThem(one, who, [as]); return at && `${own(sid)}:me:${at}`; },
    /** Or it was nobody here. */
    unmet(sid: string, name: string, is: Unmet['is'], turn?: Id): string { ready(sid); const at = nobodyHas(sid, name, is, turn); return at && `${own(sid)}:me:${at}`; },
    /** For good, on this device alone, and only of a shelf that is over. */
    /** `without`: go on without the piece that does not open. The others are asked to write everything down afresh, and what was in it comes with that if one of them has it. Otherwise it is only looked at once more. True: copying goes on. */
    async goOn(sid: string, without: boolean): Promise<boolean> { const one = by(sid); try { return (without ? await one.vault.goOn() : await one.vault.again()) && !stuckOf(one, mineOf(sid)).stuck; } finally { delete one.at; o.refresh(); } },
    letGo(sid: string): void { const one = by(sid); if (!mineOf(sid)?.over) throw new NotShared('none'); drop(one.n); o.change((s) => { s.forget([own(sid)], o.ctx().w.me); }); },
    /** `who`: a person, or one of their devices: whoever has just come in has not said yet who they are. */
    async takeOut(sid: string, who: Id): Promise<void> { const { one } = ready(sid), p = people(one).find((x) => x.id === who || x.devices.includes(who)); if (!p || p.me) throw new NotShared('none'); await turn(() => out(one, p.devices, p.id)); },
    /** What stood there stays to be read. The others' devices take this person's out when they hear of it. The last one there deletes the shelf at the server. */
    async leave(sid: string): Promise<void> {
      const { one, who } = ready(sid); await waits.leaves(one); await one.vault.account.refresh().catch(() => {}); if (people(one).length === 1) await one.vault.account.erase(); else { const { key } = mineOf(sid)!; change(one, (s) => s.commit(who, [{ ...s.find(who)!, state: 'dropped' }, ...(key ? [{ id: BYE + who, role: 'service', name: '', by: who, via: 'said', made: now(one), sig: saysLeft(unb64(key), one.vault.account.lock.ring.ring) } as unknown as Rec] : [])])); }
      note(sid, { over: 'left' }); await one.vault.go().catch(() => {});
    },
    /** For a test alone: what a changed app could write. */
    raw(sid: string, recs: Rec[]): void { const { one, who } = ready(sid); change(one, (s) => s.commit(who, recs)); },
    /** For the tests and for whoever waits: everything sent, taken in and seen to. */
    async round(): Promise<void> { await turn(() => waits.round(true)); for (const one of open.values()) if (one.sid && !mineOf(one.sid)?.over) await one.vault.go().catch(() => {}); await tendAll(); for (const one of open.values()) if (one.sid && !mineOf(one.sid)?.over) await one.vault.go().catch(() => {}); },
    wake(): void { for (const one of open.values()) if (one.sid && !mineOf(one.sid)?.over) void one.vault.go().catch(() => {}); tendSoon(); },
    /** What a closed phone may hold of each group that is open here: enough to see that this person was asked by name. */
    watched(): Omit<Watched, 'title' | 'text' | 'go'>[] { return [...open.values()].flatMap((one) => { const mine = one.sid ? mineOf(one.sid) : undefined, r = mine && !mine.over ? one.vault.reading() : undefined; return r ? [{ id: one.sid!, space: b64(r.space), token: r.token, after: r.after, epoch: r.epoch, key: b64(r.key), who: mine!.who, asked: view(one).items.filter((t) => t.asked?.me).map((t) => t.id) }] : []; }); },
    stop(): void { over = true; for (const one of open.values()) one.vault.stop(); },
    end(): void { over = true; for (const one of open.values()) one.vault.end(); },
  };
}
