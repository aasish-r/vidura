// What devices answer, and what people tell us.
import { evictDurableObject, runDurableObjectAlarm, runInDurableObject } from 'cloudflare:test';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { type Message, PICKS, PLACES, QUESTIONS, type Question, STAYS, message, plain, spoken, written } from '@vidura/assistant/counting';
import { type People, share } from '@vidura/server';
import { MOST, type Quarter, type Sums } from '../src/tally.ts';
import { E, KEY, ask, send, tally, ticket } from './ask.ts';

const DAY = 86_400_000;
const JUNE = Date.UTC(2037, 5, 10, 12);
let now = JUNE;
const at = (t: number) => { now = t; vi.setSystemTime(t); };
const clear = () => runInDurableObject(tally() as never, (_: unknown, s: DurableObjectState) => { for (const t of ['answer', 'stay', 'pick', 'told', 'day']) s.storage.sql.exec(`DELETE FROM ${t}`); });
/** What the door says: as many people in each month, and as many who came in it. */
const people = (n: number, came = n) => (E.PEOPLE as unknown as { set(m: People[] | null): Promise<void> }).set(['2037-01', '2037-04', '2037-05', '2037-06'].map((month) => ({ month, people: n, came })));
const away = () => (E.PEOPLE as unknown as { set(m: null): Promise<void> }).set(null);
beforeEach(async () => { await people(1000); now = JUNE; vi.useFakeTimers({ toFake: ['Date'], now }); await clear(); });
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });

const tables = () => runInDurableObject(tally() as never, (_: unknown, s: DurableObjectState) => Object.fromEntries(['answer', 'stay', 'pick', 'told', 'day'].map((t) => [t, s.storage.sql.exec(`SELECT * FROM ${t}`).toArray()]))) as Promise<Record<string, Record<string, unknown>[]>>;
const count = async (m: unknown, headers = {}) => (await send('count', m, headers)).json() as Promise<{ ok?: boolean; no?: string }>;
type Shown = Extract<Quarter, { all: number }>;
const sums = async (): Promise<Omit<Sums, 'quarters'> & { quarters: Shown[] }> => (await send('sums', {}, KEY)).json() as Promise<Omit<Sums, 'quarters'> & { quarters: Shown[] }>;
/** Many answers at once, past the day's limit, as many days would bring them. */
const fill = (ms: Message[]) => runInDurableObject(tally() as never, ((o: { add(m: Message): boolean; room(): boolean }) => { const real = o.room; o.room = () => true; for (const m of ms) o.add(m); o.room = real; }) as never);
const many = (n: number, m: Message): Message[] => Array<Message>(n).fill(m);
const money = (yes: boolean, on: Message['on'] = 'web'): Message => ({ ask: 'money', yes, on }), tasks = (yes: boolean, on: Message['on'] = 'web'): Message => ({ ask: 'tasks', yes, on });
const JULY = Date.UTC(2037, 6, 1);

