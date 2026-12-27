// A medicine whose hour is still open is never silent: the question rings, once at each hour it could be, until somebody answers.
// Decided by the lead on the board. No native speaker has read these sentences.
import '../../assistant/test/many-languages.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type Act, hoursIn } from '@vidura/assistant';
import { isDose } from '@vidura/core';
import { demoEngine } from '../src/demo.ts';
import type { Host } from '../src/host.ts';
import type { Entry } from '../src/phone.ts';
import type { Relay } from '../src/relay.ts';
import { agenda } from './medicines.ts';

const A = (d: Act['do'], m: Partial<Act> = {}): Act => ({ do: d, what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...m }), ist = (day: string, at: string) => Date.parse(`${day}T${at}:00+05:30`);
const LATE: Relay = async () => ({ ok: false, why: 'late' });
/** A phone with nothing else on it that rings for a medicine. */
function life(kind: 'phone' | 'web' = 'phone') {
  let next: Act[] | undefined; const t = { now: ist('2026-12-17', '10:00') }, relay: Relay = async (job, ...rest) => job === 'understand' && next ? { ok: true, out: { acts: next, unsure: 'none' } } : LATE(job, ...rest);
  const e = demoEngine({ relay, clock: () => t.now, place: () => ({ kind }), random: (k) => crypto.getRandomValues(new Uint8Array(k)) });
  e.change(() => e.store.commit('meera', [...e.store.things('rhythm')].filter((x) => isDose(e.store, x)).map((x) => ({ ...x, state: 'dropped' as const }))));
  return { e, t, to: (day: string, at: string) => { t.now = ist(day, at); }, say: async (words: string, ...acts: Act[]) => { next = acts; const s = await e.say(words); return e.once('turn', { id: s.id }); } };
}
const when = (x: Entry) => new Date(x.at + 5.5 * 3_600_000).toISOString().slice(5, 16);
const asked = async (e: Host) => (await agenda(e)).entries.filter((x) => x.about?.startsWith('hour@') && !x.after);
/** What would ring for a dose once `button` was pressed, and what does already. */
const doses = async (e: Host, after?: string) => (await agenda(e)).entries.filter((x) => x.about?.startsWith('dose@') && (after ? x.after?.endsWith(`/${after}`) : !x.after));
const day = (e: Host, d: string) => e.once('day', { day: d });
let n = 0; const press = (e: Host, x: Entry, button: string, at: number) => e.take([{ id: `r${++n}`, at, source: 'reminder', kind: 'answered', body: { entry: x.id, about: x.about!, button } }], async () => null);

