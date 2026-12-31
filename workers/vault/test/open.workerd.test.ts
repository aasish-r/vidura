// Coming without an invite, and what one person may take of the AI in a day (docs/decisions/244): what only the real Worker can get wrong. The questions both servers answer stand in packages/sync/test/suite.ts.
import { createExecutionContext, runDurableObjectAlarm, runInDurableObject } from 'cloudflare:test';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { create, holder } from '@vidura/crypto';
import { type Kind, UNIT, dollars, howMany, readTicket, today } from '@vidura/server';
import { LIMITS, TIMES } from '@vidura/sync/protocol';
import { doorIsOpen } from '../src/env.ts';
import { netOf } from '../src/index.ts';
import { People } from '../src/people.ts';
import { openWay } from '../src/share.ts';
import { E, type Life, box, call, door, inside, newLife, nobodyNew, raw, session, setDoor, stubOf } from './client.ts';
import { encode } from '@vidura/sync/cbor';

const NOW = Date.UTC(2038, 2, 3, 12), HOUR = 3_600_000, DAY = 24 * HOUR, now = { ...E };
beforeEach(async () => { vi.useFakeTimers({ toFake: ['Date'], now: NOW }); setDoor('open'); await nobodyNew(); });
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); Object.assign(E, now); });

async function byLink(): Promise<Life> { const h = await holder(), g = await create(h), { vault } = await call('begin', { code: '', ring: [g.op], sealed: [] }); return { vault: vault!, ring: g.state, key: g.key, phone: { h, me: g.me, token: (await session(vault!, h)).token!, dev: 0, n: 0 } }; }
const people = () => new People(createExecutionContext() as never, E as never);
const ways = async (l: Life, kind: Kind = 'read') => Promise.all((await call('tickets', { kind }, l.phone.token)).tickets!.map(async (t) => (await readTicket(E.TICKET_KEY, t))!.way));
const atDoor = <T>(f: (s: DurableObjectState) => T): Promise<T> => runInDurableObject(door() as never, ((_: unknown, s: DurableObjectState) => f(s)) as never) as Promise<T>;
const said = async (code: string, address: string) => { const g = await create(await holder()), r = await raw('begin', encode({ code, ring: [g.op], sealed: [] }), { address }); return (await import('@vidura/sync/cbor')).decode(new Uint8Array(await r.arrayBuffer())) as { no?: string; vault?: Uint8Array }; };

describe('the switch', () => {
  test('only one word opens the door, and a slip in the settings closes it', () => {
    for (const x of ['invite', '', 'yes', 'Open', ' open', 'true', undefined]) expect(doorIsOpen({ JOIN: x as string }), String(x)).toBe(false); expect(doorIsOpen({ JOIN: 'open' })).toBe(true);
    expect([howMany('7'), howMany('none'), howMany(''), howMany(undefined), howMany('-1'), howMany('many'), howMany('1e9')]).toEqual([7, Number.POSITIVE_INFINITY, 0, 0, 0, 0, 0]); expect([dollars('0.4'), dollars('2'), dollars('none'), dollars(''), dollars(undefined), dollars('-1'), dollars('Infinity'), dollars('2 ')]).toEqual([4000, 20_000, Number.POSITIVE_INFINITY, 0, 0, 0, 0, 0]);
  });
  test('as it goes online the door is open, by the owner’s word, and a home full of friends never meets the limit', () => { expect(now.JOIN).toBe('open'); expect(howMany(now.NEW_FROM_ONE)).toBeGreaterThanOrEqual(10); expect(howMany(now.NEW_A_DAY)).toBeGreaterThan(2 * howMany(now.NEW_FROM_NET)); expect(howMany(now.NEW_FROM_NET)).toBeGreaterThan(howMany(now.NEW_FROM_ONE)); expect(howMany(now.NEW_FROM_ONE) * (LIMITS.fresh + LIMITS.freshShelves * LIMITS.shelf), 'room that one address can take in a day').toBeLessThanOrEqual(1e9); });
});

