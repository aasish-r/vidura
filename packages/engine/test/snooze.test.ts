// Put off (docs/decisions/254): from an empty app to the second ring. It rings at the new minute and not at the old one, once; what repeats keeps its rule, an appointment its hour, and a tablet everything but its ring.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isThing, type Happening, type Rec } from '@vidura/core';
import type { Entry } from '../src/phone.ts';
import { againAt } from '../src/snooze.ts';
import { type Act, life, type Life, ms } from './acted.ts';
import { medicine } from './medicines.ts';
import { SnoozingPhone } from './snoozing-phone.ts';

const D = '2026-12-22', CALL: Act = { do: 'task', what: 'Call the bank', day: D, time: '14:30' }, WATER: Act = { do: 'task', what: 'Water the plants', time: '19:00', every: 'day' };
const at = (clock: string, day = D) => ms(`${day}T${clock}`), SEC = 20_000;
async function rung(l: Life, when: string, p = new SnoozingPhone()): Promise<SnoozingPhone> { await p.open(l.e); l.to(when); return p.to(ms(when.length === 5 ? `${D}T${when}` : when) + SEC); }
const planned = (l: Life) => l.haps().filter((h) => h.act === 'do' && !h.gone).map((h) => `${h.when.start ?? h.when.day} ${h.state}`);
const plans = (l: Life, of: string) => l.rung((x) => x.title.startsWith(of));

