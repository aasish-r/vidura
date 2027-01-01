// An open page rings by itself when nothing has come through the browser's maker (187). It knows its hours anyway, so nothing is sent for it. Fetched once this browser may ring.
import type { Entry } from './index.ts';

export interface OpenRings { /** The whole list each time. */ set(entries: Entry[]): void; /** The thread that shows them says that one has come. */ came(sign: string): void }
/** What makes two notices the same ring: a tablet's second one has the name of its first, and another end. */
export const signOf = (tag: string | undefined, until: unknown): string => `${tag} ${String(until)}`;
/** The maker comes first, and this long he has for it. Then somebody who has just taken his notice away is not rung again. After `LATE` the page leaves it. */
const GRACE = 20_000, LATE = 600_000, AGAIN = 30_000;
/** What is no reminder at an hour of theirs: the browser's own short sound, and it may go by itself (docs/decisions/253). */
const quiet = (e: Entry): boolean => !e.exact || !!e.quiet;
/** The same two buttons that the server's text has (browser-rings.ts). None about a tablet. */
const KEYS = ['done', 'hour', 'tomorrow', 'start'], pressable = (e: Entry) => { const all = !e.about || e.about.startsWith('dose@') ? [] : e.buttons.filter((b) => KEYS.includes(b.key)).slice(0, 2); return all.length ? { actions: all.map((b) => ({ action: b.key, title: b.key === 'done' ? 'Done' : b.label })) } : {}; };
const is = (e: Entry): boolean => !e.after && !e.id.startsWith('open/');

/** `sure`: may this page speak for the records? One that another tab has taken over from may not, and about a medicine only one that is in touch: it may be marked elsewhere. */
export function openRings(o: { files(): Promise<Pick<ServiceWorkerRegistration, 'showNotification' | 'getNotifications'> | undefined>; may(): boolean; sure(medicine: boolean): boolean; /** This one was shown. `quiet`: with no tone beside it. */ rang?(id: string, quiet: boolean): void; lang: string; home: string }): OpenRings {
  const since = Date.now(), over = new Set<string>(); let all: Entry[] = [], clock: ReturnType<typeof setTimeout> | undefined;
  const sign = (e: Entry) => signOf(e.about ?? e.id, e.until);
  /** The same words as in the text that waits at the server (`message` in browser-rings.ts). */
  const show = async (e: Entry) => {
    const it = await o.files(); if (!it) return; const tag = e.about ?? e.id;
    if ((await it.getNotifications()).some((n) => signOf(n.tag, (n.data as { until?: unknown } | null)?.until) === sign(e))) return;
    await it.showNotification(e.title || e.locked, { ...(e.body ? { body: e.body } : {}), tag, renotify: true, requireInteraction: !quiet(e), lang: o.lang, icon: './apple-touch-icon.png', ...pressable(e), data: { until: e.until, entry: e.id, navigate: `${o.home}#ring=${encodeURIComponent(e.go ?? '')}` } } as object as NotificationOptions); o.rang?.(tag, quiet(e));
  };
  // Two tabs of one browser, one after the other: the second sees what the first has shown.
  const alone = (work: () => Promise<void>) => (globalThis.navigator?.locks ? navigator.locks.request('rings', work) : work());
  const look = () => {
    clearTimeout(clock); const now = Date.now(); let next = Infinity;
    for (const e of all) {
      const due = e.at + GRACE; if (over.has(sign(e)) || e.at < since || now - e.at > LATE) continue; if (due > now) { next = Math.min(next, due); continue; }
      if (!o.may() || !o.sure(!!e.about?.startsWith('dose@'))) { next = Math.min(next, now + AGAIN); continue; }
      over.add(sign(e)); void alone(() => show(e)).catch(() => { over.delete(sign(e)); });
    }
    if (next < Infinity) clock = setTimeout(look, Math.min(next - now, 3_600_000));
  };
  return { set(entries) { all = entries.filter(is); look(); }, came(s) { over.add(s); } };
}
