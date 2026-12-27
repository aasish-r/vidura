// The same medicine, salary or rent was said to two devices that were used alone and are linked later (#98). It stands once, and what rings is the judge.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Act } from '@vidura/assistant';
import { EVENED, mergeOf, packChange, stampOf, timeOf } from '@vidura/core';
import * as fc from 'fast-check';
import { idsFrom } from '../src/made-of.ts';
import type { Host } from '../src/host.ts';
import { A, bell, D, DAILY, doses, hours, linked, names, rings, tick, town, type Town } from './town.ts';
import { own } from '../../../tools/safe/own-time.ts';

test('told to two devices, a medicine stands once: taken on one, neither rings again, and the answer names one dose', async () => {
  for (const first of [0, 1]) {
    const t = await linked(first); for (const e of t.e) { assert.equal(hours(e).length, 1); assert.deepEqual(doses(e, D), ['20:00 planned']); assert.deepEqual(await rings(e, D), [`${D}T20:00/0`, `${D}T20:00/1`]); }
    t.at(`${D}T20:05`); await t.say(1, 'Took Metformin'); await t.meet();
    for (const [i, e] of t.e.entries()) { assert.deepEqual(await rings(e, D), []); assert.match((await t.say(i, 'Did I take my Metformin today?', A('ask_records', { what: 'Metformin', day: 'today' }))).line, /^Metformin, today: marked at 20:05[^:]*$/); } t.stop();
  }
});
test('marked on either device before the two are linked, it is taken, whichever of them stays', async () => {
  for (const first of [0, 1]) for (const i of [0, 1]) { const t = await town(), [x, y] = names(t, first); await t.say(0, DAILY, undefined, x); await t.say(1, DAILY, undefined, y); t.at(`${D}T20:05`); await tick(t.e[i], D); await t.link(); for (const e of t.e) { assert.deepEqual(doses(e, D), ['20:05 done']); assert.deepEqual(await rings(e, D), []); } t.stop(); }
});
test('a dose that was moved for today on either device before the link is where it was put, whichever of them stays', async () => {
  for (const first of [0, 1]) for (const i of [0, 1]) { const t = await town(), [x, y] = names(t, first); await t.say(0, DAILY, undefined, x); await t.say(1, DAILY, undefined, y); await t.say(i, 'Move Metformin to 10 pm today', A('move', { what: 'Metformin', day: 'today', time: '22:00' })); await t.link(); for (const e of t.e) { assert.equal(hours(e).length, 1); assert.deepEqual(await rings(e, D), [`${D}T22:00/0`, `${D}T22:00/1`]); } t.stop(); }
});
test('a dose of today that only the earlier one has still rings after the hour, on both', async () => {
  for (const first of [0, 1]) for (const i of [0, 1]) { const t = await town(), n = names(t, first); await t.say(i, DAILY, undefined, n[i]); t.at(`${D}T20:10`); await t.say(1 - i, DAILY, undefined, n[1 - i]); await t.link(); for (const e of t.e) assert.deepEqual(await rings(e, D), [`${D}T20:00/0`, `${D}T20:00/1`]); t.stop(); }
});
test('a salary and a rent that were said on both count once, and what was paid stays paid', async () => {
  const t = await town(), rent = A('spend', { what: 'rent', amount: '20000', day: '5', repeat: 'monthly' }), pay = A('receive', { what: 'salary', amount: '90000', day: '1', repeat: 'monthly' });
  for (const i of [0, 1]) { await t.say(i, 'Rent 20000 every month on the 5th', rent); await t.say(i, 'Salary 90000 every month on the 1st', pay); } t.at('2027-01-05T10:00'); const h = t.e[1].store.between('2027-01-05', '2027-01-05').find((x) => x.slot)!; await t.e[1].run({ do: 'tick', id: h.id, done: true }); await t.link();
  for (const e of t.e) { assert.deepEqual(e.store.between('2027-01-01', '2027-01-05').filter((x) => x.slot).map((x) => x.state), ['planned', 'done']); assert.equal(e.store.between('2027-02-01', '2027-02-05').filter((x) => x.slot).length, 2); } t.stop();
});
test('two on one device, another hour, other days, another person or another sum are two, as before', async () => {
  const pay = (n: string) => A('spend', { what: 'rent', amount: n, day: '5', repeat: 'monthly' });
  for (const [x, y, ax, ay] of [[DAILY, 'Take Metformin every day at 9 pm'], [DAILY, 'Take Metformin only on Mondays at 8 pm'], [DAILY, 'Take Metformin 500 every day at 8 pm'], ['Rent 20000 every month on the 5th', 'Rent 22000 every month on the 5th', pay('20000'), pay('22000')]] as [string, string, Act?, Act?][]) {
    const t = await town(); await t.say(0, x, ax); await t.say(1, y, ay); await t.link(); for (const e of t.e) { assert.equal(hours(e).length, 2, y); assert.deepEqual(await bell(e), []); } t.stop();
  }
  const t = await town(1), base = { role: 'rhythm' as const, name: 'Vitamin D', by: 'me', via: 'said' as const, rule: { freq: 'day' as const, from: D, at: '09:00' }, does: [{ thing: 'v', kind: 'reads' as const, n: 1, unit: 'dose' }] };
  t.e[0].change(() => t.e[0].store.commit('me', [{ id: 'v', role: 'line', name: 'Vitamin D', by: 'me', via: 'said', line: { unit: 'dose', shape: 'sum', kind: 'body' } }, { ...base, id: 'a' }, { ...base, id: 'b' }])); await t.say(0, 'Buy milk tomorrow', A('task', { what: 'Buy milk', day: 'tomorrow' })); assert.equal(hours(t.e[0]).length, 2, 'said on one device'); t.stop();
});
test('it is said once in the bell; "They are two" brings the other back for good, with its marks, and that can be undone', async () => {
  for (const first of [0, 1]) {
    const t = await linked(first), [a, b] = t.e, [q] = await bell(a); assert.equal(q.title, 'Metformin, 20:00, was said on two devices.'); assert.equal(q.asks!.text, 'I count it once.'); assert.equal((await bell(b)).length, 1);
    t.at(`${D}T20:05`); await tick(a, D); const d = await a.run({ do: 'paper', paper: q.asks!.paper, key: q.asks!.key, option: 'two' }); assert.ok(d.ok && d.change); await t.meet(); for (const e of t.e) { assert.equal(hours(e).length, 2); assert.deepEqual(await bell(e), []); }
    t.at('2026-12-18T09:00'); await t.meet(); for (const e of t.e) assert.equal(hours(e).length, 2, 'and it stays so');
    assert.ok((await b.run({ do: 'undo', change: d.change })).ok); await t.meet(); for (const e of t.e) { assert.equal(hours(e).length, 1); assert.equal((await bell(e)).length, 1); }
    const [again] = await bell(a); assert.ok((await a.run({ do: 'paper', paper: again.asks!.paper, key: again.asks!.key, option: 'one' })).ok); await t.meet(); for (const e of t.e) { assert.equal(hours(e).length, 1); assert.deepEqual(await bell(e), []); } t.stop();
  }
});
test('the sentence of either device is taken back: the medicine that the other one was told still rings, and both taken back it is gone', async () => {
  for (const first of [0, 1]) for (const i of [0, 1]) for (const apart of [false, true]) {
    const t = await town(), [x, y] = names(t, first); if (!apart) { await t.link(); t.cut(); } const said = [await t.say(0, DAILY, undefined, x), await t.say(1, DAILY, undefined, y)]; if (apart) await t.link(); else await t.meet(); for (const e of t.e) assert.equal(hours(e).length, 1);
    assert.ok((await t.e[i].run({ do: 'undo', change: said[i].change! })).ok); await t.meet(); for (const e of t.e) { assert.equal(hours(e).length, 1); assert.equal((await rings(e, D)).length, 2); }
    // What was said before the link by the one that came can no longer be taken back there by its sentence. That was so before.
    if (!apart) { assert.ok((await t.e[1 - i].run({ do: 'undo', change: said[1 - i].change! })).ok); await t.meet(); for (const e of t.e) assert.deepEqual([hours(e).length, await rings(e, D)], [0, []]); } t.stop();
  }
});
test('a third device that knew only one of them, and was away, marks, moves or stops it: what was done there counts', async () => {
  const ACTS: [string, (t: Town) => Promise<unknown>, string[], string[]][] = [
    ['taken', (t) => tick(t.e[2], D), [], []],
    ['moved for today', (t) => t.say(2, 'Move Metformin to 10 pm today', A('move', { what: 'Metformin', day: 'today', time: '22:00' })), ['22:00'], ['22:00']],
    // Of the one that gave way: there are two again, as if nobody had made them one.
    ['moved', (t) => t.say(2, 'Move Metformin to 9 pm'), ['20:00', '21:00'], ['21:00']],
    ['stopped', (t) => t.say(2, 'Stop Metformin'), ['20:00'], []],
  ];
  for (const [what, act, gave, stayed] of ACTS) for (const first of [0, 1]) {
    const t = await town(3), [x, y] = names(t, first); await t.link(2); await t.say(0, DAILY, undefined, x); await t.meet(); t.all[2].away = t.all[2].cut = true; t.at(`${D}T13:00`); await t.say(1, DAILY, undefined, y); await t.link(1); assert.equal(hours(t.e[0]).length, 1); assert.equal(hours(t.e[2]).length, 1);
    if (what === 'taken') t.at(`${D}T20:05`); await act(t); t.all[2].away = false; await t.meet(); for (const e of t.e) assert.deepEqual([...new Set((await rings(e, D)).map((r) => r.slice(11, 16)))].sort(), first ? gave : stayed, `${what}, ${first ? 'the one that gave way' : 'the one that stayed'}`); t.stop();
  }
});
test('it was taken after the two became one, and then the sentence behind it is taken back: it does not ring again', async () => {
  for (const first of [0, 1]) for (const i of [0, 1]) { const t = await town(), [x, y] = names(t, first), said = [await t.say(0, DAILY, undefined, x), await t.say(1, DAILY, undefined, y)]; await t.link(); t.at(`${D}T20:05`); await tick(t.e[0], D); await t.meet(); await t.e[i].run({ do: 'undo', change: said[i].change! }); await t.meet(); for (const e of t.e) { assert.deepEqual(await rings(e, D), []); assert.deepEqual(doses(e, D), ['20:05 done']); assert.equal(hours(e).length, 1); } t.stop(); }
});
test('forgetting the medicine takes the other one along, and its name is nowhere', async () => {
  for (const first of [0, 1]) {
    const t = await linked(first), line = t.e[0].store.things('line').find((x) => x.line?.unit === 'dose')!; assert.ok((await t.e[0].run({ do: 'forget', id: line.id })).ok); await t.meet();
    for (const e of t.e) { assert.equal(hours(e).length, 0); assert.ok(![...e.store.recs.values()].some((r) => 'role' in r && /Metformin/.test(JSON.stringify(r)))); } t.stop();
  }
});
test('by dice: whenever they meet and whoever marked what, one medicine rings once, a marked dose never again, and no open one is silent', async () => {
  const step = fc.record({ d: fc.nat(2), act: fc.constantFrom('tick', 'meet', 'day', 'cut', 'undo', 'redo') });
  await fc.assert(fc.asyncProperty(fc.array(step, { maxLength: 9 }), fc.array(fc.nat(2), { minLength: 3, maxLength: 3 }), fc.boolean(), async (steps, late, once) => {
    const t = await town(3), ticks: { d: number; day: string; change: string; back?: string }[] = []; let day = 17; let on = 0;
    // Told once, on three that were linked before (#166), or to each of them alone.
    if (once) { while (on < 2) await t.link(++on); t.at(`2026-12-${day}T10:00`); await t.say(0, DAILY); await t.meet(); t.cut(); } else for (let i = 0; i < 3; i++) { t.at(`2026-12-${day}T${10 + late[i]}:00`); await t.say(i, DAILY); }
    t.at(`2026-12-${day}T20:05`); for (const s of steps) {
      const today = `2026-12-${day}`; if (s.act === 'tick') { if (t.e[s.d].store.between(today, today).some((x) => x.slot && x.state === 'planned')) ticks.push({ d: s.d, day: today, change: await tick(t.e[s.d], today) }); }
      else if (s.act === 'undo') { const x = ticks.findLast((y) => y.d === s.d && !y.back); if (x) { const u = await t.e[s.d].run({ do: 'undo', change: x.change }); if (u.ok) x.back = u.change; } }
      // Where it was ticked anew meanwhile on that very device, nothing is brought back, and the person is told so: it is one tablet with one tick, and whoever takes that one back means the tablet (#100).
      else if (s.act === 'redo') { const x = ticks.findLast((y) => y.d === s.d && y.back); if (x && (await t.e[s.d].run({ do: 'undo', change: x.back! })).ok && !ticks.some((y) => y.d === x.d && y.day === x.day && !y.back)) delete x.back; }
      else if (s.act === 'meet') { if (on < 2) { for (const d of t.all) d.cut = false; await t.link(++on); } else await t.meet(); } else if (s.act === 'day') { if (day < 20) t.at(`2026-12-${++day}T20:05`); } else t.cut();
    }
    for (const d of t.all) d.cut = false; while (on < 2) await t.link(++on); await t.meet();
    for (const e of t.e) { assert.equal(hours(e).length, 1); for (let d = 17; d <= day; d++) {
      const x = `2026-12-${d}`, of = ticks.filter((y) => y.day === x), back = of.filter((y) => y.back).length, taken = of.length > back;
      assert.deepEqual(e.store.between(x, x).filter((h) => h.slot).map((h) => h.state), [taken ? 'done' : 'planned'], x); if (d === day) assert.equal((await rings(e, x)).length, taken ? 0 : 2);
    } } t.stop();
  }), { numRuns: +(process.env.DICE ?? 12) });
});