test('from an empty app: a reminder rings, is snoozed with the app closed, and rings again an hour later and not before, once', async () => {
  const l = await life(`${D}T10:00`); await l.say('remind me', [CALL]); const p = await rung(l, '14:30'); assert.deepEqual(p.heard, ['12-22 14:30 Call the bank']); assert.deepEqual(p.labels(), ['Done', 'In 1 hour', 'Tomorrow']);
  assert.deepEqual(p.up!.buttons.map((b) => !!b.whileLocked), [false, true, true], 'a locked phone puts off and does not tick');
  assert.ok(p.press('hour', at('14:31') + SEC)); p.to(at('15:30')); assert.equal(p.heard.length, 1); p.to(at('15:31')); p.to(at('16:10')); assert.deepEqual(p.heard, ['12-22 14:30 Call the bank', '12-22 15:31 Call the bank']); assert.equal(p.up!.locked, 'A reminder');
  // Only now the app is opened. The records say the same hour, and nothing rings a third time.
  l.to('16:11'); await p.open(l.e); p.to(at('16:12')); assert.equal(p.heard.length, 2); assert.deepEqual(planned(l), [`${D}T15:31 planned`]); assert.equal((await l.e.once('task', { id: l.e.store.things('task')[0].id })).done, false);
});
test('the app was opened between the press and the ring: it rings once all the same, and "Tomorrow" is the same hour a day later', async () => {
  for (const [key, when] of [['hour', `${D}T15:31`], ['tomorrow', '2026-12-23T14:30']] as const) {
    const l = await life(`${D}T10:00`); await l.say('remind me', [CALL]); const p = await rung(l, '14:30'); p.press(key, at('14:31')); l.to('14:40'); await p.open(l.e); assert.deepEqual(await plans(l, 'Call'), [`${when.slice(5).replace('T', ' ')} Call the bank`]);
    p.to(ms(when) - 1); assert.equal(p.heard.length, 1, key); p.to(ms(when)); await p.open(l.e); p.to(ms(when) + 60_000); assert.equal(p.heard.length, 2, key); p.press('done', ms(when) + 90_000); await p.open(l.e); assert.equal(l.e.store.things('task')[0].state, 'done');
  }
});
test('two devices: the old hour rings on neither again, each rings once at the new one, and done on one is silent on the other', async () => {
  const a = await life(`${D}T10:00`), b = await life(`${D}T10:00`); await a.say('remind me', [CALL]); const meet = () => { const x = a.e.store.snapshot(), y = b.e.store.snapshot(); a.e.store.join(y); b.e.store.join(x); a.e.tick(); b.e.tick(); }; meet();
  const p = await rung(a, '14:30'), q = await rung(b, '14:30', new SnoozingPhone('q')); p.press('hour', at('14:31')); await p.open(a.e); meet(); await q.open(b.e); q.to(at('14:50')); assert.equal(q.heard.length, 1);
  assert.ok(!(await b.agenda()).rang.open.length, 'the notice of the old hour does not stand on the other'); p.to(at('15:31')); q.to(at('15:31')); assert.deepEqual([p.heard.length, q.heard.length], [2, 2]); p.press('done', at('15:32')); await p.open(a.e); meet(); await q.open(b.e); assert.equal(q.entries.filter((e) => e.title === 'Call the bank').length, 0); assert.ok((await b.agenda()).over.length);
});
test('snoozed twice with the app closed: both presses are filed, and it stands at the last', async () => {
  const l = await life(`${D}T10:00`); await l.say('remind me', [CALL]); const p = await rung(l, '14:30'); p.press('hour', at('14:31')); p.to(at('15:31')); p.press('hour', at('15:40')); p.to(at('16:40')); assert.equal(p.heard.length, 3);
  // The inbox keeps the newest answer about one thing and drops the one before it.
  p.inbox = p.inbox.slice(-1); l.to('16:41'); await p.open(l.e); p.to(at('16:45')); assert.equal(p.heard.length, 3); assert.deepEqual(planned(l), [`${D}T16:40 planned`]);
});
test('across midnight: in one hour is after midnight, and tomorrow, said at half past twelve, is the day that has begun', async () => {
  const l = await life(`${D}T10:00`); await l.say('remind me', [{ ...CALL, time: '23:20' }]); const p = await rung(l, '23:20'); p.press('hour', at('23:25')); l.to('23:30'); await p.open(l.e); assert.deepEqual(await plans(l, 'Call'), ['12-23 00:25 Call the bank']); p.to(at('00:25', '2026-12-23')); assert.equal(p.heard.length, 2);
  p.press('tomorrow', at('00:30', '2026-12-23')); l.to('2026-12-23T00:31'); await p.open(l.e); assert.deepEqual(planned(l), ['2026-12-24T00:25 planned'], 'its clock has gone by today');
  const IST = 'Asia/Kolkata'; assert.equal(againAt({ tomorrow: '22:00' }, at('00:30', '2026-12-23'), IST), at('22:00', '2026-12-23')); assert.equal(againAt({ tomorrow: '22:00' }, at('23:30'), IST), at('22:00', '2026-12-23')); assert.equal(againAt({ in: 60 }, at('14:31') + SEC, IST), at('15:31'));
  const B = 'Europe/Berlin', spring = Date.parse('2027-03-27T14:30:00+01:00'); assert.equal(againAt({ tomorrow: '14:30' }, spring, B)! - spring, 23 * 3_600_000, 'the night in which the clocks go forward');
});
test('another zone between the press and the ring: it is still one hour, and rings once, whichever zone the list was written in', async () => {
  const l = await life(`${D}T10:00`); await l.say('remind me', [CALL]); const p = await rung(l, '14:30'); p.press('hour', at('14:31')); const sql = l.e.store.snapshot(); const away = await life(`${D}T14:40`, { zone: 'Asia/Dubai' }); away.e.store.join(sql); away.e.tick(); p.zone = 'Asia/Dubai';
  p.to(at('15:30')); assert.equal(p.heard.length, 1); await p.open(away.e); assert.deepEqual(p.entries.filter((e) => e.title === 'Call the bank').map((e) => e.at), [at('15:31')], 'the hour in the records is that very moment'); p.to(at('15:31')); await p.open(away.e); p.to(at('15:33')); assert.equal(p.heard.length, 2);
});
test('something that repeats: only this turn is put off, the rule and every other turn stand, and it never goes past the next one', async () => {
  const l = await life(`${D}T10:00`); await l.say('remind me', [WATER]); const rule = () => JSON.stringify(l.e.store.things('rhythm').map((t) => t.rule)), was = rule(), p = await rung(l, '19:00'); assert.deepEqual(p.labels(), ['Done', 'In 1 hour'], 'tomorrow has its own');
  p.press('hour', at('19:05')); l.to('19:06'); await p.open(l.e); assert.equal(rule(), was); assert.deepEqual((await plans(l, 'Water')).slice(0, 3), ['12-22 20:05 Water the plants', '12-23 19:00 Water the plants', '12-24 19:00 Water the plants']);
  p.to(at('20:05')); assert.equal(p.heard.length, 2); assert.equal(p.press('hour', at('18:30', '2026-12-23')), false, 'left on the screen until the next day: the next turn is near, and the notice stays'); p.to(at('19:00', '2026-12-23')); assert.equal(p.heard.length, 3);
  // Late in the evening it goes over midnight, and the turn of the next day is not touched.
  const n = await life(`${D}T10:00`); await n.say('remind me', [{ ...WATER, time: '23:30' }]); const q = await rung(n, '23:30'); q.press('hour', at('23:31')); n.to('23:32'); await q.open(n.e); assert.deepEqual((await plans(n, 'Water')).slice(0, 3), ['12-23 00:31 Water the plants', '12-23 23:30 Water the plants', '12-24 23:30 Water the plants']);
  const w = await life(`${D}T10:00`); await w.say('weekly', [{ ...WATER, every: 'week', on: [2] }]); assert.deepEqual((await rung(w, '19:00')).labels(), ['Done', 'In 1 hour', 'Tomorrow']);
});
const MEET = (ahead: number, start: string, more: object = {}): Rec => ({ id: 'dentist', act: 'do', by: 'me', via: 'said', state: 'planned', text: 'Dentist', effects: [], when: { day: start.slice(0, 10), start, minutes: 30 }, ahead, ...more }) as unknown as Rec;
test('an appointment: only its reminder goes, never its hour, and not past its beginning. When it is moved, the reminder is as it was asked for', async () => {
  const l = await life(`${D}T10:00`); l.e.change(() => l.e.store.commit('me', [MEET(120, `${D}T16:00`)])); const p = await rung(l, '14:00'); assert.deepEqual(p.labels(), ['In 1 hour', 'When it starts']); p.press('hour', at('14:01')); l.to('14:02'); await p.open(l.e);
  const h = () => l.e.store.get('dentist') as Happening; assert.equal(h().when.start, `${D}T16:00`); assert.equal(h().ahead, 120); assert.deepEqual(await l.rung(), ['12-22 15:01 Dentist']); p.to(at('15:01')); assert.equal(p.heard.length, 2); assert.deepEqual(p.labels(), ['When it starts'], 'an hour later it has begun');
  p.press('start', at('15:21')); p.to(at('15:59')); assert.equal(p.heard.length, 2); p.to(at('16:00')); assert.equal(p.heard.length, 3); await p.open(l.e); assert.equal(h().when.start, `${D}T16:00`);
  await l.e.run({ do: 'move', id: 'dentist', day: '2026-12-24', at: '16:00' }); assert.deepEqual(await l.rung(), ['12-24 14:00 Dentist'], 'two hours before, as it was asked for');
  const s = await life(`${D}T10:00`); s.e.change(() => s.e.store.commit('me', [MEET(30, `${D}T16:00`)])); assert.deepEqual((await rung(s, '15:30')).labels(), ['When it starts']);
  const d = await life(`${D}T09:00`); d.e.change(() => d.e.store.commit('me', [MEET(2880, '2026-12-24T16:00')])); const q = await rung(d, '16:00'); assert.deepEqual(q.labels(), ['In 1 hour', 'Tomorrow']); q.press('tomorrow', at('16:01')); await q.open(d.e); assert.deepEqual(await d.rung(), ['12-23 16:00 Dentist']);
});
test('what ends today gets an hour and keeps its last day', async () => {
  const l = await life(`${D}T08:00`); await l.say('the form', [{ do: 'task', what: 'Send the form', until: D }]); const p = await rung(l, '10:00'); assert.deepEqual(p.heard, ['12-22 10:00 Send the form']); p.press('hour', at('10:02')); l.to('10:03'); await p.open(l.e); assert.deepEqual(await l.rung(), ['12-22 11:02 Send the form']); assert.equal(l.e.store.things('task')[0].due?.day, D);
});
test('what ends today and was done on another device since is not put off', async () => {
  const l = await life(`${D}T08:00`); await l.say('the form', [{ do: 'task', what: 'Send the form', until: D }]); const p = await rung(l, '10:00'); await l.e.run({ do: 'tick', id: l.e.store.things('task')[0].id, done: true }); const was = l.e.store.face(); p.press('hour', at('10:02')); await p.open(l.e); assert.equal(l.e.store.face(), was);
});
test('what was done, dropped or moved on another device since is left alone when an old press is filed', async () => {
  for (const [name, then] of Object.entries({ done: async (l: Life, id: string) => l.e.run({ do: 'tick', id, done: true }), deleted: async (l: Life, id: string) => l.e.run({ do: 'delete', id }), moved: async (l: Life, id: string) => l.e.run({ do: 'move', id, day: '2026-12-28', at: '09:00' }) })) {
    const l = await life(`${D}T10:00`); await l.say('remind me', [CALL]); const p = await rung(l, '14:30'); await then(l, l.e.store.things('task')[0].id); const was = l.e.store.face(); p.press('hour', at('14:31')); await p.open(l.e); assert.equal(l.e.store.face(), was, name); assert.deepEqual(await plans(l, 'Call'), name === 'moved' ? ['12-28 09:00 Call the bank'] : []);
  }
});

