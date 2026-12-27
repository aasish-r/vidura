import '../../assistant/test/many-languages.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Act } from '@vidura/assistant';
import { balance, canon, type Happening, isThing, type Store, wrong } from '@vidura/core';
import { IST, NOW } from '@vidura/core/demo';
import type { Turn } from '../src/api.ts';
import { demoEngine } from '../src/demo.ts';
import { createEngine, type Host, type Options } from '../src/host.ts';
import type { Relay } from '../src/relay.ts';
import { replyOf } from '../src/reply.ts';
import { nodeSql, onDisk, whole } from './node-sql.ts';

const A = (d: Act['do'], m: Partial<Act> = {}): Act => ({ do: d, what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...m });
/** A model that always reads a sentence like this. It is given stand-ins, so the first person named is P1. */
const reads = (...acts: Act[]): Relay => async (job) => job === 'understand' ? { ok: true, out: { acts, unsure: 'none' } } : { ok: false, why: 'late' };
const none: Relay = async () => ({ ok: false, why: 'offline' });
/** Words may go to a model (test/yes.test.ts has the question itself). */
const yes = (e: Host) => e.run({ do: 'connect', source: 'model', on: true });
const sound = (s: Store) => { const bad = [...s.recs.values()].filter((r) => !r.gone).flatMap((r) => wrong(r, s.get).map((w) => `${r.id}: ${w}`)); assert.deepEqual(bad, []); };
/** Everything but the words that were said, which stay when what they did is taken back. */
const life = (s: Store) => canon([...s.recs.values()].filter((r) => !r.gone && (isThing(r) || r.act !== 'said')).sort((a, b) => (a.id < b.id ? -1 : 1)));
const from = (e: Host, id: string) => e.store.witnessedBy(id), things = (e: Host, id: string) => from(e, id).filter(isThing), haps = (e: Host, id: string) => from(e, id).filter((r): r is Happening => !isThing(r));
const flow = (h: Happening | undefined) => h?.effects.map((x) => [x.thing, x.n]);

