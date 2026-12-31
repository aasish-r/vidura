// A phone whose app is closed sets its alarms from a list, and hears of no change by itself. So every other device of the person leaves the whole list for it at the vault, locked to that one phone (docs/decisions/248).
// The phone takes it only when it knows all that the phone knew already. What rings is reckoned here from the same records, exactly as the phone's own page does it.
import { addDays, canon, type Day, type Id, instant, type Store, today as dayToday, type Thing, type World, wall, wallAt } from '@vidura/core';
import { b64, equal, rand, unb64 } from '@vidura/crypto';
import { lockList } from '@vidura/sync/push-lock';
import { LIMITS } from '@vidura/sync/protocol';
import { agendaOf } from './agenda.ts';
import { createFormat } from './format.ts';
import { listed } from './hush.ts';
import { doseKey } from './open-hour.ts';
import { liveOnes } from './opens.ts';
import type { Done } from './api.ts';
import type { Agenda } from './phone.ts';
import type { Vault } from './vault.ts';
import type { Ctx } from './views/types.ts';

/** What a phone wrote down about itself. `key`, `auth`: its own half stays in it. `salt`: what is told to the server is made with it, so that it says nothing. */
export interface Wakes { key: string; auth: string; salt: string; zone: string; locale: string }
/** Not under the name that browsers have: an older version would leave a browser's hours for a phone. */
export const WAKES = 'wakes:', wakesId = (holder: Id): Id => `${WAKES}${holder}`;
/** What a list says beside what rings. `seen`: the newest change that its writer had read, of each device. `got`: whoever gives this back has opened it. */
export interface Left { v: 1; got: string; seen: Record<string, string>; agenda: Omit<Agenda, 'focus' | 'places'> }
const text = (v: unknown): v is string => typeof v === 'string' && v.length > 0 && v.length < 300, HOUR = 3_600_000;
/** So near a change has to be that a sleeping phone is woken for it. Any other it hears when Android next lets it look, which is within six hours. */
export const SOON = 8 * HOUR;

export function phones(c: Ctx): { holder: Id; wakes: Wakes }[] {
  return c.s.things('service').flatMap((t) => { const r = t.id.startsWith(WAKES) ? (t as Thing & { rings?: Partial<Wakes> }).rings : undefined; return r && [r.key, r.auth, r.salt, r.zone, r.locale].every(text) ? [{ holder: t.id.slice(WAKES.length), wakes: r as Wakes }] : []; });
}
/** These records as that phone's own page would see them, at this minute or at the one that is given. What only this device knows (`doubts`) stays out. */
function seenThere(c: Ctx, r: Wakes, at?: (today: string) => number): Ctx {
  const { doubts: _, ...rest } = c, w0: World = { ...c.w, zone: r.zone }, now = at ? at(dayToday(w0)) : w0.now, w: World = { ...w0, now }; return listed({ ...rest, w, f: createFormat(r.locale), today: dayToday(w), now: wallAt(now, r.zone), place: { kind: 'phone' } });
}
/** Whether two lists say the same must not hang on the minute in which they were made, or each ring that passes would be news. So both are reckoned as of the morning. */
const steady = (c: Ctx, r: Wakes): string => { const a = agendaOf(seenThere(c, r, (today) => instant(wall(today, '04:00'), r.zone))); return JSON.stringify([a.entries, a.over]); };
const sum = async (what: string): Promise<Uint8Array<ArrayBuffer>> => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(what)));
/** The number of a list, and the sign that somebody has opened it. The server learns the first, and hears the second only from the phone. */
export async function marksOf(c: Ctx, r: Wakes): Promise<{ mark: Uint8Array<ArrayBuffer>; got: Uint8Array<ArrayBuffer> }> { const s = steady(c, r); return { mark: (await sum(`${r.salt} mark ${s}`)).slice(0, 8), got: (await sum(`${r.salt} got ${s}`)).slice(0, 16) }; }
/** The list itself. One that is longer than the server takes loses its far end, and says there that the app has to be opened. */
export function listFor(c: Ctx, r: Wakes): Left['agenda'] { const { entries, over, rang } = agendaOf(seenThere(c, r)); return { entries, over, rang }; }