// ---- a tablet ----

const pills = async (...times: string[]) => { const l = await life(`${D}T06:00`); l.e.change(() => l.e.store.commit(l.e.ctx().w.me, times.flatMap((t, i) => medicine('Metformin', t, {}, 'm').slice(i ? 1 : 0).map((r) => ({ ...r, ...(isThing(r) && r.role === 'rhythm' ? { id: `m${i}day` } : {}) }) as Rec)))); return l; };
test('a tablet: only the ring goes. The second ring has another in its place, nothing is written, and "Taken" marks that very dose', async () => {
  const l = await pills('08:00', '20:00'), p = await rung(l, '08:00'), was = l.e.store.face(); assert.deepEqual(p.labels(), ['Taken', 'In 1 hour']); assert.equal(p.up!.locked, 'Medicine, 08:00'); p.press('hour', at('08:02')); assert.equal(p.inbox.length, 0); p.to(at('08:31')); assert.equal(p.heard.length, 1);
  // The app is opened meanwhile and writes the list anew, with the second ring in it.
  l.to('08:35'); await p.open(l.e); assert.equal(l.e.store.face(), was, 'its hour stands'); assert.ok(p.entries.some((e) => e.about === p.up!.about), 'the second ring is on the new list'); p.to(at('09:01')); assert.equal(p.heard.length, 1); p.to(at('09:02')); assert.deepEqual(p.heard, ['12-22 08:00 Medicine, 08:00', '12-22 09:02 Medicine, 08:00'], 'it says the hour that it belongs to');
  p.press('taken', at('09:10')); l.to('09:11'); await p.open(l.e); assert.deepEqual(l.open(D), ['22 20:00 Metformin']); p.to(at('10:30')); assert.equal(p.heard.length, 2); l.to('20:00'); p.to(at('20:00')); assert.equal(p.heard.length, 3, 'the next one rings as always');
});
test('a tablet never goes past the next dose: where an hour does not fit there is "Later", and the second ring comes', async () => {
  const l = await pills('08:00', '09:20'), p = await rung(l, '08:00'); assert.deepEqual(p.labels(), ['Taken', 'Later']); p.press('later', at('08:01')); p.to(at('08:30')); assert.equal(p.heard.length, 2); p.to(at('09:20')); assert.equal(p.heard.length, 3);
  const n = await pills('08:00', '10:00'), q = await rung(n, '08:00'); assert.deepEqual(q.labels(), ['Taken', 'In 1 hour']); assert.equal(q.press('hour', at('08:40')), false, 'pressed late, it would come ten to ten'); q.to(at('08:41')); assert.equal(q.heard.length, 2, 'so nothing was silenced'); assert.deepEqual(q.labels(), ['Taken', 'Later']);
  // The next one is put nearer after the press: the ring that was put off comes half an hour before it at the latest.
  const m = await pills('08:00', '20:00'), r = await rung(m, '08:00'); r.press('hour', at('08:05')); m.to('08:06'); await m.e.run({ do: 'move', id: `m1day@${D}`, day: D, at: '09:15' }); await r.open(m.e); r.to(at('08:45')); assert.equal(r.heard.length, 2);
});
test('a tablet that lies further ahead than the list of the phone has "Later": nobody has looked when it is due again', async () => {
  const l = await life(`${D}T06:00`); l.e.change(() => l.e.store.commit(l.e.ctx().w.me, ['08:00', '10:00'].flatMap((t, i) => medicine('Metformin', t, { rule: { freq: 'day', from: '2027-02-10', at: t } }, 'm').slice(i ? 1 : 0).map((r) => ({ ...r, ...(isThing(r) && r.role === 'rhythm' ? { id: `m${i}day` } : {}) }) as Rec)))); const all = (await l.agenda()).entries.filter((e) => e.about?.startsWith('dose@')); assert.ok(all.length > 0); assert.deepEqual([...new Set(all.map((e) => e.buttons[1].label))], ['Later']);
});
test('a tablet that is taken, moved or stopped in the app rings no more, also where its ring was put off', async () => {
  for (const act of [{ do: 'tick', id: `m0day@${D}`, done: true }, { do: 'move', id: `m0day@${D}`, day: D, at: '12:00' }, { do: 'stop', id: 'm0day' }] as const) { const l = await pills('08:00', '20:00'), p = await rung(l, '08:00'); p.press('hour', at('08:02')); l.to('08:10'); assert.ok((await l.e.run(act)).ok); await p.open(l.e); p.to(at('10:02')); assert.equal(p.heard.length, 1, act.do); }
});
test('dice: whatever is pressed and whenever the app is opened, a tablet that is not marked has a ring still to come or has rung within the hour', async () => {
  let seed = 11; const d = (n: number) => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor(seed / 65536) % n; };
  for (let run = 0; run < 60; run++) {
    const l = await pills('08:00', '13:00', '20:00'), p = await rung(l, '08:00'); let now = at('08:00') + SEC, taken = false; for (let i = 0; i < 12 && !taken; i++) {
      const what = d(4); if (what === 0) { now += d(50) * 60_000; l.t.now = now; } else if (what === 1) await p.open(l.e); else if (what === 2 && p.up!.about!.includes('08:00')) p.press(p.up!.buttons[1].key, now); else if (what === 3 && d(6) === 0) { const about = p.up!.about!; p.press('taken', now); await p.open(l.e); assert.ok(!l.open(D).includes(`22 ${about.slice(16, 21)} Metformin`)); taken = true; }
      p.to(now);
    }
    if (taken) continue; const before = p.heard.length; for (; now < at('20:01'); now += 60_000) p.to(now); const all = p.heard.map((x) => x.slice(6)); assert.ok(all.length > before); assert.ok(all.filter((x) => x.includes('Medicine, 08:00')).length >= 2, `run ${run}: ${all.join('; ')}`); assert.ok(all.filter((x) => x.endsWith('Medicine, 08:00')).every((x) => x.slice(0, 5) <= '12:30'), all.join('; ')); assert.ok(all.some((x) => x.startsWith('13:00')) && all.some((x) => x.startsWith('20:00')));
  }
});

