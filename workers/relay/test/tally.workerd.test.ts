// What devices answer, and what people tell us.
import { runDurableObjectAlarm, runInDurableObject } from 'cloudflare:test';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { type Message, PLACES, QUESTIONS, STAYS, coin, message, plain, written } from '@vidura/assistant/counting';
import { monthOf, share } from '@vidura/server';
import { MOST, type Sums } from '../src/tally.ts';
import { KEY, ask, send, tally, ticket } from './ask.ts';

const DAY = 86_400_000;
const JUNE = Date.UTC(2037, 5, 10, 12);
let now = JUNE;
const at = (t: number) => { now = t; vi.setSystemTime(t); };
const clear = () => runInDurableObject(tally() as never, (_: unknown, s: DurableObjectState) => { for (const t of ['answer', 'stay', 'told', 'day']) s.storage.sql.exec(`DELETE FROM ${t}`); });
beforeEach(async () => { now = JUNE; vi.useFakeTimers({ toFake: ['Date'], now }); await clear(); });
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });

const tables = () => runInDurableObject(tally() as never, (_: unknown, s: DurableObjectState) => Object.fromEntries(['answer', 'stay', 'told', 'day'].map((t) => [t, s.storage.sql.exec(`SELECT * FROM ${t}`).toArray()]))) as Promise<Record<string, Record<string, unknown>[]>>;
const count = async (m: unknown, headers = {}) => (await send('count', m, headers)).json() as Promise<{ ok?: boolean; no?: string }>;
const sums = async (): Promise<Sums> => (await send('sums', {}, KEY)).json() as Promise<Sums>;
/** Many answers at once, past the day's limit, as many days would bring them. */
const fill = (ms: Message[]) => runInDurableObject(tally() as never, ((o: { add(m: Message): boolean; room(): boolean }) => { const real = o.room; o.room = () => true; for (const m of ms) o.add(m); o.room = real; }) as never);
const many = (n: number, m: Message): Message[] => Array<Message>(n).fill(m);
const notes = (yes: boolean, on: Message['on'] = 'web'): Message => ({ ask: 'notes', yes, on });

describe('an answer', () => {
  test('is added to a number, and nothing about who sent it or when is written anywhere', async () => {
    const lines: string[] = []; for (const how of ['log', 'info', 'warn', 'error', 'debug'] as const) vi.spyOn(console, how).mockImplementation((...a: unknown[]) => { lines.push(a.map(String).join(' ')); });
    for (const yes of [true, true, false]) expect(await count(notes(yes))).toEqual({ ok: true });
    expect(await count({ stay: 28, joined: '2037-05', on: 'android' })).toEqual({ ok: true });
    expect(await tables()).toEqual({ answer: [{ month: '2037-06', ask: 'notes', place: 'web', yes: 2, no: 1 }], stay: [{ month: '2037-06', joined: '2037-05', after: 28, place: 'android', n: 1 }], told: [], day: [{ one: 1, day: Math.floor(now / DAY), answers: 4, words: 0 }] });
    expect(lines).toEqual([]);                       // not even that one came: a line has its time
  });
  test('that is not on the public list is not added, whatever is wrong with it', async () => {
    const good = notes(true), wrong: unknown[] = [null, 'x', [], {}, [good], { ...good, id: 'x' }, { ...good, at: 1 }, { ...good, ask: 'medicine' }, { ...good, ask: 'constructor' }, { ...good, yes: 1 }, { ...good, on: 'Pixel 7' }, { ask: 'notes', on: 'web' }, { stay: 29, joined: '2037-05', on: 'web' }, { stay: 28, joined: '2037-05-03', on: 'web' }, { stay: 28, joined: '2037-07', on: 'web' }, { stay: 28, joined: '1999-05', on: 'web' }, { stay: 28, joined: '2037-05', on: 'web', ask: 'notes', yes: true }];
    for (const m of wrong) expect([m, await count(m)]).toEqual([m, { no: 'input' }]);
    expect(await (await send('count', JSON.stringify(good).padEnd(300))).json()).toEqual({ no: 'input' });
    expect((await tables()).answer).toEqual([]);
  });
  test('with anything beside it that could say who asks is refused', async () => {
    for (const h of ['authorization', 'cookie', 'cf-connecting-ip', 'x-forwarded-for', 'x-real-ip']) expect((await send('count', notes(true), { [h]: 'x' })).status).toBe(400);
    expect((await tables()).answer).toEqual([]);
  });
  test('stops at the day\'s number, so that a flood costs little, and starts again tomorrow', async () => {
    await runInDurableObject(tally() as never, (_: unknown, s: DurableObjectState) => s.storage.sql.exec('INSERT INTO day VALUES(1, ?, ?, 0)', Math.floor(now / DAY), MOST.answers - 1));
    expect(await count(notes(true))).toEqual({ ok: true }); expect(await count(notes(true))).toEqual({ ok: false }); expect((await tables()).answer[0].yes).toBe(1);
    at(now + DAY); expect(await count(notes(true))).toEqual({ ok: true });
  });
  test('comes from a list so short that everybody\'s are alike', () => {
    const month = '2037-06', lists = [...PLACES.flatMap((on) => Object.keys(QUESTIONS).flatMap((q) => [true, false].map((yes) => ({ ask: q, yes, on })))), ...PLACES.flatMap((on) => STAYS.map((stay) => ({ stay, joined: '2037-05', on })))] as Message[];
    expect(new Set(lists.map(written)).size).toBe(lists.length); expect(lists.length).toBeLessThan(100); for (const m of lists) expect(message(m, month)).toBe(m);
  });
});

