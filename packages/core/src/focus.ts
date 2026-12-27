// A stretch that somebody gives to one thing: "Focus on the deck till 11:30" (docs/decisions/222). The same record is a clock that runs, for time spent on something (#144). Pure, as places.ts is.
// What nobody ended is not known. It counts nothing until they say, or until the end that they had said themselves.
import type { Effect, Focused, Happening, Id, Pull, Wall } from './schema.ts';
import type { Store } from './store.ts';
import { instant, wallAt } from './time.ts';

/** Without an end it is asked about after so many minutes, once, and the phone stops watching then. */
export const FOCUS_OPEN = 180;
/** No stretch is longer than this, whoever says so: a clock that was forgotten for days is no work of days. */
export const FOCUS_MOST = 16 * 60;
export const PULL = 'pull:';
/** The same question handed over twice, by the phone and by its inbox, is one. */
export const pullId = (focus: Id, at: Wall): Id => `${PULL}${focus}:${at}`;

const WHY = new Set(['stuck', 'habit', 'break', 'need']);
export const focusOf = (h: Happening | undefined): Focused | undefined => (h?.act === 'do' && h.focus && !h.gone && h.when.start ? h.focus : undefined);
export const pullOf = (h: Happening | undefined): Pull | undefined => { const p = h?.act === 'reading' && !h.gone ? h.pull : undefined; return p && typeof p.focus === 'string' && typeof p.app === 'string' ? { focus: p.focus, app: p.app, ...(p.why && WHY.has(p.why) ? { why: p.why } : {}), ...(p.went === 'back' || p.went === 'open' ? { went: p.went } : {}) } : undefined; };

/** One that nobody has ended yet, in minutes since 1970. `until`: the end that was said, or the beginning of the next one, whichever comes first. `last`: when to stop watching, and to ask where no end was said. */
export interface Running { h: Happening; from: number; until?: number; last: number; is: 'runs' | 'ended' | 'asks' }
/** All that nobody has ended, the oldest first. One runs at most: whoever begins another has left the one before. */
export function openFocus(s: Store, now: number, zone: string): Running[] {
  const at = (h: Happening) => instant(h.when.start!, h.when.zone ?? zone), all = [...s.haps()].filter((h) => focusOf(h) && h.state !== 'skipped' && at(h) <= now).sort((a, b) => at(a) - at(b) || (a.id < b.id ? -1 : 1));
  return all.flatMap((h, i) => {
    if (h.state !== 'planned') return []; const from = at(h), next = all[i + 1] && at(all[i + 1]), said = h.when.minutes ? from + Math.min(h.when.minutes, FOCUS_MOST) : undefined;
    const until = said === undefined ? next : next === undefined ? said : Math.min(said, next), since = h.focus!.still ? Math.max(from, instant(h.focus!.still, h.when.zone ?? zone)) : from, last = until ?? Math.min(since + FOCUS_OPEN, from + FOCUS_MOST); return [{ h, from, ...(until === undefined ? {} : { until }), last, is: until !== undefined && until <= now ? 'ended' as const : last <= now ? 'asks' as const : 'runs' as const }];
  });
}
/** The one that runs now. */
export const runningFocus = (s: Store, now: number, zone: string): Running | undefined => openFocus(s, now, zone).findLast((x) => x.is === 'runs');
/** The same record, ended at a minute. Its effects are those of what it was for, so they come from outside. Ended before it began, it is a mistake and says so by being left out. */
export function endFocus(x: Running, at: number, zone: string, effects: (minutes: number) => Effect[] = () => []): Happening {
  const { h, from } = x, minutes = Math.min(Math.round(at - from), FOCUS_MOST); if (minutes < 1) return { ...h, state: 'skipped', effects: [] };
  return { ...h, state: 'done', when: { ...h.when, start: wallAt(from, h.when.zone ?? zone), minutes }, effects: effects(minutes) };
}
/** What of it counts for deep work: without the minutes in apps that take their time, as far as anybody knows them. */
export const deepOf = (h: Happening): number => Math.max(0, (h.when.minutes ?? 0) - Math.max(0, focusOf(h)?.away ?? 0));
/** The questions of one focus, or of all, in their order. */
export const pulls = (s: Store, focus?: Id): Happening[] => [...s.haps()].filter((h) => { const p = pullOf(h); return !!p && (focus === undefined || p.focus === focus); }).sort((a, b) => (a.id < b.id ? -1 : 1));