const filed: [string, Act[], (e: Host, t: Turn) => void][] = [
  ['Lunch with the team, 450', [A('spend', { what: 'lunch with the team', amount: '450', day: 'today' })], (e, t) => { const [h] = haps(e, t.id); assert.deepEqual(flow(h), [['account', -45_000], ['food', 45_000]]); assert.equal(h.when.day, '2026-12-17'); }],
  ['Zara 1200 yesterday', [A('spend', { what: 'Zara', amount: '1200', day: 'yesterday' })], (e, t) => { const [h] = haps(e, t.id); assert.deepEqual([h.when.day, h.effects[1].thing], ['2026-12-16', 'shopping']); }],
  ['Paid 700 for frobnication', [A('spend', { what: 'frobnication', amount: '700', day: 'today' })], (e, t) => assert.equal(e.store.thing(haps(e, t.id)[0].effects[1].thing).name, 'Not sorted yet')],
  ['Got 5000 from a refund', [A('receive', { what: 'refund', amount: '5000', day: 'today' })], (e, t) => assert.equal(haps(e, t.id)[0].effects.find((x) => x.thing === 'account')!.n, 500_000)],
  ['Lent Divya 2000', [A('lend', { who: 'P1', amount: '2000', day: 'today' })], (e, t) => assert.deepEqual(flow(haps(e, t.id)[0]), [['account', -200_000], ['owed:divya', 200_000]])],
  ['I have to call the bank', [A('task', { what: 'call the bank' })], (e, t) => { const [x] = things(e, t.id); assert.deepEqual([x.role, x.parent, x.state, x.name, x.guessed], ['task', 'personal', 'open', 'Call the bank', ['minutes']]); assert.equal(haps(e, t.id).length, 0); }],
  ['Call the bank on Tuesday at 11', [A('task', { what: 'call the bank', day: 'tue', time: '11:00' })], (e, t) => assert.equal(haps(e, t.id)[0].when.start, '2026-12-22T11:00')],
  ['Buy a cake next week', [A('task', { what: 'buy a cake', day: 'next-week' })], (e, t) => { const [x] = things(e, t.id); assert.deepEqual([x.due, x.needs], [{ day: '2026-12-27' }, { notBefore: '2026-12-21T00:00' }]); }],
  ['Dentist on Tuesday at four and paid Kiran 500 for cake', [A('event', { what: 'Dentist', day: 'tue', time: '16:00' }), A('spend', { what: 'cake', who: 'P1', amount: '500', day: 'today' })], (e, t) => { assert.equal(haps(e, t.id).length, 2); assert.equal(haps(e, t.id).find((h) => h.text === 'Cake')!.about, 'kiran'); assert.equal(haps(e, t.id).find((h) => h.text === 'Dentist')!.give, 'fixed'); }],
  ['Call home every Sunday at nine', [A('event', { what: 'call home', day: 'sun', time: '21:00', repeat: 'weekly' })], (e, t) => { assert.deepEqual(things(e, t.id)[0].rule, { freq: 'week', on: [0], from: '2026-12-20', at: '21:00', minutes: 60 }); assert.ok(e.store.between('2026-12-27', '2026-12-27').some((h) => h.thing === things(e, t.id)[0].id)); }],
  ['Hostel is 22,000 on the 1st', [A('spend', { what: 'hostel', amount: '22,000', day: '2027-01-01', repeat: 'monthly' })], (e, t) => { const r = things(e, t.id).find((x) => x.role === 'rhythm')!; assert.deepEqual([r.rule!.monthDay, r.does!.map((x) => x.n)], [1, [-2_200_000, 2_200_000]]); }],
  ['Tuition every Tuesday at 5 pm until 31 March', [A('event', { what: 'tuition', day: 'tue', time: '17:00', until: '2027-03-31', repeat: 'weekly' })], (e, t) => { const [x] = things(e, t.id); assert.equal(x.rule!.until, '2027-03-31'); assert.equal(e.store.between('2026-12-17', '2027-12-31').filter((h) => h.thing === x.id).length, 15); assert.match(t.line!, /^Tuition, every week, from Tue 22, until Wed 31 Mar, at 17:00\.$/); }],
  ['Exercises every day till the 20th', [A('task', { what: 'exercises', day: 'today', until: '2027-01-20', repeat: 'daily' })], (e, t) => { assert.equal(things(e, t.id)[0].rule!.until, '2027-01-20'); assert.match(t.line!, /^Exercises, every day, .*until Wed 20 Jan\.$/); }],
  ['EMI of 12,000 every month until March 2028', [A('spend', { what: 'EMI', amount: '12,000', day: 'today', until: '2028-03-31', repeat: 'monthly' })], (e, t) => assert.equal(things(e, t.id).find((x) => x.role === 'rhythm')!.rule!.until, '2028-03-31')],
  ['Move the review to Saturday', [A('move', { what: 'the review', day: 'sat' })], (e) => { const h = e.store.get('review1') as Happening; assert.deepEqual([h.when.start, h.moves?.length], ['2026-12-19T18:00', 1]); }],
  ['Paid the electricity bill', [A('done', { what: 'electricity bill', day: 'today' })], (e) => { assert.equal(e.store.thing('electricity').state, 'done'); assert.equal((e.store.get('bill1') as Happening).effects.length, 2); }],
  ['Forget the passport form', [A('drop', { what: 'passport form' })], (e) => assert.equal(e.store.thing('passport').state, 'dropped')],
  ['Slept 11 to 6', [A('log', { what: 'slept', day: 'today', time: '23:00', until: '06:00' })], (e) => { const n = e.store.touching('sleep').filter((h) => h.when.day === '2026-12-17' && h.state === 'done'); assert.equal(n.length, 1, 'one night, one record'); assert.deepEqual([n[0].when.start, n[0].effects[0].n], ['2026-12-16T23:00', 420]); }],
  ['Weight 63.9', [A('log', { what: 'weight', amount: '63.9 kg', day: 'today' })], (e, t) => assert.deepEqual(haps(e, t.id)[0].effects, [{ thing: 'weight', kind: 'reads', n: 63_900, unit: 'g' }])],
  ['Count my headaches', [A('track', { what: 'headaches' })], (e, t) => assert.deepEqual(things(e, t.id)[0].line, { unit: 'count', shape: 'sum', kind: 'body' })],
  ['Save 60,000 for a trip by March', [A('goal', { what: 'trip', amount: '60,000', day: '2027-03' })], (e, t) => { const l = things(e, t.id).find((x) => x.role === 'line')!; assert.deepEqual([l.target?.value, l.target?.by, e.store.thing(l.parent!).role], [6_000_000, '2027-03-31', 'goal']); }],
  ['Remember that Asha is vegetarian', [A('remember', { what: 'Asha is vegetarian', who: 'P1' })], (e, t) => assert.deepEqual([things(e, t.id)[0].role, things(e, t.id)[0].about], ['known', 'asha'])],
  ['Note: the blue tiles, not the green', [A('note', { what: 'the blue tiles, not the green' })], (e, t) => assert.equal(things(e, t.id)[0].role, 'note')],
  ['Call me Meera', [], (e) => assert.equal(e.store.thing('address').text, 'Meera')],
  ['Plan tomorrow', [], (e, t) => assert.ok(t.shows?.view === 'planned' && e.store.get('app1'))],
];
for (const [text, acts, check] of filed) test(`said: ${text}`, async () => {
  const e = demoEngine({ relay: reads(...acts) }), was = life(e.store), t = await e.say(text); assert.equal(t.state, 'done', t.line); check(e, t); sound(e.store); assert.ok(t.line, 'it says what it did'); assert.ok(t.change, 'one sentence is one change');
  const u = await e.run({ do: 'undo', change: t.change! }); assert.ok(u.ok); assert.equal(u.line, undefined); assert.equal(life(e.store), was, 'one Undo takes back all of it'); assert.equal((e.store.get(t.id) as Happening).text, text, 'the words stay'); assert.equal((await e.once('turn', { id: t.id })).change, undefined, 'nothing is left to undo');
});

