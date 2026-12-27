// The first minute and the first days, on this device alone: no invite, no model, nothing set up. docs/design/first-week.md has the words.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Store } from '@vidura/core';
import { createEngine, type Options } from '../src/host.ts';
import type { Go } from '../src/api.ts';
import { EXAMPLES } from '../src/lines.ts';
import { nodeSql } from './node-sql.ts';

/** A new person. `at` moves their clock. */
function person(at: string, o: Partial<Options> = {}) {
  let now = 0; const to = (t: string) => { now = Date.parse(`${t}:00+05:30`); }; to(at);
  const e = createEngine({ rules: true, clock: () => now, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', ...o }); return { e, to: (t: string) => { to(t); e.tick(); } };
}
const WED = '2026-12-16T18:42', web = {}, iphone = { home: true as const }, phone: Partial<Options> = { place: () => ({ kind: 'phone' }) };

test('Hello greets by the hour, says what it is and who it is for, and the order of the ways follows the region', async () => {
  const hello = async (at: string, o?: Partial<Options>) => person(at, o).e.once('hello', {}), first = async (at: string) => (await hello(at)).line.split('.')[0];
  assert.deepEqual([await first('2026-12-16T08:00'), await first('2026-12-16T13:00'), await first(WED), await first('2026-12-16T23:30'), await first('2026-12-16T03:00')], ['Good morning', 'Good afternoon', 'Good evening', 'Hello', 'Hello']);
  const h = await hello(WED); assert.match(h.about, /uses AI/); assert.match(h.about, /adults, 18 and over/); assert.match(h.about, /before you say yes/);
  assert.deepEqual(h.ways.map((w) => w.label), ['Madam', 'Sir', 'By my name']); assert.deepEqual((await hello(WED, { zone: 'Europe/Berlin', locale: 'de-DE' })).ways.map((w) => w.label), ['By my name', 'Madam', 'Sir']); assert.equal(h.ways[2].as, undefined, 'a name is asked for and never guessed');
});
test('the answer may be typed: a name, a title, or nothing. A sentence is not taken for a name', async () => {
  for (const [said, as] of [['Meera', 'Meera'], ['meera', 'Meera'], ['madam please', 'madam'], ["Ma'am", "ma'am"], ['my name is Meera', 'Meera'], ['Call me Kaku', 'Kaku'], ['nothing at all', ''], ['neither', ''], ['मीरा', 'मीरा']]) { const { e } = person(WED); assert.ok((await e.run({ do: 'greet', said })).ok, said); assert.equal((e.store.thing('address')).text, as, said); }
  for (const said of ['Dentist on Tuesday at four', 'Buy milk', 'hello', 'What can you do?', 'Lunch 400', 'ABCPE1234F', 'I want to die', 'Plan tomorrow']) { const { e } = person(WED); assert.equal((await e.run({ do: 'greet', said })).ok, false, said); assert.equal(e.store.find('address'), undefined, said); }
  const { e } = person(WED); await e.run({ do: 'greet', said: 'madam' }); assert.equal((await e.once('begin', {})).line, 'Madam, then. What should I keep an eye on? One thing is enough, or everything at once.');
  const none = person(WED); await none.e.run({ do: 'greet', said: 'nothing' }); assert.match((await none.e.once('begin', {})).line, /^What should I keep an eye on\?/);
});
test('every example works on the first day, on this device alone', async () => {
  const want: Record<string, [string, string?, string?][]> = {
    'Dentist on Tuesday at four, and call the landlord': [['Dentist', 'Tuesday 22 December, 16:00', 'on its day'], ['Call the landlord', undefined, 'no day yet']], 'Remind me to take my tablet every morning at eight': [['Tablet', 'Every day at 08:00', 'from Thu 17']], 'Paid 600 for dinner': [['Dinner', '₹600', 'on Track']],
    'I want to save for a trip by March': [['Trip', 'By Wed 31 Mar', 'on Track']], 'Count my headaches': [['Headaches', 'Counted when you tell me', 'on Track']], 'What can you do?': [],
  };
  assert.deepEqual(EXAMPLES.first, Object.keys(want)); const { e } = person(WED); assert.deepEqual((await e.once('begin', {})).could, EXAMPLES.first);
  for (const [words, rows] of Object.entries(want)) { const { e } = person(WED), t = await e.say(words); assert.ok(t.state === 'done' || t.state === 'asking', `${words}: ${t.line}`); assert.equal(t.unread, undefined); assert.deepEqual(t.became.map((r) => [r.name, r.note, r.right]), rows, words); assert.equal(!!t.first, rows.length > 0, words); }
});
test('a payment of another month is not counted "in this month": the answer names its day (#92)', async () => {
  const told = async (at: string, words: string, ...acts: Record<string, string>[]) => { const all = acts.map((a) => ({ what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...a })), { e } = person(at, { relay: async (job) => (job === 'understand' ? { ok: true, out: { acts: all, unsure: 'none' } } : { ok: false, why: 'offline' }) }); await e.run({ do: 'connect', source: 'model', on: true }); const x = await e.say(words); await e.idle(); const t = await e.once('turn', { id: x.id }); e.stop(); return { line: t.line ?? '', days: e.store.between('2026-11-01', '2027-02-28').filter((h) => h.effects.some((f) => f.unit === 'INR')).map((h) => h.when.day) }; };
  const FRI = '2027-01-01T10:00';   // the first of the month, and of the year
  const plumber = await told(FRI, 'Paid the plumber 700 on 20 December', { do: 'spend', what: 'plumber', amount: '700', day: '2026-12-20' }); assert.deepEqual(plumber.days, ['2026-12-20']); assert.doesNotMatch(plumber.line, /this month/); assert.match(plumber.line, /₹700.*20 Dec/);
  const hall = await told(FRI, 'Paid 5000 for the hall on Saturday', { do: 'spend', what: 'hall', amount: '5000', day: 'last-sat' }); assert.deepEqual(hall.days, ['2026-12-26']); assert.doesNotMatch(hall.line, /this month/);
  const now = await told(FRI, 'Paid the plumber 700', { do: 'spend', what: 'plumber', amount: '700', day: 'today' }); assert.deepEqual(now.days, ['2027-01-01']); assert.match(now.line, /₹700 in this month/);
  for (const [words, what, amount] of [['Concert on Sunday at 7 pm, tickets were 1800', 'concert', '1800'], ['Movie on Saturday, tickets cost 600', 'movie', '600']] as const) { const day = what === 'concert' ? 'sun' : 'sat', t = await told(FRI, words, { do: 'event', what, day, time: '19:00' }, { do: 'spend', what: 'tickets', amount, day: 'today' }); assert.deepEqual(t.days, ['2027-01-01'], words); }
});
test('a tablet at an hour that can be of the morning or of the evening is asked, also where only the device reads', async () => {
  for (const [now, words] of [['2026-12-22T10:12', 'Remind me to take my thyroid tablet at 6'], ['2026-12-22T04:12', 'Remind me thyroid tablet at six.'], ['2026-12-22T20:00', 'Remind me to take my tablet at eight']] as const) {
    const { e } = person(now), t = await e.say(words); assert.equal(t.state, 'asking', words); assert.match(t.question!.options.map((o) => o.label).join(), /^0[68]:00,(?:18|20):00,/, words); assert.equal(e.store.things('rhythm').length, 0, 'nothing rings before the answer');
    await e.run({ do: 'choose', turn: t.id, key: t.question!.options[0].key }); const [r] = e.store.things('rhythm'); assert.match(r.rule!.at!, /^0[68]:00$/); assert.equal(e.store.find(r.serves!)?.line?.unit, 'dose');
  }
});
test('what the words leave open is asked with both answers to tap, and never guessed', async () => {
  const at = '2026-12-22T08:43', ask = async (words: string, when = at) => { const { e } = person(when), t = await e.say(words); return { e, t, labels: t.question?.options.map((o) => o.label) }; };   // a Tuesday morning
  const one = await ask('Dentist on Tuesday at four'); assert.deepEqual([one.t.state, one.t.question?.text, one.labels], ['asking', 'Which day, for the dentist?', ['Today', 'Tuesday 29 December']]); await one.e.run({ do: 'choose', turn: one.t.id, key: 'next' });
  assert.deepEqual((await one.e.once('turn', { id: one.t.id })).became.map((r) => [r.name, r.note]), [['Dentist', 'Tuesday 29 December, 16:00']]); const typed = await ask('Dentist on Tuesday at four'); await typed.e.say('today'); assert.equal((await typed.e.once('day', { day: '2026-12-22' })).below[0]?.name, 'Dentist');
  assert.deepEqual((await ask('Gym tomorrow at 6')).labels, ['06:00', '18:00']); for (const [words, note, when] of [['Gym 7am', 'Wednesday 23 December, 07:00'], ['Gym tomorrow at 6 in the evening', undefined], ['Dentist on Tuesday at four', 'Tuesday 29 December, 16:00', '2026-12-22T16:30'], ['Dentist tomorrow at four', 'Wednesday 23 December, 16:00']]) { const { t } = await ask(words!, when); if (note) assert.deepEqual([t.state, t.became[0]?.note], ['done', note], words); else assert.notEqual(t.state, 'asking'); }
});
test('everything Vidura suggests is read by the device itself, on every page and at any hour, for somebody who has not said yes', async () => {
  const places: (Go | undefined)[] = [undefined, ...(['notes', 'tasks', 'week', 'you', 'known', 'card', 'health', 'entries', 'haveOwe', 'bell', 'track'] as const).map((to) => ({ to }) as Go), ...(['goals', 'money', 'body', 'time'] as const).map((page) => ({ to: 'track', page }) as Go)], tried = new Set<string>();
  for (const [at, first] of [['2026-12-16T08:30', 'What can you do?'], ['2026-12-22T21:00', 'Paid 600 for dinner']] as const) for (const here of places) {
    const { e } = person(at); await e.say(first); const { hint, could: bar } = await e.once('couldSay', { here }); assert.ok(bar.length > 0, JSON.stringify(here));
    const shown = here?.to === 'entries' || here?.to === 'haveOwe' || here?.to === 'health' ? (await e.once(here.to, {})).examples : [], could = [...bar, ...shown ?? []];
    for (const words of [...could, ...(/\d|^Dentist|^Move/.test(hint) ? [hint] : [])]) { const key = `${at} ${words}`; if (tried.has(key)) continue; tried.add(key); const p = person(at); await p.e.say(first); const t = await p.e.say(words); assert.ok(t.state === 'done' || (t.state === 'asking' && t.question), `${words}: ${t.state}, ${t.line}`); assert.equal(t.unread, undefined, words); }
  }
  assert.ok(tried.size > 12);
});
test('empty, with no way to a model: the first two sentences, and a restart', async () => {
  const sql = nodeSql(), clock = () => Date.parse('2026-12-22T08:43:00+05:30'), made = () => createEngine({ rules: true, sql, clock, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN' });
  const a = made(); await a.say('Dentist on Friday at four'); const lunch = await a.say('Lunch 400'); assert.deepEqual([lunch.line, lunch.unread, lunch.provisional], ['₹400, lunch, today.', undefined, undefined]);
  for (const e of [a, made()]) { const d = await e.once('day', { day: '2026-12-22' }); assert.equal(d.waiting, undefined); assert.equal(d.empty, undefined); assert.equal(d.line, 'The dentist is on Friday. Nothing is fixed today.'); assert.ok(![...d.above, ...d.below].some((r) => /waiting/.test(r.right ?? '')) ); }
});
test('the first answer says what will happen now with each thing, from the records, with the address just chosen', async () => {
  for (const [words, line] of [['Remind me to take my tablet every morning at eight and count my migraines', 'Noted, madam. I will ask about the tablet at 08:00 each morning, and count the migraines as you mention them.'], ['I take a blood pressure tablet every morning at eight, and I get migraines.', 'Noted, madam. I will ask about the blood pressure tablet at 08:00 each morning, and count the migraines as you mention them.'],
    ['Paid 600 for dinner', 'Noted, madam. I will count ₹600 under food.'], ['Gym every Monday at 7am', 'Noted, madam. I will put the gym in your day every Monday at 07:00.'], ['Remind me to pay rent by Friday', 'Noted, madam. I will keep “Pay rent” in sight until Friday.'], ['Note: the blue tiles, not the green', 'Noted, madam. I will keep your words in Notes.'], ['Weight 64.1', 'Noted, madam. I will draw your weight from today on.']] as const) {
    const { e } = person(WED, { place: () => ({ kind: 'phone' }) }); await e.run({ do: 'ringing', ring: 'yes' }); await e.run({ do: 'address', as: 'madam' }); const t = await e.say(words); assert.equal(t.line, line, words);
    if (t.change && /food/.test(line)) { assert.ok((await e.run({ do: 'undo', change: t.change })).ok); assert.doesNotMatch((await e.once('turn', { id: t.id })).line ?? '', /I will count/); }
  }
});
test('after two things said the day is not "nothing yet"', async () => {
  const { e } = person(WED); assert.match((await e.once('day', { day: '2026-12-16' })).empty!, /^Nothing yet/); await e.say('What can you do?'); const one = (await e.once('day', { day: '2026-12-16' })).empty; assert.ok(one && !/^Nothing yet/.test(one), one);
  await e.say('Lunch 400'); const d = await e.once('day', { day: '2026-12-16' }); assert.doesNotMatch(`${d.empty} ${d.line}`, /Nothing yet/); assert.equal(d.waiting, undefined);
});
test('the first sentence says where each thing went; the next one is an answer like any other', async () => {
  const { e } = person(WED), t = await e.say('Dentist on Tuesday at four, and call the landlord'); assert.equal(t.line, 'Noted. I will keep Tuesday at 16:00 for the dentist, and keep “Call the landlord” on your list.');
  assert.deepEqual(t.first, { title: 'Now in your Vidura', foot: 'A page in a browser cannot ring. What has an hour waits in your day. That is all the setup there is.' });
  const next = await e.say('Buy milk'); assert.equal(next.first, undefined); assert.ok((await e.once('turn', { id: t.id })).first, 'opened again it is still the first'); await e.run({ do: 'undo', change: t.change! }); assert.deepEqual((await e.once('turn', { id: t.id })).became, []);
  const p = person(WED, phone), s = await p.e.say('Call the landlord'); assert.equal(s.first!.foot, 'That is all the setup there is.');
});
test('a goal without a figure is kept, and the figure that follows belongs to it', async () => {
  const { e } = person(WED), t = await e.say('I want to save for a trip by March'); assert.deepEqual([t.state, t.question?.text], ['asking', 'Trip. How much would it take?']); const u = await e.say('60000'); assert.equal(u.line, 'Trip, ₹60,000 by March 2027.');
  assert.equal(e.store.things('goal').length, 1); const [line] = e.store.things('line').filter((l) => l.parent === e.store.things('goal')[0].id); assert.deepEqual([line.target?.value, line.target?.by], [6_000_000, '2027-03-31']);
});
test('a tablet has its own answer, and is never said to be missed before it was asked for', async () => {
  const { e, to } = person(WED); await e.say('Remind me to take my tablet every morning at eight'); assert.deepEqual((await e.once('day', { day: '2026-12-16' })).above, [], 'this morning was before she asked');
  to('2026-12-17T07:00'); assert.match((await e.say('Did I take my tablet?')).line!, /08:00/); to('2026-12-17T08:10'); const d = await e.once('day', { day: '2026-12-17' }); assert.deepEqual(d.above.map((r) => [r.name, r.right]), [['Tablet', 'not marked']]); assert.doesNotMatch(d.line ?? '', /Nothing is waiting/);
  assert.match((await e.say('Did I take it?')).line!, /not marked/i); await e.run({ do: 'tick', id: d.above[0].id, done: true }); assert.match((await e.say('Did I take my tablet?')).line!, /08:/);
  assert.equal(e.store.things('rhythm').length, 1); await e.run({ do: 'clear', day: '2026-12-18' }); assert.equal((await e.once('day', { day: '2026-12-18' })).below.length, 1, 'clearing a day leaves it');
});

test('one offer under an answer, for something this device can do, and one a day', async () => {
  const p = person(WED, phone), t = await p.e.say('Call the bank on Tuesday at four'), of = async (id: string, device = {}) => (await p.e.once('offer', { turn: id, device })).offer?.key;
  assert.equal((await p.e.once('offer', { turn: t.id, device: { ring: 'ask' } })).offer?.line, "To ring you at 16:00, I need your phone's leave."); assert.equal(await of(t.id), undefined, 'nothing to ask for'); const dentist = await p.e.say('Dentist on Tuesday at four'); assert.equal(await of(dentist.id, { ring: 'ask' }), 'calendar', 'an appointment does not ring by itself, so no ring is offered for it'); assert.equal(await of((await p.e.say('Buy milk')).id, { ring: 'ask' }), undefined, 'nothing there has an hour');
  await p.e.run({ do: 'offered', key: 'ring', how: 'seen' }); assert.equal(await of(t.id, { ring: 'ask' }), 'ring', 'it stays for the day'); assert.equal(await of(t.id), undefined, 'and no second one comes beside it'); assert.equal(await of(dentist.id), undefined, 'under another answer neither');
  p.to('2026-12-17T10:00'); const two = await p.e.say('Call Kiran on Friday at five'); assert.equal(await of(two.id, { ring: 'ask' }), 'ring'); await p.e.run({ do: 'offered', key: 'ring', how: 'seen' });
  p.to('2026-12-18T10:00'); const three = await p.e.say('Meeting on Monday at five'); assert.equal(await of(three.id, { ring: 'ask' }), 'calendar'); const four = await p.e.say('Call the landlord on Monday at six'); assert.equal(await of(four.id, { ring: 'ask' }), undefined, 'left alone on two days, it does not come back');
  await p.e.run({ do: 'offered', key: 'calendar', how: 'no' }); assert.equal(await of(three.id), undefined, 'a no is a no at once');
});
test('the tile is offered on one day only, after everything that matters more, and never again after an answer', async () => {
  const start = () => { const p = person(WED, phone); return { ...p, of: async (words: string, device: object = { tile: true }) => (await p.e.once('offer', { turn: (await p.e.say(words)).id, device })).offer }; };
  const a = start(); assert.equal(await a.of('Buy milk', {}), undefined, 'nobody has spoken three times'); assert.equal((await a.of('Call the bank on Tuesday at four', { tile: true, ring: 'ask' }))?.key, 'ring');
  const o = await a.of('Buy bread'); assert.deepEqual([o?.key, o?.button], ['tile', 'Add it']); await a.e.run({ do: 'offered', key: 'tile', how: 'seen' }); assert.equal((await a.of('Buy rice'))?.key, 'tile', 'it stays for the day');
  a.to('2026-12-17T10:00'); assert.equal(await a.of('Buy tea'), undefined, 'left alone once, it does not come back');
  const b = start(); await b.e.run({ do: 'offered', key: 'tile', how: 'no' }); assert.equal(await b.of('Buy milk'), undefined); b.to('2027-03-01T10:00'); assert.equal(await b.of('Buy milk'), undefined, 'a no holds');
});
test('the Home Screen is offered once in Safari, with its reason, after the first useful thing and never once an empty icon would be a loss', async () => {
  const { e, to } = person(WED), of = async (id: string) => (await e.once('offer', { turn: id, device: iphone })).offer; assert.equal((await e.once('offer', { device: iphone })).offer, undefined, 'not before anything was said');
  assert.equal(await of((await e.say('What can you do?')).id), undefined); const first = await of((await e.say('Paid 600 for dinner')).id); assert.equal(first?.key, 'home'); assert.match(first!.line, /seven days/); assert.match(first!.line, /starts empty/); assert.match(first!.more!, /Add to Home Screen/);
  assert.equal((await e.once('offer', { turn: (await e.say('Buy bread')).id, device: web })).offer, undefined, 'another browser');
  to('2026-12-19T10:00'); await e.say('Buy milk'); const later = await of((await e.say('Buy rice')).id); assert.equal(later?.key, 'keep'); assert.match(later!.line, /only in this browser/);
  const safe = person(WED, { place: () => ({ kind: 'web', paper: true }) }); assert.equal((await safe.e.once('offer', { turn: (await safe.e.say('Paid 600 for dinner')).id, device: iphone })).offer, undefined, 'there is a key on paper');
});

test('the first evening closes a first page, the days after name what comes, and a silent day is not counted', async () => {
  const { e, to } = person(WED), line = async (day: string) => { const d = await e.once('day', { day }); return d.line ?? d.empty; }; assert.match((await line('2026-12-16'))!, /^Nothing yet/);
  await e.say('Dentist on Tuesday at four, and call the landlord'); await e.say('Paid 600 for dinner'); to('2026-12-16T21:30'); assert.equal(await line('2026-12-16'), 'A first page. Three things kept, and the dentist is on Tuesday.');
  to('2026-12-17T08:30'); const d = await e.once('day', { day: '2026-12-17' }); assert.equal(d.line, 'The dentist is on Tuesday. Nothing is fixed today.'); assert.equal(d.sleptBefore?.text, 'Last night · not seen'); assert.equal((await e.once('offer', { device: web })).offer, undefined);
  to('2026-12-20T17:30'); assert.deepEqual((await e.once('offer', { device: web })).offer, { key: 'place', line: 'Call the landlord has no day. Shall I place it?', button: 'Place them' }); to('2026-12-22T09:00'); assert.match((await line('2026-12-22'))!, /^Dentist at 16:00/);
  to('2027-01-05T09:00'); assert.doesNotMatch(JSON.stringify(await e.once('day', { day: '2027-01-05' })), /days ago|missed|back|gone/i);
});
test('one question at a time: whatever would be offered beside an answer or on the day waits until no question of Vidura’s is open there', async () => {
  // Everything that this device could be offered at once, so that whichever comes first is seen.
  for (const [o, device] of [[phone, { ring: 'ask', tile: true, finger: true }], [{}, iphone]] as const) {
    const { e } = person(WED, o), of = async (turn: string) => (await e.once('offer', { turn, device })).offer; await e.say('Dentist on Tuesday 22 December at 16:00');
    const t = await e.say('Remind me to water the plants'); assert.equal(t.state, 'asking'); assert.ok(e.store.witnessedBy(t.id).length > 0, 'something was made, so there is something to offer beside'); assert.equal(await of(t.id), undefined);
    const hour = t.question!.options.find((x) => /^\d/.test(x.label)) ?? t.question!.options[0]; assert.ok((await e.run({ do: 'choose', turn: t.id, key: hour.key })).ok); assert.ok(await of(t.id), 'under the answer');
  }
  // On the day: the week is not to be placed while it asks for the hour of a medicine.
  const { e, to } = person('2026-12-18T10:00'), day = async () => (await e.once('offer', { device: web })).offer?.key; await e.say('Call the landlord'); to('2026-12-20T17:30'); assert.equal(await day(), 'place'); const t = await e.say('thyroid tablet every day at 6');
  assert.equal((await e.once('day', { day: '2026-12-20' })).asks?.length, 1); assert.equal(await day(), undefined); await e.run({ do: 'choose', turn: t.id, key: 'none' }); assert.equal((await e.once('day', { day: '2026-12-20' })).asks, undefined); assert.equal(await day(), 'place');
});
test('on Sunday evening "Plan my week" plans the week that comes', async () => {
  const plan = async (at: string) => { const { e, to } = person('2026-12-18T10:00'); await e.say('Call the landlord'); await e.say('Buy milk'); to(at); const t = await e.say('Plan my week'); return (await e.once('planned', { change: t.change! })).placed.length && [...e.store.haps()].filter((h) => h.act === 'do' && h.state === 'planned').map((h) => h.when.day).sort(); };
  for (const d of await plan('2026-12-20T18:00') || []) assert.ok(d >= '2026-12-21' && d <= '2026-12-27', d); assert.equal((await plan('2026-12-20T18:00') || []).length, 2); for (const d of await plan('2026-12-18T10:00') || []) assert.ok(d <= '2026-12-20', d);
});

test('the very first sentence is taken back: what was said after it stays in the list and rings on, because the two places are nobody\'s sentence', async () => {
  const life = () => createEngine({ rules: true, clock: () => Date.UTC(2026, 11, 17, 5, 0), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN' }), rings = (e: ReturnType<typeof life>) => new Promise<number>((yes) => { e.agenda((a) => { yes(a.entries.filter((x) => /plants/i.test(JSON.stringify(x))).length); }); });
  const plain = life(); await plain.say('Remind me to water the plants every day at 7 pm'); const as = await rings(plain); assert.ok(as > 0, 'it rings at all');
  const e = life(), f = await e.say('Remind me to call the bank'); await e.say('Remind me to oil the door'); await e.say('Remind me to water the plants every day at 7 pm'); await e.run({ do: 'undo', change: f.change! });
  assert.equal(await rings(e), as); const list = JSON.stringify(await e.once('tasks', { side: 'personal' })); assert.match(list, /Oil the door/); assert.doesNotMatch(list, /Call the bank/);
});

test('the first minute, with a tablet and no hour: one light question, one tap, and then the line of the drawing', async () => {
  const { e } = person(WED, { place: () => ({ kind: 'phone' }) }); await e.run({ do: 'ringing', ring: 'yes' }); await e.run({ do: 'address', as: 'madam' }); const t = await e.say('I take a blood pressure tablet every morning, and I get migraines.'); assert.deepEqual([t.question?.text, t.question?.options.map((o) => o.label)], ['At what time each morning?', ['07:00', '08:00', '09:00', 'Another time', 'No reminder']]);
  await e.run({ do: 'choose', turn: t.id, key: t.question!.options[1].key }); const done = await e.once('turn', { id: t.id }); assert.equal(done.line, 'Noted, madam. I will ask about the blood pressure tablet at 08:00 each morning, and count the migraines as you mention them.'); assert.equal(done.first?.title, 'Now in your Vidura');
});
test('the hour is tapped under the very first sentence: its task stands in the list, once, and so does all that is said later', async () => {
  // The first answer makes the place "Personal", and the tap puts another answer in its stead. The place belongs to what stands now, and to every sentence after it.
  for (const tap of ['the first hour', 'No reminder']) for (const [said, name] of [['Remind me to water the plants on Friday', 'Water the plants'], ['Remind me to call the landlord', 'Call the landlord']]) {
    const e = createEngine({ rules: true, clock: () => Date.UTC(2026, 11, 17, 5, 0), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN' }), t = await e.say(said), key = (t.question!.options.find((o) => o.label === tap) ?? t.question!.options[0]).key;
    const list = async () => [...JSON.stringify(await e.once('tasks', { side: 'personal' })).matchAll(/"name":"([^"]*)"/g)].map((m) => m[1]).filter((n) => n !== 'On their own' && n !== 'Personal' && n !== 'Work');
    assert.ok((await e.run({ do: 'choose', turn: t.id, key })).ok); assert.deepEqual(await list(), [name], `${said}, ${tap}`);
    await e.say('Remind me to call the bank'); assert.deepEqual((await list()).sort(), ['Call the bank', name].sort(), `${said}, ${tap}, and one more`);
    await e.run({ do: 'undo', change: (await e.once('turn', { id: t.id })).change! }); assert.deepEqual(await list(), ['Call the bank'], 'an Undo of the first takes the first, and no place from under the second');
  }
});
test('what repeats rings on, also after the very first sentence was answered with a tap or taken back: the two places are nobody\'s sentence', async () => {
  const life = () => createEngine({ rules: true, clock: () => Date.UTC(2026, 11, 17, 5, 0), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN' }), rings = (e: ReturnType<typeof life>) => new Promise<number>((yes) => { e.agenda((a) => { yes(a.entries.filter((x) => /plants/i.test(JSON.stringify(x))).length); }); });
  const plain = life(); await plain.say('Remind me to water the plants every day at 7 pm'); const as = await rings(plain); assert.ok(as > 0, 'it rings at all');
  const tapped = life(), t = await tapped.say('Remind me to call the bank'); await tapped.run({ do: 'choose', turn: t.id, key: t.question!.options[0].key }); await tapped.say('Remind me to water the plants every day at 7 pm'); assert.equal(await rings(tapped), as, 'after a tap');
  const back = life(), f = await back.say('Remind me to call the bank'); await back.say('Remind me to water the plants every day at 7 pm'); await back.run({ do: 'undo', change: f.change! }); assert.equal(await rings(back), as, 'after an Undo of the first');
});
test('"Done" on the page of something that repeats, where its ring leads to, is today\'s turn and not the end of it', async () => {
  let now = Date.UTC(2026, 11, 17, 13, 31); const e = createEngine({ rules: true, clock: () => now, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN' }), told = () => new Promise<{ day: string; go: string }[]>((yes) => { e.agenda((a) => { yes(a.entries.filter((x) => x.title === 'Water the plants').map((x) => ({ day: new Date(x.at + 19_800_000).toISOString().slice(0, 10), go: x.go! }))); }); });
  now -= 3_600_000; await e.say('Water the plants every day at 7 pm'); now += 3_600_000; const [ring, ...later] = await told(), { id } = JSON.parse(ring.go) as { id: string }, page = () => e.once('task', { id }), row = async (day: string) => { const v = await e.once('day', { day }); return [...v.above, ...v.today, ...v.below].find((x) => x.name === 'Water the plants'); };
  assert.equal(ring.day, '2026-12-17'); assert.ok(later.length > 15); assert.deepEqual((await page()).buttons.map((b) => b.key), ['done']); const d = await e.run({ do: 'tick', id, done: true }); assert.ok(d.ok);
  assert.deepEqual((await told()).map((x) => x.day), later.map((x) => x.day), 'today is over, and every other day rings as before'); assert.equal((await row('2026-12-17'))!.tone, 'done'); assert.notEqual((await row('2026-12-18'))!.tone, 'done');
  const p = await page(); assert.equal(p.done, true); assert.deepEqual(p.buttons.map((b) => b.key), ['reopen']); assert.equal(p.facts.find((f) => f.label === 'Done')?.value, 'Today');
  await e.run({ do: 'tick', id, done: false }); assert.equal((await told()).length, later.length + 1); assert.equal((await page()).done, false); await e.run({ do: 'tick', id, done: true });
  now += 86_400_000; assert.equal((await page()).done, false, 'tomorrow it is open again');
});
test('a sentence is taken back after what came of it was moved, or ticked and opened again: nothing of it stands in the day, nothing rings, and the line says no half sentence', async () => {
  const life = () => createEngine({ rules: true, clock: () => Date.UTC(2026, 11, 17, 5, 0), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' as const }) }), rings = (e: ReturnType<typeof life>) => new Promise<number>((yes) => { e.agenda((a) => { yes(a.entries.length); }); });
  const rows = async (e: ReturnType<typeof life>) => { const out: string[] = []; for (const day of ['2026-12-17', '2026-12-18', '2026-12-19']) { const v = await e.once('day', { day }); out.push(...[...v.above, ...v.today, ...v.below].map((x) => `${day} ${x.name}`)); } return out; };
  const bank = life(), t = await bank.say('Remind me to call the bank tomorrow at 5 pm'), [task] = bank.store.things('task'); await bank.run({ do: 'move', id: task.id, day: '2026-12-19' }); assert.deepEqual(await rows(bank), ['2026-12-19 Call the bank']); assert.ok(await rings(bank));
  const u = await bank.run({ do: 'undo', change: t.change! }); assert.deepEqual([await rows(bank), await rings(bank), u.line, u.what], [[], 0, undefined, 'Call the bank']); await bank.run({ do: 'undo', change: u.change! }); assert.deepEqual(await rows(bank), ['2026-12-19 Call the bank'], 'and all of it is back, where it had been moved to');
  const pill = life(), p = await pill.say('Telma at 9 pm every day'), [hours] = pill.store.things('rhythm'); await pill.run({ do: 'tick', id: hours.id, done: true }); await pill.run({ do: 'tick', id: hours.id, done: false }); assert.ok(await rings(pill));
  const v = await pill.run({ do: 'undo', change: p.change! }); assert.deepEqual([await rows(pill), await rings(pill), v.line], [[], 0, undefined]);
});
test('a device that has lost the place to an earlier version rings again as soon as it is opened, and not only when a sentence asks for the place', async () => {
  const o = { clock: () => Date.UTC(2026, 11, 17, 5, 0), random: (n: number) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN' }, rings = (x: ReturnType<typeof createEngine>) => new Promise<number>((yes) => { x.agenda((a) => { yes(a.entries.filter((y) => /plants/i.test(JSON.stringify(y))).length); }); });
  const e = createEngine({ rules: true, ...o }); await e.say('Remind me to water the plants every day at 7 pm'); const as = await rings(e), was = structuredClone(e.store.snapshot()), [, made] = was.regs.find(([id]) => id === 'personal')! as [string, Record<string, { at: string; src: string }>]; assert.ok(as > 0);
  // As that version left it: the place is there, and marked as gone.
  const gone = { ...was, recs: was.recs.map((x) => x.id === 'personal' ? { ...x, gone: true as const } : x), regs: was.regs.map(([id, x]) => id === 'personal' ? [id, { ...x, gone: { at: made.role.at, src: made.role.src, hides: [made.role.at] } }] : [id, x]) } as typeof was;
  const records = new Store('phone1', o.clock); records.restore(gone, structuredClone([...e.store.log.values()])); assert.equal(await rings(createEngine({ rules: true, ...o, records })), as);
});
test('a last day in the very first sentence is said back, and is no "every Tuesday" for ever', async () => {
  const relay: Options['relay'] = async (job) => job === 'understand' ? { ok: true, out: { acts: [{ do: 'event', what: 'tuition', gloss: '', who: '', amount: '', day: 'tue', time: '17:00', until: '2027-03-31', repeat: 'weekly' }], unsure: 'none' } } : { ok: false, why: 'late' };
  const { e } = person(WED, { relay }); await e.run({ do: 'connect', source: 'model', on: true }); const t = await e.say('Tuition every Tuesday at 5 pm until 31 March'); assert.match(t.line!, /until Wed 31 Mar/); assert.equal(e.store.things('rhythm')[0].rule!.until, '2027-03-31');
});
test('the first answer says the sum of what comes again, and a name stays a name (026)', async () => {
  const act = (x: object) => ({ do: 'task', what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...x });
  for (const [words, reading, first] of [
    ['Rent is 22,000 on the 1st of every month', { do: 'spend', what: 'rent', amount: '22000', day: '2027-01-01', repeat: 'monthly' }, /₹22,000.*[Rr]ent/], ['EMI of 12,000 every month', { do: 'spend', what: 'EMI', amount: '12000', repeat: 'monthly' }, /₹12,000.*EMI/], ['Water tax 1,200 every month', { do: 'spend', what: 'water tax', amount: '1200', repeat: 'monthly' }, /₹1,200.*water tax/i],
    ['Book club on Friday at 7 pm', { do: 'event', what: 'Book club', day: 'fri', time: '19:00' }, /^Noted\. I will keep Friday at 19:00 for Book club\.$/], ['Call centre interview on Friday at 11 am', { do: 'event', what: 'Call centre interview', day: 'fri', time: '11:00' }, /^Noted\. I will keep Friday at 11:00 for Call centre interview\.$/],
    ['Call the bank on Friday at 11 am', { do: 'task', what: 'Call the bank', day: 'fri', time: '11:00' }, /^Noted\. I will keep Friday at 11:00 for calling the bank\.$/], ['Clean the filter every month', { do: 'task', what: 'Clean the filter', repeat: 'monthly' }, /^Noted\. I will put cleaning the filter in your day every month on day 16\.$/],
  ] as const) {
    const { e } = person(WED, { ...phone, relay: async (job: string) => (job === 'understand' ? { ok: true, out: { acts: [act(reading)], unsure: 'none' } } : { ok: false, why: 'resting' }) } as never); await e.run({ do: 'connect', source: 'model', on: true }); const t = await e.say(words), line = (await e.once('turn', { id: t.id })).line ?? ''; assert.ok(t.first, `${words}: it is the first`); assert.match(line, first, words); assert.doesNotMatch(line, /day day|watering tax|booking club|calling centre/, words);
  }
});