describe('who comes', () => {
  test('one home has many addresses of one network, and counts as one', async () => {
    setDoor('open', 100, 2); const from = (n: number) => said('', `2001:db8:77:1::${n}`); expect((await from(1)).vault).toBeTruthy(); expect((await from(2)).vault).toBeTruthy(); expect(await from(3)).toEqual({ no: 'tomorrow' }); expect((await said('', '2001:db8:77:2::1')).vault).toBeTruthy();
  });
  test('a whole network has a limit of its own, so nobody with thousands of addresses takes everybody’s places', async () => {
    setDoor('open', 100, 2, 3); const from = (net: string, n: number) => said('', `2001:db8:${net}:${n.toString(16)}::1`); const all = await Promise.all([1, 2, 3, 4, 5].map((n) => from('88', n))); expect(all.filter((x) => x.vault)).toHaveLength(3); expect(all.filter((x) => x.no === 'tomorrow')).toHaveLength(2);
    expect((await from('89', 1)).vault).toBeTruthy(); for (const n of [1, 2, 3, 4]) expect((await said('', `198.51.100.${n}`)).vault, 'older addresses have no such network').toBeTruthy(); expect([netOf('2001:db8:88:1'), netOf('198.51.100.7'), netOf('none')]).toEqual(['2001:db8:88/48', null, null]);
  });
  test('the door keeps no address, only a number that is another one each day, and that goes at midnight', async () => {
    await said('', '198.51.100.7'); const rows = () => atDoor((s) => s.storage.sql.exec<{ day: number; place: ArrayBuffer; n: number }>('SELECT * FROM newcomers WHERE length(place) > 0').toArray().map((r) => ({ ...r, place: [...new Uint8Array(r.place)].join() })));
    const [one] = await rows(); expect(one).toMatchObject({ day: today(NOW), n: 1 }); expect(one.place.split(',')).toHaveLength(16); expect(JSON.stringify(await rows())).not.toContain('198.51');
    const [before] = await atDoor((s) => Promise.resolve([s.storage.getAlarm()])); expect(await before).toBeLessThanOrEqual((today(NOW) + 1) * DAY);
    vi.setSystemTime((today(NOW) + 1) * DAY); await runDurableObjectAlarm(door() as never); expect(await rows()).toEqual([]); await said('', '198.51.100.7'); expect((await rows())[0].place).not.toBe(one.place);
  });
  test('two that ask in the same moment with one ring make one vault', async () => {
    const g = await create(await holder()), body = { code: '', ring: [g.op], sealed: [] }, all = await Promise.all(Array.from({ length: 5 }, () => call('begin', body))); expect(new Set(all.map((x) => String(x.vault))).size).toBe(1);
  });
  test('without an invite is counted under a word of its own, and once', async () => {
    const was = () => atDoor((s) => s.storage.sql.exec<{ n: number }>("SELECT n FROM moved WHERE what = 'came' AND how = 'link'").toArray()[0]?.n ?? 0), n = await was(), g = await create(await holder()), body = { code: '', ring: [g.op], sealed: [] }; await call('begin', body); await call('begin', body); expect(await was()).toBe(n + 1);
  });
});

describe('a vault that nobody ever wrote in', () => {
  const alarm = (l: Life) => runDurableObjectAlarm(stubOf(l.phone.token) as never), there = (l: Life) => stubOf(l.phone.token).there();
  test('goes after thirty days, with nothing left of it', async () => {
    const l = await byLink(); vi.setSystemTime(NOW + TIMES.unused - HOUR); await alarm(l); expect(await there(l)).toBe(true); vi.setSystemTime(NOW + TIMES.unused); expect(await alarm(l)).toBe(true); expect(await there(l)).toBe(false); expect(await session(l.vault, l.phone.h)).toEqual({ no: 'gone' });
  });
  test('stays with one box in it, with somebody who still comes by, and when it began with an invite', async () => {
    const written = await byLink(), comes = await byLink(), invited = await newLife(); await call('push', { items: [box(written, written.phone)] }, written.phone.token);
    vi.setSystemTime(NOW + 20 * DAY); await session(comes.vault, comes.phone.h); vi.setSystemTime(NOW + TIMES.unused); await alarm(written); await alarm(comes); expect(await alarm(invited)).toBe(false);
    for (const l of [written, comes, invited]) expect(await there(l)).toBe(true);
    vi.setSystemTime(NOW + 300 * DAY); expect(await alarm(written)).toBe(false); expect(await there(written)).toBe(true); expect(await alarm(comes)).toBe(true); expect(await there(comes)).toBe(false);
  });
});