export interface Leaving { /** Something may have changed. Looks once this device has everything the others wrote. */ look(): void; idle(): Promise<void>; stop(): void }
interface Known { mark: string; got: boolean; /** What this device had read when it left it. Empty: another device left it. */ seen: string; at: number; /** How often it was asked since, and when it is asked again. */ asks: number; next: number; hours: Map<string, number> }
/** After leaving a list it is asked whether the phone has it: soon, and then ever more seldom. */
const AGAIN = [3_000, 10_000, 30_000, 120_000, 600_000], REPEAT = 6 * HOUR, ANEW = 60_000;
/** `rings`: a phone holds a list with these medicines in it. `after`: a timer, for tests. */
export function listing(o: { vault: () => Vault | undefined; ctx: () => Ctx; ready: () => boolean; me: () => Id | undefined; rings: (holder: Id, medicines: string[]) => void; after?: (ms: number, then: () => void) => () => void }): Leaving {
  const known = new Map<Id, Known>(); let busy: Promise<void> | undefined, again = false, over = false, end = () => {}, rest = 0;
  const after = o.after ?? ((ms: number, then: () => void) => { const t = setTimeout(then, ms); (t as { unref?(): void }).unref?.(); return () => { clearTimeout(t); }; });
  const seenBy = (c: Ctx): Record<string, string> => Object.fromEntries([...c.s.seen].sort(([a], [b]) => (a < b ? -1 : 1)));
  const one = async (v: Vault, holder: Id, r: Wakes): Promise<number | undefined> => {
    const dev = v.devOf(holder); if (dev === undefined || holder === o.me()) return undefined;
    const was = known.get(holder), old = (n: number) => v.now() - was!.at >= n, m0 = await marksOf(o.ctx(), r);
    // The same list, and the phone has it, or could not have fetched it so far.
    if (was && was.mark === b64(m0.mark) && !old(REPEAT) && (was.got || (v.now() < was.next && (!old(ANEW) || was.seen === JSON.stringify(seenBy(o.ctx())))))) return was.got ? undefined : was.next - v.now();
    // Somebody may have moved it a moment ago on another device. So everything is taken in first, and only then it is reckoned what is written.
    await v.go(); if (!o.ready()) return undefined; const c = o.ctx(), { mark, got } = await marksOf(c, r), name = b64(mark), seen = seenBy(c), all = JSON.stringify(seen), there = await v.leave({ dev }); if (!there) return undefined;
    const agenda = listFor(c, r), hours = new Map(agenda.entries.map((e) => [e.id, e.at])), same = equal(there.mark, mark);
    if (same && equal(there.got, got)) {
      known.set(holder, { mark: name, got: true, seen: all, at: v.now(), asks: 0, next: v.now() + AGAIN[0], hours }); const { today } = seenThere(c, r); o.rings(holder, liveOnes(c.s, today).map(doseKey).sort()); return undefined;
    }
    // It lies there and was not taken. The phone may only not have looked yet. Or it knew something that the writer had not read: then it takes the next one, from a device that has read more by now.
    if (same && (!was || was.mark !== name)) { known.set(holder, { mark: name, got: false, seen: '', at: v.now(), asks: 0, next: v.now() + AGAIN[0], hours }); return AGAIN[0]; }
    if (same && was && (was.seen === all || !old(ANEW)) && !old(REPEAT)) { const asks = was.asks + 1, wait = AGAIN[asks] ?? HOUR; known.set(holder, { ...was, asks, next: v.now() + wait }); return wait; }
    const before = was?.hours, now = v.now(), near = (at: number | undefined) => at !== undefined && at < now + SOON && at > now - 3 * HOUR;
    const soon = !before || [...new Set([...before.keys(), ...hours.keys()])].some((id) => before.get(id) !== hours.get(id) && (near(before.get(id)) || near(hours.get(id))));
    let body = await lockList(JSON.stringify({ v: 1, got: b64(got), seen, agenda } satisfies Left), { key: unb64(r.key), auth: unb64(r.auth) }); for (let n = agenda.entries.length; body.length > LIMITS.list && n > 1;) { n = Math.floor(n / 2); body = await lockList(JSON.stringify({ v: 1, got: b64(got), seen, agenda: { ...agenda, entries: [...agenda.entries.slice(0, n), ...agenda.entries.slice(n).filter((e) => e.id.startsWith('open/'))] } } satisfies Left), { key: unb64(r.key), auth: unb64(r.auth) }); }
    if (!o.ready() || !await v.leave({ dev, mark, body, soon })) return undefined; known.set(holder, { mark: name, got: false, seen: all, at: v.now(), asks: 0, next: v.now() + AGAIN[0], hours }); return AGAIN[0];
  };
  const run = async () => {
    let next: number | undefined; do { again = false; next = undefined; const v = o.vault(); if (!v || !o.ready() || v.now() < rest) return; for (const p of phones(o.ctx())) try { const ms = await one(v, p.holder, p.wakes); if (ms !== undefined) next = Math.min(next ?? Infinity, ms); } catch { rest = v.now() + ANEW; /* no connection, or the day's allowance: with the first change after a minute */ } } while (again);
    end(); if (next !== undefined && !over) end = after(Math.max(500, next), look);
  };
  const look = () => { if (over) return; if (busy) { again = true; return; } busy = run().finally(() => { busy = undefined; if (again) look(); }); };
  return { look, async idle() { while (busy) await busy; }, stop() { over = true; end(); } };
}