const OPEN: [string, string, string, string[]][] = [
  ['thyroid tablet at 6', 'thyroid tablet', '18:00', ['12-17T18:00', '12-18T06:00']],
  ['కోర్వానిల్ 8 కి', 'కోర్వానిల్', '20:00', ['12-17T20:00', '12-18T08:00']],
  ['थायरॉइड की गोली 6 बजे', 'थायरॉइड की गोली', '06:00', ['12-17T18:00', '12-18T06:00']],
  ['remind me of Pantop at 11', 'Pantop', '11:00', ['12-17T11:00', '12-17T23:00']],
];
test('nobody answers for two days: it rings at both hours, once each, and nothing counts as taken or missed', async () => {
  for (const [words, what, time, hours] of OPEN) {
    const { e, to, say } = life(), t = await say(words, A('task', { what, time })); assert.equal(t.state, 'asking', words); assert.equal(t.became.length, 0, words);
    const rs = await asked(e); assert.deepEqual(rs.map(when), hours, words); assert.deepEqual(await doses(e), [], words);
    for (const x of rs) { assert.ok(x.exact); assert.match(x.locked, /^You asked me to remind you at \d+\. Morning or evening\?$/); assert.equal(x.buttons.length, 3); assert.equal(x.buttons[2].key, 'none'); assert.deepEqual(x.buttons.map((b) => !!b.whileLocked), [true, true, false], 'no pocket ends a reminder for good'); assert.ok(![x.title, x.body, x.locked].join().includes(what)); }
    to('2026-12-17', '23:30'); assert.deepEqual((await asked(e)).filter((x) => x.at > ist('2026-12-17', '23:30')).map(when), hours.filter((x) => x > '12-17T23:30'), words);
    for (const [d, at] of [['2026-12-18', '22:00'], ['2026-12-19', '10:00']]) {
      to(d, at); const v = await day(e, d); assert.equal(v.asks?.length, 1, `${words}, ${d}`); assert.deepEqual(v.asks![0].options.map((o) => o.key).slice(-2), ['other', 'none']); assert.deepEqual(await doses(e), [], words);
      assert.ok(![...v.above, ...v.today, ...v.below].some((r) => r.name.includes(what)), words);
    }
    assert.deepEqual(await asked(e), [], 'each hour once, and then it waits on the day');
  }
});
test('the answer files it, and the other ring is gone', async () => {
  const { e, to, say } = life(), t = await say('thyroid tablet at 6', A('task', { what: 'thyroid tablet', time: '18:00' })), about = (await asked(e))[0].about!;
  to('2026-12-17', '12:00'); assert.ok((await e.run({ do: 'choose', turn: t.id, key: 'h06' })).ok); assert.deepEqual(await asked(e), []); assert.deepEqual((await doses(e)).slice(0, 3).map(when), ['12-18T06:00', '12-18T06:30', '12-19T06:00']);
  assert.ok((await agenda(e)).over.includes(about), 'what rang about it is taken off the screen'); assert.equal((await day(e, '2026-12-17')).asks, undefined); assert.ok((await agenda(e)).entries.every((x) => !x.after));
});
test('answered on the locked phone while the app is closed: the phone rings by itself from then on, and the records agree when it is opened', async () => {
  const { e, to, say } = life(); await say('thyroid tablet at 6', A('task', { what: 'thyroid tablet', time: '18:00' })); const [x] = await asked(e), waits = await doses(e, 'h06'), other = await doses(e, 'h18');
  assert.deepEqual(waits.slice(0, 3).map(when), ['12-18T06:00', '12-18T06:30', '12-19T06:00']); assert.deepEqual(other.slice(0, 2).map(when), ['12-17T18:00', '12-17T18:30']); assert.ok([...waits, ...other].every((w) => w.after!.startsWith(`${x.about}/`) && !/thyroid/i.test(w.title + w.locked)));
  assert.equal((await agenda(e)).entries.filter((w) => w.id.startsWith('open/')).every((w) => !!w.after), true, 'nothing says "open Vidura" before there is an answer');
  // Pressed at one past six, taken the next morning, and only opened after that.
  to('2026-12-18', '09:00'); assert.equal((await press(e, x, 'h06', ist('2026-12-17', '18:01'))).length, 1); const first = waits[0]; assert.equal((await press(e, first, 'taken', ist('2026-12-18', '06:05'))).length, 1);
  assert.deepEqual((await doses(e)).slice(0, 2).map((w) => [w.id.replace(/#[^/]+/, ''), when(w)]), [[`dose@2026-12-19T06:00/0`, '12-19T06:00'], [`dose@2026-12-19T06:00/1`, '12-19T06:30']]); assert.deepEqual(await asked(e), []);
  const rows = (await day(e, '2026-12-18')).above.filter((r) => /thyroid/i.test(r.name)); assert.equal(rows.length, 1); assert.equal(rows[0].tick, 'done'); assert.ok(![...(await day(e, '2026-12-17')).above].some((r) => /thyroid tablet/i.test(r.name) && r.tick === 'open'), 'the evening before was never due');
  const was = e.store.face(); await press(e, x, 'h18', ist('2026-12-17', '18:02')); assert.equal(e.store.face(), was, 'a second press changes nothing');
});
test('"No reminder" keeps the words and files nothing', async () => {
  const { e, say } = life(), t = await say('thyroid tablet at 6', A('task', { what: 'thyroid tablet', time: '18:00' })), [x] = await asked(e); await press(e, x, 'none', ist('2026-12-17', '10:01'));
  assert.deepEqual(await asked(e), []); assert.deepEqual(await doses(e), []); const v = await e.once('turn', { id: t.id }); assert.equal(v.state, 'done'); assert.equal(v.said, 'thyroid tablet at 6'); assert.equal((await day(e, '2026-12-17')).asks, undefined);
});
test('answered in words, or said again with its hour: the question is over', async () => {
  for (const words of ['6 pm', 'thyroid tablet at 6 pm']) for (const later of [false, true]) {
    const { e, to, say } = life(); await say('thyroid tablet at 6', A('task', { what: 'thyroid tablet', time: '18:00' })); if (later) to('2026-12-18', '14:00');
    await say(words, A('task', { what: 'thyroid tablet', time: '18:00' })); assert.deepEqual(await asked(e), [], words); assert.deepEqual((await doses(e)).slice(0, 2).map(when), later ? ['12-18T18:00', '12-18T18:30'] : ['12-17T18:00', '12-17T18:30'], words);
    assert.equal((await e.once('day', { day: later ? '2026-12-18' : '2026-12-17' })).asks, undefined, words);
  }
});
test('"Another time" is no answer yet: it still rings, and the hour can be said days later', async () => {
  const { e, to, say } = life(), t = await say('thyroid tablet at 6', A('task', { what: 'thyroid tablet', time: '18:00' })); await e.run({ do: 'choose', turn: t.id, key: 'other' });
  assert.deepEqual((await asked(e)).map(when), ['12-17T18:00', '12-18T06:00']); to('2026-12-19', '10:00'); assert.equal((await day(e, '2026-12-19')).asks?.[0].options.map((o) => o.key).join(), 'none');
  await say('7:30 pm'); assert.deepEqual((await doses(e)).slice(0, 1).map(when), ['12-19T19:30']); assert.equal((await day(e, '2026-12-19')).asks, undefined);
});
test('with only a part of the day, or with no hour at all, the question rings once', async () => {
  for (const [words, act, at, line] of [
    ['thyroid tablet every evening', { time: 'evening', repeat: 'daily' }, '12-17T18:00', 'You asked me to remind you in the evening. At what time?'],
    ['remind me of my thyroid tablet', {}, '12-17T18:00', 'You asked me to remind you. At what time?'],
  ] as const) { const { e, say } = life(); await say(words, A('task', { what: 'thyroid tablet', ...act })); const rs = await asked(e); assert.deepEqual(rs.map(when), [at], words); assert.equal(rs[0].locked, line); assert.ok(rs[0].buttons.length <= 3); }
});
test('a phone does the ringing, so a browser beside it says nothing about it', async () => {
  const { e, say } = life(); const t = await say('thyroid tablet at 6', A('task', { what: 'thyroid tablet', time: '18:00' })); assert.equal(t.mayRing, true); await e.run({ do: 'choose', turn: t.id, key: 'h18' }); assert.equal((await e.once('turn', { id: t.id })).mayRing, undefined, 'filed: nothing is asked any more');
  assert.equal((await say('Call Asha at 7 pm', A('task', { what: 'call Asha', time: '19:00' }))).mayRing, undefined);
});
test('two medicines in one sentence: both ring, and the second is asked after the first', async () => {
  const both = [A('task', { what: 'thyroid tablet', time: '06:00' }), A('task', { what: 'Pantop tablet', time: '08:00' })], words = 'thyroid tablet at 6 and Pantop tablet at 8';
  { const { e, say } = life(), t = await say(words, ...both), rs = await asked(e); assert.deepEqual(rs.map(when), ['12-17T18:00', '12-17T20:00', '12-18T06:00', '12-18T08:00']); assert.deepEqual(rs.map((x) => x.buttons.length), [3, 0, 3, 0], 'the second one opens the page: a button would answer for the first');
    await e.run({ do: 'choose', turn: t.id, key: 'h18' }); const then = await e.once('turn', { id: t.id }); assert.match(then.line!, /thyroid tablet.*18:00/i); assert.match(then.question!.text, /Pantop/); assert.deepEqual((await asked(e)).map((x) => [when(x), x.buttons.length]), [['12-17T20:00', 3], ['12-18T08:00', 3]]);
    assert.match((await day(e, '2026-12-17')).asks![0].text, /Pantop/); await e.run({ do: 'choose', turn: t.id, key: 'h08' }); assert.deepEqual(await asked(e), []); assert.deepEqual((await doses(e)).slice(0, 3).map(when), ['12-17T18:00', '12-17T18:30', '12-18T08:00']); assert.equal((await day(e, '2026-12-17')).asks, undefined); assert.equal((await e.once('turn', { id: t.id })).became.length, 2); }
  { const { e, say } = life(); await say(words, ...both); await say('6 pm'); assert.deepEqual((await asked(e)).map(when), ['12-17T20:00', '12-18T08:00'], 'answered in words'); await say('8 am'); assert.deepEqual(await asked(e), []); assert.deepEqual((await doses(e)).slice(0, 3).map(when), ['12-17T18:00', '12-17T18:30', '12-18T08:00']); }
  { const { e, say } = life(), t = await say(words, ...both); await e.run({ do: 'choose', turn: t.id, key: 'other' }); assert.equal((await asked(e)).length, 4); await e.run({ do: 'choose', turn: t.id, key: 'none' }); assert.deepEqual((await asked(e)).map(when), ['12-17T20:00', '12-18T08:00'], '"No reminder" is for the one that was asked'); }
});
test('"hai" is no hour: a tablet said in Hinglish without one asks at a waking hour, and one with an hour has that one alone (#158)', async () => {
  let rang = 0;
  for (const words of ['Dawai leni hai', 'papa ko goli khani hai', 'monday tak dawai ka course poora karna hai', 'Dawai khani hai', 'goli leni hai', 'Mujhe dawai leni hai', 'medicine leni hai', 'Amma ko dawai deni hai', 'BP ki goli leni hai', 'thyroid ki goli khani hai', 'sugar ki dawai leni hai', 'roz dawai leni hai', 'yaad dilana dawai leni hai']) {
    for (const read of [false, true]) {
    // Not read by a model yet, and read: then what is open is asked, and rings.
    const { e, to, say } = life(); to('2026-12-17', '14:00'); let id = ''; if (read) id = (await say(words, A('task', { what: 'Dawai' }))).id; else { id = (await e.say(words)).id; await e.idle(); } const t = await e.once('turn', { id }), rs = await asked(e); if (read) rang += +(rs.length > 0);
    assert.deepEqual(rs.map(when).filter((x) => !/T(?:0[89]|1\d|2[01]):/.test(x)), [], words); assert.ok(!(t.question?.options ?? []).some((o) => /0?2:00/.test(o.label)), `${words}: ${t.question?.options.map((o) => o.label).join(' / ')}`);
  } }
  assert.equal(rang, 13, `only ${rang} of them ring once they are read`);
  assert.deepEqual([hoursIn('subah aath baje goli khani hai'), hoursIn('dawai 8 baje leni hai'), hoursIn('uong thuoc luc hai gio'), hoursIn('kal 8 baje dawai leni hai'), hoursIn('kal 6 baje')], [[['08:00']], [['08:00', '20:00']], [['02:00', '14:00']], [['08:00', '20:00']], [['06:00', '18:00']]]);
});
