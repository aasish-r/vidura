// The one road (#192): what the model says is done as it says it, and nothing reads the sentence again. The model here is invented; what the real one says is measured in evals/road. Invented people. Sunday 27 December 2026.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Done } from '../../assistant/src/acting.ts';
import { createEngine } from '../src/host.ts';
import { onRecord } from '../src/medicine-card.ts';

const NOW = '2026-12-27T15:26:00+05:30';
async function life(o: { on?: boolean; why?: 'offline' | 'no'; shut?: true; ask?: true } = {}) {
  let next: unknown = { acts: [], sure: true }, now = Date.parse(NOW), why = o.why; const asked: { job: string; input: Record<string, string> }[] = [];
  const e = createEngine({ clock: () => now, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' as const }), ...(o.on === false ? {} : {}), ...(o.shut ? { medicines: false } : {}),
    relay: async (job, input) => { asked.push({ job, input: input as Record<string, string> }); return why ? { ok: false, why } : job === 'act' ? { ok: true, out: next } : { ok: false, why: 'late' }; } });
  if (!o.ask) await e.run({ do: 'connect', source: 'model', on: true }); await e.run({ do: 'ringing', ring: 'yes' });
  e.change(() => e.store.commit(e.ctx().w.me, [{ id: 'amma', role: 'person', name: 'Amma', by: 'vidura', via: 'said', made: '2026-12-20T09:00' }]));
  return { e, asked, wait: (m: number) => { now += m * 60_000; }, reach: (w?: 'offline') => { why = w; }, answers: (x: unknown) => { next = x; }, things: () => [...e.store.things()].map((t) => t.name), haps: () => [...e.store.haps()].filter((h) => h.act !== 'said'),
    async say(said: string, acts: Partial<Done>[], more: object = {}) { next = { acts, sure: true, ...more }; const t = await e.say(said); return e.once('turn', { id: t.id }); } };
}