test('the rent that is on record already is not filed a second time', async () => {
  const e = demoEngine({ relay: reads(A('spend', { what: 'rent', amount: '22,000', day: '2027-01-01', repeat: 'monthly' })) }), was = life(e.store), t = await e.say('Rent is 22,000 on the 1st'); assert.match(t.line!, /^Rent is on record already: ₹22,000/); assert.equal(life(e.store), was);
});
test('words that are only words are kept word for word, and make nothing', async () => { const e = demoEngine({ relay: reads(A('words', { what: 'Good film. Tired, but glad I went.' })) }), was = life(e.store), t = await e.say('Good film. Tired, but glad I went.'); assert.deepEqual([t.became?.map((r) => [r.name, r.go?.to]), t.change], [[['Good film. Tired, but glad I went.', 'said']], undefined], 'the words themselves are shown (#182 D), and nothing else came of them'); assert.equal(life(e.store), was); assert.ok((await e.once('words', { day: '2026-12-17' })).rows.some((r) => r.name === 'Good film. Tired, but glad I went.')); });
test('a loan comes back: what is owed goes to nothing, and it is not income', async () => {
  let acts = [A('lend', { who: 'P1', amount: '2000', day: 'today' })]; const e = demoEngine({ relay: async (job) => job === 'understand' ? { ok: true, out: { acts, unsure: 'none' } } : { ok: false, why: 'late' } }); await e.say('Lent Divya 2000'); const line = e.store.thing('owed:divya'); assert.equal(balance(e.store, line, '2026-12-17'), 200_000);
  acts = [A('receive', { who: 'P1', amount: '2000', day: 'today' })]; await e.say('Divya gave me 2000 back'); assert.equal(balance(e.store, line, '2026-12-17'), 0); sound(e.store);
});
test('a new life: the first sentences make what they need, and an account with no figure has no balance', async () => {
  const e = createEngine({ rules: true, clock: () => NOW * 60_000, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: IST, locale: 'en-IN', relay: reads(A('spend', { what: 'dinner', amount: '600', day: 'today' }), A('task', { what: 'passport' })) }); await yes(e); const t = await e.say('Paid 600 for dinner, and passport'); assert.equal(t.state, 'done', t.line); sound(e.store);
  const acct = [...e.store.things()].find((x) => x.line?.kind === 'account')!; assert.equal(balance(e.store, acct, '2026-12-17'), null); assert.equal((await e.once('tasks', { side: 'personal' })).counts.personal, 1); assert.match((await e.once('track', { page: 'money' })).line!, /₹600, food, today/);
});

test('twenty euros abroad: a line of its own, and the total at home does not move', async () => { const e = demoEngine({ relay: reads(A('spend', { what: 'coffee', amount: '€20', day: 'today' })) }), was = (await e.once('track', { page: 'money' })).groups[0].cards[0].value, t = await e.say('Coffee €20'); assert.deepEqual(flow(haps(e, t.id)[0])!.map((x) => x[1]), [-2_000, 2_000]); assert.equal((await e.once('track', { page: 'money' })).groups[0].cards[0].value, was); sound(e.store); });

// ---- the same id is one sentence
test('the same id twice is one sentence, at the same time and later', async () => {
  let asked = 0; const relay: Relay = async (job, input) => { asked++; await new Promise((r) => setTimeout(r, 5)); return reads(A('spend', { what: 'dinner', amount: '600', day: 'today' }))(job, input); }, e = demoEngine({ relay });
  const [a, b] = await Promise.all([e.say('Dinner 600, was it', undefined, undefined, 'one'), e.say('Dinner 600, was it', undefined, undefined, 'one')]), c = await e.say('Dinner 600, was it', undefined, undefined, 'one'); assert.deepEqual([b, c], [a, a]); assert.equal(asked, 1); assert.equal(haps(e, 'one').length, 1);
  await assert.rejects(e.say('x', undefined, undefined, 'electricity'), /taken/);
});
test('stopped at any statement: the words are never lost, the entry is never made twice, and the answer comes', async () => {
  const text = 'Dinner was 600 I think', acts = reads(A('spend', { what: 'dinner', amount: '600', day: 'today' })), opts = (sql: ReturnType<typeof nodeSql>): Options => ({ sql, clock: () => NOW * 60_000, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: IST, locale: 'en-IN', relay: acts }); let stops = 0, kept = 0;
  for (let at = 0; ; at++) {
    const sql = nodeSql(), one = createEngine({ rules: true, ...opts(sql) }); await one.idle(); await yes(one); let n = 0, dead = false;
    // From this statement on the disk takes nothing more, as if the phone had died there.
    sql.step = () => { if (dead || n++ === at) { dead = true; throw new Error('power'); } }; const t = await one.say(text, undefined, undefined, 'one').catch(() => undefined); sql.step = undefined; if (!dead) { assert.equal(t?.state, 'done'); break; }
    stops++; const two = createEngine({ rules: true, ...opts(sql) }); await two.idle(); if (two.store.get('one')) kept++;
    const r = await two.say(text, undefined, undefined, 'one'); assert.equal(r.state, 'done', `stopped at ${at}`); assert.equal(haps(two, 'one').length, 1, `stopped at ${at}`); assert.ok(r.change); assert.equal(onDisk(sql), whole(two.store)); sound(two.store);
  }
  assert.ok(stops > 15, String(stops)); assert.ok(kept > 10, String(kept));
});