test('"Is Zorbix a medicine?" answered on either of two linked devices, or on both while apart: the milk of that sentence is on both', async () => {
  const W = 'Remind me to take Zorbix every day at 9 pm and buy milk';
  for (const [a, b] of [['no', ''], ['', 'no'], ['no', 'no'], ['no', 'yes'], ['yes', 'no']]) {
    const t = await town(); await t.link(); await t.e[0].say(W); await t.e[0].idle(); await t.meet(); const id = t.e[0].store.between(D, D).find((h) => h.act === 'said' && h.text === W)!.id; t.cut();
    if (a) await t.e[0].run({ do: 'choose', turn: id, key: a }); t.at(`${D}T10:30`); if (b) await t.e[1].run({ do: 'choose', turn: id, key: b }); await t.meet();
    for (const e of t.e) { assert.deepEqual(e.store.things('task').map((x) => x.name), ['Buy milk'], `${a}, ${b}`); assert.deepEqual(hours(e).map((x) => x.name), [(b || a) === 'no' ? 'Take Zorbix' : 'Zorbix'], `${a}, ${b}`); } t.stop();
  }
});

/** A sentence that moved a medicine for every day, on linked devices, up to its last button "Only today". `more`: what else it held. */
async function everyDay(more = '', ...acts: Act[]) {
  const t = await town(), said = `Take Metformin every day at 22:00 and Move Metformin to 22:00${more}`; await t.link(); await t.say(0, DAILY); await t.say(0, said, [A('task', { what: 'Metformin', time: '22:00', repeat: 'daily' }), A('move', { what: 'Metformin', time: '22:00' }), ...acts], undefined, true);
  const id = t.e[0].store.between(D, D).find((h) => h.act === 'said' && h.text === said)!.id, tap = async (i: number, label: string) => { const o = (await t.e[i].once('turn', { id })).question!.options.find((x) => x.label === label); assert.ok(o, label); await t.e[i].run({ do: 'choose', turn: id, key: o.key }); await t.e[i].idle(); return t.e[i].once('turn', { id }); };
  await tap(0, '22:00, every day'); await tap(0, 'Metformin'); await t.meet(); t.cut(); return { t, tap, stands: () => t.e.map((e) => [hours(e).map((x) => x.rule!.at).join(), doses(e, D).join(), e.store.things('task').map((x) => x.name).join()]) };
}
test('"Only today", tapped on the device that did not hear the sentence: today alone, and every other day stays, on both', async () => {
  for (const i of [0, 1]) for (const milk of ['', 'Buy milk']) {
    const l = await everyDay(milk && ' and buy milk', ...(milk ? [A('task', { what: 'Buy milk' })] : [])), u = await l.tap(i, 'Only today'); assert.match(u.line!, /today at 22:00, this once/); await l.t.meet(); for (const x of l.stands()) assert.deepEqual(x, ['20:00', '22:00 planned', milk], `on ${i}, ${milk}`);
    // Nobody puts the hour back and forth until both are tired of it: then it would come out right by chance, and ring at the wrong hour meanwhile.
    for (const x of l.t.e) assert.equal([...x.store.history.values()].flatMap((c) => (c.say && !c.from ? c.ops.filter((o) => o.f === 'rule') : [])).length, 0, `on ${i}, ${milk}`);
    l.t.at('2026-12-18T09:00'); await l.t.meet(); for (const x of l.t.e) assert.deepEqual(doses(x, '2026-12-18'), ['20:00 planned']); l.t.stop();
  }
});
test('its days changed on either device, and "Only today" tapped on either: their days stay, and every other day has its old hour on both (#86, row 58)', async () => {
  for (const who of [0, 1]) for (const taps of [0, 1]) for (const heard of [true, false]) {
    const l = await everyDay(), days = l.t.e[who], [x] = hours(days); days.change(() => days.store.commit('me', [{ ...x, rule: { ...x.rule!, freq: 'week', on: [1, 4] } }])); if (heard) { await l.t.meet(); l.t.cut(); }
    l.t.at(`${D}T10:30`); assert.match((await l.tap(taps, 'Only today')).line!, /today at 22:00, this once/); await l.t.meet(); for (const e of l.t.e) assert.deepEqual([hours(e).map((y) => `${y.rule!.freq} ${y.rule!.on} ${y.rule!.at}`), doses(e, D)], [['week 1,4 20:00'], ['22:00 planned']], `days on ${who}, tapped on ${taps}, ${heard ? 'heard' : 'apart'}`); l.t.stop();
  }
});
test('a tick that is taken back where its medicine gave way to the other device: the dose is open again, and nobody is said to have changed it. Where the other device had marked it as well, it stays taken, and that is said', async () => {
  for (const first of [0, 1]) for (const both of [false, true]) {
    const t = await town(), [x, y] = names(t, first); await t.say(0, DAILY, undefined, x); await t.say(1, DAILY, undefined, y); if (both) await tick(t.e[0], D); const own = await tick(t.e[1], D); await t.link();
    const u = await t.e[1].run({ do: 'undo', change: own }); assert.ok(u.ok); assert.equal(u.line, both ? 'I put it back, except Metformin, changed since then.' : undefined, `${first}`); await t.meet(); for (const e of t.e) assert.ok(doses(e, D)[0].endsWith(both ? 'done' : 'planned'), `${first}: ${doses(e, D)}`); t.stop();
  }
});
test('one device takes its answer about the medicine back and the other gives one, while apart: the milk stays, and what the line says rings', async () => {
  // The Undo first and the other tap after it, and the other way round: then the Undo knew nothing of that answer either (#190).
  for (const i of [0, 1]) for (const later of [false, true]) {
    const l = await everyDay(' and buy milk', A('task', { what: 'Buy milk' })), u = await l.tap(i, 'Only today'), undo = () => l.t.e[i].run({ do: 'undo', change: u.change! }); if (!later) await undo(); l.t.at(`${D}T10:30`); const w = await l.tap(1 - i, 'Only today'); if (later) { l.t.at(`${D}T10:40`); await undo(); } await l.t.meet(); for (const x of l.stands()) assert.deepEqual(x, ['20:00', '22:00 planned', 'Buy milk'], `${i} took it back`);
    await l.t.e[i].run({ do: 'undo', change: w.change! }); await l.t.meet(); for (const x of l.stands()) assert.deepEqual(x, ['20:00', '20:00 planned', 'Buy milk'], `${i} took the other one back too`); l.t.stop();
    const W = 'Remind me to take Zorbix every day at 9 pm and buy milk', t = await town(); await t.link(); await t.e[0].say(W); await t.e[0].idle(); await t.meet(); const id = t.e[0].store.between(D, D).find((h) => h.act === 'said' && h.text === W)!.id; t.cut();
    await t.e[i].run({ do: 'choose', turn: id, key: 'no' }); await t.e[i].run({ do: 'undo', change: (await t.e[i].once('turn', { id })).change! }); t.at(`${D}T10:30`); await t.e[1 - i].run({ do: 'choose', turn: id, key: 'yes' }); await t.meet(); for (const e of t.e) { assert.deepEqual(e.store.things('task').map((x) => x.name), ['Buy milk'], `${i}`); assert.deepEqual(hours(e).map((x) => x.name), ['Zorbix'], `${i}`); } t.stop();
  }
});

