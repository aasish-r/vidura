// What somebody found who had not built it, trying to break the one way for medicines (docs/decisions/255). Each test is one of those findings, as a person would say it.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addDays, type Clock, type Day } from '@vidura/core';
import { type Act, life, type Life } from './acted.ts';

const M = { medicine: 'yes' } as const, of = { ...M, of: 'Telma' }, set = (times: string[], more: Act = {}): Act => ({ do: 'task', ...M, name: 'Telma', times: times as Clock[], every: 'day', ...more }), move = (more: Act): Act => ({ do: 'move', ...of, ...more }), took = (more: Act = {}): Act => ({ do: 'done', ...of, ...more }), missed = (more: Act = {}): Act => ({ do: 'drop', ...of, kind: 'missed', ...more });
/** They meet: each takes in what the other has, and looks after it as after any sentence. */
const meet = async (two: Life[]) => { for (let i = 0; i < 3; i++) { const s = two.map((l) => l.e.store.snapshot()); for (const [k, l] of two.entries()) l.e.change(() => { l.e.store.join(s[1 - k]); }); for (const l of two) { await l.e.run({ do: 'choose', turn: 'nothing', key: 'leave' } as never); await l.e.idle(); } } };
const say = async (l: Life, ...acts: Act[]) => l.say(JSON.stringify(acts), acts), at = (...x: string[]) => x as Clock[];

