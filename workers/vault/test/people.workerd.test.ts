// The sums of people: what the door is told, what it shows, and what a vault keeps about its own month.
import { createExecutionContext, runInDurableObject } from 'cloudflare:test';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { create, holder } from '@vidura/crypto';
import { inviteCodeHash, newInviteCode } from '@vidura/crypto/server';
import { decode, encode } from '@vidura/sync/cbor';
import { stepOf, stepsFrom } from '@vidura/server';
import { doorOf, forAll } from '../src/env.ts';
import { People } from '../src/people.ts';
import { E, type Life, call, door, inside, invite, newLife, raw, session } from './client.ts';

/** Made-up steps, only for the tests. */
const S = stepsFrom(E.USE_STEPS);
const JUNE = Date.UTC(2037, 5, 10, 12), DAY = 86_400_000, KEY = { 'x-count': 'a counting key that only the tests use' };
beforeEach(async () => { vi.useFakeTimers({ toFake: ['Date'], now: JUNE }); await runInDurableObject(door() as never, (_: unknown, s: DurableObjectState) => { s.storage.sql.exec('DELETE FROM people'); s.storage.sql.exec('DELETE FROM moved'); }); });
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });

interface Month { month: string; people: number; steps: (number | 'few')[]; invited: Record<string, number>; came: Record<string, number>; left: number; last: Record<string, number>; cameInAll: number; leftInAll: number }
const sums = async (): Promise<Month[]> => { const now = Date.now(); vi.setSystemTime(Date.UTC(2037, 11, 1)); const r = await raw('people', '', { headers: KEY }); vi.setSystemTime(now); return (await r.json() as { months: Month[] }).months; };
/** What the door has written down, all of it. */
const steps = () => runInDurableObject(door() as never, (_: unknown, s: DurableObjectState) => s.storage.sql.exec<{ month: string; step: number; n: number }>('SELECT * FROM people WHERE n > 0 ORDER BY month, step').toArray().map((r) => [r.month, r.step, r.n])) as Promise<unknown[]>;
const own = (l: Life) => inside(l.phone.token, (_, s) => s.storage.sql.exec('SELECT month, weight, step FROM month').toArray());
const invited = async (how?: string) => (decode(new Uint8Array(await (await raw('invites', encode({ count: 1, days: 1, ...(how === undefined ? {} : { how }) }), { headers: { 'x-owner': E.OWNER_KEY } })).arrayBuffer())) as { codes: string[] }).codes[0];
async function come(how: string): Promise<{ again: () => Promise<unknown>; vault: Uint8Array; h: Awaited<ReturnType<typeof holder>>; token: string }> {
  const h = await holder(), g = await create(h), code = await invited(how), body = { code, ring: [g.op], sealed: [] }, { vault } = await call('begin', body); return { again: () => call('begin', body), vault: vault!, h, token: (await session(vault!, h)).token! };
}