test('an Undo names what somebody changed on the other device, and not the account that both of them made (proposal 049)', async () => {
  const spend = (n: string) => A('spend', { what: 'lunch', amount: n }), task = (what: string) => A('task', { what }), log = (amount: string) => A('log', { what: 'weight', amount, gloss: 'kg' });
  for (const [mine, act, theirs, other] of [['Lunch 200', spend('200'), 'Lunch 340', spend('340')], ['Buy milk', task('Buy milk'), 'Buy bread', task('Buy bread')], ['Weight 71', log('71'), 'Weight 72', log('72')]] as const) for (const first of [true, false]) {
    const t = await town(); if (first) { await t.link(); t.cut(); } const { change } = await t.say(0, mine, act); await t.say(1, theirs, other); if (first) await t.meet(); else await t.link();
    const d = await t.e[0].run({ do: 'undo', change: change! }); assert.ok(d.ok); assert.equal(d.line, undefined, `${mine}, ${first ? 'linked before' : 'linked after'}`); t.stop();
  }
  // What somebody did change is named as before: other words, and a line that is all there was.
  const t = await town(); await t.link(); const { change } = await t.say(0, 'Buy milk', task('Buy milk')); await t.meet(); const it = t.e[1].store.things('task')[0]; t.e[1].change(() => t.e[1].store.commit('me', [{ ...it, name: 'Buy oat milk' }])); await t.meet();
  assert.equal((await t.e[0].run({ do: 'undo', change: change! })).line, 'I put it back, except Buy oat milk, changed since then.');
  const line = (e: Host) => e.change(() => e.store.commit('me', [{ id: 'push', role: 'line', name: 'Push-ups', by: 'me', via: 'said', line: { unit: 'times', shape: 'sum', kind: 'body' } }]).at), u = await town(); await u.link(); u.cut(); const own = line(u.e[0]); line(u.e[1]); await u.meet();
  assert.match((await u.e[0].run({ do: 'undo', change: own })).line ?? '', /except Push-ups/); t.stop(); u.stop();
});

test('and what was done to the milk and the money meanwhile on the other device holds, also when both answer, or were linked after the sentence', async () => {
  const W = 'Remind me to take Zorbix every day at 9 pm and buy milk, paid 500 for lunch', acts = [A('task', { what: 'take Zorbix', time: '21:00', repeat: 'daily' }), A('task', { what: 'Buy milk' }), A('spend', { what: 'lunch', amount: '500' })];
  for (const later of [false, true]) for (const [a, b] of [['no', ''], ['no', 'no'], ['no', 'yes'], ['yes', 'no']]) {
    const t = await town(); if (!later) await t.link(); await t.say(0, W, acts, undefined, true); const id = t.e[0].store.between(D, D).find((h) => h.act === 'said' && h.text === W)!.id; if (later) await t.link(); else await t.meet(); t.cut();
    // The one that was linked later cannot take back what was said before the link, so its "No" is refused there, and the other answer stands on both.
    const won = later && b === 'no' ? a : b || a, e = t.e[1], milk = e.store.things('task')[0], lunch = e.store.between(D, D).find((h) => h.text === 'Lunch')!; e.change(() => e.store.commit('me', [{ ...milk, name: 'Buy oat milk' }, { ...lunch, effects: lunch.effects.map((x) => (x.n ? { ...x, n: x.n * 1.2 } : x)) }]));
    t.at(`${D}T10:20`); await t.e[0].run({ do: 'choose', turn: id, key: a }); t.at(`${D}T10:30`); if (b) await e.run({ do: 'choose', turn: id, key: b }); await t.meet(); t.at('2026-12-18T09:00'); await t.meet();
    for (const x of t.e) { assert.deepEqual(x.store.things('task').map((y) => y.name), ['Buy oat milk'], `${later}, ${a}, ${b}`); assert.deepEqual(x.store.between(D, D).filter((h) => h.text === 'Lunch').map((h) => h.effects.map((y) => y.n)), [[-60000, 60000]], `${later}, ${a}, ${b}`); assert.deepEqual(hours(x).map((y) => y.name), [won === 'no' ? 'Take Zorbix' : 'Zorbix'], `${later}, ${a}, ${b}`); } t.stop();
  }
});

