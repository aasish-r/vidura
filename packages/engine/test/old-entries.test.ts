// What somebody saved before money, mail, health, the week's hours and help in danger left Vidura (#142, docs/kept.md) is theirs. It opens, comes along between devices, is shown and found, and can be forgotten.
// The records are written here as they lie in a vault, and never by a sentence: the roads that made them are gone, and the records are not.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { balance, type Happening, type Rec, type Thing } from '@vidura/core';
import { createEngine } from './ai.ts';
import type { Host } from '../src/host.ts';
import { nodeSql } from './node-sql.ts';

const D = '2026-12-10', MADE = '2026-12-10T09:00', PDF = new TextEncoder().encode('%PDF-1.4 invented'), INR = 'INR';
const thing = (id: string, role: Thing['role'], name: string, more: Partial<Thing> = {}): Thing => ({ id, role, name, by: 'me', via: 'said', made: MADE, ...more });
const hap = (id: string, text: string, more: Partial<Happening> = {}): Happening => ({ id, act: 'do', by: 'me', via: 'said', state: 'done', text, when: { day: D }, effects: [], ...more });
const pays = (from: string, to: string, n: number, unit = INR): Happening['effects'] => [{ thing: from, kind: 'moves', n: -n, unit }, { thing: to, kind: 'moves', n, unit }], reads = (id: string, n: number, unit: string): Happening['effects'] => [{ thing: id, kind: 'reads', n, unit }];
const line = (id: string, name: string, unit: string, shape: 'level' | 'sum' | 'mean' | 'max', kind: NonNullable<Thing['line']>['kind'], page: Thing['page'], more: Partial<Thing> = {}): Thing => thing(id, 'line', name, { page, line: { unit, shape, kind }, ...more });

