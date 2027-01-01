// A page that is closed cannot ring. So its hours wait at the server, each with a text that only that browser opens, and the browser's maker wakes it (#67, decision 187).
// Every device of the person writes them, from the same records and for every browser that may ring: what was moved or marked on one does not ring on another.
import { addDays, type Id, today as dayToday, type Thing, type World, wallAt } from '@vidura/core';
import { b64, rand, unb64 } from '@vidura/crypto';
import { type PushKey, lockPush, PUSH_TEXT } from '@vidura/sync/push-lock';
import { LIMITS, TIMES } from '@vidura/sync/protocol';
import { agendaOf, DAYS } from './agenda.ts';
import { createFormat } from './format.ts';
import { L } from './lines.ts';
import type { Entry } from './phone.ts';
import { SNOOZES } from './snooze.ts';
import type { Vault } from './vault.ts';
import { RINGS } from './ring-name.ts';
import type { Ctx } from './views/types.ts';

/** What a browser wrote down about itself when it was allowed to ring. `salt`: the numbers of its hours are made with it, so that they say nothing. `at`: where its page is. Its zone and language count, wherever the device is that writes. */
export interface Rings { key: string; auth: string; salt: string; at: string; zone: string; locale: string }
export const ringsId = (holder: Id): Id => `${RINGS}${holder}`;
const text = (v: unknown): v is string => typeof v === 'string' && v.length > 0 && v.length < 300;
/** The browsers that may ring, by the holder that each of them is. */
export function browsers(c: Ctx): { holder: Id; rings: Rings }[] {
  return c.s.things('service').flatMap((t) => { const r = t.id.startsWith(RINGS) ? (t as Thing & { rings?: Partial<Rings> }).rings : undefined; return r && [r.key, r.auth, r.salt, r.at, r.zone, r.locale].every(text) ? [{ holder: t.id.slice(RINGS.length), rings: r as Rings }] : []; });
}
/** These records as they are seen where that browser is. A medicine that a phone of theirs rings for stays with the phone (`onPhone`). */
function seenThere(c: Ctx, r: Rings): Ctx {
  const w: World = { ...c.w, zone: r.zone }; return { ...c, w, f: createFormat(r.locale), today: dayToday(w), now: wallAt(w.now, w.zone), place: { kind: 'web', ...(c.place.devices ? { devices: c.place.devices } : {}) } };
}
/** One hour there: when, and what is locked. */
export interface Hour { id: number; at: number; text: string }
const step = TIMES.reminderStep, WEEK = 7;
/** So much room stays free beside what is left: for the line to open Vidura, the ring to try it, and what has just had its hour and is on its way still. One too many, and the server takes nothing. */
const FREE = 10;
/** The day of an entry. A tablet's second ring may come after midnight, and belongs to the day of its first. */
const dayOf = (e: Entry, zone: string): string => (e.about?.startsWith('dose@') ? e.about.slice(5, 15) : wallAt(Math.floor(e.at / 60_000), zone).slice(0, 10));
/** What may wait at the server: the three weeks that are written whole, and nothing that lies further ahead. A phone holds that as well, and it stays on the phone. */
const nearby = (there: Ctx): Entry[] => { const last = addDays(there.today, DAYS); return agendaOf(there).entries.filter((e) => !e.id.startsWith('open/') && dayOf(e, there.w.zone) <= last); };
/** What a ring says is what an open phone shows: what it is about, and of a tablet which one (the owner, 1 January 2027). A page cannot know who is looking, and the question before the leave says so. In the form that a browser can show by itself, also when no code of ours runs (declarative web push). */
/** `late`: what a tablet says that comes long after its hour. A browser that was closed gets it from its maker, who had it before the tablet was marked on another device: nobody can take it back there. */
/** Chrome shows two: done, and later. They stand in `data`, which only our own code reads. "I have paid it" is too long for a button there, so here it is "Done" too. Not for a tablet, whose "Taken" a page cannot keep while it is closed, and not for a question. */
const pressable = (e: Pick<Entry, 'about'> & { buttons?: Entry['buttons'] }): { key: string; label: string }[] => (!e.about || e.about.startsWith('dose@') ? [] : (e.buttons ?? []).filter((b) => b.key === 'done' || SNOOZES.includes(b.key)).slice(0, 2).map((b) => ({ key: b.key, label: b.key === 'done' ? 'Done' : b.label })));
/** `quiet`: a note and no reminder, so the browser lets it go by itself and an open page plays no tone (docs/decisions/253). */
type Said = Pick<Entry, 'title' | 'body' | 'locked' | 'go' | 'id' | 'about' | 'until'> & { at?: number; buttons?: Entry['buttons']; exact?: boolean; quiet?: true };
const written = (e: Said, r: Rings, title: string, body?: string): string => JSON.stringify({ web_push: 8030, notification: { title, ...(body ? { body } : {}), lang: r.locale, navigate: `${r.at}#ring=${encodeURIComponent(e.go ?? '')}`, tag: e.about ?? e.id, data: { until: e.until, ...(e.exact === false || e.quiet ? { quiet: true } : {}), ...(pressable(e).length ? { entry: e.id, buttons: pressable(e) } : {}), ...(e.about?.startsWith('dose@') && e.at !== undefined ? { late: { after: e.at + LATE, words: L.lateTablet } } : {}) } } });
const LATE = 10 * 60_000, long = (s: string): number => new TextEncoder().encode(s).length;
/** Without its last signs, and with a mark that shows it. Never in the middle of a sign: one in Hindi is several characters. */
const cut = (s: string, off: number): string => { const all = Array.from(new Intl.Segmenter().segment(s.replace(/…$/, '')), (x) => x.segment); return `${all.slice(0, Math.max(0, all.length - off)).join('').trimEnd()}…`; };
/** Every text has the same room, so that its length says nothing. Longer words are cut, the longer line of the two: a ring that did not fit would be silent. */
export function message(e: Said, r: Rings): string {
  let title = e.title || e.locked, body = e.body ?? '', all = written(e, r, title, body); for (let over = long(all) - PUSH_TEXT; over > 0 && long(title) + long(body) > 8; over = long(all) - PUSH_TEXT) {
    const off = Math.ceil(over / 12); if (long(body) > long(title)) body = cut(body, off); else title = cut(title, off); all = written(e, r, title, body);
  }
  return all;
}
/** All that is to ring in that browser from now on, the nearest first. */
export async function hoursOf(c: Ctx, r: Rings): Promise<Hour[]> {
  const there = seenThere(c, r), now = c.w.now * 60_000, all = nearby(there).filter((e) => !e.after && e.at > now), last = addDays(there.today, DAYS), some: (Said & { at: number })[] = all.slice(0, LIMITS.reminders - FREE);
  // What repeats goes on after the list has ended, and nobody would know why it is silent.
  if (all.some((e) => e.about?.includes('@') && wallAt(Math.floor(e.at / 60_000), r.zone).slice(0, 10) >= addDays(last, -WEEK))) { const at = Math.max(...some.map((e) => e.at)) + 3_600_000; some.push({ id: `open/${last}`, at, until: at + 72 * 3_600_000, exact: false, title: L.openAgain, locked: L.openAgain, go: JSON.stringify({ to: 'day', day: last }) }); }
  const out = new Map<number, Hour>(); for (const e of some) {
    // Five minutes are all that the server may know, unless the switch is on (TO_THE_MINUTE). Rounded down to five, one that is three minutes away is never sent: that was the first try on the live page (28 December), and the open page rings for it by itself (open-rings.ts).
    const at = Math.floor(e.at / 1000 / step) * step, words = message(e, r); if (at * 1000 <= c.w.now * 60_000 || long(words) > PUSH_TEXT) continue;
    const id = await numberOf(r.salt, `${e.id} ${at} ${words}`); out.set(id, { id, at, text: words });
  }
  return [...out.values()];
}
/** The number of an hour is made from all that it says. So the same number is the same ring, whichever device left it, and a change is another number. */
async function numberOf(salt: string, what: string): Promise<number> { return new DataView(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${salt} ${what}`))).getUint32(0); }
/** The one ring to try it. */
const tryOut = (r: Rings): Promise<number> => numberOf(r.salt, 'once');
const pushKey = (r: Rings): PushKey => ({ key: unb64(r.key), auth: unb64(r.auth) });

export interface Leaves { /** Something may have changed. Looks once this device has everything the others wrote. */ look(): void; /** Rings here once, now, so that the person sees whether it comes. */ once(holder: Id, r: Rings): Promise<boolean>; idle(): Promise<void> }
/** Leaves for each browser what is to ring there. `ready`: this device has read all that the others wrote; before that it would put back what they have moved. */
export function leaving(o: { vault: () => Vault | undefined; ctx: () => Ctx; ready: () => boolean; later?: number; /** What came of leaving the hours of a browser, for the diary of this device: what waits there now, or nothing when it could not be left. */ left?: (holder: Id, entries?: Entry[]) => void }): Leaves {
  const done = new Map<Id, { all: string; at: number; hours: number[] }>(); let busy: Promise<void> | undefined, again = false;
  /** What is to ring in that browser, unless this device has left just that not long ago. Nothing for one that was shut out: the server has dropped what waited there. */
  const news = async (v: Vault, c: Ctx, holder: Id, r: Rings) => {
    const dev = v.devOf(holder); if (dev === undefined) return undefined;
    // What has just had its hour may be on its way still: a clock here goes before the server's, or the browser's maker is asked again. Seen from ten minutes ago it stands there, unless it was marked, moved or dropped since.
    const was = done.get(holder), now = c.w.now * 60, passing = (at: number) => at <= now && at > now - 600, hours = await hoursOf(c, r);
    const passed = !was || was.hours.some(passing) ? (await hoursOf({ ...c, w: { ...c.w, now: c.w.now - 10 } }, r)).filter((h) => passing(h.at)) : [], some = [...hours, ...passed], all = some.map((h) => h.id).sort().join();
    return was?.all === all && v.now() - was.at < (o.later ?? 6 * 3_600_000) ? undefined : { dev, hours, passed, all, at: some.map((h) => h.at) };
  };
  const one = async (v: Vault, holder: Id, r: Rings) => {
    if (!await news(v, o.ctx(), holder, r)) return;
    // Somebody may have moved it a moment ago on another device. So everything is taken in first, and only then it is reckoned what is written.
    await v.go(); if (!o.ready()) return; const n = await news(v, o.ctx(), holder, r); if (!n) return; const { dev, hours, passed, all, at } = n;
    const there = await v.remind({ dev, set: [], drop: [] }); if (!there) o.left?.(holder); if (there) {
      const waits = new Set(there), want = new Set([await tryOut(r), ...[...hours, ...passed].map((h) => h.id)]), drop = there.filter((x) => !want.has(x)), set = await Promise.all(hours.filter((h) => !waits.has(h.id)).map(async (h) => ({ id: h.id, at: h.at, body: await lockPush(h.text, pushKey(r)) })));
      if (!o.ready()) return; if ((drop.length || set.length) && !await v.remind({ dev, set, drop })) { o.left?.(holder); return; } o.left?.(holder, nearby(seenThere(o.ctx(), r)));
    }
    done.set(holder, { all, at: v.now(), hours: at });
  };
  const run = async () => { do { again = false; const v = o.vault(); if (!v || !o.ready()) return; for (const b of browsers(o.ctx())) try { await one(v, b.holder, b.rings); } catch { o.left?.(b.holder); /* no connection, or the day's allowance: with the next change, or in the next minute */ } } while (again); };
  const look = () => { if (busy) { again = true; return; } busy = run().finally(() => { busy = undefined; if (again) look(); }); };
  return {
    look, async idle() { while (busy) await busy; },
    async once(holder, r) {
      const v = o.vault(), dev = v?.devOf(holder); if (!v || dev === undefined) return false; const at = Math.floor(v.now() / 1000 / step) * step, id = await tryOut(r);
      return !!await v.remind({ dev, set: [{ id, at, body: await lockPush(message({ id: 'once', title: L.ringsLikeThis, locked: L.ringsLikeThis, until: v.now() + 3_600_000, go: '' }, r), pushKey(r)) }], drop: [] });
    },
  };
}
export const newRings = (at: { key: string; auth: string; at: string; zone: string; locale: string }): Rings => ({ ...at, salt: b64(rand(12)) });