// What an independent reader found.
const skip = A('drop', { what: 'Metformin', day: 'today' }), later = A('move', { what: 'Metformin', day: 'today', time: '22:00' });
test('an Undo of a mark holds for the one that stays: it rings at its hour, also when the mark came from the other one', async () => {
  for (const first of [0, 1]) for (const [text, act] of [['tick'], ['Skip Metformin today', skip], ['Move Metformin to 10 pm today', later]] as [string, Act?][]) for (const how of ['button', 'word']) {
    const t = await town(), [x, y] = names(t, first); await t.link(); t.cut(); await t.say(0, DAILY, undefined, x); await t.say(1, DAILY, undefined, y); t.at(`${D}T19:50`); let change: string;
    if (text === 'tick') { const h = t.e[1].store.between(D, D).find((z) => z.slot)!; change = (await t.e[1].run({ do: 'tick', id: h.id, done: true })).change!; } else change = (await t.say(1, text, act)).change!;
    await t.meet(); for (const e of t.e) assert.notDeepEqual(doses(e, D), ['20:00 planned'], text); let line = ''; if (how === 'word' && text !== 'tick') { line = (await t.say(1, 'Undo')).line; } else assert.ok((await t.e[1].run({ do: 'undo', change })).ok);
    assert.deepEqual(doses(t.e[1], D), ['20:00 planned'], `at once: ${text}, ${how}, ${first}, ${line}`); await t.meet(); for (const e of t.e) { assert.deepEqual(doses(e, D), ['20:00 planned'], `${text}, ${how}, ${first}`); assert.equal((await rings(e, D)).length, 2); } t.stop();
  }
});
test('it was stopped on a device that was away, and told again to another one after that: it rings', async () => {
  for (const first of [0, 1]) for (const [what, want] of [['Stop Metformin', ['20:00']], ['Move Metformin to 9 pm', ['20:00', '21:00']]] as const) {
    const t = await town(3), [x, y] = names(t, first); await t.link(2); await t.say(0, DAILY, undefined, x); await t.meet(); t.all[0].away = t.all[0].cut = true; await t.say(0, what); t.at('2026-12-20T09:00'); await t.say(1, DAILY, undefined, y);
    t.all[0].away = t.all[0].cut = false; await t.link(1); for (const e of t.e) assert.deepEqual([...new Set((await rings(e, '2026-12-20')).map((r) => r.slice(11, 16)))].sort(), [...want], `${what}, ${first}`); t.stop();
  }
});
test('and so it is when the stop comes only after the two have become one', async () => {
  for (const first of [0, 1]) for (const what of ['Stop Metformin', 'Move Metformin to 9 pm']) {
    const t = await town(3), [x, y] = names(t, first); await t.link(1); await t.link(2); await t.say(0, DAILY, undefined, x); await t.meet(); t.all[0].away = t.all[0].cut = true; await t.say(0, what); t.at('2026-12-20T09:00');
    // The second had not heard of the first one either, when it was told: written as it would come from a device of its own.
    t.all[2].away = t.all[2].cut = true; const old = t.e[1].store.things('rhythm').map((r) => r.id); t.e[1].change(() => { t.e[1].store.commit('me', old.map((id) => ({ id, gone: true as const }))); }); await t.say(1, DAILY, undefined, y);
    const back = t.e[1].store.writes(old[0]).at(-1)!; t.e[1].change(() => { t.e[1].store.undo(back, 'me'); }); t.all[2].away = false; await t.meet(); assert.equal(hours(t.e[1]).length, 1); t.all[0].away = false; await t.meet();
    for (const e of t.e) assert.ok((await rings(e, '2026-12-20')).some((r) => r.includes('T20:00')), `${what}, ${first}`); t.stop();
  }
});
test('"They are two" leaves the mark on the one that was marked', async () => {
  for (const first of [0, 1]) { const t = await town(), [x, y] = names(t, first); await t.say(0, DAILY, undefined, x); await t.say(1, DAILY, undefined, y); t.at(`${D}T20:05`); await tick(t.e[1], D); await t.link(); const [q] = await bell(t.e[0]); await t.e[0].run({ do: 'paper', paper: q.asks!.paper, key: q.asks!.key, option: 'two' }); await t.meet(); for (const e of t.e) assert.deepEqual(doses(e, D).sort(), ['20:00 planned', '20:05 done']); t.stop(); }
});
test('left out on one before the other one was told, it rings; left out or moved after it, the later word holds', async () => {
  for (const first of [0, 1]) {
    const t = await town(), [x, y] = names(t, first); await t.say(0, DAILY, undefined, x); await t.say(0, 'Skip Metformin today', skip); await t.say(1, DAILY, undefined, y); await t.link(); for (const e of t.e) assert.equal((await rings(e, D)).length, 2); t.stop();
    const u = await town(), [v, w] = names(u, first); await u.say(0, DAILY, undefined, v); await u.say(1, DAILY, undefined, w); await u.say(0, 'Skip Metformin today', skip); await u.say(1, 'Move Metformin to 10 pm today', later); await u.link(); for (const e of u.e) assert.deepEqual(doses(e, D), ['22:00 planned']); u.stop();
  }
});
test('a second rent "as well" stays one of its own when its sentence is forgotten, and so do two that were paid with different sums', async () => {
  const pay = (n: string) => A('spend', { what: 'rent', amount: n, day: '5', repeat: 'monthly' }), text = (n: string) => `Rent ${n} every month on the 5th`;
  const t = await town(); await t.say(0, text('20000'), pay('20000')); await t.say(1, text('20000'), pay('20000')); const h = [...t.e[1].store.haps()].find((x) => x.act === 'said' && x.text === text('20000'))!; await t.e[1].run({ do: 'forget', id: h.id }); await t.link(); for (const e of t.e) assert.equal(hours(e).length, 2, 'nobody can know any more'); t.stop();
  const u = await town(); for (const i of [0, 1]) await u.say(i, text('20000'), pay('20000')); u.at('2027-01-05T10:00'); for (const i of [0, 1]) { const p = u.e[i].store.between('2027-01-05', '2027-01-05').find((x) => x.slot)!; await u.e[i].run({ do: 'tick', id: p.id, done: true }); if (i) await u.e[i].run({ do: 'edit', id: p.id, set: { amount: 2100000 } }); }
  await u.link(); for (const e of u.e) assert.equal(hours(e).length, 2); u.stop();
});
test('an Undo takes back its own mark and no other: what was taken since stays taken, and what stood before it is there again', async () => {
  for (const first of [0, 1]) for (const [one, two, want] of [['later', 'tick0', '20:05 done'], ['later', 'tick1', '20:05 done'], ['tick0', 'tick1', 'done'], ['before', 'skip', '22:00 planned']] as const) {
    const t = await town(), [x, y] = names(t, first); await t.link(); t.cut(); await t.say(0, DAILY, undefined, x); await t.say(1, DAILY, undefined, y); let change = '';
    if (one === 'later') { change = (await t.say(1, 'Move Metformin to 10 pm today', later)).change!; await t.meet(); t.at(`${D}T20:05`); await tick(t.e[two === 'tick0' ? 0 : 1], D); await t.meet(); }
    else if (one === 'tick0') { t.at(`${D}T20:05`); change = await tick(t.e[0], D); await tick(t.e[1], D); await t.meet(); }
    else { await t.say(0, 'Move Metformin to 10 pm today', later); change = (await t.say(1, 'Skip Metformin today', skip)).change!; await t.meet(); }
    assert.ok((await t.e[one === 'tick0' ? 0 : 1].run({ do: 'undo', change })).ok); await t.meet(); for (const e of t.e) { const [d, ...none] = doses(e, D); assert.equal(none.length, 0); assert.ok(d.endsWith(want), `${one}, ${two}, ${first}: ${d}`); } t.stop();
  }
});
test('an Undo that is taken back itself: it is taken again, and does not ring', async () => {
  for (const first of [0, 1]) { const t = await town(), [x, y] = names(t, first); await t.link(); t.cut(); await t.say(0, DAILY, undefined, x); await t.say(1, DAILY, undefined, y); t.at(`${D}T20:05`); const change = await tick(t.e[1], D); await t.meet(); const u = await t.e[1].run({ do: 'undo', change }); await t.meet(); assert.equal((await rings(t.e[0], D)).length, 2); assert.ok((await t.e[1].run({ do: 'undo', change: u.change! })).ok); await t.meet(); for (const e of t.e) { assert.deepEqual(doses(e, D), ['20:05 done']); assert.deepEqual(await rings(e, D), []); } t.stop(); }
});
test('taken on one, and left out or moved on the other after that: it is taken', async () => {
  for (const first of [0, 1]) for (const [text, act] of [['Skip Metformin today', skip], ['Move Metformin to 10 pm today', later]] as const) { const t = await town(), [x, y] = names(t, first); await t.say(0, DAILY, undefined, x); await t.say(1, DAILY, undefined, y); t.at(`${D}T19:50`); await tick(t.e[0], D); t.at(`${D}T19:55`); await t.say(1, text, act); await t.link(); for (const e of t.e) { assert.deepEqual(doses(e, D), ['19:50 done']); assert.deepEqual(await rings(e, D), []); } t.stop(); }
});
test('taken and taken back before the link: it rings, on every device', async () => {
  for (const first of [0, 1]) for (const i of [0, 1]) { const t = await town(), [x, y] = names(t, first); await t.say(0, DAILY, undefined, x); await t.say(1, DAILY, undefined, y); t.at(`${D}T20:05`); assert.ok((await t.e[i].run({ do: 'undo', change: await tick(t.e[i], D) })).ok); await t.link(); for (const e of t.e) { assert.deepEqual(doses(e, D), ['20:00 planned']); assert.equal((await rings(e, D)).length, 2); } t.stop(); }
});
test('marked again after the mark was taken back, on the same device or on the other: it is taken', async () => {
  for (const first of [0, 1]) for (const i of [0, 1]) for (const before of [true, false]) {
    const t = await town(), [x, y] = names(t, first); if (!before) { await t.link(); t.cut(); } await t.say(0, DAILY, undefined, x); await t.say(1, DAILY, undefined, y); t.at(`${D}T20:05`); if (!before) await t.meet(); assert.ok((await t.e[1].run({ do: 'undo', change: await tick(t.e[1], D) })).ok);
    if (before) await t.link(); else await t.meet(); await tick(t.e[i], D); await t.meet(); for (const e of t.e) { assert.deepEqual(doses(e, D), ['20:05 done']); assert.deepEqual(await rings(e, D), []); } t.stop();
  }
});
test('the mark is taken off on either device after they became one: it rings; and the same move said twice holds', async () => {
  for (const first of [0, 1]) for (const i of [0, 1]) {
    const t = await town(), [x, y] = names(t, first); await t.link(); t.cut(); await t.say(0, DAILY, undefined, x); await t.say(1, DAILY, undefined, y); t.at(`${D}T19:50`); await tick(t.e[1], D); await t.meet(); const h = t.e[i].store.between(D, D).find((z) => z.slot)!; assert.ok((await t.e[i].run({ do: 'tick', id: h.id, done: false })).ok); await t.meet();
    for (const e of t.e) { assert.deepEqual(doses(e, D), ['20:00 planned']); assert.equal((await rings(e, D)).length, 2); }
    await t.say(1, 'Move Metformin to 10 pm today', later); await t.meet(); await t.say(i, 'Move Metformin to 10 pm today', later); await t.meet(); for (const e of t.e) assert.deepEqual(doses(e, D), ['22:00 planned']); t.stop();
    const u = await town(), [v, w] = names(u, first); await u.link(); u.cut(); await u.say(0, DAILY, undefined, v); await u.say(1, DAILY, undefined, w); await u.say(1, 'Move Metformin to 10 pm today', later); await u.meet(); await u.say(i, 'Move Metformin to 10 pm today', later); await u.meet(); for (const e of u.e) assert.deepEqual(doses(e, D), ['22:00 planned'], 'the first word on the other one'); u.stop();
  }
});
test('a device that comes back after two months with a mark: it is taken', async () => {
  for (const first of [0, 1]) { const t = await town(3), [x, y] = names(t, first), L = '2027-02-10'; await t.link(2); await t.say(0, DAILY, undefined, x); await t.meet(); t.all[2].away = t.all[2].cut = true; await t.say(1, DAILY, undefined, y); await t.link(1); t.at(`${L}T20:05`); await tick(t.e[2], L); t.all[2].away = false; await t.meet(); for (const e of t.e) { assert.deepEqual(doses(e, L), ['20:05 done']); assert.deepEqual(await rings(e, L), []); } t.stop(); }
});
/** One thing done to that day on one of two devices. `undo` takes back the last thing that stands, `redo` the last of those. `move` is a button, `tell` the same in words. */
interface Step { d: number; act: 'tick' | 'untick' | 'skip' | 'move' | 'tell' | 'undo' | 'redo' }
/** A life in which the medicine was told once, or twice and the two became one, and what the day says after each step. */
async function dayOf(once: boolean, first: number, steps: Step[]): Promise<string[]> {
  const t = await town(), [x, y] = names(t, first), done: { change: string; before: string[]; n: number; back?: string }[] = []; await t.link(); if (!once) t.cut(); await t.say(0, DAILY, undefined, x); if (once) await t.meet(); else await t.say(1, DAILY, undefined, y); await t.meet(); t.at(`${D}T19:00`); const all: string[] = [];
  for (const s of steps) {
    const e = t.e[s.d], h = e.store.between(D, D).find((z) => z.slot)!, before = doses(e, D); let change: string | undefined, want: string[] | undefined;
    if (s.act === 'tick' || s.act === 'untick') { if ((h.state === 'done') === (s.act === 'tick')) continue; change = (await e.run({ do: 'tick', id: h.id, done: s.act === 'tick' })).change; } else if (s.act === 'move') { if (h.state !== 'planned') continue; change = (await e.run({ do: 'move', id: h.id, day: D, at: '22:00' })).change; } else if (s.act === 'skip') { if (h.state !== 'planned') continue; change = (await t.say(s.d, 'Skip Metformin today', skip)).change; } else if (s.act === 'tell') { if (h.state !== 'planned') continue; change = (await t.say(s.d, 'Move Metformin to 10 pm today', later)).change; }
    else { const u = done.findLast((z) => !z.back === (s.act === 'undo')); if (!u) continue; const got = await e.run({ do: 'undo', change: s.act === 'undo' ? u.change : u.back! }); if (got.ok) { if (s.act === 'undo') { u.back = got.change; if (u.n === all.length) want = u.before; } else delete u.back; } }
    if (change) done.push({ change, before, n: all.length + 1 }); await t.meet(); assert.deepEqual(doses(t.e[0], D), doses(t.e[1], D)); if (want) assert.deepEqual(doses(e, D), want, `an Undo brings back what stood right before the last act: ${[...all, s.act].join(', ')}`); all.push(`${s.act}: ${doses(e, D).map((z) => (z.endsWith('planned') ? z : z.slice(6)))}`);
  } t.stop(); return all;
}
// Every order that the dice, the keeper, S1 and M1 found while told once and told on two devices ended differently (#166). A tablet is taken as long as one mark on it stands; what nobody marked is open and rings.
const TOLD_ALIKE: [string, string][] = [['move tick undo move redo', 'done'], ['tell tick undo move redo', 'done'], ['move skip undo move redo', 'skipped'], ['move tick undo move skip redo', 'done'], ['move tick undo skip redo', 'done'], ['tick undo move undo tick redo', 'done'], ['move tick undo undo redo untick', '20:00 planned'], ['tick untick tick undo move redo', 'done'], ['tell tick untick undo undo undo redo', '20:00 planned'], ['move skip undo undo redo', 'skipped'], ['move undo tick untick', '20:00 planned'], ['tell undo tick untick', '20:00 planned'], ['move undo tick untick tick untick', '20:00 planned']];
for (const [said, end] of TOLD_ALIKE) test(`told once or told on two devices, it ends the same: ${said}, ${end}`, async () => {
  const acts = said.split(' '); for (const first of [0, 1]) for (const on of [0, 2 ** acts.length - 1, 0b0101010, 0b0011100]) { const steps = acts.map((act, i) => ({ act: act as Step['act'], d: (on >> i) & 1 })), a = await dayOf(true, first, steps), b = await dayOf(false, first, steps); assert.deepEqual(a, b, `${first}, ${steps.map((x) => x.d).join('')}`); assert.ok(a.at(-1)!.endsWith(`: ${end}`), a.join(', ')); }
});
test('by dice: whatever is done to a day and taken back, it is as if the medicine had been told once', async () => {
  const step = fc.record({ d: fc.nat(1), act: fc.constantFrom('tick', 'untick', 'skip', 'move', 'tell', 'undo', 'redo') });
  await fc.assert(fc.asyncProperty(fc.array(step, { minLength: 1, maxLength: 7 }), fc.nat(1), async (steps, first) => { assert.deepEqual(await dayOf(true, first, steps), await dayOf(false, first, steps)); }), { numRuns: +(process.env.DICE ?? 12), ...(process.env.SEED ? { seed: +process.env.SEED } : {}) });
});
// The two that the dice found in the night of 26 December (#166): the dose is moved to the hour it has already, so nothing stands in the way of the mark.
for (const [what, last] of [['tell0 tick0 undo0 move1 redo1', 'done'], ['move0 tick0 undo0 move0 redo0', 'done'], ['tick0 undo0 move1 redo1', '22:00 planned'], ['tick0 undo0 move0 redo0', '22:00 planned']] as const) test(`${what}: ${last}, told once or told on two devices`, async () => {
  const steps = what.split(' ').map((w) => ({ act: w.slice(0, -1) as Step['act'], d: +w.slice(-1) })); for (const once of [true, false]) for (const first of [0, 1]) assert.equal((await dayOf(once, first, steps)).at(-1), `redo: ${last}`, `${once ? 'once' : 'twice'}, ${first}`);
});
// The lead's rule: an Undo brings back what stood right before the last act. The dice found the first of these on 25 December 2026: where the medicine was told only once, the last Undo cleared the day away with the first skip.
for (const [act, stood] of [['skip', 'skipped'], ['tell', '22:00 planned']] as const) test(`${act === 'skip' ? 'skipped' : 'moved'} in words, taken back, done once more, ticked, and the tick taken back: it is ${stood}, told once or told on two devices`, async () => {
  for (const once of [true, false]) for (const first of [0, 1]) for (const on of [0, 21]) { const steps = [act, 'undo', act, 'tick', 'undo'].map((a, i) => ({ act: a as Step['act'], d: (on >> i) & 1 })), all = await dayOf(once, first, steps); assert.equal(all.length, 5); assert.equal(all.at(-1), `undo: ${stood}`, `${once ? 'once' : 'twice'}, ${first}, ${steps.map((s) => s.d).join('')}: ${all.join(', ')}`); }
});
test('and when the second skip is taken back as well, it rings at its hour', async () => { for (const once of [true, false]) assert.deepEqual((await dayOf(once, 0, (['skip', 'undo', 'skip', 'tick', 'undo', 'undo'] as const).map((act) => ({ act, d: 0 })))).slice(-2), ['undo: skipped', 'undo: 20:00 planned']); });