/** What the entries lean on: accounts, kinds, a person. Nobody opens these by themselves. */
const UNDER: Rec[] = [thing('ravi', 'person', 'Ravi'), line('account', 'Salary account', INR, 'level', 'account', 'money'), line('food', 'Food', INR, 'sum', 'spend', 'money'), line('pay-in', 'Salary', INR, 'sum', 'income', 'money'), line('outside', 'Before Vidura', INR, 'level', undefined, undefined), thing('goa', 'goal', 'Goa trip')];
/** Every kind that Vidura ever wrote for these parts, each with a word that stands nowhere else. `at`: the record that holds the word. */
const OLD: { kind: string; word: string; at: string; recs: Rec[] }[] = [
  { kind: 'an expense', word: 'Paratha', at: 'e1', recs: [hap('e1', 'Paratha breakfast', { effects: pays('account', 'food', 40_000), from: [] })] },
  { kind: 'an expense in another currency', word: 'Airport coffee', at: 'e2', recs: [line('cash-usd', 'Cash in dollars', 'USD', 'level', 'account', 'money'), line('unsorted-usd', 'Not sorted yet', 'USD', 'sum', 'spend', 'money'), hap('e2', 'Airport coffee', { effects: pays('cash-usd', 'unsorted-usd', 700, 'USD') })] },
  { kind: 'an income', word: 'Decemberwages', at: 'e3', recs: [hap('e3', 'Decemberwages', { effects: pays('pay-in', 'account', 5_000_000) })] },
  { kind: 'money lent', word: 'Lent to Ravi', at: 'e4', recs: [line('owed:ravi', 'Ravi owes', INR, 'level', 'loan', 'money', { about: 'ravi' }), hap('e4', 'Lent to Ravi', { about: 'ravi', effects: pays('account', 'owed:ravi', 50_000) })] },
  { kind: 'a payment out of a statement', word: 'QUIKMART', at: 'e5', recs: [thing('paper1', 'file', 'statement-november.pdf', { via: 'read', file: { type: 'application/pdf', size: PDF.length } }), hap('e5', 'QUIKMART BLR', { via: 'read', from: [{ id: 'paper1', as: 'read' }] as never, effects: pays('account', 'food', 123_400) })] },
  { kind: 'a payment out of a mail', word: 'Metro recharge', at: 'e6', recs: [hap('e6', 'Metro recharge', { via: 'read', effects: pays('account', 'food', 20_000) })] },
  { kind: 'what stood on an account', word: 'Household account', at: 'house', recs: [line('house', 'Household account', INR, 'level', 'account', 'money'), hap('e7', '', { act: 'reading', effects: reads('house', 4_000_000, INR) })] },
  { kind: 'a fund with an aim', word: 'Goa savings', at: 'fund', recs: [line('fund', 'Goa savings', INR, 'level', 'fund', 'money', { parent: 'goa', target: { value: 12_000_000, by: '2027-03-31', since: D } })] },
  { kind: 'a payment every month', word: 'Flat rent', at: 'rent', recs: [thing('rent', 'rhythm', 'Flat rent', { rule: { freq: 'month', monthDay: 5, from: '2026-01-05' }, does: pays('account', 'food', 2_200_000) })] },
  { kind: 'a weight', word: 'Bodyweight', at: 'weight', recs: [line('weight', 'Bodyweight', 'g', 'level', 'body', 'body'), hap('b1', 'Bodyweight in the morning', { act: 'reading', effects: reads('weight', 72_000, 'g') })] },
  { kind: 'a night', word: 'Nightsleep', at: 'sleepline', recs: [line('sleepline', 'Nightsleep', 'min', 'mean', 'body', 'body'), hap('b2', '', { act: 'reading', effects: reads('sleepline', 412, 'min'), via: 'read' })] },
  { kind: 'a fact about health', word: 'penicillin', at: 'k1', recs: [thing('k1', 'known', 'Allergic to penicillin', { about: 'me', page: 'body' })] },
  { kind: 'a value of a lab', word: 'Ferritin', at: 'lab1', recs: [thing('report1', 'file', 'lab-report.pdf', { via: 'read', file: { type: 'application/pdf', size: PDF.length } }), line('lab1', 'Ferritin', 'ng/mL', 'level', 'body', 'body', { via: 'read', format: 2, decimals: 0 } as never), hap('v1', 'Ferritin', { act: 'reading', via: 'read', format: 2, thing: 'report1', effects: reads('lab1', 41, 'ng/mL'), lab: { test: 'ferritin', name: 'Ferritin' } } as never)] },
  { kind: 'hours of a week', word: 'Screens', at: 'screen', recs: [line('screen', 'Screens', 'min', 'mean', 'time', 'time'), hap('t1', '', { act: 'reading', effects: reads('screen', 190, 'min'), via: 'read' })] },
  { kind: 'a sentence that was said in danger', word: 'cannot breathe', at: 's1', recs: [hap('s1', 'My father cannot breathe', { act: 'said', when: { day: D, start: `${D}T09:10` }, reply: { state: 'care' } })] },
];
const ALL: Rec[] = [...UNDER, ...OLD.flatMap((o) => o.recs)], IDS = ALL.map((r) => r.id);