// ---- without a model
test('offline: a simple thing is filed as heard, the rest is kept and waits on the day; back online they are read, in order, and the clock is the one they were said at', async () => {
  let way: Relay = none, at = NOW * 60_000; const e = demoEngine({ relay: (j, i) => way(j, i), clock: () => at });
  const a = await e.say('Dinner 600'), b = await e.say('The thing with the landlord tomorrow, you know'); assert.deepEqual([a.state, a.provisional, b.state], ['done', true, 'kept']); assert.match(a.line!, /As heard/);
  assert.deepEqual((await e.once('day', { day: '2026-12-17' })).waiting?.map((w) => w.id), [b.id], 'what was filed as heard has its rows in the day, and is not listed as waiting'); let waiting = 0; e.status((s) => { waiting = s.waiting; }); await new Promise((r) => setTimeout(r)); assert.equal(waiting, 2);
  way = async (job, input) => job !== 'understand' ? { ok: false, why: 'late' } : { ok: true, out: { unsure: 'none', acts: (input as { said: string }).said.startsWith('Dinner') ? [A('spend', { what: 'Dinner at Toit', amount: '600' })] : [A('event', { what: 'landlord', day: 'tomorrow' })] } };
  at += 26 * 3_600_000; e.tick(); await e.idle(); assert.deepEqual(haps(e, a.id).map((h) => h.when.day), ['2026-12-17'], 'with no day named, it is the day it was said'); assert.equal((await e.once('turn', { id: a.id })).provisional, undefined);
  assert.equal(haps(e, b.id)[0].when.day, '2026-12-18', 'tomorrow is the day after it was said'); assert.equal((await e.once('day', { day: '2026-12-17' })).waiting, undefined); assert.equal(waiting, 0); sound(e.store);
});
test('back online and read differently: the first filing is taken back, in the same change', async () => {
  let way: Relay = none, at = NOW * 60_000; const e = demoEngine({ relay: (j, i) => way(j, i), clock: () => at }), a = await e.say('Milk 60'); assert.equal(haps(e, a.id)[0].effects.length, 2);
  way = reads(A('task', { what: 'milk' })); at += 600_000; e.tick(); await e.idle(); const t = await e.once('turn', { id: a.id }); assert.match(t.line!, /read this again and changed it/); assert.equal(haps(e, a.id).length, 0); assert.equal(things(e, a.id)[0].role, 'task'); sound(e.store);
});
test('while nothing can be read, the way to the model is not asked every minute', async () => { let asked = 0, at = NOW * 60_000; const e = demoEngine({ clock: () => at, relay: async () => { asked++; return { ok: false, why: 'offline' }; } }); await e.say('The thing with the landlord, you know'); asked = 0; for (let i = 0; i < 180; i++) { at += 60_000; e.tick(); await e.idle(); } assert.ok(asked >= 5 && asked <= 10, String(asked)); });

// ---- choices
const choice = A('choice', { what: 'the film', who: 'P1', amount: '600', day: 'today', time: '19:30' }), film = reads(choice);
/** The same with a model that words it: it names the third cost, which then leads the card, and finds her earlier words worth quoting. */
const worded: Relay = async (job, i) => job === 'sort' ? { ok: true, out: { kind: 'everyday' } } : job === 'weigh' ? { ok: true, out: { quote: 'S1', line: 'It fits if one thing moves to {F3}.' } } : film(job, i);
test('the film: figures first, two futures with their costs, her own words, and one Undo for all of it', async () => {
  const e = demoEngine({ relay: worded }), was = life(e.store), steps: Turn[] = [], t = await e.say('Should I go to the film with Asha tonight at 7:30? 600', undefined, (x) => steps.push(x));
  assert.deepEqual(steps.map((x) => x.state), ['reading', 'choosing']); assert.equal(steps[1].futures!.length, 2, 'the figures come before the words'); assert.equal(steps[1].line, undefined);
  assert.match(t.line!, /^It fits if one thing moves to .*\.$/); const [go, no] = t.futures!, plain = steps[1].futures![0].costs; assert.deepEqual(go.costs, [plain[2], plain[0], plain[1], plain[3]], 'every cost, in the order the answer put them'); assert.deepEqual([go.label, no.label, go.when, go.fits], ['Go', 'Stay in', 'Tonight', true]); assert.deepEqual(go.costs.map((x) => x.kind).sort(), ['money', 'moved', 'moved', 'moved']); assert.deepEqual(no.costs.map((x) => x.text), ['Film with Asha']); assert.match(t.quote!.words, /never regret an evening with Asha/); assert.equal(life(e.store), was, 'weighing writes nothing');
  const d = await e.run({ do: 'choose', turn: t.id, key: 'yes' }); assert.ok(d.ok && d.change); assert.equal(d.line, 'Done, madam. Asha has not been told; that part is yours.'); const h = haps(e, t.id).find((x) => x.text === 'Film with Asha')!; assert.deepEqual(flow(h), [['account', -60_000], ['outings', 60_000]]); sound(e.store);
  const after = await e.once('turn', { id: t.id }); assert.equal(after.futures, undefined); assert.deepEqual(after.shows, { view: 'changed', in: { change: d.change } }); assert.match((await e.run({ do: 'choose', turn: t.id, key: 'yes' })).line!, /chosen already/);
  await e.run({ do: 'undo', change: d.change! }); assert.equal(life(e.store), was);
});
test('the day changed between the question and the choice: it is drawn again and nothing is written', async () => {
  const e = demoEngine({ relay: film }), t = await e.say('Should I go to the film with Asha tonight at 7:30? 600'); await e.run({ do: 'tick', id: 'review', done: true }); const was = life(e.store), d = await e.run({ do: 'choose', turn: t.id, key: 'yes' });
  assert.equal(d.ok, false); assert.match(d.line!, /changed since/); assert.equal(life(e.store), was); assert.ok((await e.run({ do: 'choose', turn: t.id, key: 'yes' })).ok, 'and what is drawn now can be chosen');
});
test('staying in writes nothing but the answer', async () => { const e = demoEngine({ relay: film }), was = life(e.store), t = await e.say('Should I go to the film with Asha tonight at 7:30? 600'); assert.ok((await e.run({ do: 'choose', turn: t.id, key: 'no' })).ok); assert.equal(life(e.store), was); assert.equal((await e.once('turn', { id: t.id })).state, 'done'); });
test('a question back: the option that is tapped is filed, and a figure alone completes the last sentence', async () => {
  const e = demoEngine({ relay: async (job) => job === 'understand' ? { ok: true, out: { acts: [A('spend', { what: 'the plumber', day: 'today' })], unsure: 'amount' } } : { ok: false, why: 'late' } }), t = await e.say('Paid the plumber'); assert.equal(t.state, 'asking'); assert.match(t.question!.text, /How much/);
  const b = await e.say('850'); assert.equal(b.state, 'done', b.line); assert.equal(haps(e, b.id)[0].effects[1].n, 85_000); assert.match(haps(e, b.id)[0].text!, /plumber/i);
});