// What the architect found, and what was left of the reader's.
test('marked, taken back, marked again, linked, and taken back: it rings, whichever stays', async () => {
  for (const first of [0, 1]) for (const i of [0, 1]) for (const n of [1, 2]) { const t = await town(), [x, y] = names(t, first); await t.say(0, DAILY, undefined, x); await t.say(1, DAILY, undefined, y); t.at(`${D}T19:50`); for (let k = 0; k < n; k++) assert.ok((await t.e[i].run({ do: 'undo', change: await tick(t.e[i], D) })).ok); const change = await tick(t.e[i], D); await t.link();
    for (const e of t.e) assert.deepEqual(doses(e, D), ['19:50 done']); const u = await t.e[i].run({ do: 'undo', change }); await t.meet(); for (const e of t.e) { assert.deepEqual(doses(e, D), [u.ok ? '20:00 planned' : '19:50 done'], `${first}, ${i}, ${n}`); assert.equal((await rings(e, D)).length, u.ok ? 2 : 0); }
    if (!u.ok) { const h = t.e[i].store.between(D, D).find((z) => z.slot)!; await t.e[i].run({ do: 'tick', id: h.id, done: false }); await t.meet(); for (const e of t.e) assert.equal((await rings(e, D)).length, 2); } t.stop(); }
});
test('three devices, each told, two of them marked it before their link; both take it back, one after the other: it rings', async () => {
  for (const order of [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]]) {
    const t = await town(3), of = (z: string) => idsFrom(t.e[0].ctx(), z)('rhythm'), sorted = ['p', 'q', 'r'].map((z) => z.padEnd(16, '0')).sort((a, b) => (of(a) < of(b) ? -1 : 1)); for (const i of [0, 1, 2]) await t.say(i, DAILY, undefined, sorted[order[i]]); t.at(`${D}T19:50`);
    const a = await tick(t.e[0], D); await t.link(1); const b = await tick(t.e[2], D); await t.link(2); const u = await t.e[2].run({ do: 'undo', change: b }); await t.meet(); const v = await t.e[0].run({ do: 'undo', change: a }); await t.meet(); const both = u.ok && v.ok;
    for (const e of t.e) { assert.deepEqual(doses(e, D), [both ? '20:00 planned' : '19:50 done'], order.join()); assert.equal((await rings(e, D)).length, both ? 2 : 0); } t.stop();
  }
});
test('a dose that was moved long ago, and is still to come, is where it was put after the link', async () => {
  for (const first of [0, 1]) for (const i of [0, 1]) { const t = await town(), [x, y] = names(t, first), L = '2027-01-22'; await t.say(0, DAILY, undefined, x); await t.say(1, DAILY, undefined, y); const h = t.e[i].store.between(L, L).find((z) => z.slot)!; assert.ok((await t.e[i].run({ do: 'move', id: h.id, day: L, at: '22:00' })).ok); t.at('2027-01-21T09:00'); await t.link(); for (const e of t.e) assert.deepEqual(doses(e, L), ['22:00 planned']); t.stop(); }
});
test('ticked early and taken back, and only weeks later linked: the day is where it is put after that', async () => {
  for (const first of [0, 1]) for (const i of [0, 1]) {
    const t = await town(), [x, y] = names(t, first), L = '2027-01-22', on = (e: Host) => e.store.between(L, L).find((z) => z.slot)!; await t.say(0, DAILY, undefined, x); await t.say(1, DAILY, undefined, y); const mark = await tick(t.e[i], L); assert.ok((await t.e[i].run({ do: 'undo', change: mark })).ok);
    t.at('2027-01-21T09:00'); await t.link(); assert.ok((await t.e[0].run({ do: 'move', id: on(t.e[0]).id, day: L, at: '22:00' })).ok); await t.meet(); for (const e of t.e) assert.deepEqual(doses(e, L), ['22:00 planned'], `${first} ${i}`); t.stop();
  }
});
test('ticked more than a month ahead and taken back, and on that day taken on either device, linked before it or only then: it was taken, and rings on neither', async () => {
  const L = '2027-01-22', wait = () => new Promise((r) => { setTimeout(r, 120); });       // what is tidied at a later opening is tidied by then
  for (const first of [0, 1]) for (const i of [0, 1]) for (const by of [0, 1]) for (const linked of [false, true]) {
    const t = await town(), [x, y] = names(t, first); await t.say(0, DAILY, undefined, x); await t.say(1, DAILY, undefined, y); if (linked) { await t.link(); t.cut(); }
    const mark = await tick(t.e[i], L); assert.ok((await t.e[i].run({ do: 'undo', change: mark })).ok); for (const day of ['2026-12-27', '2027-01-20', '2027-01-21']) { t.at(`${day}T09:00`); await wait(); }
    t.at(`${L}T20:05`); await tick(t.e[by], L); if (linked) for (const d of t.all) d.cut = false; else await t.link(); await t.meet();
    for (const e of t.e) { assert.deepEqual(doses(e, L), ['20:05 done'], `${first} ${i} ${by} ${linked}`); assert.equal((await rings(e, L)).length, 0); } t.stop();
  }
});
test('the same with a third device that was away while two became one: what is taken there on that day counts for the one that stays', async () => {
  const L = '2027-01-22', wait = () => new Promise((r) => { setTimeout(r, 120); });
  for (const first of [0, 1]) {
    const t = await town(3), [x, y] = names(t, first); await t.say(0, DAILY, undefined, x); await t.link(2); const mark = await tick(t.e[0], L); assert.ok((await t.e[0].run({ do: 'undo', change: mark })).ok); await t.meet();
    t.all[2].away = true; t.all[2].cut = true; await t.say(1, DAILY, undefined, y); await t.link(1); for (const day of ['2026-12-27', '2027-01-20', '2027-01-21']) { t.at(`${day}T09:00`); await wait(); await t.meet(); }
    t.at(`${L}T20:05`); await tick(t.e[2], L); t.all[2].away = false; t.all[2].cut = false; await t.meet(); await t.meet();
    for (const e of t.e) { assert.deepEqual(doses(e, L), ['20:05 done'], `${first}`); assert.equal((await rings(e, L)).length, 0, `${first}`); } t.stop();
  }
});
test('an early dose on one, moved on the other: it is done, and no other medicine is held up by it', async () => {
  for (const first of [0, 1]) {
    const t = await town(), [x, y] = names(t, first), L = '2026-12-20', on = (e: Host) => e.store.between(L, L).find((z) => z.slot && z.state === 'planned')!, W = 'Take Zorbix every Sunday at 9 am'; await t.say(0, W, undefined, x); await t.say(1, W, undefined, y); await t.say(0, DAILY); await t.say(1, DAILY); t.at(`${D}T19:50`);
    await tick(t.e[0], D); assert.ok((await t.e[0].run({ do: 'tick', id: on(t.e[0]).id, done: true })).ok); const h = t.e[1].store.between(L, L).find((z) => z.slot && z.when.start?.endsWith('09:00'))!; assert.ok((await t.e[1].run({ do: 'move', id: h.id, day: L, at: '11:00' })).ok);
    await t.link(); for (const e of t.e) { assert.deepEqual(doses(e, D).filter((z) => z.endsWith('done')).length, 2, `${first}: ${doses(e, D)}`); assert.deepEqual(doses(e, L), ['20:00 planned'], `${first}`); assert.equal((await rings(e, D)).length, 0); } t.stop();
  }
});
test('a move and a tick over it are both taken back after the link, and the tick is put back alone: it is done', async () => {
  for (const first of [0, 1]) {
    const t = await town(), [x, y] = names(t, first); await t.say(0, DAILY, undefined, x); await t.say(1, DAILY, undefined, y); t.at(`${D}T19:50`); const undo = async (change: string) => { const d = await t.e[0].run({ do: 'undo', change }); assert.ok(d.ok); return d.change!; };
    const h = t.e[0].store.between(D, D).find((z) => z.slot)!, move = (await t.e[0].run({ do: 'move', id: h.id, day: D, at: '22:00' })).change!, mark = await tick(t.e[0], D); await t.link(); t.cut(); const back = await undo(mark); await undo(move); await undo(back);
    for (const z of t.all) z.cut = false; await t.meet(); for (const e of t.e) { assert.deepEqual(doses(e, D), ['19:50 done']); assert.equal((await rings(e, D)).length, 0); } t.stop();
  }
});
for (const [name, rows] of [
  ['and it is brought back after they met: it was taken', [['tick undo tick undo meet redo', 'done'], ['tick undo tick meet undo redo', 'done'], ['tick meet undo redo', 'done']]],
  ['the first Undo is taken back beside the second tick, and that tick is taken back: it is one tablet, and it rings', [['tick undo tick redo undo meet', 'planned'], ['tick undo meet tick redo undo', 'planned'], ['tick meet undo tick redo undo', 'planned'], ['tick undo tick meet redo undo', 'planned']]],
] as [string, [string, string][]][]) test(`ticked on one device alone, taken back, ticked again, ${name}, whichever of the two medicines stays`, async () => {
  for (const [what, want] of rows) for (const first of [0, 1]) for (const d of [0, 1]) {
    const t = await town(), [x, y] = names(t, first), marks: { change: string; back?: string }[] = []; await t.say(0, DAILY, undefined, x); await t.say(1, DAILY, undefined, y); t.at(`${D}T20:05`); let on = false;
    const undo = async (change: string) => { const u = await t.e[d].run({ do: 'undo', change }); assert.ok(u.ok); return u.change!; };
    for (const step of what.split(' ')) {
      if (step === 'tick') marks.push({ change: await tick(t.e[d], D) }); else if (step === 'undo') { const m = marks.findLast((z) => !z.back)!; m.back = await undo(m.change); } else if (step === 'redo') { const m = marks.findLast((z) => z.back)!; await undo(m.back!); delete m.back; }
      else if (on) await t.meet(); else { on = true; await t.link(); }
    }
    await t.meet(); for (const e of t.e) { assert.deepEqual(e.store.between(D, D).filter((h) => h.slot).map((h) => h.state), [want], `${what}, ${first}, on ${d}`); assert.equal((await rings(e, D)).length, want === 'done' ? 0 : 2); } t.stop();
  }
});
test('the first Undo is taken back beside the second tick: all three devices think the same of it at once, and do not first write against each other', async () => {
  for (const first of [0, 1]) for (const d of [0, 1]) for (const late of [false, true]) {
    const t = await town(3), [x, y] = names(t, first), undo = async (change: string) => (await t.e[d].run({ do: 'undo', change })).change!; await t.say(0, DAILY, undefined, x); await t.say(1, DAILY, undefined, y); t.at(`${D}T20:05`);
    const back = await undo(await tick(t.e[d], D)); await t.link(1); if (!late) await t.link(2); const again = await tick(t.e[d], D); await t.meet(); await undo(back); await t.meet(); await undo(again); await t.meet(); if (late) await t.link(2); await t.meet();
    // On the one that stays there is less to say than on the one that gave way.
    for (const e of t.e) { assert.deepEqual(doses(e, D), ['20:00 planned']); const said = [...e.store.log.values()].filter((c) => c.say === EVENED).length; assert.ok(said <= (first === d ? 6 : 3), `${first}, ${d}: ${said}`); } t.stop();
  }
});
test('two medicines became one, and a device sends twenty thousand changes that take back a mark and each other: the dose is as the last of them says, and the page is there', async () => {
  for (const odd of [0, 1]) for (const first of [0, 1]) {
    const t = await linked(first), N = 20_000 + odd, e = t.e[0]; t.at(`${D}T20:05`); const mark = await tick(e, D), from = timeOf(mark), at = (i: number) => stampOf(from + 1 + i, '00zz'), begun = own();
    mergeOf(e.store).receive(Array.from({ length: N }, (_, i) => packChange({ at: at(i), by: 'me', undoes: i ? at(i - 1) : mark, ops: [] }))); t.at(`${D}T20:30`); await e.idle();
    assert.equal(e.store.undone(mark), odd === 1); assert.equal(e.store.between(D, D).filter((h) => h.slot).length, 1); const buy = await t.say(0, 'Buy bread'); assert.ok(buy.change); assert.ok((await e.run({ do: 'undo', change: buy.change })).ok); assert.ok(!e.store.things('task').some((x) => /bread/i.test(x.name))); assert.ok(own() - begun < 10_000, `${own() - begun} ms`); t.stop();
  }
});
test('marked, taken back and put back several times before the link: both devices come to rest, and it rings', async () => {
  for (const first of [0, 1]) {
    const t = await town(), [x, y] = names(t, first); await t.say(0, DAILY, undefined, x); await t.say(1, DAILY, undefined, y); t.at(`${D}T19:50`); const undo = async (change: string) => { const d = await t.e[0].run({ do: 'undo', change }); assert.ok(d.ok); return d.change!; };
    const back = await undo(await tick(t.e[0], D)), again = await tick(t.e[0], D); await undo(back); await undo(again); await t.link(); await t.meet(); for (const e of t.e) { assert.deepEqual(doses(e, D), ['20:00 planned']); assert.equal((await rings(e, D)).length, 2); } t.stop();
    // Ticked, the tick taken off, and then both taken back. Without the brake each of the two writes on for as long as they meet (`meet` compares them).
    const u = await town(), [v, w] = names(u, first); await u.say(0, DAILY, undefined, v); await u.say(1, DAILY, undefined, w); u.at(`${D}T19:50`); const e = u.e[1], on = await tick(e, D), off = (await e.run({ do: 'tick', id: e.store.between(D, D).find((h) => h.slot)!.id, done: false })).change!;
    for (const change of [on, off]) await e.run({ do: 'undo', change }); await u.link(); const size = u.e.map((x) => x.store.log.size); await u.meet(); assert.deepEqual(u.e.map((x) => x.store.log.size), size); u.stop();
  }
});

