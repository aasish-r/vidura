// A small diary of what the app itself did on this device, so that "a reminder did not come" can be explained (docs/decisions/242). Kinds, minutes and ids of records: never a word, a name, a sum or a sender.
// It lies beside the records, under their lock, and is none of them: it is copied nowhere, and no request holds any of it. Whatever fails here is left out in silence. Nothing that rings waits for it.
import type { Entry } from './phone.ts';
import type { Sql } from './sql.ts';
import type { Vault } from './vault.ts';

const WHYS = { given: [''], rang: [''], shut: [''], elsewhere: [''], answered: ['done', 'later'], started: [''], may: ['yes', 'ask', 'no'], sync: ['synced', 'waiting', 'offline', 'resting', 'stopped'], left: ['no'], mail: ['begun', 'more', 'all', 'later', 'ended', 'limit', 'line', 'time', 'leave', 'no', 'some', 'search', 'failed'] } as const;
export type Kind = keyof typeof WHYS;
/**
 * One line of it. `at`, `from` and `to` are minutes since 1970.
 * given: the rings of this thing at this hour of the day (`clock`), from the first to the last, are with the phone, or wait at the server for this browser. rang: it was shown. shut: its hour came, and notifications were off. answered: a button on it. elsewhere: it was taken off the screen, because another device had settled or changed it.
 * started: the phone was switched on. may: whether it may ring. sync: how copying stood, from `at` to `to`, and how many changes were still here. left: the hours could not be left at the server. mail: one reading, how many mails of how many. `none`, a phone without a leave, is no reading and not on the list, so it is not written down.
 */
export interface Mark { at: number; is: Kind; id?: string; clock?: string; from?: number; to?: number; why?: string; n?: number; of?: number }