type Change = (work: () => void) => void;
/** That phone has a list with these medicines in it, so it rings for them, and no browser does. It would say so itself when it is next opened. `rang`: the day on which this was last seen, once a week at most. */
export const held = (store: () => Store | undefined, change: Change, me: Id, today: () => string) => (holder: Id, medicines: string[]): void => {
  const s = store(), t = s?.find(`holder:${holder}`) as (Thing & { rings?: 'no' | string[]; rang?: string }) | undefined, day = today(); if (!s || !t || !Array.isArray(t.rings)) return;
  if (canon(t.rings) !== canon(medicines) || (medicines.length && (t.rang ?? '') < addDays(day as Day, -7))) try { change(() => { s.commit(me, [{ ...t, rings: medicines, rang: day } as Thing]); }); } catch { /* the disk is full: with the next list */ }
};
/** This phone says where it is reached, and with which key what is left for it is locked. It is no question to anybody: whoever let the phone ring wants it to ring for what was said elsewhere too. */
export async function wakeHere(at: { url: string; key: Uint8Array; auth: Uint8Array } | null | undefined, o: { v: Vault; mine: Id; store: () => Store; change: Change; me: Id; now: string; zone: string; locale: string }): Promise<Done> {
  const id = wakesId(o.mine), old = o.store().find(id) as (Thing & { rings?: Wakes }) | undefined;
  if (at === undefined) { const key = await o.v.pushKey(); return key ? { ok: true, key } : { ok: false }; }
  if (at === null) { if (old) { o.change(() => { o.store().commit(o.me, [{ id, gone: true }]); }); await o.v.reach(null); } return { ok: true }; }
  // Without an address at Google it is not woken, and looks by itself.
  if (!await o.v.reach(at.url || null)) return { ok: false }; const key = b64(at.key), auth = b64(at.auth), was = old?.rings;
  if (was?.key !== key || was.auth !== auth || was.zone !== o.zone || was.locale !== o.locale) { const rings: Wakes = { key, auth, salt: b64(rand(12)), zone: o.zone, locale: o.locale }; o.change(() => { o.store().commit(o.me, [{ id, role: 'service', name: WAKES.slice(0, -1), by: o.me, via: 'said', made: o.now, rings } as Thing & { rings: Wakes }]); }); }
  const token = o.v.reading()?.token; return { ok: true, ...(token ? { token } : {}) };
}