// What a second reader found, as steps: a digit is the device, the first two or three are told apart and `link1` joins the second to the first. Each in every order of who stays.
const orders = (n: number): number[][] => (n === 1 ? [[0]] : orders(n - 1).flatMap((o) => Array.from({ length: n }, (_, i) => [...o.slice(0, i), n - 1, ...o.slice(i)])));
const steps = async (order: number[], what: string): Promise<{ states: string[][]; rings: number[] }> => {
  const t = await town(order.length), of = (z: string) => idsFrom(t.e[0].ctx(), z)('rhythm'), sorted = order.map((_, i) => `name${i}`.padEnd(16, '0')).sort((a, b) => (of(a) < of(b) ? -1 : 1)), done: string[][] = order.map(() => []), undone: string[][] = order.map(() => []), linked = new Set<number>(); let min = 0;
  for (const i of order.keys()) await t.say(i, DAILY, undefined, sorted[order[i]]); t.at(`${D}T19:00`);
  const link = async (i: number) => { if (linked.has(i)) return; linked.add(i); for (const x of t.all) x.cut = false; await t.link(i); t.cut(); };
  for (const step of what.split(' ')) {
    min += 2; const i = +step.slice(-1), e = t.e[i], act = step.slice(0, -1), day = () => e.store.between(D, D).find((h) => h.slot)!; t.at(`${D}T19:${String(min).padStart(2, '0')}`);
    if (act === 'link') await link(i); else if (act === 'tick') done[i].push(await tick(e, D)); else if (act === 'untick') assert.ok((await e.run({ do: 'tick', id: day().id, done: false })).ok);
    else if (act === 'undo') { const u = await e.run({ do: 'undo', change: done[i].pop()! }); assert.ok(u.ok); undone[i].push(u.change!); } else if (act === 'redo') { const u = await e.run({ do: 'undo', change: undone[i].pop()! }); assert.ok(u.ok); done[i].push(u.change!); }
    else done[i].push((await t.say(i, act === 'skip' ? 'Skip Metformin today' : 'Move Metformin to 10 pm today', act === 'skip' ? skip : later)).change!);
  }
  for (const i of order.keys()) if (i) await link(i); for (const x of t.all) x.cut = false; await t.meet(); const out = { states: t.e.map((e) => doses(e, D)), rings: await Promise.all(t.e.map(async (e) => (await rings(e, D)).length)) }; t.stop(); return out;
};
for (const [name, rows] of [
  ['an Undo from before the link is an Undo for a third device too', [['tick0 tick2 link1 undo2 link2 undo0', '20:00 planned']]],
  ['a mark that was taken back does not come to life again under a later one', [['skip1 tick0 undo0', '20:00 skipped'], ['link1 tick1 undo1 move0', '22:00 planned']]],
  ['an Undo takes back its own mark and not one that it never saw', [['move0 link1 tick1 undo0', 'done']]],
  ['a mark that is taken off leaves the hour of the rule, and not the minute of the first tick', [['tick0 tick1 link1 untick0', '20:00 planned'], ['tick0 move1 undo1 link1 untick1', '20:00 planned']]],
  // #100: what was marked before the link lies under what this file wrote after it. It is found there, and what was taken back is not.
  ['ticked on one, moved or left out on the other, and the tick is taken back', [['tick0 move1 link1 undo0', '22:00 planned'], ['tick0 skip1 link1 undo0', '20:00 skipped']]],
  ['a tick from before the link is taken back, and the other device hears of it though nothing was left to write', [['tick0 tick1 link1 undo0 undo1', '20:00 planned']]],
  ['ticked and moved before the link, and each takes its own back while apart', [['tick1 move0 link1 undo0 undo1', '20:00 planned']]],
  ['a tick over a move, taken back, gives back the move below it', [['move1 tick1 link1 undo1', '22:00 planned']]],
  ['ticked and taken back before the link, and the day is moved after it', [['tick1 undo1 link1 move0', '22:00 planned'], ['tick0 undo0 link1 move1', '22:00 planned']]],
  ['taken back on one, taken on the other, and then moved on the first: it was taken', [['tick0 undo0 tick1 move0 link1', 'done'], ['tick0 undo0 tick1 skip0 link1', 'done']]],
  ['marked twice and taken back twice, and the move on the other one holds', [['tick0 undo0 tick0 move1 link1 undo0', '22:00 planned'], ['tick0 undo0 tick0 skip1 link1 undo0', '20:00 skipped']]],
  ['ticked and taken back on one, left out on the other, and that taken back and moved after the link', [['tick1 skip0 undo1 link1 undo0 move0', '22:00 planned']]],
  ['ticked, taken back, ticked and taken back before the link, and the last Undo is taken back after it: it was taken', [['tick0 undo0 tick0 undo0 link1 redo0', 'done'], ['tick1 undo1 tick1 undo1 link1 redo1', 'done'], ['tick0 undo0 tick0 undo0 link1 redo0 link2', 'done'], ['tick1 undo1 tick1 undo1 link1 redo1 link2', 'done']]],
  ['taken back on one, and marked again on another', [['tick0 link2 undo0 link1 tick2', 'done']]],
] as [string, [string, string][]][]) test(`by steps: ${name}`, async () => {
  for (const [what, want] of rows) for (const order of orders(/2/.test(what) ? 3 : 2)) { const got = await steps(order, what); for (const [i, x] of got.states.entries()) { assert.equal(x.length, 1); assert.ok(x[0].endsWith(want), `${what}, ${order.join('')}: ${x[0]}`); assert.equal(got.rings[i], want.endsWith('planned') ? 2 : 0, `${what}, ${order.join('')}`); } }
});
test('the sentence is taken back, and then the tick that had gone over: it rings on the other one', async () => {
  for (const order of orders(2)) for (const i of [0, 1]) for (const both of [false, true]) {
    const t = await town(), [x, y] = names(t, order[0]), told = [await t.say(0, DAILY, undefined, x), await t.say(1, DAILY, undefined, y)]; t.at(`${D}T19:50`); const mark = await tick(t.e[i], D); if (both) await tick(t.e[1 - i], D);
    await t.link(); assert.ok((await t.e[i].run({ do: 'undo', change: told[i].change! })).ok); await t.meet(); for (const e of t.e) assert.deepEqual(doses(e, D), ['19:50 done']);
    assert.ok((await t.e[i].run({ do: 'undo', change: mark })).ok); await t.meet(); for (const e of t.e) { assert.deepEqual(doses(e, D), [both ? '19:50 done' : '20:00 planned'], `${order} ${i} ${both}`); assert.equal((await rings(e, D)).length, both ? 0 : 2); } t.stop();
  }
});