// ---- in the app ----

const ways = async (l: Life, id: string, turn?: string) => (await l.e.once('task', { id, ...(turn ? { turn } : {}) })).snooze?.map((w) => w.label);
test('in the app: a task is snoozed where it stands, with Undo, and the line says until when', async () => {
  const l = await life(`${D}T10:00`); await l.say('remind me', [CALL]); const { id } = l.e.store.things('task')[0]; assert.deepEqual(await ways(l, id), ['This evening', 'Tomorrow', 'Another day'], 'not earlier than it stands'); const row = async () => (await l.e.once('tasks', {})).groups.flatMap((g) => g.rows).find((r) => r.id === id); assert.equal((await row())?.snooze, undefined, 'on the list only what has come'); l.to('14:40'); assert.ok((await row())?.snooze);
  const day = async () => { const v = await l.e.once('day', { day: D }); return [...v.above, ...v.today, ...v.below].find((r) => r.name === 'Call the bank'); }; assert.ok((await day())?.snooze); assert.deepEqual(await ways(l, id), ['In 1 hour', 'This evening', 'Tomorrow', 'Another day']);
  for (const [to, rings, line] of [['hour', '12-22 15:40', 'Call the bank: snoozed until 15:40.'], ['evening', '12-22 18:00', 'Call the bank: snoozed until 18:00.'], ['tomorrow', '12-23 14:30', 'Call the bank: snoozed until tomorrow, 14:30.']] as const) { l.to('14:40'); const was = planned(l), d = await l.e.run({ do: 'snooze', id, to }); assert.deepEqual([d.ok, d.line], [true, line]); assert.deepEqual(await plans(l, 'Call'), [`${rings} Call the bank`]); await l.undo(d); assert.deepEqual(planned(l), was, 'Undo'); }
  await l.e.run({ do: 'snooze', id, to: 'hour' }); assert.ok(!/snooz|put off|times/i.test(JSON.stringify(await l.e.once('task', { id })).replace(/"snooze":\[.*?\]/, '').replace('In 1 hour', '')), 'nothing counts or judges it');
});
test('in the app: one turn of what repeats, the reminder of an appointment, and never a tablet, a payment made or something of the calendar', async () => {
  const l = await life(`${D}T10:00`); await l.say('remind me', [WATER]); l.to('19:10'); const [t] = l.e.store.things('rhythm'), d = await l.e.run({ do: 'snooze', id: `${t.id}@${D}`, to: 'hour' }); assert.equal(d.line, 'Water the plants: snoozed until 20:10.'); assert.deepEqual((await plans(l, 'Water')).slice(0, 2), ['12-22 20:10 Water the plants', '12-23 19:00 Water the plants']); await l.undo(d); assert.deepEqual((await plans(l, 'Water')).slice(0, 2), ['12-22 19:00 Water the plants', '12-23 19:00 Water the plants']); assert.equal((await l.e.run({ do: 'snooze', id: t.id, to: 'tomorrow' })).ok, false, 'tomorrow has its own');
  // The same turn from the page of tasks, where what repeats has one row.
  const again = (await l.e.once('tasks', {})).groups.flatMap((g) => g.rows).find((r) => r.id === t.id)!; assert.deepEqual(again.snooze?.map((w) => w.label), ['In 1 hour', 'Another day']); const e = await l.e.run({ do: 'snooze', id: t.id, to: 'hour' }); assert.match(e.line!, /snoozed until 20:1\d/); assert.equal(l.e.store.things('rhythm')[0].rule!.at, '19:00'); await l.undo(e);
  const a = await life(`${D}T10:00`); a.e.change(() => a.e.store.commit('me', [MEET(120, `${D}T16:00`)])); a.to('14:05'); const x = await a.e.run({ do: 'snooze', id: 'dentist', to: 'hour' }); assert.equal(x.line, 'Dentist: I remind you again at 15:05. Its own hour stays.'); assert.equal((a.e.store.get('dentist') as Happening).when.start, `${D}T16:00`); await a.undo(x); assert.equal((a.e.store.get('dentist') as Happening).later, undefined);
  const p = await pills('08:00'); p.to('08:05'); for (const id of ['m0day', `m0day@${D}`]) { assert.equal((await p.e.run({ do: 'snooze', id, to: 'hour' })).ok, false); } assert.equal(await ways(p, 'm0day'), undefined);
  const c = await life(`${D}T10:00`); c.e.change(() => c.e.store.commit('me', [MEET(0, `${D}T10:30`, { id: 'cal:1', via: 'read', ahead: undefined })])); assert.equal((await c.e.run({ do: 'snooze', id: 'cal:1', to: 'hour' })).ok, false);
});
test('said: "snooze that for an hour" needs no act of its own. Given as the move that the AI can give today, it rings at the new hour, once', async () => {
  const l = await life(`${D}T10:00`); await l.say('remind me', [CALL]); const p = await rung(l, '14:30'); l.to('14:32'); await l.say('snooze that for an hour', [{ do: 'move', of: 'Call the bank', day: D, time: '15:32' }]); await p.open(l.e); p.to(at('15:33')); assert.deepEqual(p.heard, ['12-22 14:30 Call the bank', '12-22 15:32 Call the bank']);
});

// ---- what a notice says ----

test('a tablet says which one on an open phone, and nothing of its name on a locked one', async () => {
  const l = await pills('08:00'); const e = (await l.agenda()).entries.find((x) => x.about?.startsWith('dose@')) as Entry; assert.equal(e.body, 'Metformin'); assert.ok(!/metformin/i.test([e.title, e.locked, ...e.buttons.map((b) => b.label), ...e.buttons.map((b) => b.again?.locked ?? '')].join()));
});