describe('an answer', () => {
  test('is added to a number, and nothing about who sent it or when is written anywhere', async () => {
    const lines: string[] = []; for (const how of ['log', 'info', 'warn', 'error', 'debug'] as const) vi.spyOn(console, how).mockImplementation((...a: unknown[]) => { lines.push(a.map(String).join(' ')); });
    for (const yes of [true, true, false]) expect(await count(money(yes))).toEqual({ ok: true });
    expect(await count({ stay: 28, joined: '2037-05', relies: true, on: 'android' })).toEqual({ ok: true });
    expect(await tables()).toEqual({ answer: [{ quarter: '2037-2', ask: 'money', place: 'web', yes: 2, no: 1 }], stay: [{ month: '2037-06', joined: '2037-05', after: 28, here: 1, rely: 1 }], pick: [], told: [], day: [{ one: 1, day: Math.floor(now / DAY), answers: 4, words: 0 }] });
    expect(lines).toEqual([]);                       // not even that one came: a line has its time
  });
  test('that is not on the public list is not added, whatever is wrong with it', async () => {
    const good = money(true), wrong: unknown[] = [null, 'x', [], {}, [good], { ...good, id: 'x' }, { ...good, at: 1 }, { ...good, ask: 'medicine' }, { ...good, ask: 'constructor' }, { ...good, yes: 1 }, { ...good, on: 'Pixel 7' }, { ask: 'money', on: 'web' }, { stay: 29, joined: '2037-05', relies: true, on: 'web' }, { stay: 28, joined: '2037-05', on: 'web' }, { stay: 0, joined: '2037-05', relies: true, on: 'web' }, { stay: 28, joined: '2037-05', relies: 1, on: 'web' }, { stay: 28, joined: '2037-05-03', relies: true, on: 'web' }, { stay: 28, joined: '2037-07', relies: true, on: 'web' }, { stay: 28, joined: '1999-05', relies: true, on: 'web' }, { stay: 28, joined: '2037-05', relies: true, on: 'web', ask: 'money', yes: true }];
    for (const m of wrong) expect([m, await count(m)]).toEqual([m, { no: 'input' }]);
    expect(await (await send('count', JSON.stringify(good).padEnd(300))).json()).toEqual({ no: 'input' });
    expect((await tables()).answer).toEqual([]);
  });
  test('with anything beside it that could say who asks is refused', async () => {
    for (const h of ['authorization', 'cookie', 'cf-connecting-ip', 'x-forwarded-for', 'x-real-ip']) expect((await send('count', money(true), { [h]: 'x' })).status).toBe(400);
    expect((await tables()).answer).toEqual([]);
  });
  test('stops at the day\'s number, so that a flood costs little, and starts again tomorrow', async () => {
    await runInDurableObject(tally() as never, (_: unknown, s: DurableObjectState) => s.storage.sql.exec('INSERT INTO day VALUES(1, ?, ?, 0)', Math.floor(now / DAY), MOST.answers - 1));
    expect(await count(money(true))).toEqual({ ok: true }); expect(await count(money(true))).toEqual({ ok: false }); expect((await tables()).answer[0].yes).toBe(1);
    at(now + DAY); expect(await count(money(true))).toEqual({ ok: true });
  });
  test('comes from a list so short that everybody\'s are alike', () => {
    const month = '2037-06', lists = [...PLACES.flatMap((on) => Object.keys(QUESTIONS).flatMap((q) => [true, false].map((yes) => ({ ask: q, yes, on })))), ...PLACES.flatMap((on) => STAYS.flatMap((stay) => (stay ? [true, false] : [undefined]).map((relies) => ({ stay, joined: '2037-05', ...(relies === undefined ? {} : { relies }), on }))))] as Message[];
    expect(new Set(lists.map(written)).size).toBe(lists.length); expect(lists.length).toBeLessThan(100); for (const m of lists) expect(message(m, month)).toBe(m);
  });
});

describe('small groups', () => {
  test('about a life: below a hundred answers nothing, and above it the coin is taken out', async () => {
    await fill([...many(60, money(true)), ...many(39, money(false))]); at(JULY); const few = await sums();
    expect(few.quarters).toEqual([{ quarter: '2037-2', all: 99, asked: { money: { all: 'few' } }, picked: {} }]); expect(few.year).toEqual({ from: '2036-3', to: '2037-2', asked: { money: { all: 'few' } } });
    at(JUNE); await fill(many(1, money(false))); at(JULY);
    // 60 of 100 said yes. With one in four turned round, that is what 70 of 100 would sound like.
    expect((await sums()).quarters[0].asked).toEqual({ money: { all: { answers: 100, share: 70, margin: 20 } } });
  });
  test('about the product: plain, from fifty on, and never a side of fewer than ten', async () => {
    await fill([...many(30, tasks(true)), ...many(19, tasks(false))]); at(JULY); expect((await sums()).quarters[0].asked.tasks).toEqual({ all: 'few' });
    at(JUNE); await fill(many(1, tasks(false))); at(JULY); expect((await sums()).quarters[0].asked.tasks).toEqual({ all: { answers: 50, share: 60, margin: 14 } }); expect((await sums()).year).toBeNull();
    at(JUNE); await clear(); await fill([...many(9, tasks(true)), ...many(91, tasks(false))]); at(JULY); expect((await sums()).quarters[0].asked.tasks).toEqual({ all: { answers: 100, share: 'few yes' } });
  });
  test('what is not over is not shown at all: neither the quarter of an answer nor the month of a stay', async () => {
    await fill([...many(300, money(true)), ...many(300, { stay: 0, joined: '2037-06', on: 'web' }), ...many(300, tasks(true))]);
    const s = await sums(); expect([s.quarters, s.year, s.stays]).toEqual([[], null, []]);
  });
  test('nothing finer than a quarter is written down, so no sum can be taken from another', async () => {
    await fill(many(3, tasks(true))); at(JUNE - 60 * DAY); await fill(many(3, tasks(true))); expect((await tables()).answer).toEqual([{ quarter: '2037-2', ask: 'tasks', place: 'web', yes: 6, no: 0 }]);
  });
  test('people who are still here are shown in tens from twenty on, and who relies on it from fifty', async () => {
    const stay = (after: 0 | 28 | 90, relies?: boolean): Message => ({ stay: after, joined: '2037-01', ...(relies === undefined ? {} : { relies }), on: 'web' });
    await fill([...many(77, stay(0)), ...many(25, stay(28, true)), ...many(34, stay(28, false)), ...many(20, stay(90, true)), ...many(29, stay(90, false))]); at(JULY);
    expect((await sums()).stays).toEqual([{ joined: '2037-01', after: { 0: { here: 70 }, 28: { here: 50, rely: 20 }, 90: { here: 40, rely: 'few' } } }]);
    at(JUNE); await clear(); await fill([...many(9, stay(28, true)), ...many(80, stay(28, false))]); at(JULY); expect((await sums()).stays[0].after[28]).toEqual({ here: 80, rely: 'few' });
  });
  test('where one place is too small, no place is shown, or it could be worked out', async () => {
    await fill([...many(150, tasks(true, 'android')), ...many(49, tasks(false, 'web'))]); at(JULY); expect((await sums()).quarters[0].asked.tasks!.on).toBeUndefined();
    at(JUNE); await fill(many(1, tasks(false, 'web'))); at(JULY); expect((await sums()).quarters[0].asked.tasks!.on).toEqual({ android: { answers: 150, share: 'few no' }, web: { answers: 50, share: 'few yes' } });
  });
  test('the coin turns one in four about a life and none about the product, and what comes out of the sums is the truth again', () => {
    const bytes = [...Array(256).keys()];
    for (const q of Object.keys(QUESTIONS) as Question[]) for (const truth of [true, false]) expect([q, bytes.filter((b) => spoken(q, truth, b) !== truth).length]).toEqual([q, QUESTIONS[q].about === 'life' ? 64 : 0]);
    for (const truth of [0, 10, 40, 100]) { let yes = 0, no = 0; for (let person = 0; person < 100; person++) for (const b of bytes) if (spoken('body', person < truth, b)) yes++; else no++; expect((share(yes, no, 'life', yes + no) as { share: number }).share).toBe(truth); }
  });
});