// Row e of #100: while the two are apart, neither hears what the other takes back. The word that is left is the sentence of the first, and nothing marks it any more.
test('a mark is taken back on one while the other, apart, takes back its sentence: it rings', async () => {
  for (const order of orders(2)) for (const i of [0, 1]) for (const kind of ['tick', 'skip']) {
    const t = await town(), [x, y] = names(t, order[0]), told = [await t.say(0, DAILY, undefined, x), await t.say(1, DAILY, undefined, y)], e = t.e[i]; t.at(`${D}T19:00`);
    const mark = kind === 'tick' ? await tick(e, D) : (await t.say(i, 'Skip Metformin today', skip)).change!; await t.link(); t.cut();
    assert.ok((await e.run({ do: 'undo', change: mark })).ok); assert.ok((await t.e[1 - i].run({ do: 'undo', change: told[1 - i].change! })).ok); await t.meet();
    for (const z of t.e) { assert.deepEqual(doses(z, D), ['20:00 planned'], `${order} ${i} ${kind}`); assert.equal((await rings(z, D)).length, 2, `${order} ${i} ${kind}`); }
    const n = t.e.map((z) => z.store.log.size); await t.meet(); assert.deepEqual(t.e.map((z) => z.store.log.size), n, 'nothing more is written'); t.stop();
  }
});
test('"They are two" is said on both while they are apart, and the mark is taken back in between: neither is left as taken', async () => {
  for (const order of orders(2)) {
    const t = await town(), [x, y] = names(t, order[0]); await t.say(0, DAILY, undefined, x); await t.say(1, DAILY, undefined, y); t.at(`${D}T19:00`); const mark = await tick(t.e[0], D); await t.link(); t.cut();
    const two = async (e: Host) => { const [q] = await bell(e); assert.ok((await e.run({ do: 'paper', paper: q.asks!.paper, key: q.asks!.key, option: 'two' })).ok); };
    await two(t.e[0]); assert.ok((await t.e[0].run({ do: 'undo', change: mark })).ok); await two(t.e[1]); await t.meet();
    for (const e of t.e) assert.deepEqual(doses(e, D), ['20:00 planned', '20:00 planned'], `${order}`); t.stop();
  }
});
// Rows l and m of #100: the other device goes on marking the one that is gone, because it has not heard. It is the same dose.
test('one device takes back its sentence, and the other, apart, marks the dose: the mark holds on the one that is left', async () => {
  const day = (e: Host) => e.store.between(D, D).find((h) => h.slot)!;
  for (const order of orders(2)) for (const [what, want] of [['tell tick', 'done'], ['tick tell', 'done'], ['tell skip tick untick', '20:00 planned'], ['tick tell meet untick', '20:00 planned']] as const) {
    const t = await town(), [x, y] = names(t, order[0]), told = await t.say(0, DAILY, undefined, x), [a, b] = t.e; await t.say(1, DAILY, undefined, y); await t.link(); t.cut(); let min = 0;
    for (const act of what.split(' ')) {
      t.at(`${D}T19:0${++min}`);
      if (act === 'tell') assert.ok((await a.run({ do: 'undo', change: told.change! })).ok); else if (act === 'skip') await t.say(0, 'Skip Metformin today', skip); else if (act === 'tick') await tick(b, D);
      else if (act === 'untick') assert.ok((await b.run({ do: 'tick', id: day(b).id, done: false })).ok); else { await t.meet(); t.cut(); }
    }
    await t.meet(); for (const e of t.e) { const got = doses(e, D); assert.equal(got.length, 1, `${what}, ${order}: ${got}`); assert.ok(got[0].endsWith(want), `${what}, ${order}: ${got}`); assert.equal((await rings(e, D)).length, want === 'done' ? 0 : 2, `${what}, ${order}`); }
    const n = t.e.map((z) => z.store.log.size); await t.meet(); assert.deepEqual(t.e.map((z) => z.store.log.size), n, 'nothing more is written'); t.stop();
  }
});
// Row p of #100: the other device joins the two once more while the first, apart, has put the note away with its sentence. Then nobody knew that one of them waits.
test('"They are two" is taken back on one while the other, apart, took back its sentence: the sentence that stands rings', async () => {
  for (const order of orders(2)) for (const late of [false, true]) {
    const t = await town(), [x, y] = names(t, order[0]), told = await t.say(0, DAILY, undefined, x), [a, b] = t.e; await t.say(1, DAILY, undefined, y); await t.link(); t.cut(); t.at(`${D}T19:00`);
    const tell = async () => { assert.ok((await a.run({ do: 'undo', change: told.change! })).ok); }; if (!late) await tell();
    const [q] = await bell(b), two = await b.run({ do: 'paper', paper: q.asks!.paper, key: q.asks!.key, option: 'two' }); if (late) await tell(); assert.ok((await b.run({ do: 'undo', change: two.change! })).ok); await t.meet();
    for (const e of t.e) { assert.deepEqual(doses(e, D), ['20:00 planned'], `${order}, ${late}`); assert.equal((await rings(e, D)).length, 2, `${order}, ${late}`); }
    const n = t.e.map((z) => z.store.log.size); await t.meet(); assert.deepEqual(t.e.map((z) => z.store.log.size), n, 'nothing more is written'); t.stop();
  }
});
test('an Undo that is taken back after a move puts nothing back, says so, and the moved dose rings (#100)', async () => {
  for (const first of [0, 1]) for (const i of [0, 1]) for (const before of [true, false]) {
    const t = await town(), [x, y] = names(t, first); if (before) { await t.link(); t.cut(); } await t.say(0, DAILY, undefined, x); await t.say(1, DAILY, undefined, y); if (before) await t.meet(); else await t.link(); t.at(`${D}T19:00`);
    const e = t.e[i], at = await tick(e, D), back = (await e.run({ do: 'undo', change: at })).change!; await e.run({ do: 'move', id: e.store.between(D, D).find((h) => h.slot)!.id, day: D, at: '22:00' }); const u = await e.run({ do: 'undo', change: back }); assert.match(u.line ?? '', /except Metformin, changed since then/);
    for (const when of ['at once', 'after they met']) { for (const z of when === 'at once' ? [e] : t.e) { assert.deepEqual(doses(z, D), ['22:00 planned'], `${first}, ${i}, ${before}, ${when}`); assert.deepEqual(await rings(z, D), [`${D}T22:00/0`, `${D}T22:00/1`]); } await t.meet(); } t.stop();
  }
});
test('and where nobody did anything in between, taking the Undo back marks it again, also when the other device had moved it or left it out before the link', async () => {
  for (const first of [0, 1]) for (const i of [0, 1]) for (const [text, act] of [['Move Metformin to 10 pm today', later], ['Skip Metformin today', skip]] as [string, Act][]) {
    const t = await town(), [x, y] = names(t, first); await t.say(0, DAILY, undefined, x); await t.say(1, DAILY, undefined, y); t.at(`${D}T19:00`); await t.say(1 - i, text, act); const at = await tick(t.e[i], D); await t.link(); t.cut();
    const back = (await t.e[i].run({ do: 'undo', change: at })).change!; assert.ok((await t.e[i].run({ do: 'undo', change: back })).ok); await t.meet(); for (const e of t.e) { assert.deepEqual(doses(e, D).map((z) => z.slice(6)), ['done'], `${first}, ${i}, ${text}`); assert.deepEqual(await rings(e, D), []); } t.stop();
  }
});
test('an answer about a medicine that is taken back and put back again rings as it says, on linked devices', async () => {
  for (const i of [0, 1]) {
    const l = await everyDay(), u = await l.tap(i, 'Only today'), e = l.t.e[i], back = await e.run({ do: 'undo', change: u.change! }); assert.ok((await e.run({ do: 'undo', change: back.change! })).ok); await l.t.meet(); for (const x of l.stands()) assert.deepEqual(x, ['20:00', '22:00 planned', ''], `on ${i}`); l.t.stop();
    const W = 'Remind me to take Zorbix every day at 9 pm', t = await town(); await t.link(); await t.e[0].say(W); await t.e[0].idle(); await t.meet(); const id = t.e[0].store.between(D, D).find((h) => h.act === 'said' && h.text === W)!.id, z = t.e[i]; t.cut();
    await z.run({ do: 'choose', turn: id, key: 'no' }); const off = await z.run({ do: 'undo', change: (await z.once('turn', { id })).change! }); await z.run({ do: 'undo', change: off.change! }); await t.meet(); for (const x of t.e) assert.deepEqual(hours(x).map((y) => `${y.name} ${y.rule!.at}`), ['Take Zorbix 21:00'], `on ${i}`); t.stop();
  }
});
test('moved, taken back, ticked, taken back, and then left out: it is left out and not marked as taken', async () => {
  for (const first of [0, 1]) for (const i of [0, 1]) {
    const t = await linked(first), e = t.e[i], undo = async (change: string) => { assert.ok((await e.run({ do: 'undo', change })).ok); }; t.at(`${D}T19:00`);
    await undo((await e.run({ do: 'move', id: e.store.between(D, D).find((h) => h.slot)!.id, day: D, at: '22:00' })).change!); await undo(await tick(e, D)); await t.say(i, 'Skip Metformin today', skip); await t.meet(); for (const x of t.e) assert.deepEqual(doses(x, D).map((z) => z.slice(6)), ['skipped'], `${first}, ${i}`); t.stop();
  }
});
// Row 65 of #86, on two devices: what an Undo of "No" gave back is there by somebody's word, and no evening out takes it off again.
test('two hours of a medicine, one of them changed, "No", and that taken back: both ring on both devices, also after a later change', async () => {
  for (const i of [0, 1]) {
    const W = 'Remind me to take Zorbix every day at 9 am and take Zorbix every day at 9 pm', t = await town(); await t.link();
    await t.say(0, W, ['09:00', '21:00'].map((time) => A('task', { what: 'take Zorbix', time, repeat: 'daily' })), undefined, true); await t.meet(); const e = t.e[i], id = e.store.between(D, D).find((h) => h.act === 'said' && h.text === W)!.id, at = (x: Host) => hours(x).map((y) => y.rule!.at).sort();
    e.change(() => e.store.commit('me', hours(e).flatMap((x) => (x.rule!.at === '09:00' ? [{ ...x, rule: { ...x.rule!, at: '22:00' } }] : []))));
    await e.run({ do: 'choose', turn: id, key: 'no' }); await e.idle(); await e.run({ do: 'undo', change: (await e.once('turn', { id })).change! }); assert.deepEqual(at(e), ['21:00', '22:00'], `on ${i}`);
    await t.meet(); for (const x of t.e) assert.deepEqual(at(x), ['21:00', '22:00'], `they met, ${i}`); await t.say(1 - i, 'Buy milk', A('task', { what: 'Buy milk' })); await t.meet(); for (const x of t.e) assert.deepEqual(at(x), ['21:00', '22:00'], `and once more, ${i}`); t.stop();
  }
});
test('both say "No" while apart, after the link or an hour later, and one takes it back: the other "No" stands, and no hour rings twice', async () => {
  const W = 'Remind me to take Zorbix every day at 9 am and take Zorbix every day at 9 pm', at = (x: Host) => hours(x).map((y) => y.rule!.at).sort();
  for (const i of [0, 1]) for (const back of [1, 3]) {
    const t = await town(); await t.link(); await t.say(0, W, ['09:00', '21:00'].map((time) => A('task', { what: 'take Zorbix', time, repeat: 'daily' })), undefined, true); await t.meet(); const e = t.e[i], id = e.store.between(D, D).find((h) => h.act === 'said' && h.text === W)!.id;
    const stopped = hours(e).find((x) => x.rule!.at === '09:00')!; assert.ok((await e.run({ do: 'stop', id: stopped.id })).ok); if (back === 1) await t.meet(); t.cut();
    const no = async (x: Host) => { await x.run({ do: 'choose', turn: id, key: 'no' }); await x.idle(); return (await x.once('turn', { id })).change!; }; let last = await no(e); if (back === 1) await no(t.e[1 - i]);
    for (let n = 0; n < back; n++) last = (await e.run({ do: 'undo', change: last })).change!; await t.meet();
    // Taken back, put back and taken back once more, and nobody else said it: what stood before is there, and the hour that was stopped is not.
    for (const x of t.e) assert.deepEqual(at(x), ['21:00'], `${i}, ${back}`); t.stop();
  }
});
test('ticked on one device and "No" said on the other, apart: the day is ticked on both, and open again on both when the tick is taken back, whoever does it (#86, rows 57 and 66)', async () => {
  const W = 'Remind me to take Zorbix every day at 9 pm', today = (x: Host) => x.store.between(D, D).filter((h) => h.slot).map((h) => h.state).join();
  for (const i of [0, 1]) for (const apart of [true, false]) {
    const t = await town(); await t.link(); await t.say(0, W, A('task', { what: 'take Zorbix', time: '21:00', repeat: 'daily' }), undefined, true); await t.meet(); t.cut(); const e = t.e[i], other = t.e[1 - i], id = e.store.between(D, D).find((h) => h.act === 'said' && h.text === W)!.id;
    const took = await tick(e, D); await other.run({ do: 'choose', turn: id, key: 'no' }); await other.idle(); await t.meet(); for (const x of t.e) { assert.deepEqual(hours(x).map((y) => `${y.name} ${y.rule!.at}`), ['Take Zorbix 21:00'], `${i}`); assert.equal(today(x), 'done', `${i}: ticked once`); }
    if (apart) t.cut(); assert.ok((await t.e[apart ? i : 1 - i].run({ do: 'undo', change: took })).ok); await t.meet(); for (const x of t.e) assert.equal(today(x), 'planned', `${i}: the tick is taken back, and it rings`); t.stop();
  }
});
test('"No" and marks on two devices that are apart: they come to rest, the last word about the day holds, and what was taken does not ring again (#86, row 66)', { timeout: 60_000 }, async () => {
  const W = 'Remind me to take Zorbix every day at 9 pm', today = (x: Host) => x.store.between(D, D).filter((h) => h.slot).map((h) => h.state).join(), dose = (x: Host) => x.store.between(D, D).find((h) => h.slot && h.state === 'planned')!;
  type Do = (x: Host, id: string) => Promise<unknown>; const no: Do = async (x, id) => { await x.run({ do: 'choose', turn: id, key: 'no' }); await x.idle(); }, took: Do = (x) => tick(x, D), skip: Do = async (x) => x.change(() => x.store.commit('me', [{ ...dose(x), state: 'skipped' }])), later: Do = (x) => x.run({ do: 'move', id: dose(x).id, day: D, at: '21:45' });
  for (const [what, steps, want] of [['ticked and left out', [[0, no], [0, took], [1, skip]], 'skipped'], ['"No" on both after a tick', [[0, took], [0, no], [1, no]], 'done'], ['ticked, and moved on the other', [[1, took], [0, later], [0, no]], 'done']] as [string, [number, Do][], string][]) for (const turn of [0, 1]) {
    const t = await town(); await t.link(); await t.say(0, W, A('task', { what: 'take Zorbix', time: '21:00', repeat: 'daily' }), undefined, true); await t.meet(); t.cut(); const id = t.e[0].store.between(D, D).find((h) => h.act === 'said' && h.text === W)!.id; let min = 1;
    for (const [i, act] of steps) { t.at(`${D}T10:0${min++}`); await act(t.e[(i + turn) % 2], id); }
    await t.meet(); const n = t.e.map((x) => x.store.log.size); await t.meet(); assert.deepEqual(t.e.map((x) => x.store.log.size), n, `${what}: at rest`); for (const x of t.e) assert.equal(today(x), want, `${what}, ${turn}`); t.stop();
  }
});
test('of two medicines at one hour the tick goes over to its own', async () => {
  const W = 'Remind me to take Zorbix every day at 9 pm and take Qumbix every day at 9 pm', z = (what: string) => A('task', { what, time: '21:00', repeat: 'daily' }), t = await town(); await t.link(); await t.say(0, W, [z('take Zorbix'), z('take Qumbix')], undefined, true); await t.meet(); t.cut();
  const day = (x: Host) => x.store.between(D, D).filter((h) => h.slot).map((h) => `${x.store.find(h.thing)?.name} ${h.state}`).sort(), id = t.e[0].store.between(D, D).find((h) => h.act === 'said' && h.text === W)!.id, mine = t.e[1].store.between(D, D).find((h) => h.slot && /Zorbix/.test(t.e[1].store.find(h.thing)?.name ?? ''))!;
  assert.ok((await t.e[1].run({ do: 'tick', id: mine.id, done: true })).ok); await t.e[0].run({ do: 'choose', turn: id, key: 'no' }); await t.e[0].idle(); await t.meet(); for (const x of t.e) { const all = day(x); assert.ok(all.some((y) => /Zorbix done/.test(y)) && !all.some((y) => /Zorbix planned/.test(y)) && all.some((y) => /Qumbix planned/.test(y)), all.join()); } t.stop();
});
test('and what was done to the milk and the lunch meanwhile on the other device holds, also when both answer, or were linked after the sentence', async () => {
  const W = 'Remind me to take Zorbix every day at 9 pm and buy milk, lunch with Asha at 1 pm', acts = [A('task', { what: 'take Zorbix', time: '21:00', repeat: 'daily' }), A('task', { what: 'Buy milk' }), A('event', { what: 'lunch', day: 'today', time: '13:00' })];
  for (const later of [false, true]) for (const [a, b] of [['no', ''], ['no', 'no'], ['no', 'yes'], ['yes', 'no']]) {
    const t = await town(); if (!later) await t.link(); await t.say(0, W, acts, undefined, true); const id = t.e[0].store.between(D, D).find((h) => h.act === 'said' && h.text === W)!.id; if (later) await t.link(); else await t.meet(); t.cut();
    // The one that was linked later cannot take back what was said before the link, so its "No" is refused there, and the other answer stands on both.
    const won = later && b === 'no' ? a : b || a, e = t.e[1], milk = e.store.things('task')[0], lunch = e.store.between(D, D).find((h) => h.text === 'Lunch')!; e.change(() => e.store.commit('me', [{ ...milk, name: 'Buy oat milk' }, { ...lunch, text: 'Late lunch' }]));
    t.at(`${D}T10:20`); await t.e[0].run({ do: 'choose', turn: id, key: a }); t.at(`${D}T10:30`); if (b) await e.run({ do: 'choose', turn: id, key: b }); await t.meet(); t.at('2026-12-18T09:00'); await t.meet();
    for (const x of t.e) { assert.deepEqual(x.store.things('task').map((y) => y.name), ['Buy oat milk'], `${later}, ${a}, ${b}`); assert.deepEqual(x.store.between(D, D).filter((h) => /lunch$/i.test(h.text ?? '')).map((h) => h.text), ['Late lunch'], `${later}, ${a}, ${b}`); assert.deepEqual(hours(x).map((y) => y.name), [won === 'no' ? 'Take Zorbix' : 'Zorbix'], `${later}, ${a}, ${b}`); } t.stop();
  }
});
test('a medicine whose sentence was forgotten on one device before they met is one all the same, and rings once', async () => {
  const t = await town(); for (const i of [0, 1]) await t.say(i, DAILY); const h = [...t.e[1].store.haps()].find((x) => x.act === 'said' && x.text === DAILY)!; await t.e[1].run({ do: 'forget', id: h.id }); await t.link(); for (const e of t.e) assert.equal(hours(e).length, 1); assert.equal((await rings(t.e[0], '2026-12-18')).length, (await rings(t.e[1], '2026-12-18')).length); t.stop();
});