test('the acts are carried out as they stand, whatever the sentence looks like', async () => {
  const l = await life(), t = await l.say('no 2 tickets, not today, I took nothing', [{ do: 'spend', what: 'Lunch', sum: '2*350' }, { do: 'task', what: 'Call the plumber', day: '2026-12-29' }]);
  assert.equal(t.state, 'done', t.line); assert.ok(l.haps().some((h) => h.effects.some((f) => f.n === -70_000)), 'two times 350 is worked out on the device'); assert.ok(l.things().includes('Call the plumber'));
  assert.equal(l.asked.length, 1); const { change } = t; assert.ok(change); await l.e.run({ do: 'undo', change: change! }); assert.ok(!l.things().includes('Call the plumber'), 'one Undo takes all of it back');
});
test('today and what is on record go along, and what was moved is the record behind its sign', async () => {
  const l = await life(); await l.say('dentist on Tuesday at 4', [{ do: 'event', what: 'Dentist', day: '2026-12-29', time: '16:00' }]);
  const t = await l.say('make it five', [{ do: 'move', id: 'T1', day: '2026-12-29', time: '17:00' }]), { input } = l.asked.at(-1)!;
  assert.match(input.now, /^Sun 2026-12-27, 15:26$/);  assert.match(input.open, /T1 Dentist, 2026-12-29 16:00/); assert.match(input.before, /They said: dentist on Tuesday at 4/);
  assert.equal(t.state, 'done', t.line); assert.deepEqual(l.haps().filter((h) => h.state === 'planned').map((h) => h.when.start), ['2026-12-29T17:00']);
});
test('a medicine is drawn as a card, whose it is with it, and nothing of it is on record before "Right"', async () => {
  const l = await life(), t = await l.say('telma for amma at 8 am', [{ do: 'med_set', name: 'Telma', times: ['08:00'], whose: 'P1' }]);
  assert.equal(t.state, 'asking'); assert.equal(t.medicines?.rows.length, 1); assert.deepEqual([t.medicines!.rows[0].now.name, t.medicines!.rows[0].now.whoName, t.medicines!.rows[0].now.times], ['Telma', 'Amma', ['08:00']]); assert.ok(!l.things().some((n) => /Telma/.test(n)));
  assert.ok((await l.e.run({ do: 'medicines', turn: t.id, rows: [{ key: 'm1' }] })).ok); assert.ok(l.things().includes("Amma's Telma"));
  await l.say('she has it at nine now', [{ do: 'med_set', id: 'M1', times: ['09:00'] }]); assert.match(l.asked.at(-1)!.input.medicines, /M1 Telma, for P1, 08:00/);
});
test('a dose is marked only when the model says that it was taken, and doubt marks nothing', async () => {
  const l = await life(), t = await l.say('telma 4 pm', [{ do: 'med_set', name: 'Telma', times: ['16:00'] }]); await l.e.run({ do: 'medicines', turn: t.id, rows: [{ key: 'm1' }] }); l.wait(40);
  const marks = () => l.haps().filter((h) => h.slot === '2026-12-27' && h.state === 'done').length, d = await l.say('half of it came up', [{ do: 'med_doubt', id: 'M1', what: 'Half of it came up' }]); assert.equal(marks(), 0); assert.match(d.line ?? '', /pharmacist/);
  await l.say('had it', [{ do: 'med_taken', id: 'M1' }]); assert.equal(marks(), 1);
});
test('taken and doubted in one sentence: that dose stays open, in either order, and only another medicine that was surely taken is marked', async () => {
  const both = async () => { const l = await life(), t = await l.say('two', [{ do: 'med_set', name: 'Telma', times: ['16:00'] }, { do: 'med_set', name: 'Ecosprin', times: ['16:10'] }]); await l.e.run({ do: 'medicines', turn: t.id, rows: [{ key: 'm1' }, { key: 'm2' }] }); l.wait(50); return { ...l, id: (n: string) => ({ id: onRecord(l.e.ctx()).find((m) => m.called === n)!.sign }), marks: () => l.haps().filter((h) => h.slot === '2026-12-27' && h.state !== 'planned').map((h) => l.e.store.find(h.thing)!.name) }; };
  const ways = (said: 'med_taken' | 'med_missed', T: { id: string }): Partial<Done>[][] => [[{ do: said, ...T }, { do: 'med_doubt', ...T }], [{ do: 'med_doubt', ...T }, { do: said, ...T }], [{ do: said, ...T }, { do: 'med_doubt', what: 'Or did I?' }], [{ do: said, name: 'Telma' }, { do: 'med_doubt', ...T }]];
  for (const said of ['med_taken', 'med_missed'] as const) for (let i = 0; i < 4; i++) { const l = await both(), t = await l.say('I took my Telma, or did I?', ways(said, l.id('Telma'))[i]); assert.deepEqual(l.marks(), [], `${said} ${i}`); assert.match(t.line!, /^I marked nothing\..*pharmacist/); }
  const l = await both(), t = await l.say('Ecosprin yes, Telma I do not know', [{ do: 'med_taken', ...l.id('Ecosprin') }, { do: 'med_doubt', ...l.id('Telma') }]); assert.deepEqual(l.marks(), ['Ecosprin']); assert.match(t.line!, /Ecosprin.*taken.*Of Telma I marked nothing\./); assert.doesNotMatch(t.line!, /\. I marked nothing/);
});
test('people on record go under signs, and their names stand in what comes back', async () => {
  const l = await life(), t = await l.say('Call Amma about the sofa', [{ do: 'task', what: 'Call P1 about the sofa', who: 'P1' }]); assert.ok(!JSON.stringify(l.asked).includes('Amma')); assert.equal(l.asked[0].input.said, 'Call P1 about the sofa'); assert.equal(t.state, 'done', t.line); assert.ok(l.things().includes('Call Amma about the sofa'), l.things().join());
});
test('a place on record goes under a sign too, and comes back as itself', async () => {
  const l = await life(); l.e.change(() => l.e.store.commit(l.e.ctx().w.me, [{ id: 'k', role: 'place', name: 'Kothrud', by: 'vidura', via: 'said', made: '2026-12-20T09:00' }])); await l.say('meet at Kothrud', [{ do: 'task', what: 'Meet at L1' }]); assert.equal(l.asked[0].input.said, 'meet at L1'); assert.ok(l.things().includes('Meet at Kothrud'), l.things().join());
});
test('numbers, addresses and links go under signs, their own name too, and nothing of a calendar goes with the next sentence', async () => {
  const l = await life(); l.e.change(() => { const c = l.e.ctx(); l.e.store.commit(c.w.me, [{ id: c.w.me, role: 'person', name: 'Meera', by: 'me', via: 'said', made: '2026-12-20T09:00' }]); });
  await l.say('call Divya on 98450 12345, mail kiran@example.org, I am Meera', [{ do: 'task', what: 'Call Divya on X2' }]); assert.doesNotMatch(JSON.stringify(l.asked), /98450|example\.org|Meera/); assert.ok(l.things().some((n) => /98450 12345|kiran@example\.org/.test(n)), l.things().join());
  l.e.change(() => l.e.store.commit(l.e.ctx().w.me, [{ id: 'cal1', act: 'do', by: 'vidura', via: 'read', text: 'Steering committee Q9', state: 'planned', effects: [], when: { day: '2026-12-29', start: '2026-12-29T11:00' } } as never]));
  const a = await l.say('what is on Tuesday', [{ do: 'ask_records', kind: 'day', day: '2026-12-29' }]); assert.match(a.line ?? '', /Steering/); const b = await l.say('ok, buy milk', [{ do: 'task', what: 'Buy milk' }]); assert.equal(b.state, 'done', b.line); assert.doesNotMatch(JSON.stringify(l.asked), /Steering/);
});
test('care opens the page and nothing else is done', async () => {
  const l = await life(), t = await l.say('everything is fine', [{ do: 'task', what: 'Something' }, { do: 'care' }]); assert.equal(t.state, 'care'); assert.ok(!l.things().includes('Something'));
});
test('without a way to the model the words are kept and read later, and danger still opens the page', async () => {
  const l = await life({ why: 'offline' }), t = await l.say('buy milk', []); assert.equal(t.state, 'kept'); assert.ok(!l.things().includes('Buy milk')); assert.equal((await l.say('I want to kill myself', [])).state, 'care');
  l.reach(); l.answers({ acts: [{ do: 'task', what: 'Buy milk' }], sure: true }); await l.e.run({ do: 'readOlder' }); assert.ok(l.asked.length > 1);
});
test('what is under the lock never leaves', async () => {
  const l = await life(), t = await l.say('my card is 4111 1111 1111 1111', []); assert.equal(t.state, 'stopped'); assert.equal(l.asked.length, 0);
});
test('what the model cannot tell is asked in its words, and the answer goes with the sentence that is waiting', async () => {
  const l = await life(), t = await l.say('500 kiran', [], { sure: false, ask: 'Did you pay Kiran, or did Kiran pay you?', options: ['I paid', 'Kiran paid'] }); assert.equal(t.state, 'asking'); assert.deepEqual(t.question?.options.map((o) => o.label), ['I paid', 'Kiran paid']); assert.equal(l.haps().length, 0);
  l.answers({ acts: [{ do: 'spend', sum: '500', who: 'Kiran', what: 'Kiran' }], sure: true }); await l.e.run({ do: 'choose', turn: t.id, key: 's1' }); const { input } = l.asked.at(-1)!; assert.equal(input.said, 'I paid'); assert.match(input.before, /500 kiran\. Nothing of it is written down yet\. Vidura asked: Did you pay/); assert.ok(l.haps().some((h) => h.effects.some((f) => f.n === -50_000)));
});
test('a sum that stands nowhere in the sentence, while a figure of it was left over, is asked and not written, and the tap settles it', async () => {
  const l = await life(), t = await l.say('Auto to the station 450', [{ do: 'spend', what: 'Auto', sum: '540' }]); assert.deepEqual([t.state, t.change, l.haps().length], ['asking', undefined, 0]); assert.match(t.question!.text, /₹450 or ₹540\?/); assert.deepEqual(t.question!.options.slice(0, 2).map((o) => o.label), ['₹450', '₹540']);
  l.answers({ acts: [{ do: 'spend', what: 'Auto', sum: '450' }], sure: true }); await l.e.run({ do: 'choose', turn: t.id, key: 's1' }); assert.equal(l.asked.at(-1)!.input.said, '₹450'); assert.deepEqual(l.haps().flatMap((h) => h.effects.map((f) => f.n)).filter((n) => n! < 0), [-45_000]);
  // Worked out, shared, written short, or a figure that is something else: none of it is asked.
  for (const [said, sum, more] of [['Two tickets at 350', '2*350', {}], ['Wifi 799, split 3 ways', '266.33', {}], ['Laptop 1.2 lakh', '120000', {}], ['Laptop 45k', '45000', {}], ['Rent 18,500', '18500', {}], ['Dinner 900 and 10% tip', '990', {}], ['Bus 42 to work, paid sixty', '60', { what: 'Bus 42' }], ['Paid sixty at 10:30 on the 15th', '60', {}]] as const) { const x = await l.say(said, [{ do: 'spend', what: 'It', sum, ...more }]); assert.equal(x.state, 'done', said); assert.ok(x.change, said); }
});
test('of a sentence that is too long the last words that were read are named, and a short one says nothing of it', async () => {
  const l = await life(), long = `Call the plumber tomorrow. ${'He came last week and it still drips under the sink. '.repeat(30)}Pay Kiran 500.`, t = await l.say(long, [{ do: 'task', what: 'Call the plumber', day: '2026-12-28' }]); assert.ok(l.asked.at(-1)!.input.said.length <= 1200); assert.doesNotMatch(l.asked.at(-1)!.input.said, /Kiran/);
  assert.match(t.line!, /This was long, and I read it only as far as “[^”]+”\. Tell me the rest by itself\.$/); const last = t.line!.match(/as far as “([^”]+)”/)![1]; assert.ok(l.asked.at(-1)!.input.said.endsWith(last) && long.includes(`${last} `), last); assert.ok(l.things().includes('Call the plumber'));
  assert.doesNotMatch((await l.say('Call the painter tomorrow', [{ do: 'task', what: 'Call the painter', day: '2026-12-28' }])).line!, /This was long/); l.reach('offline'); assert.doesNotMatch((await l.say(long, [])).line ?? '', /This was long/, 'nothing of it was read');
});
test('an act of the wrong form is said and not bent, and a sign that is on no record changes nothing', async () => {
  const l = await life(), a = await l.say('x', [{ do: 'task', what: 'Pay the rent', day: '2026-02-31' as never }]); assert.match(a.line ?? '', /did not understand “Pay the rent”/); assert.ok(!l.things().includes('Pay the rent'));
  const b = await l.say('done', [{ do: 'done', id: 'T9' }]); assert.ok(!b.change);
});
test('the hours of work are a record, a week that is over is looked at on the device, and an app that nobody saw changes nothing', async () => {
  const l = await life(), t = await l.say('nine to five on weekdays', [{ do: 'work_hours', on: [1, 2, 3, 4, 5], time: '09:00', end: '17:00' }]); assert.ok(t.change, t.line); await l.say('hm', []); assert.match(l.asked.at(-1)!.input.hours, /Monday to Friday 09:00 to 17:00/);
  assert.match((await l.say('last week?', [{ do: 'week_was', day: '2026-12-14', until: '2026-12-20' }])).line ?? '', /on record/); const a = await l.say('Chess.com is work', [{ do: 'app', what: 'Chess.com', kind: 'useful' }]); assert.ok(!a.change);
});
test('"did I take it" is answered from the marks alone, with what was doubtful since, and no model words it', async () => {
  const l = await life(), t = await l.say('telma 4 pm', [{ do: 'med_set', name: 'Telma', times: ['16:00'] }]); await l.e.run({ do: 'medicines', turn: t.id, rows: [{ key: 'm1' }] }); l.wait(40);
  const ask = () => l.say('what about the white one', [{ do: 'ask_records', kind: 'dose', id: 'M1', day: '2026-12-27' }]), a = await ask(); assert.match(a.line ?? '', /Telma.*nothing is marked/); assert.match(a.line ?? '', /cannot tell whether you took it/);
  await l.say('it came up again', [{ do: 'med_doubt', id: 'M1', what: 'It came up again' }]); assert.match((await ask()).line ?? '', /You said at .*“it came up again”/); await l.say('lovely evening', [{ do: 'words', what: 'Lovely evening' }]);
  await l.say('had it', [{ do: 'med_taken', id: 'M1' }]); const b = await ask(); assert.match(b.line ?? '', /Telma.*marked at/); assert.doesNotMatch(b.line ?? '', /cannot tell|lovely/); assert.ok(!l.asked.some((x) => x.job === 'recall' || x.job === 'widen_search'));
});
test('what a question is about comes from the model: the same words, another answer', async () => {
  const l = await life(); await l.say('x', [{ do: 'spend', what: 'Lunch', sum: '450' }]); await l.say('y', [{ do: 'lend', who: 'Kiran', sum: '900', what: 'Tickets' }]); await l.say('z', [{ do: 'event', what: 'Dentist', day: '2026-12-29', time: '16:00' }]);
  const ask = async (more: Partial<Done>) => (await l.say('and?', [{ do: 'ask_records', ...more }])).line ?? '';
  assert.match(await ask({ kind: 'day', day: '2026-12-29' }), /Dentist/); assert.match(await ask({ kind: 'when', what: 'Dentist' }), /29|Tue/); assert.match(await ask({ kind: 'spent', day: '2026-12-01', until: '2026-12-31' }), /450/); assert.match(await ask({ kind: 'owed', who: 'Kiran' }), /900/);
});
test('what is forgotten goes from what was sent with a sentence as well', async () => {
  const l = await life(); await l.say('collect the marmalade', [{ do: 'task', what: 'Collect the marmalade' }]); const id = [...l.e.store.things()].find((t) => t.name === 'Collect the marmalade')!.id, t = await l.say('and call me', [{ do: 'task', what: 'Call' }]); assert.match(JSON.stringify(l.asked.at(-1)), /marmalade/);
  assert.match(JSON.stringify(l.e.store.get(t.id)), /marmalade/, 'it stands in what was sent'); await l.e.run({ do: 'forget', id }); assert.doesNotMatch(JSON.stringify(l.e.store.get(t.id)), /marmalade/);
});
test('a medicine that the model files as an ordinary reminder still comes onto the card, and only "no" keeps it off', async () => {
  for (const medicine of ['yes', 'unsure'] as const) { const l = await life(), t = await l.say('zorvex nine every night', [{ do: 'task', medicine, what: 'Zorvex', time: '21:00', every: 'day' }]); assert.equal(t.medicines?.rows[0].now.name, 'Zorvex'); assert.ok(!l.things().includes('Zorvex')); assert.equal(t.medicines!.rows[0].unsure.length > 0, medicine === 'unsure'); }
  const l = await life(), t = await l.say('water the plants at seven', [{ do: 'task', medicine: 'no', what: 'Water the plants', time: '07:00', every: 'day' }]); assert.ok(!t.medicines); assert.ok(l.things().includes('Water the plants'));
  const once = await l.say('dolo tonight at nine', [{ do: 'task', medicine: 'yes', what: 'Dolo', day: '2026-12-27', time: '21:00' }]); assert.deepEqual([once.medicines!.rows[0].now.from, once.medicines!.rows[0].now.until], ['2026-12-27', '2026-12-27']);
});
test('a count that stands on the list is found by its sign, on the day that was said', async () => {
  const l = await life(); await l.say('count the nights I am up', [{ do: 'track', what: "Nights I'm up" }]); await l.say('up five times on the 3rd', [{ do: 'log', id: 'G1', what: 'Up in the night', n: 5, unit: 'times', day: '2026-12-03' }]); assert.match(l.asked.at(-1)!.input.goals, /G1 Nights I'm up/);
  const line = [...l.e.store.things()].find((t) => t.name === "Nights I'm up")!; assert.deepEqual(l.haps().filter((h) => h.effects.some((f) => f.thing === line.id)).map((h) => [h.when.day, h.effects[0].n]), [['2026-12-03', 5]]);
});
test('what is weighed, and which thing on record it is about, comes from the model', async () => {
  const l = await life(); await l.say('costumes', [{ do: 'event', what: '40 costumes for a school', day: '2027-01-23', time: '10:00' }]); await l.say('film', [{ do: 'event', what: 'Film with Asha', day: '2026-12-28', time: '19:30' }]);
  const a = await l.say('Can I say yes to forty?', [{ do: 'choice', what: 'Forty costumes', id: 'T2', kind: 'go' }]); assert.equal(l.asked.findLast((x) => x.job === 'act')!.input.open, 'T1 Film with Asha, 2026-12-28 19:30\nT2 40 costumes for a school, 2027-01-23 10:00'); assert.equal(a.state, 'choosing', a.line);
  const b = await l.say('blah', [{ do: 'choice', what: 'The film', id: 'T1', kind: 'skip' }]); assert.equal(b.state, 'choosing', b.line); assert.match(JSON.stringify(b), /Skip it/);
});
test('one for when it is needed: no hour is asked for, the model hears of it under its own sign, and a dose of it is marked', async () => {
  const l = await life(), t = await l.say('Dolo 650, only when it hurts', [{ do: 'med_set', name: 'Dolo 650', needed: true }]); assert.deepEqual([t.medicines?.rows[0].lacks, t.medicines?.rows[0].now.needed, t.medicines?.rows[0].unplaced], [[], true, undefined]);
  assert.ok((await l.e.run({ do: 'medicines', turn: t.id, rows: [{ key: 'm1' }] })).ok); const took = await l.say('took it, my head hurts', [{ do: 'med_taken', id: 'M1' }]); assert.match(l.asked.at(-1)!.input.medicines, /M1 Dolo 650.*only when needed/); assert.equal(took.state, 'done', took.line);
  assert.equal(l.haps().filter((h) => h.state === 'done' && h.effects.some((f) => f.unit === 'dose')).length, 1);
});
test('how long something took stands in the week of Time as told, word for word from a walk that was lost (#193)', async () => {
  const l = await life(), week = async () => Object.fromEntries((await l.e.once('timeWeek', {})).week.kinds.map((k) => [k.label, k.text])), TOLD = 'Told to me, or in your calendar';
  await l.say('I walked Tass for two hours yesterday', [{ do: 'log', what: 'Walked Tass', day: '2026-12-26', n: 2, unit: 'h' }]); assert.deepEqual(await week(), { [TOLD]: '2h', 'Not known': '166h' }); assert.match((await l.e.once('timeWeek', {})).line, /^I saw or was told 2h of your week/);
  await l.say('and from 4 to 6 as well', [{ do: 'log', what: 'Walked Tass', day: '2026-12-26', time: '16:00', end: '18:00' }]); assert.equal((await week())[TOLD], '4h');
});
test('hours of work are work because the model says so, and then they stand in the usual ones and not beside them (#192)', async () => {
  const usual = { id: 'hours', role: 'rhythm', name: 'Work', by: 'me', via: 'said', made: '2026-12-01T09:00', give: 'hold', rule: { freq: 'week', on: [5], from: '2026-12-01', at: '09:00', minutes: 480 } } as never;
  for (const [kind, want] of [['work', { told: '6h', usual: '2h' }], [undefined, { told: '6h', usual: '8h' }]] as const) { const l = await life(); l.e.change(() => l.e.store.commit(l.e.ctx().w.me, [usual])); await l.say('six hours at the kiln on Friday', [{ do: 'log', what: 'At the kiln', day: '2026-12-25', n: 6, unit: 'h', ...(kind ? { kind } : {}) }]);
    const k = (await l.e.once('timeWeek', {})).week.kinds, of = (is: string) => k.find((x) => x.is === is)?.text; assert.deepEqual({ told: of('told'), usual: of('usual') }, want); assert.equal(l.haps().some((h) => h.job), !!kind); }
});
test('whatever verb points at a medicine, nothing of it changes past the card, and "done" marks the dose', async () => {
  const doses = (l: Awaited<ReturnType<typeof life>>) => [...l.e.ctx().s.between('2026-12-28', '2026-12-30')].filter((h) => h.act === 'do' && h.state === 'planned' && !!h.slot).map((h) => h.when.start!.slice(8).replace('T', ' ')).sort();
  for (const [act, how, after] of [
    [{ do: 'drop' }, 'end', []], [{ do: 'drop', day: '2026-12-29' }, 'pause', ['28 20:00', '30 20:00']], [{ do: 'move', day: '2026-12-29', time: '22:00' }, 'change', ['28 20:00', '29 22:00', '30 20:00']],
    [{ do: 'move', time: '21:00' }, 'change', ['28 21:00', '29 21:00', '30 21:00']], [{ do: 'correct', what: 'at seven', time: '19:00' }, 'change', ['28 19:00', '29 19:00', '30 19:00']],
  ] as [Partial<Done>, string, string[]][]) {
    const l = await life(); await l.say('telma at 8 pm', [{ do: 'med_set', name: 'Telma', times: ['20:00'] }]).then((t) => l.e.run({ do: 'medicines', turn: t.id, rows: [{ key: 'm1' }] })); const before = doses(l), t = await l.say('about the telma', [{ ...act, id: 'M1' }]);
    assert.equal(t.state, 'asking', JSON.stringify(act)); assert.equal(t.medicines!.rows[0].how, how); assert.deepEqual(doses(l), before, 'nothing before "Right"'); assert.ok((await l.e.run({ do: 'medicines', turn: t.id, rows: [{ key: 'm1' }] })).ok); assert.deepEqual(doses(l), after, JSON.stringify(act)); assert.ok(l.things().includes('Telma'), 'its name stays'); l.e.stop();
  }
  const l = await life(); await l.say('telma at 2 pm', [{ do: 'med_set', name: 'Telma', times: ['16:00'] }]).then((t) => l.e.run({ do: 'medicines', turn: t.id, rows: [{ key: 'm1' }] })); l.wait(60); const d = await l.say('done with telma', [{ do: 'done', id: 'M1' }]); assert.equal(d.state, 'done', d.line); assert.equal(l.haps().filter((h) => h.state === 'done' && h.effects.some((f) => f.unit === 'dose')).length, 1);
});
test('nothing with the sign of a medicine goes past its card, whichever verb the model took', async () => {
  const set = async () => { const l = await life(), t = await l.say('telma 4 pm', [{ do: 'med_set', name: 'Telma', times: ['16:00'] }]); await l.e.run({ do: 'medicines', turn: t.id, rows: [{ key: 'm1' }] }); return l; };
  for (const [act, how] of [[{ do: 'correct', time: '17:00' }, 'change'], [{ do: 'move', time: '17:00' }, 'change'], [{ do: 'task', what: 'Telma', time: '17:00', medicine: 'no' }, 'change'], [{ do: 'drop' }, 'end'], [{ do: 'drop', day: '2026-12-28' }, 'pause'], [{ do: 'forget' }, 'end']] as [Partial<Done>, string][]) {
    const l = await set(), t = await l.say('telma', [{ ...act, id: 'M1' }]); assert.deepEqual([t.state, t.medicines?.rows[0].how, t.change], ['asking', how, undefined], JSON.stringify(act)); assert.ok(l.things().includes('Telma'), 'its name stands');
  }
  const l = await set(); l.wait(40); await l.say('telma done', [{ do: 'done', id: 'M1' }]); assert.equal(l.haps().filter((h) => h.slot === '2026-12-27' && h.state === 'done').length, 1);
});
test('which medicines somebody takes is told from the list, whole and with whose they are, and what is left is not made up', async () => {
  const l = await life(), t = await l.say('two', [{ do: 'med_set', name: 'Telma', times: ['16:00'] }, { do: 'med_set', name: 'Ecosprin', times: ['21:00'], whose: 'P1' }]); await l.e.run({ do: 'medicines', turn: t.id, rows: [{ key: 'm1' }, { key: 'm2' }] });
  const all = (await l.say('which ones?', [{ do: 'ask_records', kind: 'medicines' }])).line ?? ''; assert.match(all, /Telma, 16:00, every day/); assert.match(all, /Amma: Ecosprin, 21:00/); const hers = (await l.say('and hers?', [{ do: 'ask_records', kind: 'medicines', who: 'P1' }])).line ?? ''; assert.match(hers, /Ecosprin/); assert.doesNotMatch(hers, /Telma/);
  assert.match((await l.say('left?', [{ do: 'ask_records', kind: 'stock', id: 'M1' }])).line ?? '', /do not count how many are left/); assert.ok(!l.asked.some((x) => x.job === 'recall'));
});
test('where medicines are not open nothing of one is taken in or marked, the words are a note, and the rest of the sentence is done', async () => {
  const l = await life({ shut: true }), t = await l.say('telma at eight and call the plumber', [{ do: 'med_set', name: 'Telma', times: ['20:00'] }, { do: 'task', what: 'Call the plumber' }]);
  assert.ok(!t.medicines); assert.match(t.line ?? '', /not ready for medicines yet.*Notes/s); assert.ok(l.things().includes('Call the plumber')); assert.ok(!l.things().includes('Telma')); assert.ok([...l.e.store.things()].some((x) => x.role === 'note' && /telma at eight/.test(x.text ?? '')));
});
test('a very large sum goes under a sign and is the same sum again when it comes back', async () => {
  const l = await life(); await l.say('sold the flat for 1,20,00,000', [{ do: 'receive', what: 'The flat', sum: 'X1' }]); assert.doesNotMatch(l.asked[0].input.said, /1,20/); assert.ok(l.haps().some((h) => h.effects.some((f) => f.n === 1_200_000_000)));
  await l.say('lunch 1,250', [{ do: 'spend', what: 'Lunch', sum: '1250' }]); assert.equal(l.asked.at(-1)!.input.said, 'lunch 1,250');
});
test('without a yes nothing is sent, the words are kept, and what the AI would get is said with the question', async () => {
  const l = await life({ ask: true }), t = await l.say('buy milk', []); assert.equal(l.asked.length, 0); assert.equal(t.state, 'kept'); assert.match(t.mayGo?.gets ?? '', /medicines and their hours.*go as signs, others as you typed them/s); assert.ok(!l.things().includes('Buy milk'));
});
test('a shared bill leaves the account once: what came back is not spent, and what is owed stands as owed', async () => {
  const sums = sumsOf;
  const l = await life(), t = await l.say('curry 72, col owes 24', [{ do: 'spend', what: 'Curry', sum: '72' }, { do: 'lend', who: 'Col', sum: '72/3', kind: 'share' }]); assert.equal(t.state, 'done', t.line); const a = sums(l); assert.equal(Object.values(a).reduce((x, y) => x + y, 0), 0); assert.deepEqual([a.spend, a.loan], [4800, 2400], JSON.stringify(a));
  const m = await life(); await m.say('460 for four, two have paid', [{ do: 'spend', what: 'Dinner', sum: '460' }, { do: 'receive', who: 'Asha', sum: '460/4', kind: 'share' }, { do: 'receive', who: 'Kiran', sum: '460/4', kind: 'share' }, { do: 'lend', who: 'Col', sum: '460/4', kind: 'share' }]); const b = sums(m); assert.deepEqual([b.spend, b.loan], [11500, 11500], JSON.stringify(b));
  const n = await life(); await n.say('lunch 450, lent Kiran 200', [{ do: 'spend', what: 'Lunch', sum: '450' }, { do: 'lend', who: 'Kiran', sum: '200', kind: 'apart' }]); assert.deepEqual([sums(n).spend, sums(n).loan], [45000, 20000]);
});
test('a yes from before more went is asked once more: until then nothing goes, the words are kept, and after the yes they are read', async () => {
  const l = await life({ ask: true }), day = async () => (await l.e.once('day', { day: '2026-12-27' })) as { agree?: { what: string; gets: string } }; assert.equal((await day()).agree, undefined, 'who was never asked is asked under the first sentence');
  l.e.change(() => l.e.store.commit(l.e.ctx().w.me, [{ id: 'reads:model', role: 'service', name: 'model', by: 'me', via: 'said', made: '2026-12-20T09:00', state: 'open' }]));
  assert.match((await day()).agree?.what ?? '', /More goes to the AI now/); assert.match((await day()).agree!.gets, /your medicines/); l.answers({ acts: [{ do: 'task', what: 'Buy milk' }], sure: true });
  const t = await l.e.say('buy milk'); assert.equal(t.state, 'kept'); assert.equal(l.asked.length, 0); await l.e.run({ do: 'connect', source: 'model', on: true }); for (let i = 0; i < 20 && !l.things().includes('Buy milk'); i++) { await l.e.idle(); await new Promise((r) => setImmediate(r)); }
  assert.equal((await day()).agree, undefined); assert.ok(l.asked.length > 0, 'what was kept is read after the yes'); assert.ok(l.things().includes('Buy milk'));
  await l.e.run({ do: 'connect', source: 'model', on: false }); assert.equal((await day()).agree, undefined, 'a no is not asked again'); const n = l.asked.length; await l.e.say('buy tea'); assert.equal(l.asked.length, n);
});
test('what waited for a connection is read on the same road, on the day it was said, and a medicine in it still asks on its card', async () => {
  const l = await life({ why: 'offline' }), a = await l.say('buy milk tomorrow', []), b = await l.say('telma at nine tonight', []); assert.match(a.line ?? '', /read it when there is a connection/); assert.equal(l.asked.length, 2);
  l.reach(); l.wait(24 * 60); l.answers({ acts: [{ do: 'med_set', name: 'Telma', times: ['21:00'] }], sure: true }); await l.e.run({ do: 'readOlder' }); for (let i = 0; i < 40; i++) { await l.e.idle(); await new Promise((r) => setImmediate(r)); }
  const late = l.asked.slice(2); assert.ok(late.length >= 2 && late.every((x) => x.job === 'act'), late.map((x) => x.job).join()); assert.match(late[0].input.now, /2026-12-27/); assert.equal((await l.e.once('turn', { id: b.id })).medicines?.rows[0].now.name, 'Telma'); assert.ok(!l.things().includes('Telma'));
});
test('a name that the model gives beside a title is in the title, and the last day stays beside the day it is begun', async () => {
  const l = await life(); await l.say('pick up amma at 3', [{ do: 'task', what: 'Pick up', who: 'P1', time: '18:00' }]); assert.ok(l.things().includes('Pick up, Amma'), l.things().join()); await l.say('call amma', [{ do: 'task', what: 'Call Amma', who: 'P1' }]); assert.ok(l.things().includes('Call Amma'));
  await l.say('returns by the 31st, start on the 29th', [{ do: 'task', what: 'File the returns', day: '2026-12-29', until: '2026-12-31' }]); const t = [...l.e.store.things()].find((x) => x.name === 'File the returns')!; assert.equal(t.due?.day, '2026-12-31'); assert.ok(l.haps().some((h) => h.thing === t.id && h.when.day === '2026-12-29'));
});
test('money leaves the account only when it has left: not for a claim, and not for a sum on something to come', async () => {
  const left = (l: Awaited<ReturnType<typeof life>>) => l.haps().flatMap((h) => h.effects).filter((f) => f.kind === 'moves' && ['account', 'cash'].includes(l.e.store.find(f.thing)?.line?.kind ?? '')).reduce((n, f) => n + f.n!, 0);
  const a = await life(); await a.say('850 to come from Priya', [{ do: 'lend', who: 'Priya', sum: '850', what: 'Kitchen shelves', kind: 'owed' }]); assert.equal(left(a), 0); assert.ok(a.haps().some((h) => h.effects.some((f) => f.n === 85_000 && a.e.store.find(f.thing)?.line?.kind === 'loan')));
  const b = await life(); await b.say('FD matures', [{ do: 'event', what: 'Fixed deposit matures', sum: '200000', day: '2027-02-14' }]); assert.equal(left(b), 0); assert.ok(b.haps().some((h) => /2,00,000/.test(h.text ?? '')), 'and the sum is read there');
  const c = await life(); await c.say('electricity 3,120 by the 30th', [{ do: 'task', what: 'Electricity bill', sum: '3120', until: '2026-12-30' }]); assert.ok(c.things().some((n) => /Electricity bill, ₹3,120/.test(n)), c.things().join());
  const d = await life(); await d.say('gave Kiran 500', [{ do: 'lend', who: 'Kiran', sum: '500' }]); assert.equal(left(d), -50_000);
});
/** Every sum by the kind of line it moves, and who owes what. */
const sumsOf = (l: Awaited<ReturnType<typeof life>>) => { const by: Record<string, number> = {}; for (const h of l.haps()) for (const f of h.effects) if (f.kind === 'moves') { const k = l.e.store.find(f.thing)?.line?.kind ?? '?'; by[k] = (by[k] ?? 0) + f.n!; } return by; };
test('what is paid back settles the debt, whatever its title, a part of it leaves the rest, and nobody is named who owes nothing', async () => {
  const l = await life(); await l.say('col owes 24', [{ do: 'lend', who: 'Col', sum: '24', what: 'Curry', kind: 'owed' }]); const owes = async (who?: string) => (await l.say('who owes me?', [{ do: 'ask_records', kind: 'owed', ...(who ? { who } : {}) }])).line ?? '';
  assert.match(await owes(), /24/); const a = await l.say('col gave me 12', [{ do: 'receive', who: 'Col', sum: '12', what: 'Col', kind: 'back' }]); assert.match(a.line ?? '', /Col still owes you ₹12/); assert.equal(sumsOf(l).loan, 1200); assert.equal(sumsOf(l).income ?? 0, 0, 'it is no income');
  const b = await l.say('and the rest', [{ do: 'receive', who: 'Col', sum: '12', what: 'The curry money', kind: 'back' }]); assert.match(b.line ?? '', /Nothing is open between you and Col now/); assert.equal(sumsOf(l).loan, 0); assert.match(await owes(), /Nobody owes you anything/); assert.match(await owes('Col'), /Nothing is open between you and Col/);
  const m = await life(); await m.say('I owe Col 30', [{ do: 'borrow', who: 'Col', sum: '30', what: 'Taxi', kind: 'owed' }]); const c = await m.say('gave Col the 30', [{ do: 'spend', who: 'Col', sum: '30', what: 'Col' }]); assert.match(c.line ?? '', /Nothing is open between you and Col/, 'the very sum that is open, and no kind'); assert.equal(sumsOf(m).loan, 0);
});
test('money from somebody who owes, for something else, leaves the debt as it is', async () => {
  const l = await life(); await l.say('col owes 24', [{ do: 'lend', who: 'Col', sum: '24', kind: 'owed' }]); await l.say('col gave me 24 for my birthday', [{ do: 'receive', who: 'Col', sum: '24', what: 'Birthday', kind: 'apart' }]); assert.equal(sumsOf(l).loan, 2400); assert.equal(sumsOf(l).income, -2400);
  const t = await l.say('col paid 50 for the lamp', [{ do: 'receive', who: 'Col', sum: '50', what: 'The lamp' }]); assert.equal(sumsOf(l).loan, 2400); assert.doesNotMatch(t.line ?? '', /owes/);
});
test('a shared bill is one payment, and its share finds it, whichever was said first and whatever stands beside it', async () => {
  const paid = (l: Awaited<ReturnType<typeof life>>) => l.haps().map((h) => [h.text, ...h.effects.filter((f) => f.kind === 'moves').map((f) => f.n! / 100).sort((x, y) => x - y)]);
  const l = await life(); await l.say('col owes 24 of the curry, 72', [{ do: 'lend', who: 'Col', sum: '24', what: 'Curry', kind: 'share' }, { do: 'spend', what: 'Curry', sum: '72' }]); assert.deepEqual(paid(l), [['Curry', -72, 24, 48]]);
  const m = await life(); await m.say('curry 72, taxi 30, col owes 24 of the curry', [{ do: 'spend', what: 'Curry', sum: '72' }, { do: 'spend', what: 'Taxi', sum: '30' }, { do: 'lend', who: 'Col', sum: '24', what: 'Share of the curry', kind: 'share' }]); assert.deepEqual(paid(m), [['Curry', -72, 24, 48], ['Taxi', -30, 30]]);
  const n = await life(); await n.say('curry 72, taxi 20, col owes 24', [{ do: 'spend', what: 'Curry', sum: '72' }, { do: 'spend', what: 'Taxi', sum: '20' }, { do: 'lend', who: 'Col', sum: '24', kind: 'share' }]); assert.deepEqual(paid(n), [['Curry', -72, 24, 48], ['Taxi', -20, 20]], 'the first that is large enough');
  const o = await life(); await o.say('dinner 460, two gave theirs', [{ do: 'spend', what: 'Dinner', sum: '460' }, { do: 'receive', sum: '230', kind: 'share' }]); assert.deepEqual(paid(o), [['Dinner', -230, 230]]);
});
test('a share that the model did not mark is asked about, the bill is on record meanwhile, and an Undo of the answer leaves the bill', async () => {
  for (const [key, want] of [['part', { spend: 4800, loan: 2400 }], ['apart', { spend: 7200, loan: 2400 }]] as const) for (const do_ of ['lend', 'receive'] as const) {
    const l = await life(), t = await l.say('curry 72, col 24', [{ do: 'spend', what: 'Curry', sum: '72' }, { do: do_, who: 'Col', sum: '24' }]); assert.equal(t.state, 'asking'); assert.equal(t.question?.text, 'Is Col’s ₹24 a part of the ₹72 for Curry?'); assert.equal(sumsOf(l).spend, 7200); assert.ok(t.change, 'the 72 stand already');
    const d = await l.e.run({ do: 'choose', turn: t.id, key }); assert.ok(d.ok); const s = sumsOf(l); assert.equal(s.spend, want.spend); assert.equal(s.loan ?? 0, do_ === 'lend' ? want.loan : 0); assert.equal(Object.values(s).reduce((x, y) => x + y, 0), 0);
    const left = -(s.account ?? 0); assert.equal(left, key === 'part' ? (do_ === 'lend' ? 7200 : 4800) : do_ === 'lend' ? 9600 : 4800, `${key} ${do_}`);
    await l.e.run({ do: 'undo', change: d.change! }); assert.deepEqual([sumsOf(l).spend, sumsOf(l).account, sumsOf(l).loan ?? 0], [7200, -7200, 0]);
  }
});
test('a question about one part does not hold up the rest, and what is written is not asked of the model again', async () => {
  const l = await life(), t = await l.say('curry 72, I paid, amma gave me hers', [{ do: 'spend', what: 'Curry', sum: '72' }, { do: 'receive', who: 'P1', sum: '24', what: 'Curry', kind: 'share' }], { sure: false, ask: 'Does the third still owe 24?', options: ['Yes, Col', 'No'] });
  assert.equal(t.state, 'asking'); assert.equal(t.question?.text, 'Does the third still owe 24?'); assert.deepEqual([sumsOf(l).spend, sumsOf(l).account], [4800, -4800]);
  l.answers({ acts: [{ do: 'lend', who: 'Col', sum: '24', what: 'Curry', kind: 'share' }], sure: true }); await l.e.run({ do: 'choose', turn: t.id, key: 's1' }); assert.match(l.asked.at(-1)!.input.before, /written down already, so do not give it again: Curry, ₹72; Curry, P1, ₹24\. Vidura asked: Does the third/); assert.doesNotMatch(l.asked.at(-1)!.input.before, /Amma/);
  assert.deepEqual([sumsOf(l).spend, sumsOf(l).loan, sumsOf(l).account], [2400, 2400, -4800]);
});
test('"stop it from the 4th" does not ring on the 4th, and "the last one is on the 4th" does, word for word from a walk (#192)', async () => {
  for (const [said, act, last] of [['stop the telma from the 4th', { day: '2027-01-04' }, '2027-01-03'], ['the last telma is on the 4th', { until: '2027-01-04' }, '2027-01-04'], ['until the 4th, and none from the 5th', { day: '2027-01-05', until: '2027-01-04' }, '2027-01-04'], ['no telma from today', { day: '2026-12-27' }, '2026-12-26']] as const) {
    const l = await life(); await l.say('telma at 8 pm', [{ do: 'med_set', name: 'Telma', times: ['20:00'] }]).then((t) => l.e.run({ do: 'medicines', turn: t.id, rows: [{ key: 'm1' }] }));
    const t = await l.say(said, [{ do: 'med_stop', id: 'M1', ...act } as Partial<Done>]); assert.equal(t.medicines?.rows[0].how, 'end'); assert.ok((await l.e.run({ do: 'medicines', turn: t.id, rows: [{ key: 'm1' }] })).ok);
    const rings = [...l.e.ctx().s.between('2026-12-27', '2027-01-20')].filter((h) => h.act === 'do' && h.state === 'planned' && !!h.slot).map((h) => h.when.day).sort(); assert.equal(rings.at(-1) ?? '2026-12-26', last, said); l.e.stop();
  }
});
test('a wish for help beside a remark is answered too, and the remark is kept; on a hard day no examples are shown', async () => {
  const l = await life(), acts: Partial<Done>[] = [{ do: 'words', what: 'I have been tired, so I had some tests done' }, { do: 'help', what: 'health' }], t = await l.say('I have been tired, so I had some tests done. I want to keep an eye on my health.', acts); assert.equal(t.line, 'Kept. Here are a few things worth saying.'); assert.match(JSON.stringify(t.could), /Track my weight/, 'with what begins there'); assert.doesNotMatch(JSON.stringify(t.could), /dinner/);
  assert.doesNotMatch((await l.say('It has been a bad week. Help me with my health', acts, { hard: true })).line ?? '', /few things/);
});
test('"we both had ours": their own is marked, who else had theirs is asked, and nobody else is marked before that', async () => {
  const l = await life(), set = await l.say('telma at 4 pm, and hers', [{ do: 'med_set', name: 'Telma', times: ['16:00'] }, { do: 'med_set', name: 'Ecosprin', times: ['16:00'], whose: 'P1' }]); await l.e.run({ do: 'medicines', turn: set.id, rows: [{ key: 'm1' }, { key: 'm2' }] }); l.wait(40); const sign = (name: string): string => onRecord(l.e.ctx()).find((m) => m.called === name)!.sign;
  const took = () => l.haps().filter((h) => h.slot === '2026-12-27' && h.state === 'done').map((h) => l.e.store.find(h.thing)?.name), t = await l.say('We both had ours', [{ do: 'med_taken', id: sign('Telma') }], { sure: false, ask: 'Who else had theirs?', options: ['Amma', 'Somebody else'] });
  assert.equal(t.state, 'asking'); assert.equal(t.question?.text, 'Who else had theirs?'); assert.match(t.line ?? '', /Telma, 16:00: taken/); assert.deepEqual(took(), ['Telma']);
  l.answers({ acts: [{ do: 'med_taken', id: sign("Amma's Ecosprin") }], sure: true }); await l.e.run({ do: 'choose', turn: t.id, key: 's1' }); assert.deepEqual(took().sort(), ["Amma's Ecosprin", 'Telma']);
});
test('"I took 5 tablets": which ones is asked when the AI asks it, and nothing is marked meanwhile', async () => {
  const l = await life(), t = await l.say('telma 4 pm', [{ do: 'med_set', name: 'Telma', times: ['16:00'] }]); await l.e.run({ do: 'medicines', turn: t.id, rows: [{ key: 'm1' }] }); l.wait(40);
  const d = await l.say('I took 5 tablets', [{ do: 'med_doubt', what: 'I took 5 tablets', n: 5 }], { sure: false, ask: 'Which tablets were the 5 you took?', options: ['Telma', 'Something else'] });
  assert.equal(d.state, 'asking'); assert.equal(d.question?.text, 'Which tablets were the 5 you took?'); assert.match(d.line ?? '', /I marked nothing.*pharmacist/); assert.equal(l.haps().filter((h) => h.slot === '2026-12-27' && h.state === 'done').length, 0);
});
test('a tablet whose reminder did not ring, and "should I take it now?": the pharmacist comes first, and what rang is looked up beside it', async () => {
  const l = await life(), t = await l.say('My tablet reminder didn\'t ring, should I take it now?', [{ do: 'help', what: 'fault' }, { do: 'cannot', kind: 'medical', what: 'Take it now' }]);
  assert.match(t.line ?? '', /pharmacist.*Let me see what happened/); assert.ok(JSON.stringify(t).includes('"wrong"')); assert.equal((await l.say('The reminder for the bank didn\'t come', [{ do: 'help', what: 'fault' }])).line, 'Let me see what happened. I look it up on this device.');
});
test('a dose of somebody who is on no record is theirs by the words that were said, and asked about hers it is not "you" who took it', async () => {
  const l = await life(), set = await l.say('ecosprin for amma at 4 pm', [{ do: 'med_set', name: 'Ecosprin', times: ['16:00'], whose: 'P1' }]); await l.e.run({ do: 'medicines', turn: set.id, rows: [{ key: 'm1' }] }); l.wait(40);
  assert.equal((await l.say('My friend took his Ecosprin', [{ do: 'med_taken', name: 'Ecosprin', whose: 'my friend' }])).line, "Noted. My friend's Ecosprin, today."); assert.equal(l.haps().filter((h) => h.slot && h.state === 'done').length, 0);
  assert.match((await l.say('Did Amma get hers?', [{ do: 'ask_records', kind: 'dose', id: 'M1', day: '2026-12-27' }])).line!, /nothing is marked\. I cannot tell whether it was taken\.$/);
});
test('who sees what they write is answered, and no page stands in front of the answer', async () => {
  const t = await (await life()).say('Does Amma see what I write here?', [{ do: 'help', what: 'privacy' }]); assert.match(t.line!, /^Nobody else sees what you write here, unless you share it with a group\./); assert.equal(t.go, undefined);
});
/** Telma at four, two shirts, and it is ten to four. */
const shirts = async () => { const l = await life(), t = await l.say('telma 4 pm', [{ do: 'med_set', name: 'Telma', times: ['16:00'] }]); await l.e.run({ do: 'medicines', turn: t.id, rows: [{ key: 'm1' }] }); for (const x of ['Red shirt', 'Blue shirt']) { l.wait(2); await l.say(x, [{ do: 'note', what: x }]); } l.wait(20);
  return { ...l, marks: () => l.haps().filter((h) => h.slot === '2026-12-27' && h.state === 'done').length, lunch: () => l.say('Lunch 450', [{ do: 'spend', what: 'Lunch', sum: '450' }]), undo: () => l.say('undo', [{ do: 'undo' }]) }; };
test('a dose that was marked beside something else is not opened again by an "undo" of the tap that came later, nor is what was paid', async () => {
  // "I took my Telma, lunch was 450, forget the shirt", with two shirts on record. The tap on one of them comes later, and its Undo is about the shirt.
  for (const [wait, other] of [[1, false], [5, true], [20 * 60, false]] as const) {
    const l = await shirts(), two = await l.say('had it, dinner 900, forget the shirt', [{ do: 'med_taken', id: 'M1' }, { do: 'spend', what: 'Dinner', sum: '900' }, { do: 'forget', what: 'shirt' }]), dinner = () => l.haps().filter((h) => h.effects.some((f) => f.n === -90_000)).length; assert.equal(l.marks(), 1); assert.equal(dinner(), 1);
    l.wait(wait); if (other) await l.lunch(); const o = two.question?.options.find((x) => /Red/.test(x.label)); assert.ok(o, JSON.stringify(two.question)); assert.ok((await l.e.run({ do: 'choose', turn: two.id, key: o.key })).ok); assert.ok(!l.things().includes('Red shirt')); l.wait(1);
    const u = await l.undo(); assert.equal(l.marks(), 1, u.line); assert.equal(dinner(), 1); assert.match(u.line!, /Red shirt/); assert.ok(l.things().includes('Red shirt'));
  }
});
test('a dose that was marked in the breath of a deletion is named, and asked about once something else was said', async () => {
  const l = await shirts(); await l.say('had it, forget the red shirt', [{ do: 'med_taken', id: 'M1' }, { do: 'forget', what: 'Red shirt' }]); assert.equal(l.marks(), 1); l.wait(1); await l.say('hello', [{ do: 'words', what: 'hello' }]); l.wait(1);
  const u = await l.undo(); assert.equal(l.marks(), 1, u.line); assert.equal(u.state, 'asking'); assert.match(u.question!.text, /Telma/);
});