describe('people in a month', () => {
  test('are counted once, however often they come, and again in the next month', async () => {
    const l = await newLife(); for (let i = 0; i < 3; i++) { vi.setSystemTime(JUNE + i * DAY); await session(l.vault, l.phone.h); } await newLife();
    vi.setSystemTime(JUNE + 25 * DAY); await session(l.vault, l.phone.h); expect(await steps()).toEqual([['2037-06', 0, 2], ['2037-07', 0, 1]]);
    expect((await sums()).map((m) => [m.month, m.people])).toEqual([['2037-06', 2], ['2037-07', 1]]);
  });
  test('move to another step when their tickets pass it, and the number of people stays', async () => {
    const l = await newLife(); await newLife(); let given = 0;
    for (let d = 0; d < 6; d++) { vi.setSystemTime(JUNE + d * DAY); const token = (await session(l.vault, l.phone.h)).token!; for (let i = 0; i < 5; i++) given += S.words * (await call('tickets', { kind: 'words' }, token)).tickets!.length; given += S.read * (await call('tickets', { kind: 'read' }, token)).tickets!.length; l.phone.token = token; }
    expect(given).toBeGreaterThan(S.at[2]); expect(await steps()).toEqual([['2037-06', 0, 1], ['2037-06', stepOf(S.at, given), 1]]);
    expect(await own(l)).toEqual([{ month: '2037-06', weight: given, step: stepOf(S.at, given) }]);
    // Of the month before, a vault remembers nothing.
    vi.setSystemTime(JUNE + 25 * DAY); l.phone.token = (await session(l.vault, l.phone.h)).token!; expect(await own(l)).toEqual([{ month: '2037-07', weight: 0, step: 0 }]);
  });
  test('are shown spread out only in groups of twenty and more, in tens', async () => {
    await runInDurableObject(door() as never, (_: unknown, s: DurableObjectState) => { for (const [step, n] of [[0, 47], [1, 20], [2, 19], [6, 1]]) s.storage.sql.exec("INSERT INTO people VALUES('2037-06', ?, ?)", step, n); });
    expect((await sums())[0]).toMatchObject({ people: 87, steps: [40, 20, 'few', 'few'] });
  });
  test('are not shown before the month is over', async () => { await newLife(); expect((await (await raw('people', '', { headers: KEY })).json() as { months: Month[] }).months).toEqual([]); });
  test('nothing that the door keeps says who, or when beyond the month', async () => {
    const l = await newLife(); const all = await runInDurableObject(door() as never, (_: unknown, s: DurableObjectState) => ['people', 'moved'].map((t) => [t, s.storage.sql.exec(`SELECT * FROM ${t}`).columnNames])) as [string, string[]][];
    expect(all).toEqual([['people', ['month', 'step', 'n']], ['moved', ['month', 'what', 'how', 'n']]]); expect((await own(l)).length).toBe(1);
  });
  test('who was given the last of a day\'s tickets is counted by kind, once for the day', async () => {
    const was = E.LIMIT_WORDS; E.LIMIT_WORDS = '25'; const l = await newLife(); for (let i = 0; i < 7; i++) await call('tickets', { kind: 'words' }, l.phone.token); for (let i = 0; i < 2; i++) await call('tickets', { kind: 'read' }, l.phone.token); expect((await sums())[0].last).toEqual({ words: 1 }); E.LIMIT_WORDS = was;
  });
  test('counting that fails keeps nobody out', async () => {
    vi.spyOn(console, 'log').mockImplementation(() => {}); const l = await newLife(); await inside(l.phone.token, (_, s) => { s.storage.sql.exec('DROP TABLE month'); });
    const s = await session(l.vault, l.phone.h); expect(s.token).toBeTruthy(); expect((await call('tickets', { kind: 'read' }, s.token)).tickets).toHaveLength(10);
  });
});