test('"I did not take the one of this morning", after it was marked: that one is left out, and tonight rings', async () => {
  for (const how of [{ times: at('08:00') }, { times: at('08:00'), day: '2026-12-10' }, { time: '08:00' }, {}] as Act[]) {
    const l = await life('2026-12-10T07:00'); await say(l, set(['08:00', '20:00'])); l.to('08:05'); await say(l, took()); l.to('19:00'); await say(l, missed(how)); assert.deepEqual(l.all('2026-12-10'), ['10 08:00 Telma skipped', '10 20:00 Telma planned'], JSON.stringify(how));
  }
});
test('a dose of an earlier day is the one that was named, whatever its mark: no other one of that day is marked or left out for it', async () => {
  const begin = async () => { const l = await life('2026-12-10T07:00'); await say(l, set(['08:00', '20:00'])); l.to('08:05'); await say(l, took()); l.to('2026-12-11T09:00'); return l; }, Y = { day: '2026-12-10' as Day };
  for (const how of [{ time: '08:00' }, { times: at('08:00') }] as Act[]) {
    let l = await begin(); const t = await say(l, took({ ...Y, ...how })); assert.ok(!t.change, t.line); assert.deepEqual(l.all('2026-12-10'), ['10 08:05 Telma done', '10 20:00 Telma planned']);
    l = await begin(); await say(l, missed({ ...Y, ...how })); assert.deepEqual(l.all('2026-12-10'), ['10 08:00 Telma skipped', '10 20:00 Telma planned']);
    l = await begin(); await say(l, missed({ ...Y, times: at('20:00') })); assert.deepEqual(l.all('2026-12-10'), ['10 08:05 Telma done', '10 20:00 Telma skipped']);
  }
  // Both have their mark. "I took it yesterday" stands so, and "I did not take it yesterday" does not choose one of the two.
  const l = await life('2026-12-10T07:00'); await say(l, set(['08:00', '20:00'])); l.to('08:05'); await say(l, took()); l.to('20:05'); await say(l, took()); l.to('2026-12-11T07:00');
  for (const act of [took(Y), missed(Y)]) { const t = await say(l, act); assert.ok(!t.change, t.line); } assert.deepEqual(l.all('2026-12-10'), ['10 08:05 Telma done', '10 20:05 Telma done']);
});
test('from the 13th at another hour, and then an end, other days or an Undo of the older change: each day has one dose, and a stop takes what was to follow along', async () => {
  const begin = async () => { const l = await life('2026-12-10T07:00'); await say(l, set(['20:00'])); return { l, a: await say(l, move({ times: at('21:00'), from: '2026-12-13' })) }; }, hours = (l: Life, n = 12) => Array.from({ length: n }, (_, i) => l.open(addDays('2026-12-10' as Day, i)).map((x) => x.slice(3, 8)).join('+') || '-').join(' ');
  let { l } = await begin(); await say(l, move({ until: '2026-12-18' })); assert.equal(hours(l), '20:00 20:00 20:00 21:00 21:00 21:00 21:00 21:00 21:00 - - -');
  ({ l } = await begin()); await say(l, move({ every: 'week', on: [1, 2, 3, 4, 5] })); assert.equal(hours(l), '20:00 20:00 - - 21:00 21:00 21:00 21:00 21:00 - - 21:00');
  const x = await begin(); await say(x.l, move({ times: at('22:00'), from: '2026-12-15' })); await x.l.undo(x.a); assert.equal(hours(x.l, 7), '20:00 20:00 20:00 21:00 21:00 22:00 22:00');
  ({ l } = await begin()); await say(l, { do: 'drop', ...of }); assert.equal(hours(l, 7), '- - - - - - -');
  // Also where the later one has another amount, and where the stop was said on the other device, after the change and not knowing of it.
  const b = await life('2026-12-10T07:00'); await say(b, set(['20:00'], { dose: '40 mg' })); await say(b, { do: 'move', ...M, id: 'M1', dose: '80 mg', from: '2026-12-15' }); await say(b, { do: 'drop', ...M, of: 'Telma, 40 mg' }); assert.equal(hours(b, 7), '- - - - - - -');
  const [y, z] = [await life('2026-12-10T07:00'), await life('2026-12-10T07:00')]; await say(y, set(['20:00'])); await meet([y, z]); await say(y, move({ times: at('21:00'), from: '2026-12-13' })); z.to('07:30'); await say(z, { do: 'drop', ...of }); await meet([y, z]); for (const x of [y, z]) assert.equal(hours(x, 7), '- - - - - - -');
});
test('taken tonight, then changed, stopped and set anew, also with another amount: no second one tonight', async () => {
  const a = await life('2026-12-11T07:00'); await say(a, set(['20:00'])); a.to('20:05'); await say(a, took()); a.to('20:12'); await say(a, move({ times: at('22:00') })); a.to('20:15'); await say(a, { do: 'drop', ...of }); await say(a, set(['22:00'])); assert.deepEqual(a.open('2026-12-11', '2026-12-12'), ['12 22:00 Telma']);
  const b = await life('2026-12-11T07:00'); await say(b, set(['20:00'], { dose: '40 mg' })); b.to('20:05'); await say(b, { do: 'done', ...M, of: 'Telma, 40 mg' }); b.to('20:15'); await say(b, { do: 'drop', ...M, of: 'Telma, 40 mg' }, set(['21:00'], { dose: '80 mg' })); assert.deepEqual(b.open('2026-12-11', '2026-12-12'), ['12 21:00 Telma, 80 mg']);
});
test('the one of one at night was taken, and from now on it is at eleven in the evening: tonight rings as well', async () => {
  const l = await life('2026-12-10T07:00'); await say(l, set(['01:00'])); l.to('2026-12-12T01:05'); await say(l, took()); l.to('12:10'); await say(l, move({ times: at('23:00') })); assert.deepEqual(l.open('2026-12-12', '2026-12-13'), ['12 23:00 Telma', '13 23:00 Telma']);
});
test('a dose is told with the amount and the hour of its own day, also when the amount changed that same evening, and the page of medicines names what was before', async () => {
  const l = await life('2026-12-10T07:00'), ask = async (day: string) => (await say(l, { do: 'ask_records', kind: 'dose', ...M, id: 'M1', day: day as Day, until: day as Day })).line, now = (more: Act) => say(l, { do: 'move', ...M, id: 'M1', ...more });
  await say(l, set(['20:00'], { dose: '40 mg' })); l.to('20:05'); await say(l, { do: 'done', ...M, id: 'M1' }); l.to('21:00'); await now({ dose: '80 mg' }); assert.equal(await ask('2026-12-10'), 'Telma, 40 mg, today, 20:00: marked at 20:05.');
  l.to('2026-12-11T20:07'); await say(l, { do: 'done', ...M, id: 'M1' }); l.to('2026-12-14T09:00'); await now({ dose: '60 mg', times: at('09:30') });
  assert.equal(await ask('2026-12-10'), 'Telma, 40 mg, Thu 10, 20:00: marked at 20:05.'); assert.equal(await ask('2026-12-11'), 'Telma, 80 mg, Fri 11, 20:00: marked at 20:07.');
  const day = await l.e.once('day', { day: '2026-12-10' as Day }); assert.match(JSON.stringify(day), /"name":"Telma, 40 mg"/);
  assert.deepEqual((await l.e.once('medicines', {})).now.map((m) => `${m.name}${m.amount ? `, ${m.amount}` : ''}: ${[m.often, m.since, ...m.before ?? []].join('; ')}`), ['Telma, 60 mg: Every day at 09:30; since 14 Dec 2026; 80 mg, every day at 20:00, 11 Dec to 13 Dec 2026; 40 mg, once at 20:00, 10 Dec 2026']);
});
test('the answer names every later stage, and "this once" only what rings once', async () => {
  const l = await life('2026-12-10T07:00'); await say(l, set(['20:00'])); await say(l, move({ times: at('21:00'), from: '2026-12-13' }));
  assert.equal((await say(l, move({ times: at('22:00'), from: '2026-12-16' }))).line, 'Telma, every day at 20:00 until Saturday. From Sunday on at 21:00. From Wednesday on at 22:00.');
  assert.equal((await say(l, move({ until: '2026-12-20' }))).line, 'Telma, every day at 20:00 until Saturday. From Sunday on at 21:00. From Wednesday on at 22:00 until Sun 20.');
  const w = await life('2026-12-07T07:00'); await say(w, set(['09:00'], { every: 'week', on: [2] })); await say(w, move({ times: at('09:00'), day: '2026-12-09', until: '2026-12-09' })); w.to('2026-12-09T08:10');
  assert.equal((await say(w, move({ times: at('09:00', '21:00') }))).line, 'Telma, Tue, weekly at 09:00 until Monday. From Tuesday on at 09:00 and 21:00.');
});
test('one for when it is needed can be stopped, a ringing one can become such a one, and get hours again; each with its Undo', async () => {
  const l = await life('2026-12-07T07:00'); await say(l, { do: 'task', ...M, name: 'Dolo', needed: true }); const off = await say(l, { do: 'drop', ...M, id: 'M1' }); assert.deepEqual([off.line, l.meds()], ['Dolo is off. It does not ring any more.', []]); await l.undo(off); assert.deepEqual(l.meds(), ['Dolo when needed']);
  const t = await life('2026-12-07T07:00'); await say(t, set(['08:00', '20:00'])); t.to('2026-12-08T09:00'); const x = await say(t, move({ needed: true })); assert.deepEqual([x.line, t.meds(), t.open('2026-12-08', '2026-12-12')], ['Telma, only when it is needed. It does not ring.', ['Telma when needed'], []]); await t.undo(x); assert.deepEqual(t.meds(), ['Telma 08:00+20:00']);
  await say(t, move({ needed: true })); await say(t, { do: 'move', ...M, id: 'M1', times: at('09:00') }); assert.deepEqual(t.meds(), ['Telma 09:00']);
});
test('its hour was asked for, and the answer is the hour alone: days, amount and person stay as they were told, and once a week never becomes every day', async () => {
  for (const every of [undefined, 'day'] as const) {
    const l = await life('2026-12-07T07:00'), { times: _, ...told } = set([], { name: 'Dolo', dose: '650 mg', every: 'week', on: [2], whose: 'Amma' }); assert.equal((await say(l, told)).question?.text, "At what time shall Amma's Dolo, 650 mg ring?");
    await say(l, { do: 'task', ...M, name: 'Dolo', times: at('08:00'), ...(every ? { every } : {}) }); assert.deepEqual(l.meds(), ["Amma's Dolo, 650 mg 08:00 on 2"]);
  }
  const m = await life('2026-12-07T07:00'), { times: __, ...first } = set([], { name: 'Dolo', every: 'month', on: [5] }); await say(m, first); await say(m, { do: 'task', ...M, name: 'Dolo', times: at('08:00'), every: 'day' }); assert.deepEqual(m.open('2026-12-07', '2027-02-10'), ['05 08:00 Dolo', '05 08:00 Dolo']);
  // Another day that they say themselves, and another medicine, are what they are.
  const l = await life('2026-12-07T07:00'), { times: _, ...told } = set([], { name: 'Dolo', every: 'week', on: [2] }); await say(l, told); await say(l, set(['08:00'])); await say(l, { do: 'task', ...M, name: 'Dolo', times: at('08:00'), every: 'week', on: [5] }); assert.deepEqual(l.meds(), ['Dolo 08:00 on 5', 'Telma 08:00']);
});
test('dice: changes of today and of later days, taken back in any order: every day has one dose, and taken back from the last to the first it is as it was', async () => {
  let n = 0; for (let seed = 1; seed <= Number(process.env.RUNS ?? 40); seed++) {
    let x = seed * 7919; const plain = seed % 2 === 1; const d = (k: number) => { x = (x * 1_103_515_245 + 12_345) % 2_147_483_648; return Math.floor(x / 65_536) % k; }, l = await life('2026-12-10T07:00'), made: { change?: string }[] = [], trail: string[] = []; await say(l, set(['20:00'])); l.to('2026-12-11T10:00'); const days = Array.from({ length: 16 }, (_, i) => addDays('2026-12-11' as Day, i)), is = () => days.map((day) => l.open(day).length).join('');
    for (let i = 0; i < 7; i++) {
      if (!plain && made.length && !d(3)) { const [t] = made.splice(d(made.length), 1); trail.push(`undo ${t.change}`); await l.undo(t); } else { const act = { do: 'move', ...M, id: 'M1', ...(d(3) ? { times: at(['18:00', '19:00', '21:00', '22:00'][d(4)]) } : { dose: ['20 mg', '40 mg', '80 mg'][d(3)] }), ...(d(3) ? { from: days[1 + d(10)] } : {}) } as Act, t = await say(l, act); trail.push(JSON.stringify(act)); if (t.change) made.push(t); }
      assert.equal(is(), '1'.repeat(16), `${seed}: ${trail.join(' / ')}`); n++; l.t.now += 60_000;
    }
    while (made.length) { await l.undo(made.splice(plain ? -1 : d(made.length), 1)[0]); assert.equal(is(), '1'.repeat(16), `${seed}: ${trail.join(' / ')} / and back`); }
    if (plain) assert.deepEqual(l.meds(), ['Telma 20:00'], `${seed}: ${trail.join(' / ')}`);
  } assert.ok(n >= 200);
});
test('dice: changes on two devices that are apart, also a stop and an Undo there, and then they meet: both hold the same, no day has two, and none is silent unless it was stopped', async () => {
  let n = 0; for (let seed = 1; seed <= Number(process.env.RUNS ?? 25); seed++) {
    let x = seed * 104_729; const d = (k: number) => { x = (x * 1_103_515_245 + 12_345) % 2_147_483_648; return Math.floor(x / 65_536) % k; }, two = [await life('2026-12-10T07:00'), await life('2026-12-10T07:00')], trail: string[] = [], days = Array.from({ length: 16 }, (_, i) => addDays('2026-12-12' as Day, i)), made: { change?: string }[][] = [[], []];
    await say(two[0], set(['20:00'])); await meet(two); for (const l of two) l.to('2026-12-11T10:00'); let off = false;
    for (let round = 0; round < 3 && !off; round++) {
      for (const k of [0, 1]) for (let i = d(3); i > 0; i--) {
        for (const l of two) l.t.now += 60_000; const l = two[k], pick = d(8); if (!pick && made[k].length) { const t = made[k].splice(d(made[k].length), 1)[0]; trail.push(`${k} undo ${t.change}`); await l.undo(t); continue; }
        if (!l.e.store.between(days[0], days[9]).some((h) => h.state === 'planned')) continue; const stop = pick === 1 && round === 2, act = (stop ? { do: 'drop', ...M, id: 'M1' } : { do: 'move', ...M, id: 'M1', ...(d(3) ? { times: at(['18:00', '19:00', '21:00', '22:00'][d(4)]) } : { dose: ['20 mg', '40 mg', '80 mg'][d(3)] }), ...(d(3) ? { from: days[1 + d(10)] } : {}) }) as Act, t = await say(l, act); off ||= stop; trail.push(`${k} ${JSON.stringify(act)}`); if (t.change) made[k].push(t);
      }
      await meet(two); const [a, b] = two.map((l) => days.map((day) => l.open(day).join('+'))), why = `${seed}: ${trail.join(' / ')}`; assert.deepEqual(a, b, why); for (const day of a) assert.ok(!day.includes('+') && (off || day), `${why}\n${a.join(', ')}`); n++;
    }
    for (const l of two) l.e.stop();
  } assert.ok(n >= 50);
});
