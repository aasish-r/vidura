// A person's Google calendar, read in a browser (#140, docs/decisions/200). Text of Google's in, one fact out. No page, no storage and no leave in here: `ask` has it.
import type { CalendarEvent, Fact } from './index.ts';

/** The narrowest leave that shows a title: events, on calendars the person owns, to be seen and not changed. */
export const LEAVE = 'https://www.googleapis.com/auth/calendar.events.owned.readonly';
/** The one address that is asked. The policy of the page names it, whole. */
export const EVENTS = 'https://www.googleapis.com/calendar/v3/calendars/primary/events';
export const DAYS = 90, MOST = 2000, PAST = 28;   // the last four weeks are for the page of time (#186)
const PER_PAGE = 500, PAGES = 8, DAY = /^\d{4}-\d\d-\d\d$/, HOUR = /^\d{4}-\d\d-\d\dT\d\d:\d\d(?::\d\d(?:\.\d+)?)?(?:Z|[+-]\d\d:\d\d)$/, ID = /^[\w-]{1,200}$/;

/** What is asked for, and nothing beside it. `maxAttendees=1`: of the guests Google sends the person's own entry alone.
 *  Left out: birthdays and places of work, which are no hours, and what Google makes of mails, which anybody can send. */
export function asked(from: number, to: number, page?: string): string {
  const q = new URLSearchParams({ timeMin: new Date(from).toISOString(), timeMax: new Date(to).toISOString(), singleEvents: 'true', orderBy: 'startTime', showDeleted: 'false', maxAttendees: '1', maxResults: String(PER_PAGE), fields: 'nextPageToken,items(id,status,summary,start(date,dateTime),end(date,dateTime),attendees(self,responseStatus))' });
  for (const x of ['default', 'focusTime', 'outOfOffice']) q.append('eventTypes', x); if (page) q.set('pageToken', page); return `?${q}`;
}

type Loose = Record<string, unknown>;
const loose = (x: unknown): Loose => (x && typeof x === 'object' && !Array.isArray(x) ? x as Loose : {}), text = (x: unknown): string => (typeof x === 'string' ? x : '');
/** Only what the person has accepted. An event without guests is their own. Guests, and none of them is the person: then nobody can say, and it stays out. */
const accepted = (e: Loose): boolean => { if (e.attendees === undefined) return true; const all = Array.isArray(e.attendees) ? e.attendees.map(loose) : [], me = all.filter((a) => a.self === true); return Array.isArray(e.attendees) && !all.length ? true : me.length === 1 && me[0].responseStatus === 'accepted'; };
/** "2026-02-31" has the shape of a day and is none. */
const real = (day: string): boolean => { const t = Date.parse(`${day}T00:00:00Z`); return !Number.isNaN(t) && new Date(t).toISOString().slice(0, 10) === day; };
const before = (day: string): string => new Date(Date.parse(`${day}T00:00:00Z`) - 864e5).toISOString().slice(0, 10);
/** One event, or nothing where a part of it is not what it should be. */
export function event(x: unknown): CalendarEvent | undefined {
  const e = loose(x), id = text(e.id), start = loose(e.start), end = loose(e.end); if (!ID.test(id) || (e.status !== 'confirmed' && e.status !== 'tentative') || !accepted(e)) return undefined;
  const base = { id, title: text(e.summary).replace(/\p{C}+/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 300) || 'Busy', calendar: 'Google' };
  if (start.date !== undefined) { const day = text(start.date), after = text(end.date); if (!DAY.test(day) || !DAY.test(after) || !real(day) || !real(after)) return undefined; const last = before(after); return { ...base, day, last: last < day ? day : last }; }
  const from = HOUR.test(text(start.dateTime)) ? real(text(start.dateTime).slice(0, 10)) ? Date.parse(text(start.dateTime)) : NaN : NaN, to = HOUR.test(text(end.dateTime)) ? real(text(end.dateTime).slice(0, 10)) ? Date.parse(text(end.dateTime)) : NaN : NaN; return from <= to ? { ...base, from, to } : undefined;
}

export interface Answer { status: number; body?: unknown }
/** The last four weeks and the next ninety days. `no`: none at all, with the number of Google's answer, when one page did not come: half a calendar would take away what stands in the other half. */
export async function readGoogle(ask: (query: string) => Promise<Answer>, now: number, today: number): Promise<Fact | { no: number }> {
  const from = today - PAST * 864e5, to = today + DAYS * 864e5, events = new Map<string, CalendarEvent>(); let page: string | undefined, cut = false;
  for (let i = 0; ; i++) {
    const r = await ask(asked(from, to, page)), b = loose(r.body); if (r.status !== 200 || (b.items !== undefined && !Array.isArray(b.items))) return { no: r.status === 200 ? 0 : r.status };
    for (const x of (b.items as unknown[] | undefined) ?? []) { const e = event(x); if (e) { if (events.size >= MOST) { cut = true; break; } events.set(e.id, e); } }
    if (b.nextPageToken === undefined) break; if (typeof b.nextPageToken !== 'string' || !b.nextPageToken || b.nextPageToken === page) return { no: 0 };
    page = b.nextPageToken; if (cut || i + 1 >= PAGES) { cut = true; break; }
  }
  return { id: `google@${now}`, at: now, source: 'calendar', kind: 'events', body: { from, to, events: [...events.values()], by: 'google', ...(cut ? { cut: true as const } : {}) } };
}
