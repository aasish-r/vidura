// What an open page does by itself when nothing comes through its browser's maker. The clock and the notices are played.
import assert from 'node:assert/strict';
import { type TestContext, test } from 'node:test';
import type { Entry } from '../src/index.ts';
import { maySpeak } from '../src/may-speak.ts';
import { openRings } from '../src/open-rings.ts';

const T = Date.UTC(2026, 11, 28, 10, 28), MIN = 60_000, e = (about: string, at: number, more: Partial<Entry> = {}): Entry => ({ id: `${about}/${at}`, at, until: at + 180 * MIN, exact: true, about, title: `Call the bank ${about}`, body: '18:00', locked: `A reminder, ${about}`, buttons: [], go: '{"to":"day"}', ...more });
function page(t: TestContext) {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: T }); const on: { tag: string; title: string; body?: string; data: unknown; stays?: boolean }[] = [], tones: string[] = [], shown: string[] = [], is = { may: true, sure: (_: boolean) => true };
  const rings = openRings({ lang: 'en', home: 'https://app.example/', may: () => is.may, rang: (id, quiet) => { if (!quiet) tones.push(id); }, sure: (m) => is.sure(m), files: async () => ({ getNotifications: async () => [...on] as never, showNotification: async (title: string, o?: NotificationOptions) => { shown.push(title); on.push({ tag: o?.tag ?? '', title, ...(o?.body ? { body: o.body } : {}), data: o?.data, stays: o?.requireInteraction }); } }) });
  const go = async (ms: number) => { for (let left = ms; left > 0; left -= 10_000) { t.mock.timers.tick(Math.min(left, 10_000)); for (let i = 0; i < 8; i++) await Promise.resolve(); await new Promise((r) => { setImmediate(r); }); } };
  return { rings, on, shown, tones, is, go };
}
test('a reminder stands until it is answered and has the tone; what Vidura thought of by itself, and a question that waits, have neither', async (t) => {
  const p = page(t); p.rings.set([e('a', T + MIN), e('last day', T + MIN, { exact: false }), e('doubt', T + MIN, { quiet: true })]); await p.go(2 * MIN); assert.deepEqual(p.on.map((n) => [n.tag, n.stays]).sort(), [['a', true], ['doubt', false], ['last day', false]]); assert.deepEqual(p.tones, ['a']);
});
test('nothing came from its maker twenty seconds after the hour: the open page rings by itself and says what for, once, and a tap knows where to', async (t) => {
  const p = page(t); p.rings.set([e('a', T + MIN), e('b', T + 5 * MIN)]); await p.go(MIN + 10_000); assert.deepEqual(p.shown, []); await p.go(20_000); assert.deepEqual(p.shown, ['Call the bank a']); assert.equal(p.on[0].body, '18:00'); assert.match(String((p.on[0].data as { navigate: string }).navigate), /^https:\/\/app\.example\/#ring=%7B/);
  p.on.length = 0; p.rings.set([e('a', T + MIN), e('b', T + 5 * MIN)]); await p.go(2 * MIN); assert.deepEqual(p.shown, ['Call the bank a'], 'taken from the screen, it does not come again'); await p.go(3 * MIN); assert.deepEqual(p.shown, ['Call the bank a', 'Call the bank b']);
});
test('what has come from its maker does not ring a second time, whether it still stands there or was taken away', async (t) => {
  const p = page(t), a = e('a', T + MIN), b = e('b', T + MIN); p.rings.set([a, b]); await p.go(MIN); p.on.push({ tag: 'a', title: '', data: { until: a.until } }); p.rings.came(`b ${b.until}`); await p.go(5 * MIN); assert.deepEqual(p.shown, []);
});
test('ticked in time it does not ring; what had its hour before the page was opened is not rung after it; and one said so late that its hour is over rings at once', async (t) => {
  const p = page(t); p.rings.set([e('old', T - MIN), e('a', T + MIN)]); await p.go(30_000); p.rings.set([e('old', T - MIN)]); await p.go(5 * MIN); assert.deepEqual(p.shown, []); p.rings.set([e('late', T + 5 * MIN)]); await p.go(10_000); assert.deepEqual(p.shown, ['Call the bank late']);
});
test('a tablet rings by itself only while the page is in touch: it may be marked elsewhere. It rings when the page is in touch again, and not after ten minutes', async (t) => {
  const p = page(t); p.is.sure = (m) => !m; p.rings.set([e('dose@x', T + MIN), e('dose@y', T + 9 * MIN), e('a', T + MIN)]); await p.go(3 * MIN); assert.deepEqual(p.shown, ['Call the bank a']); await p.go(9 * MIN); p.is.sure = () => true; await p.go(MIN); assert.deepEqual(p.shown, ['Call the bank a', 'Call the bank dose@y']);
});
test('about a tablet an open page speaks while it is in touch, or where no other device holds the records; and never after another tab took over', async (t) => {
  assert.equal(maySpeak(undefined, false), false); assert.deepEqual([maySpeak({ sync: 'offline' }, false), maySpeak({ sync: 'offline' }, true), maySpeak({ sync: 'synced' }, true)], [true, false, true]);
  for (const sync of ['offline', 'waiting', 'resting']) assert.equal(maySpeak({ sync, only: true }, true), true, sync); for (const medicine of [true, false]) assert.equal(maySpeak({ sync: 'synced', only: true, trouble: 'elsewhere' }, medicine), false);
  const p = page(t); p.is.sure = (m) => maySpeak({ sync: 'offline', only: true }, m); p.rings.set([e('dose@x', T + MIN)]); await p.go(3 * MIN); assert.deepEqual(p.shown, ['Call the bank dose@x'], 'a train, one device, and the tablet of eight');
});
test('without leave nothing rings, and the last line of a list that has ended is none of its hours', async (t) => {
  const p = page(t); p.is.may = false; p.rings.set([e('a', T + MIN), { ...e('b', T + MIN), after: 'x' }, { ...e('c', T + MIN), id: 'open/2027-01-01' }]); await p.go(3 * MIN); assert.deepEqual(p.shown, []); p.is.may = true; await p.go(MIN); assert.deepEqual(p.shown, ['Call the bank a']);
});
