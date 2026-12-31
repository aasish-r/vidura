// Time on websites, handed over by the extension of a browser (issue 189): beside the phone's, by the same words, once, and only what the extension may forget afterwards.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { appsOf, daysOf } from '@vidura/phone/computer';
import { appTime } from '../src/apps.ts';
import { createEngine } from './ai.ts';
import type { Host } from '../src/host.ts';
import type { Fact } from '../src/phone.ts';

const ist = (day: string, clock: string) => Date.parse(`${day}T${clock}:00+05:30`), NOW = ist('2026-12-17', '16:42'), D = '2026-12-16', none = async () => null;
const life = (relay?: (job: string, body: unknown) => Promise<unknown>): Host => createEngine({ clock: () => NOW, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'web' }), ...(relay ? { relay: relay as never } : {}) });
const at = (a: string, b: string): [number, number] => [ist(D, a), ist(D, b)];
const sites = (computer: string, ...of: [string, ...[number, number][]][]): Fact => ({ id: `sites:${computer}:${D}@1`, at: NOW, source: 'screen', kind: 'sites', body: { computer, day: D, apps: appsOf(of.map(([site, ...at]) => ({ site, at }))) } });
const phone: Fact = { id: 'p1', at: NOW, source: 'screen', kind: 'day', body: { day: D, minutes: 20, whole: true, apps: [{ id: 'com.google.android.youtube', name: 'YouTube', kind: 'video', minutes: 20, at: [at('21:00', '21:20')] }] } };
const YT = 'com.google.android.youtube', time = (e: Host) => appTime(e.ctx(), D, D), PC = sites('pc1', ['youtube.com', at('10:00', '10:48')], ['docs.google.com', at('11:00', '13:30')], ['bank.example', at('14:00', '14:10')]);

test('YouTube on the phone and youtube.com are one line, whichever comes first (#189)', async () => {
  for (const order of [[phone, PC], [PC, phone], [PC, phone, PC, phone]]) { const e = life(); for (const f of order) assert.deepEqual(await e.take([f], none), [f.id]); assert.deepEqual(time(e).takes.apps.map((a) => [a.name, a.minutes]), [['YouTube', 68]]); assert.deepEqual(time(e).useful.apps.map((a) => [a.name, a.minutes]), [['docs.google.com', 150]]); }
});
test('a minute at the phone and at the computer is one minute, and goes to what takes their time, whichever came first (#189)', async () => {
  const pc = sites('pc1', ['docs.google.com', at('21:00', '22:00')]); for (const order of [[phone, pc], [pc, phone]]) { const e = life(); await e.take(order, none); const t = time(e); assert.deepEqual([t.takes.minutes, t.useful.minutes, t.on], [20, 40, 'both']); }
  const e = life(); await e.take([phone, sites('pc1', ['x.com', at('21:10', '21:40')])], none); assert.equal(time(e).takes.minutes, 40); const strip = JSON.stringify(await e.once('timeWeek', {})); assert.ok(strip.includes('seen 40m'), `and the week says the same: ${strip.slice(0, 1500)}`);
});
test('where a phone is read, a day of which only the computer tells is not known; with a computer alone it is (#189)', async () => {
  const e = life(); await e.take([PC], none); assert.deepEqual([time(e).read, time(e).on], [[D], 'computer']); const before = { ...phone, id: 'p0', body: { ...(phone as { body: object }).body, day: '2026-12-15', apps: [] } } as unknown as Fact; await e.take([before], none);
  assert.deepEqual(appTime(e.ctx(), '2026-12-15', D).read, ['2026-12-15']);
});
test('the page of Time knows a browser that can count, and says there that only the phone can see it to nobody (#193)', async () => {
  const e = life(), line = async (sites?: 'on' | 'ask') => (await e.once('time', sites ? { sites } : {})).phone; assert.match((await line())!.line, /only be seen by the phone app/); for (const s of ['on', 'ask'] as const) { const p = (await line(s))!; assert.match(p.line, /in this browser/i); assert.equal(p.ask, true); }
  await e.take([PC], none); assert.equal(await line('on'), undefined);
});
test('a day that is handed over twice stands once, and two computers stand beside each other (#189)', async () => { const e = life(); await e.take([PC], none); await e.take([PC, sites('pc2', ['x.com', at('15:00', '15:05')], ['twitter.com', at('15:05', '15:10')])], none); assert.deepEqual(time(e).takes.apps.map((a) => [a.name, a.minutes]), [['YouTube', 48], ['X', 10]]); });
test('"youtube.com" gets its word from the person, for both, and the small window hears it (#189)', async () => {
  const e = life(); await e.take([phone, PC], none); assert.equal((await e.once('sites', { ids: [YT, 'web:bank.example', 'web:new.example'] })).words[YT], 'takes'); assert.ok((await e.run({ do: 'appWord', id: 'app:com.google.android.youtube', as: 'useful' })).ok);
  assert.deepEqual(await e.once('sites', { ids: [YT, 'web:bank.example', 'web:new.example'] }), { words: { [YT]: 'useful', 'web:bank.example': 'none' }, work: [] }); assert.equal(time(e).takes.minutes, 0);
});
test('screen time that is off takes in no site, and one of a strange shape neither (#189)', async () => {
  const e = life(); await e.run({ do: 'connect', source: 'screen', on: false }); await e.take([PC], none); assert.deepEqual(time(e).read, []);
  const o = life(); await o.take([sites('a:b', ['x.com', at('15:00', '15:05')]), { ...PC, id: 'q', body: { ...PC.body, day: 'today' } } as Fact], none); assert.deepEqual(time(o).read, []);
});
test('no request to a model holds the name of a site (#189)', async () => {
  const sent: string[] = [], e = life(async (_job, body) => { sent.push(JSON.stringify(body)); return { ok: true, out: { acts: [{ do: 'ask_records', what: 'screen time', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '' }], unsure: 'none' } }; });
  await e.run({ do: 'connect', source: 'model', on: true }); await e.take([sites('pc1', ['qwortle.example', at('10:00', '11:17')])], none); for (const s of ['What did I do yesterday?', 'What takes my time?', 'Which websites did I look at?', 'Plan my week']) { await e.say(s); await e.idle(); }
  const kept = e.store.between(D, D).filter((h) => h.id.startsWith('sites:')); assert.ok(kept.length); for (const h of kept) assert.deepEqual([h.act, h.text], ['reading', undefined], 'what has no words is found by no list, search or question'); assert.doesNotMatch(JSON.stringify(await e.once('day', { day: D })), /qwortle/i, 'and it is no row of the day'); assert.ok(sent.length); for (const x of sent) assert.doesNotMatch(x, /qwortle/i);
});
test('only whole days are handed over, cut at midnight, and never the first one, of which a part is missing (#189)', () => {
  const day = (d: number, h: number, m = 0) => new Date(2026, 11, d, h, m).getTime(), all: [string, number, number][] = [['a.example', day(14, 23, 30), day(15, 0, 30)], ['b.example', day(16, 23), day(17, 1)]];
  const got = daysOf(all, day(14, 12), day(17, 0)); assert.deepEqual(got.map((d) => [d.day, d.sites.map((s) => [s.site, ...s.at.map(([x, y]) => (y - x) / 60_000)])]), [['2026-12-15', [['a.example', 30]]], ['2026-12-16', [['b.example', 60]]]]); assert.equal(daysOf(all, day(14, 0), day(15, 0)).length, 1, 'counted from midnight on, the first day is whole');
});