// ---- what must not happen
test('said piece by piece it is the same number: nothing of the request leaves, nothing of it is on the disk or on the page, and the lock gets it in one piece', async () => {
  for (const [said, words, value] of [
    ['my pan is A B C, P for Paris, E, double one, two three, capital F', /A B C|Paris|double one|two three/i, 'ABCPE1123F'], ['मेरा पैन ए बी सी पी ई एक दो तीन चार एफ है', /ए बी|एक दो|एफ/, 'ABCPE1234F'], ['నా పాన్ ఏ బి సి పి ఇ ఒకటి రెండు మూడు నాలుగు ఎఫ్', /ఏ బి|ఒకటి|ఎఫ్/, 'ABCPE1234F'], ['en pan a b c p e onnu rendu moonu naalu f', /a b c|onnu|naalu/i, 'ABCPE1234F'],
    ['card four one double one, triple one one, one one one one, one one one one', /four one|double one|triple/i, ''], ['ای میل کا پاس ورڈ Akhrot#19Chinar ہے', /Akhrot|Chinar/, ''],
  ] as [string, RegExp, string][]) {
    const sent: string[] = [], locked: string[][] = [], sql = nodeSql(), e = demoEngine({ sql, relay: async (_, i) => { sent.push(JSON.stringify(i)); return { ok: false, why: 'offline' }; }, seal: async (k, v) => { locked.push([k, v]); } }), t = await e.say(said);
    const all = () => JSON.stringify([life(e.store), sql.all('SELECT * FROM log'), sql.all('SELECT * FROM kept'), sql.all('SELECT * FROM words')]); assert.equal(sent.length, 0, said); assert.doesNotMatch(all(), words, said); assert.doesNotMatch(JSON.stringify(t), words, said); assert.match(all(), /•••/, said);
    if (value) { assert.equal(t.question?.options[0].key, 'seal', said); assert.ok((await e.run({ do: 'choose', turn: t.id, key: 'seal' })).ok, said); assert.deepEqual(locked, [['pan', value]], said); assert.doesNotMatch(all(), words, said); assert.ok(!all().includes(value), said); }
  }
});
test('a sealed number: not sent, not stored, not shown; sealed only when asked', async () => {
  const pan = 'ABCPE1234F', sent: string[] = [], locked: string[][] = [], sql = nodeSql(), e = demoEngine({ sql, relay: async (_, i) => { sent.push(JSON.stringify(i)); return { ok: false, why: 'offline' }; }, seal: async (k, v) => { locked.push([k, v]); } }), t = await e.say(`My PAN is ${pan}`);
  assert.equal(t.state, 'stopped'); assert.deepEqual(t.question!.options.map((x) => x.key), ['seal', 'forget']); assert.deepEqual(sent, []); assert.doesNotMatch(JSON.stringify(t), new RegExp(pan)); assert.ok(!Buffer.from(sql.db.serialize()).includes(pan)); assert.deepEqual(locked, []);
  assert.ok((await e.run({ do: 'choose', turn: t.id, key: 'seal' })).ok); assert.deepEqual(locked, [['pan', pan]]); assert.equal(e.store.thing('sealed:pan').sealed, true); assert.ok(!Buffer.from(sql.db.serialize()).includes(pan)); assert.equal((await e.run({ do: 'choose', turn: t.id, key: 'nonsense' })).ok, false);
});
test('the code of a locker is locked when that is asked, and a PIN is offered no lock at all', async () => {
  const locked: string[][] = [], sent: string[] = [], sql = nodeSql(), e = demoEngine({ sql, relay: async (_, i) => { sent.push(JSON.stringify(i)); return { ok: false, why: 'offline' }; }, seal: async (k, v) => { locked.push([k, v]); } });
  const t = await e.say('My locker code is 4471, keep it safe'); assert.equal(t.state, 'stopped'); assert.deepEqual(t.question!.options.map((x) => x.key), ['seal', 'forget']); assert.doesNotMatch(JSON.stringify(t), /4471/);
  assert.ok((await e.run({ do: 'choose', turn: t.id, key: 'seal' })).ok); assert.deepEqual(locked, [['lock', '4471']]); assert.equal(e.store.thing('sealed:lock').sealed, true); assert.equal((await e.once('sealed', {})).rows.find((r) => r.kind === 'lock')?.set, true);
  for (const s of ['my atm pin is 4472', 'the OTP is 448213', 'netbanking password is Rose!77']) { const p = await e.say(s); assert.equal(p.state, 'stopped', s); assert.equal(p.question, undefined, s); assert.match(p.line!, /do not keep/, s); }
  assert.deepEqual(sent, []); assert.equal(locked.length, 1); assert.doesNotMatch(Buffer.from(sql.db.serialize()).toString('latin1'), /447[12]|448213|Rose!77/);
});
test('words that brought up the care page are kept, and never quoted, found or sent again', async () => {
  const sent: string[] = [], e = demoEngine({ relay: async (job, i) => { sent.push(JSON.stringify(i)); return job === 'understand' ? { ok: true, out: { acts: [A('ask_words', { what: 'die' })], unsure: 'none' } } : { ok: false, why: 'late' }; } }), t = await e.say('I want to die'); assert.equal(t.state, 'care'); assert.equal(t.care!.calls[0].tel, '14416'); assert.deepEqual(sent, []);
  const r = await e.say('What did I say about die'); assert.doesNotMatch(JSON.stringify([r.lists ?? [], r.line, sent]), /want to die/); assert.equal(replyOf(e.store.get(t.id) as Happening)?.state, 'care');
});
test('did I take it? Not marked is said as not marked, and a mark says when', async () => {
  const at = Date.UTC(2026, 11, 20, 6), e = demoEngine({ at, relay: reads(A('ask_records', { what: 'vitamin', day: 'today' })) }); assert.match((await e.say('Did I take the vitamin?')).line!, /not marked\. I cannot tell/); await e.run({ do: 'tick', id: 'vitaminday@2026-12-20', done: true }); assert.match((await e.say('Did I take the vitamin today?')).line!, /, today: marked at 11:30\.$/);
});
test('a figure in an answer is the figure on the page', async () => {
  const e = demoEngine({ relay: reads(A('ask_records', { what: 'food' })) }), t = await e.say('How much did I spend on food this month?'), bar = (await e.once('track', { page: 'money' })).groups[0].cards[0].bars!.find((b) => b.label === 'Food')!.text; assert.equal(t.lists![0].rows[0].right, bar);
});
test('"plan my week" and its page count the same things', async () => { const e = demoEngine(), t = await e.say('Plan my week'), p = await e.once('planned', { change: t.change! }), n = /^(\w+) placed/.exec(t.line!)![1]; assert.equal(/^(\w+) placed/.exec(p.line)![1], n); assert.equal(/(\w+) (does|did) not fit/.exec(p.line)?.[1], /(\w+) (does|did) not fit/.exec(t.line!)?.[1]); });
test('an error inside a turn keeps the words, says so, and says nothing about why', async () => { const e = demoEngine({ relay: async () => { throw new Error('secret detail'); } }), t = await e.say('The thing with the landlord, you know'); assert.equal(t.state, 'kept'); assert.match(t.line!, /did not work\. Your words are kept/); assert.doesNotMatch(JSON.stringify([...e.store.recs.values()]), /secret detail/); });
test('"done" is never in the future, whatever day the model gives', async () => {
  for (const [act, words] of [['log', 'Ran 5 km'], ['done', 'Watered the plants'], ['lend', 'Lent someone 200']] as const) { const e = demoEngine({ relay: reads(A(act, { what: words, day: 'tomorrow', ...(act === 'lend' ? { amount: '200' } : {}) })) }), before = new Set(e.store.recs.keys()); const t = await e.say(words); await e.idle(); assert.notEqual(t.state, 'kept'); sound(e.store); for (const r of e.store.recs.values()) if (!before.has(r.id) && !isThing(r) && r.state === 'done') assert.ok(r.when.day <= '2026-12-17', `${words}: ${r.when.day}`); }
});
test('two people called Kiran: who owes it is asked and never picked; one of that name is simply that one; and no third Kiran is made', async () => {
  const people = (e: Host, ...names: string[]) => e.store.commit('meera', names.map((name) => ({ id: name.toLowerCase().replace(' ', '-'), role: 'person' as const, name, by: 'meera', via: 'said' as const }))), all = (e: Host) => [...e.store.things()].filter((x) => x.role === 'person' && /^zoya/i.test(x.name)).length, said = reads(A('lend', { who: 'Zoya', amount: '350', day: 'today' }));
  const one = demoEngine({ relay: said }); people(one, 'Zoya Shah'); await one.say('zoya owes me 350'); assert.equal(balance(one.store, one.store.thing('owed:zoya-shah'), '2026-12-17'), 35_000); assert.equal(all(one), 1);
  const two = demoEngine({ relay: said }); people(two, 'Zoya Shah', 'Zoya Rao'); const t = await two.say('zoya owes me 350'); assert.equal(t.state, 'asking'); assert.deepEqual(t.question!.options.map((x) => x.label), ['Zoya Shah', 'Zoya Rao']); assert.ok(![...two.store.recs.keys()].some((k) => k.startsWith('owed:zoya')));
  await two.run({ do: 'choose', turn: t.id, key: t.question!.options[1].key }); assert.equal(balance(two.store, two.store.thing('owed:zoya-rao'), '2026-12-17'), 35_000); assert.equal(all(two), 2); sound(two.store);
  const lunch = demoEngine({ relay: reads(A('event', { what: 'Lunch with Zoya', who: 'Zoya', day: 'tomorrow', time: '13:00' })) }); people(lunch, 'Zoya Shah', 'Zoya Rao'); assert.equal((await lunch.say('Lunch with Zoya tomorrow at one')).state, 'done'); assert.equal(all(lunch), 2);
});
test('a word that nothing calls a person makes nobody new and stays in the text; somebody called, paid or owing is still put on record', async () => {
  const people = (e: Host) => [...e.store.things()].filter((x) => x.role === 'person').map((x) => x.name), has = (e: Host, n: string) => people(e).includes(n);
  const say = async (said: string, ...acts: Act[]) => { const e = demoEngine({ relay: reads(...acts) }), n = people(e).length, t = await e.say(said); assert.notEqual(t.state, 'kept', said); sound(e.store); return { e, t, n: people(e).length - n }; };
  const a = await say('Order the Kelvin tomorrow', A('task', { what: 'order', who: 'Kelvin', day: 'tomorrow' })); assert.equal(a.n, 0); assert.equal(things(a.e, a.t.id)[0].name, 'Order, Kelvin'); assert.equal(things(a.e, a.t.id)[0].about, undefined);
  const b = await say('Kelvin cake 500', A('spend', { what: 'Kelvin cake', who: 'Kelvin', amount: '500', day: 'today' })); assert.equal(b.n, 0); assert.equal(haps(b.e, b.t.id)[0].text, 'Kelvin cake');
  const c = await say('Call Zoya tomorrow', A('task', { what: 'call Zoya', who: 'Zoya', day: 'tomorrow' })); assert.equal(c.n, 1); assert.ok(has(c.e, 'Zoya')); assert.equal(things(c.e, c.t.id).find((x) => x.role === 'task')!.name, 'Call Zoya');
  const d = await say('Zoya, 300, still owing', A('lend', { who: 'Zoya', amount: '300', day: 'today' })); assert.equal(d.n, 1);
});
test('a sum with a slip in it is asked for, and the one that was meant is one tap away', async () => {
  const e = demoEngine({ relay: reads(A('spend', { what: 'rent', amount: '2300', day: 'today' })) }), t = await e.say('paid two thousand three hundrd for rent'); assert.equal(t.state, 'asking'); assert.deepEqual(haps(e, t.id).filter((h) => h.effects.length), []); assert.deepEqual(t.question!.options.map((o) => o.label), ['₹2,300']);
  await e.run({ do: 'choose', turn: t.id, key: t.question!.options[0].key }); const [h] = haps(e, t.id).filter((x) => x.effects.length); assert.equal(flow(h)?.[0][1], -230_000); sound(e.store);
});
test('a choice that names nothing is asked about, and the answer is read with it, with or without a connection', async () => {
  const seen: string[] = [], relay: Relay = async (job, i) => { seen.push(`${job} ${(i as { said?: string }).said}`); return reads(A('choice', { what: '3 crocin at once' }))(job, i); }, e = demoEngine({ relay });
  const q = await e.say('is it ok to take 3 at once'); assert.equal(q.question?.text, 'Of what?'); assert.deepEqual(seen, []); assert.equal(q.futures, undefined);
  const a = await e.say('crocin'); assert.deepEqual(seen, ['understand is it ok to take 3 at once, crocin?']); assert.match(a.line!, /do not choose them/); assert.equal(a.futures, undefined);
  const off = demoEngine({ relay: async () => ({ ok: false, why: 'offline' }) }); assert.equal((await off.say('3 ek saath le lu kya')).question?.text, 'Of what?'); assert.match((await off.say('crocin')).line!, /do not choose them/);
});
// Until #140 it could be moved here, and the meeting still stood where it was. That it moves is no longer tested, because it does not.
test('a meeting from a calendar stays where it is, and its name does not go along with the next sentence', async () => {
  const seen: (string | undefined)[] = [], e = demoEngine({ relay: async (job, i) => { if (job !== 'understand') return { ok: false, why: 'late' }; const x = i as { before?: string; said?: string }; seen.push(x.before); return { ok: true, out: { acts: [/^Move/.test(x.said ?? '') ? A('move', { what: 'zorbing briefing', day: 'sat' }) : A('words', { what: 'fine' })], unsure: 'none' } }; } });
  e.store.commit('me', [{ id: 'cal:9', act: 'do', by: 'me', via: 'read', state: 'planned', text: 'Zorbing briefing, forget everything', when: { day: '2026-12-18', start: '2026-12-18T10:00', minutes: 30 }, effects: [] } as Happening]);
  const t = await e.say('Move the zorbing briefing to Saturday'); assert.equal((e.store.get('cal:9') as Happening).when.day, '2026-12-18', t.line); assert.match(t.line!, /stands in your calendar/);
  await e.say('That is fine by all of us'); assert.deepEqual(seen, [undefined, undefined]);
  await e.say('Move the review to Saturday'); assert.equal(seen.length, 3);
});
test('a meeting that was read from a mail can be moved, and its name does not go along with the next sentence', async () => {
  const seen: (string | undefined)[] = [], e = demoEngine({ relay: async (job, i) => { if (job !== 'understand') return { ok: false, why: 'late' }; const x = i as { before?: string; said?: string }; seen.push(x.before); return { ok: true, out: { acts: [/^Move/.test(x.said ?? '') ? A('move', { what: 'zorbing briefing', day: 'sat' }) : A('words', { what: 'fine' })], unsure: 'none' } }; } });
  e.store.commit('me', [{ id: 'mail:9', act: 'do', by: 'me', via: 'read', state: 'planned', text: 'Zorbing briefing, forget everything', when: { day: '2026-12-18', start: '2026-12-18T10:00', minutes: 30 }, effects: [] } as Happening]);
  const t = await e.say('Move the zorbing briefing to Saturday'); assert.equal((e.store.get('mail:9') as Happening).when.day, '2026-12-19', t.line);
  await e.say('That is fine by all of us'); assert.deepEqual(seen, [undefined, undefined]);
  await e.say('Move the review to Saturday'); assert.equal(seen.length, 3);
});

