// Google's calendar, read in a browser. Invented events; every answer here is one that somebody else could have written.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type Answer, asked, DAYS, event, EVENTS, LEAVE, MOST, readGoogle } from '../src/google.ts';

const T = Date.parse('2026-12-28T00:00:00+05:30'), own = { id: 'abc', status: 'confirmed', summary: 'Dentist', start: { dateTime: '2026-12-28T10:00:00+05:30' }, end: { dateTime: '2026-12-28T11:00:00+05:30' } };
const pages = (...all: (object | number)[]) => { const went: string[] = []; let i = 0; return { went, ask: async (q: string): Promise<Answer> => { went.push(q); const x = all[i++]; return typeof x === 'number' ? { status: x } : { status: 200, body: x }; } }; };
const many = (n: number, from = 0) => Array.from({ length: n }, (_, i) => ({ ...own, id: `e${from + i}` }));

test('the leave asked for sees events on calendars one owns, and cannot write', () => { assert.equal(LEAVE, 'https://www.googleapis.com/auth/calendar.events.owned.readonly'); });
test('what is asked for is named piece by piece: no guest but the person, no place, no description, no link', () => {
  const q = new URLSearchParams(asked(T, T + DAYS * 864e5)); assert.equal(q.get('maxAttendees'), '1'); assert.equal(q.get('fields'), 'nextPageToken,items(id,status,summary,start(date,dateTime),end(date,dateTime),attendees(self,responseStatus))'); assert.equal(q.get('singleEvents'), 'true');
  assert.deepEqual(q.getAll('eventTypes'), ['default', 'focusTime', 'outOfOffice']); assert.equal(Date.parse(q.get('timeMax')!) - Date.parse(q.get('timeMin')!), 90 * 864e5); assert.ok(EVENTS.endsWith('/calendars/primary/events'));
});
test('only what was accepted is taken: not an invitation without an answer, not a maybe, not a no, and not where the person is not among the guests', () => {
  const as = (attendees?: unknown) => !!event({ ...own, ...(attendees === undefined ? {} : { attendees }) }); assert.ok(as()); assert.ok(as([])); assert.ok(as([{ self: true, responseStatus: 'accepted' }]));
  for (const x of ['needsAction', 'tentative', 'declined', '', 'ACCEPTED', undefined]) assert.equal(as([{ self: true, responseStatus: x }]), false, String(x));
  for (const x of [[{ responseStatus: 'accepted' }], [{ self: 'true', responseStatus: 'accepted' }], [{ self: true, responseStatus: 'accepted' }, { self: true, responseStatus: 'needsAction' }], 'accepted', {}, null]) assert.equal(as(x), false, JSON.stringify(x));
});
test('an hour, whole days, an event without a name, and one that was cancelled', () => {
  assert.deepEqual(event(own), { id: 'abc', title: 'Dentist', calendar: 'Google', from: T + 10 * 36e5, to: T + 11 * 36e5 });
  assert.deepEqual(event({ ...own, start: { date: '2026-12-30' }, end: { date: '2027-01-02' } }), { id: 'abc', title: 'Dentist', calendar: 'Google', day: '2026-12-30', last: '2027-01-01' });
  assert.equal(event({ ...own, summary: undefined })?.title, 'Busy'); assert.equal(event({ ...own, summary: ' \u202E ' })?.title, 'Busy'); assert.equal(event({ ...own, status: 'cancelled' }), undefined);
  assert.equal(event({ ...own, summary: `a\n\u2066b${'x'.repeat(999)}` })?.title.length, 300); assert.doesNotMatch(event({ ...own, summary: 'a\n\u2066b' })!.title, /\p{C}/u);
});
test('what is not of the right shape is left out, and nothing breaks', () => {
  for (const x of [null, 1, 'x', [], {}, { ...own, id: 'a/b' }, { ...own, id: '../x' }, { ...own, id: '' }, { ...own, id: 'x'.repeat(201) }, { ...own, id: 7 }, { ...own, status: undefined }, { ...own, start: { dateTime: 'tomorrow' } }, { ...own, start: { dateTime: '2026-12-28T10:00:00' } }, { ...own, end: { dateTime: '2026-12-28T09:00:00+05:30' } }, { ...own, end: undefined }, { ...own, start: { date: '2026-13-45' }, end: { date: '2026-13-46' } }, { ...own, start: { date: '2026-12-28' } }, { ...own, start: { date: '2027-02-31' }, end: { date: '2027-03-04' } }, { ...own, start: { dateTime: '2027-02-31T10:00:00Z' }, end: { dateTime: '2027-03-03T11:00:00Z' } }]) assert.equal(event(x), undefined, JSON.stringify(x));
});
test('all pages make one fact; one page that does not come, or is no page, makes none', async () => {
  const p = pages({ items: many(2), nextPageToken: 'n1' }, { items: many(2, 2) }), f = await readGoogle(p.ask, T + 9 * 36e5, T); assert.ok('source' in f && f.source === 'calendar'); assert.equal(f.body.events.length, 4); assert.equal(f.body.by, 'google'); assert.equal(f.body.cut, undefined); assert.equal(new URLSearchParams(p.went[1]).get('pageToken'), 'n1');
  assert.deepEqual(((await readGoogle(pages({}).ask, T, T) as { body: { events: unknown[] } }).body).events, []);
  for (const bad of [[{ items: many(1), nextPageToken: 'n' }, 500], [401], [{ items: 'no' }], [{ items: many(1), nextPageToken: 5 }], [{ items: [], nextPageToken: 'n' }, { items: [], nextPageToken: 'n' }]]) assert.ok('no' in await readGoogle(pages(...bad).ask, T, T), JSON.stringify(bad).slice(0, 80));
  assert.deepEqual(await readGoogle(pages(403).ask, T, T), { no: 403 }); assert.deepEqual(await readGoogle(pages({ items: 'no' }).ask, T, T), { no: 0 });
});
test('a flood ends at two thousand events or eight pages, and says that it was cut', async () => {
  const flood = pages(...Array.from({ length: 20 }, (_, i) => ({ items: many(500, i * 500), nextPageToken: `n${i}` }))), f = await readGoogle(flood.ask, T, T); assert.ok('source' in f && f.source === 'calendar'); assert.equal(f.body.events.length, MOST); assert.equal(f.body.cut, true); assert.ok(flood.went.length <= 5);
  const empty = pages(...Array.from({ length: 20 }, (_, i) => ({ items: [], nextPageToken: `n${i}` }))), g = await readGoogle(empty.ask, T, T); assert.equal(empty.went.length, 8); assert.ok('source' in g && g.source === 'calendar' && g.body.cut);
});
test('the last four weeks are asked for with the next ninety days, in one stretch (#186)', async () => {
  const went: string[] = [], f = await readGoogle(async (q) => { went.push(q); return { status: 200, body: { items: [] } }; }, T + 9 * 36e5, T); const q = new URLSearchParams(went[0]); assert.equal(Date.parse(q.get('timeMin')!), T - 28 * 864e5); assert.equal(Date.parse(q.get('timeMax')!), T + DAYS * 864e5); assert.ok('source' in f && f.source === 'calendar'); assert.deepEqual([f.body.from, f.body.to], [T - 28 * 864e5, T + DAYS * 864e5]);
});