export const DAYS_KEPT = 14, MOST = 600;
const KEPT = DAYS_KEPT * 1440, AGAIN = 30, DAY = 1440;
const minute = (n: unknown): n is number => Number.isSafeInteger(n) && (n as number) >= 0 && (n as number) < 1e8;
/** What an id is made of. Whoever writes one here has it from a record or from the name of a ring; that it is one is looked at again where the page hands it over (`fits`). */
const ID = /^[\w:@.+#=-]{1,200}$/, CLOCK = /^\d\d:\d\d$/, FIELDS: Record<string, (v: unknown) => boolean> = { at: minute, from: minute, to: minute, n: minute, of: minute, is: (v) => typeof v === 'string' && Object.hasOwn(WHYS, v), id: (v) => typeof v === 'string' && ID.test(v), clock: (v) => typeof v === 'string' && CLOCK.test(v), why: (v) => typeof v === 'string' };
/** Nothing gets in that is not in this form, whoever hands it over, and nothing is read that is not. */
export const isMark = (m: unknown): m is Mark => typeof m === 'object' && m !== null && 'at' in m && 'is' in m && Object.entries(m).every(([k, v]) => Object.hasOwn(FIELDS, k) && FIELDS[k](v)) && (WHYS[(m as Mark).is] as readonly string[]).includes((m as Mark).why ?? '');
/** The thing that a ring is about, by the name of the ring: `dose@2026-12-17T08:00#thyroid`, `gym@2026-12-17`, `hour@said1:1`. */
export const thingOf = (about: string): string => /^(?:hour|doubt|look|then)@/.test(about) ? about.slice(about.indexOf('@') + 1).replace(/:\d$/, '') : about.replace(/^dose@[^#]*#/, '').replace(/@\d{4}-\d\d-\d\d.*$/, '');

/** What is not over for longer than fourteen days, the oldest first, and never more than so many. */
const tidy = (all: Mark[], now: number): Mark[] => all.filter((m) => Math.max(m.at, m.to ?? 0) >= now - KEPT).slice(-MOST);
export interface Diary { all(): Mark[]; given(entries: Pick<Entry, 'id' | 'at' | 'about' | 'after'>[]): void; may(why: string): void; sync(why: string, n: number): void; left(): void; mail(why: string, from?: number, n?: number, of?: number): void; flush(): void; clear(): void }
/** `clock`: in minutes. `known`: is there a record of this id? Only such an id is written down. */
export function diaryOf(o: { read(): unknown; write(all: Mark[]): void; clock(): number; known(id: string): boolean }): Diary {
  let kept: Mark[] | undefined, at: ReturnType<typeof setTimeout> | undefined, due = Infinity;
  // Read with the first line that is written, and not at the opening. One that cannot be read begins anew.
  const all = (): Mark[] => { if (!kept) { let was: unknown; try { was = o.read(); } catch { /* damaged */ } kept = tidy(Array.isArray(was) ? was.filter(isMark) : [], o.clock()); } return kept; };
  const quiet = (work: () => void): void => { try { work(); } catch { /* it is only a diary */ } };
  const flush = () => { clearTimeout(at); at = undefined; if (due === Infinity) return; due = Infinity; quiet(() => { kept = tidy(all(), o.clock()); o.write(kept); }); };
  /** Some lines come together, so they are written once. What only goes on takes its time. */
  const soon = (ms: number) => { const when = Date.now() + ms; if (when >= due) return; due = when; clearTimeout(at); at = setTimeout(flush, ms); (at as { unref?(): void }).unref?.(); };
  const put = (m: Mark, ms = 2000) => { if (!isMark(m)) return; all().push(m); if (all().length > MOST) kept = tidy(all(), o.clock()); soon(ms); }, last = (is: Kind) => all().findLast((m) => m.is === is);
  return {
    all: () => { try { return [...all()]; } catch { return []; } },
    given(entries) { quiet(() => {
      const now = o.clock(), some = new Map<string, Mark>(), had = new Map(all().flatMap((m) => (m.is === 'given' ? [[`${m.id} ${m.clock}` as string, m] as const] : [])));
      for (const e of entries) {
        const id = thingOf(e.about ?? ''), clock = /T(\d\d:\d\d)/.exec(e.about?.startsWith('dose@') ? e.about : e.id.slice(e.about?.length ?? 0))?.[1], on = Math.floor(e.at / 60_000); if (e.after || !clock || !o.known(id)) continue;
        const key = `${id} ${clock}`, m = some.get(key); if (m) { m.from = Math.min(m.from!, on); m.to = Math.max(m.to!, on); } else some.set(key, { at: now, is: 'given', id, clock, from: on, to: on });
      }
      for (const [key, m] of some) { const old = had.get(key); if (!old || old.to! < now - KEPT) put(m); else if (old.to! < m.to! || old.from! > m.from!) { Object.assign(old, { from: Math.max(Math.min(old.from!, m.from!), now - KEPT), to: Math.max(old.to!, m.to!), at: Math.max(old.at, now - KEPT) }); soon(2000); } }
    }); },
    may(why) { quiet(() => { const m = last('may'), now = o.clock(); if (!m || m.why !== why || now - m.at >= DAY) put({ at: now, is: 'may', why }); }); },
    sync(why, n) { quiet(() => { const m = last('sync'), now = o.clock(); if (m && m.why === why && m.n === n && now >= m.at && now - (m.to ?? m.at) <= AGAIN) { if (m.to !== now) { m.to = now; soon(60_000); } } else put({ at: now, to: now, is: 'sync', why, n }); }); },
    left() { quiet(() => { const m = last('left'), now = o.clock(); if (m && now - m.at < 60) { m.to = now; soon(60_000); } else put({ at: now, to: now, is: 'left', why: 'no' }); }); },
    mail(why, from, n, of) { quiet(() => {
      const now = o.clock(), begun = all().findLast((m) => m.is === 'mail' && (from === undefined ? false : Math.abs(m.at - from) <= 2)), more = { why, to: now, ...(minute(n) ? { n } : {}), ...(minute(of) ? { of } : {}) };
      if (begun && isMark({ ...begun, ...more })) { Object.assign(begun, more); soon(2000); } else put({ at: Math.min(from ?? now, now), is: 'mail', ...more });
    }); },
    flush, clear() { clearTimeout(at); at = undefined; due = Infinity; kept = []; },
  };
}
/** Lines that the phone or the browser kept while the app was closed, as the page hands them over: only those in this form, and about a record that is here. Its rings are named as they rang. */
export const fits = (marks: unknown, known: (id: string) => boolean): Mark[] => (Array.isArray(marks) ? marks.slice(-MOST) : []).filter((m): m is Mark => isMark(m) && (m.id === undefined || known(thingOf(m.id))));
/** What the explanation is given beside the records. `seen`: the last change of each device that is here. `reads`: mail can be read here. */
export interface Here { marks: Mark[]; seen: ReadonlyMap<string, string>; vault?: Pick<Vault, 'account' | 'copied' | 'unsent'>; status?: ReturnType<Vault['status']>; sql?: Sql; reads?: true }