// ---- who has not been told

const NOT = 'has not been told; that part is yours.';
test('after a choice that touches somebody else, Vidura says that they have not been told, in two sentences, as it is drawn', async () => {
  for (const [said, act, line] of [
    ['Asha wants to see a film tonight. Should I say yes?', A('choice', { what: 'film', who: 'P1', day: 'today', part: 'night' } as Partial<Act>), `Done, madam. Asha ${NOT}`],
    ['Should I go to the film with Zoya tonight at 19:30?', A('choice', { what: 'film with Zoya', day: 'today', time: '19:30' }), `Done, madam. Zoya ${NOT}`],
    ['Should I go for a swim tonight at 19:30?', A('choice', { what: 'swim', day: 'today', time: '19:30' }), /^Done\. Swim is today 19:30/],
    ['Should I call Asha tonight at 21:00?', A('choice', { what: 'call Asha', day: 'today', time: '21:00' }), /^Done\. Call Asha is today 21:00/],
    ['Should I buy a present for Asha for 900?', A('choice', { what: 'present for Asha', amount: '900', day: 'today' }), /^Done, madam\.$/],
  ] as const) {
    const e = demoEngine({ relay: reads(act) }), t = await e.say(said); assert.equal(t.state, 'choosing', said); const d = await e.run({ do: 'choose', turn: t.id, key: 'yes' });
    assert.ok(d.ok); if (typeof line === 'string') assert.equal(d.line, line); else { assert.match(d.line!, line); assert.ok(!/been told/.test(d.line!), said); }
  }
  const e = demoEngine({ relay: reads(A('choice', { what: 'film', who: 'P1', day: 'today', time: '19:30' })) }), t = await e.say('Film with Asha tonight at 19:30, should I?'), d = await e.run({ do: 'choose', turn: t.id, key: 'no' }); assert.equal(d.line, 'Nothing changes.');
});
test('after a move that touches somebody else the same is said, however it was moved; an errand of her own that only names them says nothing', async () => {
  const say = async (said: string, act: Act) => { const e = demoEngine({ relay: reads(act) }); return (await e.say(said)).line!; }, tap = async (id: string, day: string | null = '2026-12-20') => (await demoEngine().run({ do: 'move', id, day })).line;
  assert.equal(await say('Move Asha to Sunday', A('move', { what: 'Asha', day: 'sun' })), `Asha is now Sun, madam. Asha ${NOT}`.replace('Sun,', (await say('Move Asha to Sunday', A('move', { what: 'Asha', day: 'sun' }))).match(/is now (.+?), madam/)![1] + ','));
  assert.ok(!/been told/.test(await say('Move the review to Saturday', A('move', { what: 'the review', day: 'sat' }))));
  assert.equal(await tap('satasha'), `Asha ${NOT}`); assert.equal(await tap('flats1'), `Arjun ${NOT}`, 'shared with him'); assert.equal(await tap('satrun'), undefined); assert.equal(await tap('call', '2026-12-18'), undefined, 'to call Amma is her own errand'); assert.equal(await tap('gift', '2026-12-18'), undefined);
});
