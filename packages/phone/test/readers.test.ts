import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as fc from 'fast-check';
import type { Fact } from '../src/index.ts';
import { facts, type Raw } from '../src/readers.ts';

const H = 3_600_000, M = 60_000, T = Date.parse('2026-12-17T00:00:00+05:30');
const raw = (r: Partial<Raw>): Raw => ({ now: T + 20 * H, days: [{ day: '2026-12-17', from: T, to: T + 24 * H }], ...r });
const body = <K extends Fact['source']>(r: Raw, source: K) => facts(r).find((f) => f.source === source)?.body as Extract<Fact, { source: K }>['body'];

test('what was not read gives no fact, and what was read and is empty says so', () => {
  assert.deepEqual(facts(raw({})), []);
  assert.deepEqual(body(raw({ sleep: [] }), 'sleep'), { from: T, to: T + 20 * H, nights: [] });
});

test('a day without a step count is left out, and a counted zero stays', () => {
  const b = body(raw({ steps: [{ day: '2026-12-15', steps: null }, { day: '2026-12-16', steps: 0 }, { day: '2026-12-17', steps: 5210 }] }), 'steps');
  assert.ok('days' in b); assert.deepEqual(b.days, [{ day: '2026-12-16', steps: 0 }, { day: '2026-12-17', steps: 5210 }]);
});

test('two apps that saw one night give one night, and time awake is taken off once', () => {
  const night = { from: T - 2 * H, to: T + 5 * H };
  const b = body(raw({ sleep: [
    { ...night, awake: [{ from: T, to: T + 20 * M }, { from: T + 10 * M, to: T + 30 * M }, { from: T + 5 * H - 5 * M, to: T + 6 * H }] },
    { from: T - H, to: T + 4 * H, awake: [] }, { from: T + 9 * H, to: T + 9.5 * H, awake: [] }] }), 'sleep');
  assert.ok('nights' in b); assert.deepEqual(b.nights, [{ ...night, asleep: 385 }, { from: T + 9 * H, to: T + 9.5 * H, asleep: 30 }]);
});

test('sleep never overlaps itself and never exceeds the night, whatever the apps wrote', async () => {
  const span = fc.tuple(fc.nat(2000), fc.integer({ min: -10, max: 700 })).map(([a, n]) => ({ from: T + a * M, to: T + (a + n) * M }));
  await fc.assert(fc.property(fc.array(fc.record({ s: span, awake: fc.array(span, { maxLength: 4 }) }), { maxLength: 8 }), (rows) => {
    const b = body(raw({ sleep: rows.map((r) => ({ ...r.s, awake: r.awake })) }), 'sleep'); assert.ok('nights' in b);
    b.nights.forEach((n, i) => { assert.ok(n.asleep >= 0 && n.asleep * M <= n.to - n.from); if (i) assert.ok(n.from >= b.nights[i - 1].to); });
  }));
});

test('an event for whole days keeps its days in every zone, and cancelled or declined ones are left out', () => {
  const row = { place: ' ', calendar: 'Home', gone: false };
  const b = body(raw({ calendar: { from: T, to: T + H, rows: [
    { ...row, id: '1', from: Date.parse('2026-12-24T00:00:00Z'), to: Date.parse('2026-12-26T00:00:00Z'), allDay: true, title: 'Holiday' },
    { ...row, id: '2', from: T, to: T + H, allDay: false, title: ' Dentist ', place: 'Clinic' },
    { ...row, id: '3', from: T, to: T + H, allDay: false, title: 'Off', gone: true }, { ...row, id: '4', from: T, to: T + H, allDay: false, title: '' }, { ...row, id: '5', from: T, to: T + H, allDay: false, title: 'Invited', open: true }] } }), 'calendar');
  assert.ok('events' in b);
  assert.deepEqual(b.events, [{ id: '1', title: 'Holiday', calendar: 'Home', day: '2026-12-24', last: '2026-12-25' }, { id: '2', title: 'Dentist', calendar: 'Home', place: 'Clinic', from: T, to: T + H }, { id: '5', title: 'Invited', calendar: 'Home', open: true, from: T, to: T + H }]);
});

test('cycle days are the days written down, once each', () => {
  const b = body(raw({ cycle: [{ from: '2026-11-29', to: '2026-12-02' }, { from: '2026-12-01', to: '2026-12-01' }] }), 'cycle');
  assert.ok('days' in b); assert.deepEqual(b.days, ['2026-11-29', '2026-11-30', '2026-12-01', '2026-12-02']);
});

test('screen time: one app at a time, the home screen and a dark screen count for nothing', () => {
  const e = (min: number, app: string, kind: number) => ({ at: T + min * M, app, kind });
  const b = body(raw({ screen: { home: ['home'], names: { a: 'Maps' }, kinds: { a: 6, b: -1 }, events: [e(-60, 'home', 1), e(0, 'a', 1), e(10, 'b', 1), e(10, 'a', 2), e(25, 'b', 2), e(25, 'home', 1), e(40, 'a', 1), e(45, '', 16), e(100, 'a', 23)] } }), 'screen');
  assert.deepEqual(b, { day: '2026-12-17', minutes: 30, whole: false, apps: [{ id: 'a', name: 'Maps', kind: 'maps', minutes: 15, at: [[T, T + 10 * M], [T + 40 * M, T + 45 * M]] }, { id: 'b', name: 'b', minutes: 15, at: [[T + 10 * M, T + 25 * M]] }] });
});

test('a day the phone only half remembers is not called whole, and one it has forgotten is not a zero', () => {
  const days = [-2, -1, 0].map((n) => ({ day: new Date(T + n * 24 * H + 6 * H).toISOString().slice(0, 10), from: T + n * 24 * H, to: T + (n + 1) * 24 * H }));
  const out = facts(raw({ days, screen: { home: [], names: {}, events: [{ at: T - 5 * H, app: 'a', kind: 1 }, { at: T - 4 * H, app: 'a', kind: 2 }] } })).map((f) => [f.id.split('@')[0], (f.body as { minutes: number; whole: boolean }).minutes, (f.body as { whole: boolean }).whole]);
  assert.deepEqual(out, [['screen:2026-12-16', 60, false], ['screen:2026-12-17', 0, false]]);
});

test('minutes in front never exceed the day, whatever order the events come in', async () => {
  const event = fc.record({ at: fc.integer({ min: -300, max: 1200 }).map((m) => T + m * M), app: fc.constantFrom('a', 'b', 'c'), kind: fc.constantFrom(1, 2, 16, 23, 26, 5) });
  await fc.assert(fc.property(fc.array(event, { maxLength: 40 }), (events) => {
    const b = body(raw({ screen: { home: [], names: {}, events } }), 'screen') as { minutes: number } | undefined;
    if (b) assert.ok(b.minutes >= 0 && b.minutes <= 20 * 60);
  }));
});
