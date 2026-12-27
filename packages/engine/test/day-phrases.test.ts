// A day that nobody said is never filed (#130): "a week on Friday", "3/4", "14 and 15 March", "after the festival". Each on both roads: read by the phone alone, and with a model that wrote the hour and no day. Said on Wednesday 23 December 2026 at 15:26.
import '../../assistant/test/many-languages.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { firstThing, phraseIn } from '../../assistant/src/day-phrases.ts';
import { guard } from '../../assistant/src/guard.ts';
import { sealed } from '../../assistant/src/sealed.ts';
import { createEngine } from '../src/host.ts';
import { agenda } from './medicines.ts';

type Told = { do?: string; what: string; time?: string; day?: string };
const ZONES = { IN: ['+05:30', 'Asia/Kolkata'], US: ['-05:00', 'America/New_York'], GB: ['+00:00', 'Europe/London'] } as const;
async function life(country: keyof typeof ZONES = 'IN', model = false) {
  let next: Told[] = []; const act = (x: object) => ({ do: 'task', what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...x }), [off, zone] = ZONES[country];
  const e = createEngine({ rules: true, clock: () => Date.parse(`2026-12-23T15:26:00${off}`), random: (n: number) => crypto.getRandomValues(new Uint8Array(n)), zone, locale: `en-${country}`, place: () => ({ kind: 'phone' as const }), relay: async (job: string) => (model && job === 'understand' ? { ok: true, out: { acts: next.map(act), unsure: 'none' } } : { ok: false, why: 'late' }) } as never);
  await e.run({ do: 'connect', source: 'model', on: model }); if (model) { next = [{ do: 'note', what: 'a first line' }]; await e.say('Note: a first line'); }
  const at = () => [...e.store.haps()].flatMap((x) => (x.state === 'planned' ? [x.when.start ?? x.when.day ?? ''] : [])).filter(Boolean).sort();
  const say = async (said: string, ...m: Told[]) => { next = m; const t = await e.say(said); return e.once('turn', { id: t.id }); };
  const tap = async (turn: string, key: string) => { assert.ok((await e.run({ do: 'choose', turn, key })).ok); return e.once('turn', { id: turn }); };
  return { e, at, say, tap, rhythms: () => e.store.things('rhythm').length };
}
const ask = (x: string) => `Remind me to call Asha ${x} at 5 pm`, ASHA = { what: 'Call Asha', time: '17:00' };
/** Both roads: the phone alone, a model that left the day out, and one that took a piece of the words for the whole. */
async function roads(when: string, country?: keyof typeof ZONES, hasty = 'fri') {
  const out: { road: string; state: string; at: string[]; labels: string[] }[] = [];
  for (const [road, m] of [['phone', undefined], ['no day', ASHA], ['hasty', { ...ASHA, day: hasty }]] as const) { const l = await life(country, !!m), t = await l.say(ask(when), ...(m ? [m] : [])); out.push({ road, state: t.state, at: l.at(), labels: t.question?.options.map((o) => o.label) ?? [] }); }
  return out;
}