describe('made-up answers beside an honest one', () => {
  const shown = async () => { at(JULY); const s = await sums(); at(JUNE); return s; };
  test('do not show what the honest one was: with more answers than people nothing of that quarter is shown', async () => {
    // Whoever reads the sums sent 49 of their own first, 25 of them yes. Three people use Vidura, and one of them answers.
    for (const honest of [true, false]) {
      await clear(); await people(3); await fill([...many(25, tasks(true)), ...many(24, tasks(false)), ...many(2, money(true)), tasks(honest)]); const s = await shown();
      expect(s.quarters).toEqual([{ quarter: '2037-2', held: true }]); expect(s.year).toBeNull();
    }
    await people(50); expect((await shown()).quarters[0]).toMatchObject({ all: 52, asked: { tasks: { all: { answers: 50 } } } });
    await people(49); expect((await shown()).quarters).toEqual([{ quarter: '2037-2', held: true }]);
  });
  test('about a life are held back over the year as well, and a quarter that is held back is not in it', async () => {
    const spread = async () => { await clear(); for (const t of [JUNE - 200 * DAY, JUNE - 100 * DAY, JUNE]) { at(t); await fill(many(50, money(true))); } };
    const each = (n: number) => (E.PEOPLE as unknown as { set(m: People[]): Promise<void> }).set(['2036-11', '2037-03', '2037-06'].map((month) => ({ month, people: n, came: 0 })));
    await each(150); await spread(); expect((await shown()).year!.asked.money!.all).toMatchObject({ answers: 150 });
    await each(149); expect((await shown()).year!.asked.money!.all).toBe('few');
    await each(150); await fill(many(101, money(false))); const s = await shown(); expect(s.quarters.at(-1)).toEqual({ quarter: '2037-2', held: true });
    expect(s.year!.asked.money!.all).toMatchObject({ answers: 100, share: 100 });      // the two honest quarters, and nothing of the third
  });
  test('by a tap, or of who is still here, are held back in the same way', async () => {
    const stay = (relies: boolean): Message => ({ stay: 28, joined: '2037-05', relies, on: 'web' });
    await people(3); await fill([...many(19, stay(true)), ...many(30, stay(false)), stay(true)]); expect((await shown()).stays).toEqual([{ joined: '2037-05', after: { 28: { here: 'few' } } }]);
    await people(50); expect((await shown()).stays[0].after[28]).toEqual({ here: 50, rely: 20 }); await people(1000, 49); expect((await shown()).stays[0].after[28]).toEqual({ here: 'few' });
    await clear(); await runInDurableObject(tally() as never, (_: unknown, s: DurableObjectState) => { s.storage.sql.exec("INSERT INTO pick VALUES('2037-2', 'matter', 'lot', 50)"); });
    await people(49); expect((await shown()).quarters).toEqual([{ quarter: '2037-2', held: true }]); await people(50); expect((await shown()).quarters[0]).toMatchObject({ picked: { matter: { answers: 50 } } });
  });
  test('are held back too when nobody says how many people there are, and the cost is shown all the same', async () => {
    const lines: string[] = []; vi.spyOn(console, 'log').mockImplementation((...a: unknown[]) => { lines.push(a.map(String).join(' ')); });
    await fill(many(300, tasks(true))); await away(); const s = await shown() as Awaited<ReturnType<typeof sums>> & { cost?: object }; expect(s.quarters).toEqual([{ quarter: '2037-2', held: true }]); expect(s.cost).toBeTruthy(); expect(lines.some((l) => l.includes('"sums"') && l.includes('error'))).toBe(true);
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
    for (const more of [{ kind: 'order' }, { on: 'x' }, { who: 'x' }, { first: true }]) expect(await tell(wish('a', more))).toEqual({ no: 'input' });
    expect(plain('  a\n\u202eb \u{E0041}c ')).toBe('a b c'); expect(await tell(wish('क्‍ष can stay'))).toEqual({ ok: true });
  });
  test('goes into the table that the first version online made, and what that knew of a device is gone', async () => {
    await runInDurableObject(tally() as never, (_: unknown, s: DurableObjectState) => { s.storage.sql.exec('DROP TABLE told'); s.storage.sql.exec("CREATE TABLE told(id INTEGER PRIMARY KEY, until INTEGER NOT NULL, month TEXT NOT NULL, kind TEXT NOT NULL, place TEXT NOT NULL, first INTEGER NOT NULL, words TEXT NOT NULL) STRICT"); s.storage.sql.exec("INSERT INTO told VALUES(1, ?, '2037-06', 'wish', 'web', 1, 'old')", Date.UTC(2037, 8, 1)); });
    await evictDurableObject(tally() as never); expect(await tell(wish('new'))).toEqual({ ok: true }); expect((await kept()).map((x) => x.words).sort()).toEqual(['new', 'old']); expect(Object.keys((await tables()).told[0])).not.toContain('first');
  });
  test('goes with the third month after it came, whether anybody looks or not', async () => {
    await tell(wish('old')); at(Date.UTC(2037, 6, 2)); await tell(wish('new')); at(Date.UTC(2037, 8, 1)); expect((await kept()).map((x) => x.words)).toEqual(['new']);
    expect(await runDurableObjectAlarm(tally() as never)).toBe(true); expect((await tables()).told.map((x) => x.words)).toEqual(['new']);
    at(Date.UTC(2037, 9, 1)); await runDurableObjectAlarm(tally() as never); expect((await tables()).told).toEqual([]);
  });
  test('by a tap on one of a few answers is added up, with a ticket, and shown from fifty', async () => {
    const tap = (more: object = {}) => ({ pick: 'matter', is: 'lot', on: 'web', ...more }), t = await ticket();
    expect(await tell(tap(), t)).toEqual({ ok: true }); expect(await tell(tap(), t)).toEqual({ no: 'spent' }); expect(await tell(tap(), 'x')).toEqual({ no: 'ticket' });
    for (const bad of [{ is: 'maybe' }, { pick: 'told' }, { pick: 'constructor' }, { words: 'x' }]) expect(await tell(tap(bad))).toEqual({ no: 'input' });
    expect((await tables()).pick).toEqual([{ quarter: '2037-2', pick: 'matter', is_: 'lot', n: 1 }]); expect(Object.keys(PICKS)).toHaveLength(2);
    await runInDurableObject(tally() as never, (_: unknown, s: DurableObjectState) => { s.storage.sql.exec("UPDATE pick SET n = 41"); s.storage.sql.exec("INSERT INTO pick VALUES('2037-2', 'matter', 'not much', 8)"); });
    at(JULY); expect((await sums()).quarters[0].picked).toEqual({ matter: { answers: 'few' } });
    await runInDurableObject(tally() as never, (_: unknown, s: DurableObjectState) => { s.storage.sql.exec("UPDATE pick SET n = 9 WHERE n = 8"); }); expect((await sums()).quarters[0].picked).toEqual({ matter: { answers: 50, is: { lot: 40, little: 'few', 'not much': 'few' } } });
  });
  test('cannot be read without the key', async () => { await tell(wish('one')); expect((await send('sums', { words: true })).status).toBe(404); });
});