const at = Date.parse('2026-12-25T10:00:00+05:30');
function device(old: boolean) {
  let now = at; const sql = nodeSql(), make = (): Host => createEngine({ clock: () => ++now, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', sql, relay: async () => ({ ok: false, why: 'offline' }) as never });
  let e = make(); if (old) e.change(() => e.store.commit(e.ctx().w.me, ALL.map((r) => ({ ...r, by: e.ctx().w.me, ...(isKnown(r) ? { about: e.ctx().w.me } : {}) }))));
  return { get e() { return e; }, async reopen() { await e.idle(); e.stop(); e = make(); await e.idle(); } };
}
const isKnown = (r: Rec): boolean => 'role' in r && r.role === 'known';
/** Everything a device holds, its log too: what is forgotten may stand nowhere. */
const holds = (e: Host): string => JSON.stringify([e.store.snapshot(), [...e.store.log.values()]]);
const missing = (e: Host): string[] => IDS.filter((id) => !e.store.get(id));

test('it opens: every old entry is there after the app was closed, and none is set aside', async () => {
  const d = device(true); await d.reopen(); assert.deepEqual(missing(d.e), []); assert.deepEqual(d.e.store.aside().map((r) => r.id), []);
});
test('it comes along: another device gets all of it, and keeps it when it is closed', async () => {
  const a = device(true), b = device(false); b.e.store.join(a.e.store.snapshot()); assert.deepEqual(missing(b.e), []); assert.equal(a.e.store.face(), b.e.store.face());
});
// What somebody said in danger never stood in a list or a search, so that nobody who holds the phone meets it. 
for (const o of OLD.filter((x) => x.at !== 's1')) test(`it is found by its words: ${o.kind}`, async () => {
  const { e } = device(true), found = await e.once('find', { words: o.word }), ids = found.groups.flatMap((g) => g.rows.map((r) => r.id)), own = [o.at, ...o.recs.map((r) => r.id)]; assert.ok(ids.some((id) => own.includes(id)), `${o.word}: ${found.line}`);
});
/** What the page behind each row of a search must show. A row that leads to an empty page is no way to what somebody saved. */
const SHOWS: Record<string, RegExp> = { e1: /₹400, Thursday 10 December/, e2: /\$\d/, e3: /₹50,000, /, e4: /₹500, Ravi, /, e5: /₹[\d,.]+, /, e6: /₹200, / };
for (const o of OLD.filter((x) => SHOWS[x.at])) test(`it opens with its sum and its day, and is forgotten from there: ${o.kind}`, async () => {
  const { e } = device(true), row = (await e.once('find', { words: o.word })).groups.flatMap((g) => g.rows).find((r) => r.id === o.at)!; assert.deepEqual(row.go, { to: 'line', id: o.at });
  const page = await e.once('line', { id: o.at }); assert.ok(page.title.toLowerCase().includes(o.word.toLowerCase()), page.title); assert.match(page.text, SHOWS[o.at]); assert.ok(page.del ?? page.forget!.ask);
  assert.ok((await e.run(page.del ? { do: 'delete', id: page.del[0].id } : { do: 'forget', id: page.forget!.id })).ok); assert.equal((await e.once('line', { id: o.at })).title, ''); assert.deepEqual((await e.once('find', { words: o.word })).groups.flatMap((g) => g.rows).filter((r) => r.id === o.at), []);
});
test('an account, and what somebody owes, list their payments, and a line of their own can be forgotten on its page', async () => {
  const { e } = device(true); for (const [id, name] of [['account', 'Paratha breakfast'], ['owed:ravi', 'Lent to Ravi']]) { const v = await e.once('line', { id }), to = v.links?.find((r) => r.go?.to === 'entries')?.go as { to: 'entries'; line: string }; assert.equal(to?.line, id); let at = await e.once('entries', { line: id }), row = at.groups.flatMap((g) => g.rows).find((r) => r.name === name); while (!row && at.before) { at = await e.once('entries', at.before.go as { line: string; month: string }); row = at.groups.flatMap((g) => g.rows).find((r) => r.name === name); } assert.equal(row?.go?.to, 'line', id); assert.doesNotMatch(v.text, /Nothing here yet/, id); }
  for (const id of ['account', 'owed:ravi', 'fund', 'house', ...e.store.things('line').filter((t) => t.id.startsWith('lab:')).map((t) => t.id)]) assert.equal((await e.once('line', { id })).forget?.id, id, `${id} can be forgotten on its page`);
  const w = await e.once('line', { id: 'weight' }); assert.ok(w.forget); await e.run({ do: 'forget', id: 'weight' }); assert.equal((await e.once('line', { id: 'weight' })).title, '');
});
for (const o of OLD) test(`it can be forgotten, on both devices: ${o.kind}`, async () => {
  const a = device(true), b = device(false); b.e.store.join(a.e.store.snapshot()); for (const x of [a.e, b.e]) assert.ok(holds(x).includes(o.word), 'it is there first'); const done = await a.e.run({ do: 'forget', id: o.at }); assert.notEqual(done.ok, false, done.line);
  b.e.store.join(a.e.store.snapshot()); for (const x of [a.e, b.e]) assert.ok(!x.store.find(o.at) || o.at === 's1', 'it is gone'); for (const x of [a.e, b.e]) assert.ok(!holds(x).includes(o.word), `${o.word} stands nowhere any more`);
});
test('a sentence that was said in danger is kept and in no search, as before (hush.ts)', async () => {
  const { e } = device(true); assert.ok(e.store.get('s1')); assert.deepEqual((await e.once('find', { words: 'cannot breathe' })).groups, []);
});
test('a balance on record knows what was told before it, and nothing that came after', () => {
  const at = (id: string, day: string, start: string, more: Partial<Happening>): Happening => hap(id, id, { when: { day, start: `${day}T${start}` }, ...more }), of = (...recs: Rec[]) => { const { e } = device(false), me = e.ctx().w.me; e.change(() => e.store.commit(me, [...UNDER.filter((r) => r.id === 'account' || r.id === 'food'), at('r', D, '10:00', { act: 'reading', effects: reads('account', 5_000_000, INR) }), ...recs].map((r) => ({ ...r, by: me })))); return balance(e.store, e.store.thing('account'), '2026-12-25'); };
  assert.equal(of(at('l', D, '11:30', { effects: pays('account', 'food', 40_000) })), 4_960_000, 'after it'); assert.equal(of(at('l', D, '09:00', { effects: pays('account', 'food', 40_000) })), 5_000_000, 'before it'); assert.equal(of(at('l', '2026-12-11', '08:00', { effects: pays('account', 'food', 40_000) })), 4_960_000, 'the next day');
  // Told one after the other, without an hour of its own: after a balance of ten o'clock it counts, and one of the end of the day holds the whole day.
  const told = (start: string) => { const { e } = device(false), me = e.ctx().w.me, put = (...recs: Rec[]) => e.store.commit(me, recs.map((r) => ({ ...r, by: me }))); put(...UNDER.filter((r) => r.id === 'account' || r.id === 'food'), at('r', D, start, { act: 'reading', effects: reads('account', 5_000_000, INR) })); put(hap('l', 'l', { effects: pays('account', 'food', 40_000) })); return balance(e.store, e.store.thing('account'), '2026-12-25'); };
  assert.deepEqual([told('10:00'), told('23:59')], [4_960_000, 5_000_000]);
});
test('an old goal that was changed by hand after its sentence was taken back stays when the last deposit goes (#63)', async () => {
  const { e } = device(false), me = e.ctx().w.me, said = (id: string) => hap(id, id, { act: 'said', by: me }), goal: Thing = { ...thing('bike', 'goal', 'Bike'), by: me, from: [{ id: 'one', as: 'said' }] };
  const one = e.store.commit(me, [said('one'), goal], { from: 'one' }), two = e.store.commit(me, [said('two'), { ...thing('put', 'rhythm', 'Bike', { serves: 'bike', rule: { freq: 'month', monthDay: 17, from: D } }), by: me, from: [{ id: 'two', as: 'said' }] }], { from: 'two' });
  await e.run({ do: 'undo', change: one.at }); assert.ok(e.store.find('bike'), 'the deposit still needs it'); assert.ok((await e.run({ do: 'edit', id: 'bike', set: { due: { day: '2027-05-31' } } })).ok); await e.run({ do: 'undo', change: two.at }); assert.equal(e.store.find('bike')?.due?.day, '2027-05-31'); assert.equal(e.store.find('put'), undefined);
});