describe('small groups', () => {
  test('below a hundred answers a question shows nothing, and above it the coin is taken out', async () => {
    await fill([...many(60, notes(true)), ...many(39, notes(false))]); at(now + 31 * DAY);
    expect((await sums()).months).toEqual([{ month: '2037-06', yes: 'few', all: 99, asked: { notes: 'few' } }]); expect((await sums()).year!.asked).toEqual({ notes: { all: 'few' } });
    at(now - 31 * DAY); await fill(many(1, notes(false))); at(now + 31 * DAY);
    // 60 of 100 said yes. With one in four turned round, that is what 70 of 100 would sound like.
    expect((await sums()).months[0].asked).toEqual({ notes: { answers: 100, share: 70, margin: 20 } });
  });
  test('a month that is not over is not shown at all', async () => {
    await fill([...many(300, notes(true)), ...many(50, { stay: 0, joined: '2037-07', on: 'web' })]);
    const s = await sums(); expect([s.months, s.year, s.stays]).toEqual([[], null, []]);
  });
  test('people are shown in tens from twenty on, and below that as few', async () => {
    const m = monthOf(now); await fill([...many(47, { stay: 0, joined: m, on: 'web' }), ...many(19, { stay: 28, joined: m, on: 'web' })]); at(now + 40 * DAY);
    expect((await sums()).stays).toEqual([{ joined: m, after: { 0: 40, 28: 'few' } }]);
  });
  test('where one place is too small, no place is shown, or it could be worked out', async () => {
    await fill([...many(150, notes(true, 'android')), ...many(50, notes(false, 'web'))]); at(now + 31 * DAY); const { all, on } = (await sums()).year!.asked.notes!;
    expect([all, on]).toEqual([{ answers: 200, share: 100, margin: 13 }, undefined]);
    at(now - 31 * DAY); await fill(many(50, notes(false, 'web'))); at(now + 31 * DAY); expect(Object.keys((await sums()).year!.asked.notes!.on!).sort()).toEqual(['android', 'web']);
  });
  test('the coin turns one in four, and what comes out of the sums is the truth again', () => {
    expect([...Array(256).keys()].filter((b) => !coin(true, b)).length).toBe(64); expect([...Array(256).keys()].filter((b) => coin(false, b)).length).toBe(64);
    for (const truth of [0, 10, 40, 100]) { let yes = 0, no = 0; for (let person = 0; person < 100; person++) for (let b = 0; b < 256; b++) if (coin(person < truth, b)) yes++; else no++; expect((share(yes, no) as { share: number }).share).toBe(truth); }
  });
});

describe('what people tell us', () => {
  const wish = (words: string, more: object = {}) => ({ kind: 'wish', words, on: 'web', ...more });
  const tell = async (m: object, t?: string) => (await send('words', { ...m, ticket: t ?? await ticket() })).json() as Promise<{ ok?: true; no?: string }>;
  const kept = async () => ((await (await send('sums', { words: true }, KEY)).json()) as { words: { words: string }[] }).words;
  test('is kept as it was sent, with its month and nothing else about when or who', async () => {
    const t = await ticket(); expect(await tell(wish('Share a list with P1'), t)).toEqual({ ok: true });
    const [row] = (await tables()).told; expect(Object.keys(row).sort()).toEqual(['id', 'kind', 'month', 'place', 'until', 'words']); expect([row.month, row.until]).toEqual(['2037-06', Date.UTC(2037, 8, 1)]);
    expect(JSON.stringify(await tables())).not.toContain(t); expect(await kept()).toEqual([{ month: '2037-06', kind: 'wish', place: 'web', words: 'Share a list with P1' }]);
  });
  test('needs a reading ticket of today, once, so that a stranger cannot fill the box', async () => {
    const t = await ticket(); await tell(wish('one'), t);
    for (const [bad, no] of [[t, 'spent'], ['x', 'ticket'], [await ticket('words'), 'ticket'], [await ticket('read', Math.floor(now / DAY) - 1), 'stale']] as const) expect(await tell(wish('two'), bad)).toEqual({ no });
    expect(await ask({ ticket: t })).toEqual({ no: 'spent' }); expect(await kept()).toHaveLength(1);
  });
  test('is refused when it is too long, empty, or holds what cannot be seen', async () => {
    for (const w of ['', ' ', 'x'.repeat(401), 'a\nb', 'a\u202eb', 'a\u0000b', 'a\u{E0041}b', ' a']) expect([w, await tell(wish(w))]).toEqual([w, { no: 'input' }]);
    for (const more of [{ kind: 'order' }, { on: 'x' }, { who: 'x' }]) expect(await tell(wish('a', more))).toEqual({ no: 'input' });
    expect(plain('  a\n\u202eb \u{E0041}c ')).toBe('a b c'); expect(await tell(wish('क्‍ष can stay'))).toEqual({ ok: true });
  });
  test('goes with the third month after it came, whether anybody looks or not', async () => {
    await tell(wish('old')); at(Date.UTC(2037, 6, 2)); await tell(wish('new')); at(Date.UTC(2037, 8, 1)); expect((await kept()).map((x) => x.words)).toEqual(['new']);
    expect(await runDurableObjectAlarm(tally() as never)).toBe(true); expect((await tables()).told.map((x) => x.words)).toEqual(['new']);
    at(Date.UTC(2037, 9, 1)); await runDurableObjectAlarm(tally() as never); expect((await tables()).told).toEqual([]);
  });
  test('cannot be read without the key', async () => { await tell(wish('one')); expect((await send('sums', { words: true })).status).toBe(404); });
});