describe('one person’s share of the AI', () => {
  test('each ticket leads back to its own vault, no two look alike, and nobody else can open that', async () => {
    const l = await newLife(), got = await ways(l), ids = new Set(await Promise.all(got.map((w) => openWay(E, w)))); expect([...ids]).toEqual([stubOf(l.phone.token).id.toString()]); expect(new Set(got.map(String)).size).toBe(got.length);
    const bad = got[0].slice(); bad[20] ^= 1; expect(await openWay(E, bad)).toBeNull(); expect(await openWay(E, got[0].slice(1))).toBeNull(); expect(await openWay({ ...E, ID_KEY: 'A'.repeat(43) }, got[0])).toBeNull(); expect(await people().mayAsk(bad, 1)).toBe('no');
    for (const x of [-1, 0.5, Number.NaN, Number.POSITIVE_INFINITY]) expect(await people().mayAsk(got[0], x)).toBe('no');
  });
  test('when one has used up theirs only they wait, also with many asking at once, and tomorrow they go on', async () => {
    E.PERSON_DOLLARS = '0.8'; const l = await newLife(), m = await newLife(), [way] = await ways(l), [other] = await ways(m), p = people(), all = await Promise.all(Array.from({ length: 20 }, () => p.mayAsk(way, 850)));
    expect(all.filter((x) => x === 'yes')).toHaveLength(9); expect(9 * 850).toBeLessThanOrEqual(0.8 * UNIT); expect(await p.mayAsk(other, 850)).toBe('yes');
    vi.setSystemTime(NOW + DAY); expect(await p.mayAsk(way, 850)).toBe('yes');
  });
  test('what a call did not cost comes back, once at most to nothing, and not on another day', async () => {
    E.PERSON_DOLLARS = '0.1'; const l = await newLife(), [way] = await ways(l), p = people(), day = today(NOW), taken = () => inside(l.phone.token, (_, s) => s.storage.kv.get<{ units: number }>('taken')?.units);
    for (let i = 0; i < 4; i++) { expect(await p.mayAsk(way, 850)).toBe('yes'); await p.back(way, day, 810); } expect(await taken()).toBe(4 * 40); expect(await p.mayAsk(way, 850)).toBe('no');
    await p.back(way, day - 1, 500); await p.back(way, day, -500); await p.back(way, day, Number.NaN); expect(await taken()).toBe(160); await p.back(way, day, 5000); expect(await taken()).toBe(0);
  });
  test('a vault without an invite gets a small first day, and one with an invite does not', async () => {
    Object.assign(E, { PERSON_DOLLARS: '0.8', FIRST_DOLLARS: '0.1', NEW_DOLLARS: '100' }); const l = await byLink(), m = await newLife(), p = people(), [way] = await ways(l), [theirs] = await ways(m), many = async (w: Uint8Array) => { let n = 0; while (await p.mayAsk(w, 500) === 'yes') n++; return n; };
    expect([await many(way), await many(theirs)]).toEqual([2, 16]); vi.setSystemTime(NOW + DAY - HOUR); expect(await many(way)).toBe(2); vi.setSystemTime(NOW + 2 * DAY); expect(await many(way)).toBe(16);
  });
  test('many new vaults together leave a part of the day to those who were there before', async () => {
    Object.assign(E, { PERSON_DOLLARS: '1', FIRST_DOLLARS: '1', NEW_DOLLARS: '0.3' }); const p = people(), old = await byLink(); vi.setSystemTime(NOW + TIMES.fresh); const crowd = await Promise.all(Array.from({ length: 6 }, byLink)), all = await Promise.all(crowd.map(async (l) => p.mayAsk((await ways(l))[0], 1000)));
    expect(all.filter((x) => x === 'yes')).toHaveLength(3); const [mine] = await ways(old); expect(await p.mayAsk(mine, 1000)).toBe('yes');
    // Whoever was turned away because of the others has not paid for it, and what one did not need is there for the next.
    const i = all.indexOf('no'), out = crowd[i]; expect(await inside(out.phone.token, (_, s) => s.storage.kv.get<{ units: number }>('taken')?.units)).toBe(0);
    const [spent] = await ways(crowd[all.indexOf('yes')]); await p.back(spent, today(Date.now()), 900); expect(await p.mayAsk((await ways(out))[0], 900)).toBe('yes'); expect(await p.mayAsk((await ways(out))[0], 900)).toBe('no');
  });
  test('ten openings of the app on one day, and more, with a sentence each: every one gets its tickets, and only the share decides', async () => {
    const l = await newLife(), p = people(), day = today(NOW); for (let i = 0; i < 30; i++) { const got = await ways(l); expect(got.length).toBe(10); expect(await p.mayAsk(got[0], 850)).toBe('yes'); await p.back(got[0], day, 790); }
    const words = await ways(l, 'words'); expect(words.length).toBe(5); expect(await inside(l.phone.token, (_, s) => s.storage.kv.get<{ units: number }>('taken')?.units)).toBe(30 * 60);
  });
  test('what is left of a vault that was forgotten asks nothing more', async () => { const l = await newLife(), [way] = await ways(l); await call('erase', { sure: true }, l.phone.token); expect(await people().mayAsk(way, 1)).toBe('no'); await people().back(way, today(NOW), 1); });
  test('as it goes online each person has a share with an end, and it is the same for whoever is new', () => { expect([now.PERSON_DOLLARS, now.FIRST_DOLLARS, now.NEW_DOLLARS].map(dollars)).toEqual([20_000, 20_000, Number.POSITIVE_INFINITY]); });
});