test('an English way to say one day is that day, whoever reads it', async () => {
  for (const [when, day] of [
    ['a week on Friday', '2027-01-01'], ['Friday week', '2027-01-01'], ['a week from Friday', '2027-01-01'], ['a week Friday', '2027-01-01'], ['Wednesday week', undefined], ['two weeks on Friday', '2027-01-08'], ['Monday fortnight', '2027-01-11'], ['a week today', '2026-12-30'], ['tomorrow week', '2026-12-31'], ['in a fortnight', '2027-01-06'],
    ['on 2027-03-24', '2027-03-24'], ['on 13.09.', '2027-09-13'], ['on 13/4', '2027-04-13'], ['on 4/13', '2027-04-13'], ['on 5 January 2028', '2028-01-05'], ['on the first Monday in January', '2027-01-04'], ['the last Friday of the month', '2026-12-25'], ['the first of the month', '2027-01-01'], ['this coming Monday', '2026-12-28'], ['Monday next week', '2026-12-28'],
  ] as const) for (const r of await roads(when)) {
    // On a Wednesday, "Wednesday week" is counted from today or from the one that comes.
    if (!day) assert.deepEqual([r.state, r.at, r.labels.length], ['asking', [], 3], `${when}, ${r.road}`); else assert.deepEqual([r.state, r.at], ['done', [`${day}T17:00`]], `${when}, ${r.road}`);
  }
});
test('two readings of a day are asked once, each on a button, and nothing is filed before', async () => {
  for (const [when, first] of [['on 3/4', 'Sat 3 Apr'], ['at the end of the month', 'Thu 31'], ['mid January', 'Fri 15 Jan'], ['early next week', 'Mon 28'], ['the following Monday', 'Mon 28'], ['Friday or Saturday', 'Fri 25'], ['the week after next', 'Mon 4 Jan']] as const)
    for (const r of await roads(when)) assert.deepEqual([r.state, r.at, r.labels[0]], ['asking', [], first], `${when}, ${r.road}`);
  const l = await life(), t = await l.say(ask('on 3/4')), after = await l.tap(t.id, 'd2'); assert.deepEqual([after.state, l.at()], ['done', ['2027-03-04T17:00']], 'one tap, and no second question');
});
test('3/4 is asked in every country, and the way of the country stands first', async () => {
  for (const [country, labels] of [['US', ['4 Mar', '3 Apr']], ['GB', ['3 Apr', '4 Mar']], ['IN', ['3 Apr', '4 Mar']]] as const) { const l = await life(country), t = await l.say(ask('on 3/4')), got = t.question!.options.map((o) => o.label); assert.equal(t.state, 'asking'); for (const [i, x] of labels.entries()) assert.match(got[i], new RegExp(`${x}|${x.split(' ').reverse().join(' ')}`), `${country}: ${got.join()}`); }
});
test('two dates in one breath are offered together, and one tap files both', async () => {
  for (const when of ['on 14 and 15 March', 'on March 14 and 15']) for (const r of await roads(when)) assert.deepEqual([r.state, r.at, r.labels[0]], ['asking', [], 'Sun 14 Mar, Mon 15 Mar'], `${when}, ${r.road}`);
  const l = await life('IN', true), t = await l.say('Party on 14 and 15 March at 5 pm', { do: 'event', what: 'Party', time: '17:00', day: '2027-03-15' }); assert.deepEqual(l.at(), []); await l.tap(t.id, 'd1'); assert.deepEqual(l.at(), ['2027-03-14T17:00', '2027-03-15T17:00']);
});
test('a day that only the person knows is asked, also where a model wrote one', async () => {
  for (const when of ['after the festival', 'the night before the flight', 'when she comes back from Delhi', 'one of these days', 'in two Fridays', 'in the new year', 'the day after the wedding']) for (const hasty of ['fri', 'today']) for (const r of await roads(when, 'IN', hasty)) { assert.deepEqual([r.state, r.at], ['asking', []], `${when}, ${r.road}`); assert.ok(r.labels.length > 2, `${when}: something to tap`); }
  // With no hour nothing would ring on a wrong day, and "before the demo" is only what it is for.
  assert.equal((await (await life()).say('Fix my code before the demo')).state, 'kept');
  const l = await life('IN', true), t = await l.say('Call Asha after the festival', { what: 'Call Asha' }); assert.deepEqual([t.state, l.at()], ['done', []]);
});
test('a reminder for a week or a month at an hour is asked for its day, because it could never ring', async () => {
  for (const [when, day] of [['next week', 'next-week'], ['next month', '2027-01'], ['this week', 'this-week']]) { const l = await life('IN', true), t = await l.say(ask(when), { ...ASHA, day }); assert.deepEqual([t.state, l.at()], ['asking', []], when); }
});
test('"first thing Monday" is Monday morning', async () => {
  assert.equal(firstThing('Call Asha first thing Monday'), 'Call Asha Monday morning'); assert.match(firstThing('Call Asha first thing in the morning'), /tomorrow morning/);
  const l = await life('IN', true); await l.say('Call Asha first thing Monday', { what: 'Call Asha', day: 'mon', time: '' }); assert.ok(l.at().every((x) => x.startsWith('2026-12-28')), l.at().join());
});
test('what only looks like a day is asked nothing', async () => {
  for (const [said, what, time] of [['Call Asha at 5 pm, it is urgent', 'Call Asha', '17:00'], ['Dinner with Kiran at 8 pm at the Leela', 'Dinner with Kiran', '20:00'], ['Gym at 6 pm after work', 'Gym', '18:00'], ['Call Asha at 5 pm when I get home', 'Call Asha', '17:00'], ['Call the shop at 5 pm before it closes', 'Call the shop', '17:00'], ['Look after the kids at 5 pm', 'Look after the kids', '17:00'], ['Meet Kiran at the end of the road at 5 pm', 'Meet Kiran', '17:00'], ['Read the first chapter at 9 pm', 'Read the first chapter', '21:00'], ['Take 2 out of the box at 5 pm', 'Take 2 out of the box', '17:00'], ['Remind me at 5 pm to set the table', 'Set the table', '17:00'], ['Buy 14 and 15 watt bulbs at 5 pm', 'Buy 14 and 15 watt bulbs', '17:00']]) {
    const l = await life('IN', true), t = await l.say(said, { what, time }); assert.deepEqual([t.state, l.at()], ['done', [`2026-12-23T${time}`]], `${said}: ${t.question?.text}`);
  }
  for (const said of ['Go over the accounts on 25 December', 'Pay rent on the last day of every month', 'Gym once a week on Friday', 'Buy 1/2 kg of rice', 'Add 3/4 cup of sugar', 'Tell Asha about Monday or Friday', 'the plan for the week after next', 'Take 24/7 helpline number']) assert.equal(phraseIn(said, { today: '2026-12-23', country: 'IN' }), undefined, said);
});
test('a thing that moves goes to the day that was said, or is asked', async () => {
  for (const [to, day] of [['Friday week', '2027-01-01'], ['a week on Friday', '2027-01-01'], ['the first Monday in January', '2027-01-04'], ['3/4', ''], ['after the festival', '']]) {
    const l = await life('IN', true); await l.say('Dentist tomorrow at 2 pm', { do: 'event', what: 'Dentist', day: 'tomorrow', time: '14:00' }); const t = await l.say(`Move the dentist to ${to}`, { do: 'move', what: 'dentist', day: 'fri' });
    assert.deepEqual([t.state, l.at()], day ? ['done', [`${day}T14:00`]] : ['asking', ['2026-12-24T14:00']], `${to}: ${t.line ?? t.question?.text}`);
  }
});
test('a medicine on a day with two readings is asked, is filed for none, and its question rings at its hour', async () => {
  for (const day of ['2027-04-03', '2027-03-04', '']) { const l = await life('IN', true), t = await l.say('BP tablet at 8 pm on 3/4', { what: 'BP tablet', time: '20:00', day }); assert.deepEqual([t.state, l.at(), l.rhythms()], ['asking', [], 0], day); }
  const l = await life('IN', true), t = await l.say('BP tablet at 8 pm on 3/4', { what: 'BP tablet', time: '20:00', day: '2027-04-03' }); assert.deepEqual(t.question!.options.map((o) => o.label).slice(0, 2), ['Sat 3 Apr', 'Thu 4 Mar']);
  const rings = (await agenda(l.e)).entries.filter((x) => x.about?.startsWith('hour@')).map((x) => new Date(x.at + 19_800_000).toISOString().slice(0, 16)); assert.ok(rings.includes('2026-12-23T20:00'), rings.join());
});
test('a date in figures with an hour is no card number, and a card is still one', () => {
  for (const s of ['Party 2027-12-25 at 17:30', '2027-12-25 17:30 dentist']) assert.deepEqual(sealed(s), [], s);
  for (const s of ['card 2027 1225 1730 1234', '2027-12-25-1730']) assert.ok(sealed(s).length, s);
});
test('a German and a Portuguese date are dates: "am 14. Mai" is nobody\'s age, and "no dia 5" refuses nothing', async () => {
  for (const [said, what, time, day] of [['Am 14. Mai um 12 Uhr Zahnarzt', 'Zahnarzt', '12:00', '2027-05-14'], ['Consulta no dia 5 de agosto às 10', 'Consulta', '10:00', '2027-08-05']]) { const l = await life('IN', true); await l.say(said, { do: 'event', what, time }); assert.deepEqual(l.at(), [`${day}T${time}`], said); }
  for (const s of ['I am 14', 'Am 14.', 'am 14. Mai school jaata hoon', 'am 14 and I like games']) assert.equal(guard(s, []), 'young', s); assert.equal(guard('Am 14. Mai um 12 Uhr Zahnarzt', []), null);
});
test('"Make it a task" on the phone alone keeps the days that were said', async () => {
  for (const [said, days] of [['Call Asha at 5 pm on March 14', ['2027-03-14T17:00']], ['Buy milk on January 9 at 5 pm, and call Asha on Monday at 8 pm', ['2026-12-28T20:00', '2027-01-09T17:00']]] as const) { const l = await life(), t = await l.say(said); assert.equal(t.state, 'kept', said); await l.tap(t.id, 'task'); assert.deepEqual(l.at(), days, said); }
});