describe('coming and going', () => {
  test('says which batch of invites people came with, once for each', async () => {
    const a = await come('friends'); await a.again(); await come('forum'); await come('');
    const [m] = await sums(); expect([m.invited, m.came, m.left]).toEqual([{ friends: 1, forum: 1, 'no word': 1 }, { friends: 1, forum: 1, 'no word': 1 }, 0]);
    expect(await call('erase', { sure: true }, a.token)).toEqual({}); expect((await sums())[0].left).toBe(1);
    vi.setSystemTime(JUNE + 40 * DAY); await come('forum'); expect((await sums()).map((m) => [m.month, m.cameInAll, m.leftInAll])).toEqual([['2037-06', 3, 1], ['2037-07', 4, 1]]);
  });
  test('leaves our own checks out of everything, and what people share as well', async () => {
    const c = await come('check'); await call('tickets', { kind: 'words' }, c.token); await call('erase', { sure: true }, c.token); expect(await steps()).toEqual([]); expect(await sums()).toEqual([]);
    const l = await newLife(), before = await steps(), { code } = await call('shelf', {}, l.phone.token), h = await holder(), g = await create(h), { vault } = await call('begin', { code: code!, ring: [g.op], sealed: [] }), { token } = await session(vault!, h); expect(await steps()).toEqual(before);
    expect(await call('erase', { sure: true }, token)).toEqual({}); vi.setSystemTime(JUNE + 40 * DAY); await come('forum'); expect((await sums()).map((m) => [m.month, m.cameInAll, m.leftInAll])).toEqual([['2037-06', 1, 0], ['2037-07', 2, 0]]);
    expect((await raw('invites', encode({ count: 1, days: 1, how: 'shelf' }), { headers: { 'x-owner': E.OWNER_KEY } })).status).toBe(200); expect(await invited('shelf').catch(() => 'refused')).toBe('refused');
  });
  test('an invite opens only what there is to open, and only by the key of the owner', async () => {
    const ask = async (opens: unknown, key = E.OWNER_KEY) => { const r = await raw('invites', encode({ count: 1, days: 1, opens }), { headers: { 'x-owner': key } }); return r.status === 200 ? decode(new Uint8Array(await r.arrayBuffer())) as { no?: string; codes?: string[] } : r.status; };
    for (const bad of ['choices', ['everything'], ['medicines'], ['choices', 7], [['choices']]]) expect(await ask(bad)).toEqual({ no: 'bad' }); expect(await ask(['choices'], 'x'.repeat(40))).toBe(404); expect((await ask(['choices']) as { codes: string[] }).codes).toHaveLength(1);
  });
  // There is one word today. The next one may not get lost beside it.
  test('both words of an invite open, in whichever order they were given', async () => {
    for (const both of [['choices', 'next'], ['next', 'choices']]) { const l = await newLife(), code = newInviteCode(); await doorOf(E).invite([inviteCodeHash(code)], Date.now() + DAY, '', both); expect((await call('opens', { code }, l.phone.token) as { opens: string[] }).opens).toEqual(expect.arrayContaining(both)); }
  });
  test('nobody has decided on a vault from before the switch, and that is no "no"; a new one is decided from its first day', async () => {
    const l = await newLife(); expect(await call('opens', { code: '' }, l.phone.token)).toEqual({ opens: ['choices', 'medicines'], decided: true }); await inside(l.phone.token, (_, s) => { s.storage.kv.delete('opens'); }); expect(await call('opens', { code: '' }, l.phone.token)).toEqual({ opens: ['choices', 'medicines'], decided: false });
    const [code] = await invite(1, 1, ['choices']); expect(await call('opens', { code }, l.phone.token)).toEqual({ opens: ['choices', 'medicines'], decided: true });
    // What is open for everybody is written nowhere in a vault, so it closes when the setting goes, for whoever has no invite for it. A slip in the setting opens nothing.
    await inside(l.phone.token, (_, s) => { expect(s.storage.kv.get('opens')).toEqual(['choices']); }); expect(E.OPEN_FOR_ALL).toBe('choices'); for (const [set, open] of [['choices everything', ['choices']], ['Choices choice choices,medicines', []], ['medicines', []], [undefined, []]] as const) expect(forAll({ ...E, OPEN_FOR_ALL: set } as never)).toEqual(open);
  });
  test('an app from before 1 January 2027 is told that medicines are open, whatever is set, or it would take none in and end the ones it has', async () => {
    const was = E.OPEN_FOR_ALL; try { for (const set of ['', 'choices', 'nothing']) { E.OPEN_FOR_ALL = set; const l = await newLife(); for (const kept of [undefined, [], ['choices']]) { await inside(l.phone.token, (_, s) => { if (kept) s.storage.kv.put('opens', kept); else s.storage.kv.delete('opens'); }); const { opens } = await call('opens', { code: '' }, l.phone.token) as { opens: string[] }; expect(opens).toContain('medicines'); } } } finally { E.OPEN_FOR_ALL = was; }
  });
  test('takes only a plain word for a batch', async () => {
    for (const how of ['Asha', 'a b', 'x'.repeat(21), 7]) expect(decode(new Uint8Array(await (await raw('invites', encode({ count: 1, days: 1, how }), { headers: { 'x-owner': E.OWNER_KEY } })).arrayBuffer()))).toEqual({ no: 'bad' });
  });
});

test('the relay is told how many people there were and how many came, by month, and has no other way in', async () => {
  await come('friends'); await come('forum'); await come('check'); vi.setSystemTime(JUNE + 30 * DAY); const way = new People(createExecutionContext(), E as never);
  expect(await way.months()).toEqual([{ month: '2037-06', people: 2, came: 2 }]); expect(Object.getOwnPropertyNames(People.prototype)).toEqual(['constructor', 'months', 'mayAsk', 'back']);
});
test('the sums open with their own key, and that key makes no invites', async () => {
  for (const headers of [{}, { 'x-count': 'wrong' }, { 'x-count': E.OWNER_KEY }]) expect((await raw('people', '', { headers: headers as Record<string, string> })).status).toBe(404);
  expect((await raw('invites', encode({ count: 1, days: 1 }), { headers: { 'x-owner': KEY['x-count'] } })).status).toBe(404); expect((await raw('people', '', { headers: KEY })).status).toBe(200);
});
