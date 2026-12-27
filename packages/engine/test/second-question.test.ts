// Two things in one sentence that each have to be asked about: the second question comes after the first, and no thing is lost in silence behind "Noted" (#116, #115, proposal 062). Read rightly by a stand-in for the model, on Wednesday 23 December at 15:26.
import '../../assistant/test/many-languages.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Act } from '@vidura/assistant';
import { createEngine } from '../src/host.ts';
import { refused } from '../../assistant/src/one-take.ts';
import { medicine } from './medicines.ts';

type Some = Partial<Act> & Pick<Act, 'what'>;
const pill = (what: string, time: string, m: Partial<Act> = {}): Some => ({ do: 'task', what, time, repeat: 'daily', ...m });
/** What is said, how a reader reads it, and what stands on record once every question about it is answered. */
const THINGS: { name: string; said: string; act: Some; is: RegExp }[] = [
  { name: 'a weekly medicine', said: 'take calcium every Sunday at 8 pm', act: pill('Calcium', '20:00', { repeat: 'weekly', day: 'sun' }), is: /calcium/i },
  { name: 'one Vidura does not know', said: 'take Xyzol every day at 8 am', act: pill('Xyzol', '08:00'), is: /xyzol/i },
  { name: 'one with no hour', said: 'take Metformin every day', act: pill('Metformin', ''), is: /metformin/i },
  { name: 'one at a second hour', said: 'take the BP tablet every day at 9 pm', act: pill('BP tablet', '21:00'), is: /BP tablet/ },
  { name: 'a payment', said: 'I paid the plumber', act: { do: 'spend', what: 'Plumber' }, is: /plumber/i },
  { name: 'another payment', said: 'I paid for the milk', act: { do: 'spend', what: 'Milk' }, is: /milk/i },
  { name: 'an appointment to move', said: 'move the dentist', act: { do: 'move', what: 'Dentist' }, is: /dentist/i },
  { name: 'a day that is past', said: 'call Asha on 20 December', act: { do: 'task', what: 'Call Asha', day: '2026-12-20' as Act['day'] }, is: /call asha/i },
];
async function life(acts: Some[]) {
  let before = true, now = Date.parse('2026-12-23T15:26:00+05:30'); const act = (x: object) => ({ do: 'task', what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...x });
  const e = createEngine({ rules: true, clock: () => (now += 5), random: (n: number) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' as const }), relay: async (job: string) => { if (job !== 'understand') return { ok: false, why: 'late' }; return { ok: true, out: { acts: before ? [act({ do: 'event', what: 'Dentist', day: 'sat', time: '16:00' })] : acts.map(act), unsure: 'none' } }; } } as never);
  e.change(() => e.store.commit('meera', medicine('BP tablet', '09:00'))); await e.run({ do: 'connect', source: 'model', on: true }); await e.say('Dentist on Saturday at 4'); before = false; return e;
}
type E = Awaited<ReturnType<typeof life>>;
/** Everything that stands on record: what repeats with its rule, and what is planned or was paid, with its day and its sum. */
const holds = (e: E) => [...e.store.recs.values()].flatMap((x) => {
  if (e.store.isOff(x.id)) return [];
  if ('role' in x) return x.rule && x.state !== 'dropped' && x.rule.until !== x.rule.from ? [`${x.name} ${x.rule.freq} ${x.rule.on ?? ''} ${x.rule.at ?? ''}`] : [];
  return x.act !== 'said' && !x.slot ? [`${(x.thing && e.store.find(x.thing)?.name) || x.text} ${x.state} ${x.when.start ?? x.when.day} ${x.effects.map((f) => ('n' in f ? f.n : '')).join()}`] : [];
});
/** Every question is answered as somebody would: the first button, or a word that is typed. */
async function through(e: E, said: string) {
  const { id } = await e.say(said), asked: string[] = [], lines: string[] = []; await e.idle();
  for (let i = 0; i < 8; i++) {
    const t = await e.once('turn', { id }), q = t.question; if (t.line) lines.push(t.line); if (!q || (q.options.length && q.options.every((o) => o.key === 'once'))) return { asked, lines };
    asked.push(q.text); const typed = /How much/.test(q.text) ? (/Milk/.test(q.text) ? '90' : '640') : /At what time/.test(q.text) ? '10 pm' : q.options.length ? undefined : 'Friday';
    if (typed) await e.say(typed); else await e.run({ do: 'choose', turn: id, key: q.options[0].key }); await e.idle();
  }
  return assert.fail(`${said}: it asks without end: ${asked.join(' / ')}`);
}
/** Which sum goes to which is another test's. */
const unpriced = (y: string) => y.replace(/ -\d+,\d+$/, ' paid'), big = (x: string) => `${x[0].toUpperCase()}${x.slice(1)}`, stands = (e: E, x: (typeof THINGS)[number]) => holds(e).filter((y) => x.is.test(y)).sort();

test('of two things that each have to be asked about, both are asked, and both stand on record as each does alone', async () => {
  const alone = new Map<string, string[]>(); for (const x of THINGS) { const e = await life([x.act]), t = await through(e, big(x.said)); assert.equal(t.asked.length, 1, x.name); alone.set(x.name, stands(e, x)); }
  for (const a of THINGS) for (const b of THINGS) if (a !== b) for (const said of [`${big(a.said)} and ${b.said}`, `${big(a.said)}. ${big(b.said)}`]) {
    const e = await life([a.act, b.act]), t = await through(e, said), hour = [a, b].find((x) => x.act.time)?.act.time;
    for (const x of [a, b]) {
      // Of two tablets with one hour between them, the hour is meant for both where it stands behind them or the one with no hour comes first. It is said, and both ring.
      // Where the one with no hour stands second and says its days, it is asked for its hour, and rings at the one that was answered (the LEAD, 26 December, 05:33 UTC, on issue 1; #114). No longer tested here: that it rings unasked at the other one's hour.
      if (hour && [a, b].some((y) => y.name === 'one with no hour')) { const second = b.name === 'one with no hour'; assert.equal(t.asked.some((y) => /At what time, for Metformin/.test(y)), second, `${said}: ${t.asked.join(' / ')}`); assert.ok(stands(e, x).some((y) => y.includes(x.act.time || (second ? '22:00' : hour))), `${said}: ${x.name}`); continue; }
      assert.deepEqual(stands(e, x).map(unpriced), alone.get(x.name)!.map(unpriced), `${said}: ${x.name}, asked: ${t.asked.join(' / ')}`);
    }
    if (!(hour && [a, b].some((y) => y.name === 'one with no hour'))) assert.equal(t.asked.length, 2, `${said}: ${t.asked.join(' / ')}`);
  }
});
test('"How much was it?" says of what where two sums are missing, and each answer goes to its own', async () => {
  const e = await life([THINGS[4].act, THINGS[5].act]), t = await through(e, 'I paid the plumber and I paid for the milk');
  assert.deepEqual(t.asked, ['Plumber: How much was it?', 'Milk: How much was it?']); assert.deepEqual([stands(e, THINGS[4]), stands(e, THINGS[5])].map((x) => x.join()), ['Plumber done 2026-12-23 -64000,64000', 'Milk done 2026-12-23 -9000,9000']);
});
test('the question that rings comes first, whatever was said first', async () => {
  const e = await life([THINGS[4].act, THINGS[2].act]), t = await through(e, 'I paid the plumber and take Metformin every day'); assert.deepEqual(t.asked, ['At what time, for Metformin?', 'How much was it?']);
});
test('what was paid makes no errand of the tablet beside it, and what is bought stays one', async () => {
  for (const said of ['Take Metformin every day at 8 pm. I paid the plumber 600', 'I paid the plumber 600 and take Metformin every day at 8 pm']) { const e = await life([pill('Metformin', '20:00'), { do: 'spend', what: 'Plumber', amount: '600' }].sort((a, b) => said.indexOf(a.what!) - said.indexOf(b.what!)) as Some[]); await e.say(said); await e.idle(); assert.ok(e.store.things('rhythm').some((x) => /metformin/i.test(x.name) && x.give === 'skip'), said); }
  // Without "every day" too: the tablet is asked about or rings, and is no errand of today.
  for (const said of ['I paid the plumber 600 and take Metformin at 8 pm', 'Take Metformin at 8 pm. I paid the plumber 600']) { const e = await life([{ do: 'task', what: 'take Metformin', time: '20:00' }, { do: 'spend', what: 'Plumber', amount: '600' }].sort((a, b) => said.toLowerCase().indexOf(a.what!.toLowerCase()) - said.toLowerCase().indexOf(b.what!.toLowerCase())) as Some[]); await e.say(said); await e.idle(); assert.ok(e.store.things('rhythm').some((x) => /metformin/i.test(x.name) && x.give === 'skip'), said); }
  const e = await life([{ do: 'task', what: 'Buy Metformin', day: '2026-12-24' as Act['day'] }, { do: 'spend', what: 'Plumber', amount: '600' }]); await e.say('Buy Metformin tomorrow and I paid the plumber 600'); await e.idle(); assert.ok(!e.store.things('rhythm').some((x) => /metformin/i.test(x.name)));
});
test('an answer goes to the question that was put last, and not to one from before', async () => {
  const e = await life([THINGS[6].act, THINGS[7].act]), { id } = await e.say('Move the dentist and call Asha on 20 December'); await e.idle(); await e.say('Friday'); await e.idle();
  assert.match((await e.once('turn', { id })).question!.text, /Asha/); await e.say('Saturday'); await e.idle(); assert.equal((await e.once('turn', { id })).question, undefined); assert.deepEqual([stands(e, THINGS[6]), stands(e, THINGS[7])].map((x) => x.join()), ['Dentist planned 2026-12-25T16:00 ', 'Call Asha planned 2026-12-26 ']);
});
test('shopping stays shopping, also when a reader makes two of it and leaves the verb with the first', async () => {
  const doses = (e: E) => e.store.things('rhythm').filter((x) => x.give === 'skip').map((x) => `${x.name} ${x.rule?.at}`);
  for (const [said, first] of [['Buy milk and Metformin at 6 pm', 'Milk'], ['Remind me to buy milk and Metformin at 6 pm', 'Milk'], ['Order milk and Metformin for 6 pm', 'Order milk'], ['Pick up the shirts and Metformin at 6 pm', 'Shirts'], ['Buy milk and the BP tablet at 6 pm', 'Milk']] as const) {
    const it = /BP/.test(said) ? 'BP tablet' : 'Metformin', e = await life([{ do: 'task', what: first, day: '2026-12-23' as Act['day'], time: '18:00' }, { do: 'task', what: it, day: '2026-12-23' as Act['day'], time: '18:00' }]), t = await e.say(said); await e.idle(); assert.deepEqual([t.question, doses(e)], [undefined, ['BP tablet 09:00']], said);
  }
  const e = await life([pill('Metformin', '20:00'), { do: 'task', what: 'Buy the tablets at the pharmacy', time: '18:00', day: '2026-12-23' as Act['day'] }]), t = await e.say('Take Metformin every day at 8 pm. Buy the tablets at the pharmacy, they are for Amma, at 6 pm'); await e.idle(); assert.doesNotMatch(t.question?.text ?? '', /When shall I/); assert.ok(!doses(e).some((x) => /18:00/.test(x)));
});
test('a second hour for a tablet is asked about beside other medicines too, in every order, and the others are filed meanwhile (#119)', async () => {
  const BP = pill('BP tablet', '21:00'), M = pill('Metformin', '20:00'), T = pill('Thyronorm', '07:00'), SAID = new Map([[BP, 'take the BP tablet every day at 9 pm'], [M, 'take Metformin every day at 8 pm'], [T, 'take Thyronorm every day at 7 am']]), doses = (e: E) => e.store.things('rhythm').filter((x) => x.give === 'skip' && x.state !== 'dropped').map((x) => `${x.name} ${x.rule?.at}`).sort();
  for (const all of [[M, BP], [BP, M], [M, BP, T], [BP, T, M], [M, T, BP]]) for (const [key, bp] of [['i0900', ['BP tablet 21:00']], ['well', ['BP tablet 09:00', 'BP tablet 21:00']], ['leave', ['BP tablet 09:00']]] as const) {
    const e = await life(all), said = big(all.map((x) => SAID.get(x)).join(' and ')), t = await e.say(said), others = all.filter((x) => x !== BP).map((x) => `${x.what} ${x.time}`); await e.idle();
    assert.match(t.question?.text ?? '', /BP tablet rings at 09:00 already/, said); assert.deepEqual(doses(e), ['BP tablet 09:00', ...others].sort(), `${said}: before the answer`);
    await e.run({ do: 'choose', turn: t.id, key }); await e.idle(); assert.deepEqual(doses(e), [...bp, ...others].sort(), `${said}: ${key}`); assert.ok(!(await e.once('turn', { id: t.id })).question?.options.some((o) => o.key === 'well'), 'asked once');
  }
});
test('two tablets that each ring already are both asked about, and "as well" said once is nobody\'s for certain (#119)', async () => {
  for (const said of ['Take the BP tablet every day at 9 pm and take Metformin every day at 8 pm', 'Take the BP tablet every day at 9 pm and take Metformin every day at 8 pm as well']) {
    const e = await life([pill('BP tablet', '21:00'), pill('Metformin', '20:00')]); e.change(() => e.store.commit('meera', medicine('Metformin', '08:00'))); const { id } = await e.say(said), asked: string[] = []; await e.idle();
    for (let q = (await e.once('turn', { id })).question; q?.options.some((o) => o.key === 'well'); q = (await e.once('turn', { id })).question) { asked.push(q.text); assert.ok(asked.length < 4); await e.run({ do: 'choose', turn: id, key: q.options[0].key }); await e.idle(); }
    assert.equal(asked.length, 2, asked.join(' / ')); assert.match(asked[0], /BP tablet/); assert.match(asked[1], /Metformin/); assert.deepEqual(e.store.things('rhythm').filter((x) => x.give === 'skip' && x.state !== 'dropped').map((x) => `${x.name} ${x.rule?.at}`).sort(), ['BP tablet 21:00', 'Metformin 20:00'], said);
  }
});
const doses = (e: E) => e.store.things('rhythm').filter((x) => x.give === 'skip' && x.state !== 'dropped' && x.name !== 'BP tablet').map((x) => `${x.name} ${x.rule?.at}`), LUNCH: Some = { do: 'spend', what: 'Lunch', amount: '400' }, IRON: Some = { do: 'task', what: 'Iron tablet', time: '19:00' };
test('a tablet that nobody called daily: that it is every day\'s is said with its hour beside anything else, and one tap makes it only today\'s', async () => {
  for (const [said, acts] of [['Take the iron tablet at 7 pm and I paid 400 for lunch', [IRON, LUNCH]], ['I paid 400 for lunch and take the iron tablet at 7 pm', [LUNCH, IRON]]] as [string, Some[]][]) {
    const e = await life(acts), t = await e.say(said); await e.idle(); assert.match(t.question?.text ?? '', /iron tablet, every day at 19:00/i, said); assert.deepEqual(t.question?.options.map((o) => o.key), ['once']); assert.deepEqual(doses(e), ['Iron tablet 19:00']);
    await e.run({ do: 'choose', turn: t.id, key: 'once' }); await e.idle(); const all = holds(e), rules = e.store.things('rhythm').filter((x) => /iron/i.test(x.name) && x.state !== 'dropped').map((x) => x.rule); assert.deepEqual(rules.map((x) => [x?.at, x?.from, x?.until]), [['19:00', '2026-12-23', '2026-12-23']], said); assert.equal(all.filter((x) => /-40000/.test(x)).length, 1, `the lunch stands, once: ${all.join(' / ')}`);
  }
  const e = await life([IRON, THINGS[4].act]), t = await e.say('Take the iron tablet at 7 pm and I paid the plumber'); await e.idle(); assert.match(t.line ?? '', /iron tablet, every day at 19:00/i); assert.match(t.question!.text, /How much/);
});
test('an answer that asks something itself is settled first: a sum is never taken for the hour of a tablet', async () => {
  const e = await life([THINGS[2].act, THINGS[4].act]), { id } = await e.say('Take Metformin every day and I paid the plumber'); await e.idle(); const t = await e.say('8'); await e.idle();
  const open = async () => (await Promise.all([id, t.id].map(async (x) => (await e.once('turn', { id: x })).question?.text))).filter(Boolean); assert.equal((await open()).length, 1, (await open()).join(' / ')); assert.doesNotMatch((await open())[0]!, /How much/);
  await e.run({ do: 'choose', turn: t.id, key: (await e.once('turn', { id: t.id })).question!.options[0].key }); await e.idle(); const [hour] = doses(e); assert.match(hour, /Metformin \d\d:00/); assert.deepEqual(await open(), ['Plumber: How much was it?']);
  await e.say('20'); await e.idle(); assert.deepEqual(doses(e), [hour]); assert.ok(stands(e, THINGS[4]).some((x) => /-2000,2000/.test(x)), holds(e).join(' / ')); assert.deepEqual(await open(), []);
});
test('a typed sum goes to the question that was put last, also when that stands under an older sentence', async () => {
  const e = await life([THINGS[6].act, THINGS[4].act]), { id } = await e.say('Move the dentist and I paid the plumber'); await e.idle(); await e.say('Friday'); await e.idle(); assert.match((await e.once('turn', { id })).question!.text, /How much/); await e.say('500'); await e.idle(); assert.ok(stands(e, THINGS[4]).some((x) => /-50000/.test(x)));
});
test('what rings is never held back behind an answer that asks: the second tablet rings on', async () => {
  const e = await life([THINGS[2].act, pill('Thyronorm', '')]), { id } = await e.say('Take Metformin every day and take Thyronorm every day'); await e.idle(); assert.match((await e.once('turn', { id })).question!.text, /Metformin/);
  const t = await e.say('8'); await e.idle(); assert.ok(t.question, 'morning or evening'); const q = (await e.once('turn', { id })).question; assert.match(q?.text ?? '', /Thyronorm/); assert.equal(q?.options.length !== 0, true);
});
test('"Only today" is an offer and no question: what waits is put at once, where it stood', async () => {
  const e = await life([{ do: 'task', what: 'Iron tablet' }, THINGS[4].act]), { id } = await e.say('Take the iron tablet and I paid the plumber'); await e.idle(); assert.match((await e.once('turn', { id })).question!.text, /iron/i);
  const t = await e.say('7 pm'); await e.idle(); assert.deepEqual((await e.once('turn', { id: t.id })).question?.options.map((o) => o.key), ['once']); assert.match((await e.once('turn', { id })).question!.text, /How much/); await e.say('640'); await e.idle(); assert.ok(stands(e, THINGS[4]).some((x) => /-64000/.test(x)));
});
test('a sum that is typed goes to the last question that it can answer, and is not lost at one that asks for a day', async () => {
  const e = await life([THINGS[6].act, THINGS[7].act]), { id } = await e.say('Move the dentist and call Asha on 20 December'); await e.idle(); const day = (await e.once('turn', { id })).question!.options[0].key;
  // A reader that reads the second sentence as the first would hide what is tried here.
  const t = await e.say('Paid Kiran'); await e.idle(); if (!/How much/.test((await e.once('turn', { id: t.id })).question?.text ?? '')) e.change(() => { const h = e.store.get(t.id) as { id: string }; e.store.commit('meera', [{ ...h, reply: { state: 'asking', question: { text: 'How much was it?', options: [] }, pending: { need: 'amount', deed: { do: 'spend', what: 'Kiran', when: { day: '2026-12-23' } } } } } as never]); });
  await e.run({ do: 'choose', turn: id, key: day }); await e.idle(); assert.match((await e.once('turn', { id })).question!.text, /Asha/); await e.say('500'); await e.idle(); assert.ok(holds(e).some((x) => /Kiran done 2026-12-23 -50000/.test(x)), holds(e).join(' / '));
});
test('a sum is no answer to a question when something else was said after it, also within the same minute', async () => {
  // Sixteen times: were the order of a minute left to chance, half of them would go wrong.
  for (let i = 0; i < 16; i++) { const e = await life([THINGS[4].act]); await e.say('I paid the plumber'); await e.idle(); await e.run({ do: 'connect', source: 'model', on: false }); await e.say('Lunch 90'); await e.idle(); await e.say('640'); await e.idle(); assert.ok(!stands(e, THINGS[4]).length, holds(e).join(' / ')); }
});

// ---- What a reader of #116 left (#121)
test('a medicine Vidura does not know is asked for its hour beside another one, whether the reader kept the word "take" or not', async () => {
  for (const what of ['Xyzol', 'Take Xyzol']) for (const [said, acts] of [['Take Metformin every day and take Xyzol every day', [pill('Metformin', ''), pill(what, '')]], ['Take Xyzol every day and take Metformin every day', [pill(what, ''), pill('Metformin', '')]], ['Take Xyzol every day', [pill(what, '')]], ['Take Xyzol every day and I paid the plumber', [pill(what, ''), THINGS[4].act]]] as [string, Some[]][]) {
    const e = await life(acts), { id } = await e.say(said), asked: string[] = []; await e.idle();
    for (let i = 0; i < 3; i++) { const q = (await e.once('turn', { id })).question; if (!q) break; asked.push(q.text); if (/At what time/.test(q.text)) await e.say('10 pm'); else await e.run({ do: 'choose', turn: id, key: q.options[0].key }); await e.idle(); }
    assert.ok(asked.includes('At what time, for Xyzol?'), `${said} (${what}): ${asked.join(' / ')}`); assert.deepEqual(holds(e).filter((x) => /xyzol/i.test(x)), ['Xyzol day  22:00'], said); if (/Metformin/.test(said)) assert.deepEqual(holds(e).filter((x) => /metformin/i.test(x)), ['Metformin day  22:00'], said);
  }
  // What nobody swallows is asked nothing.
  for (const what of ['notes', 'a walk', 'the bus', 'photos', 'orders', 'vitals', 'selfies']) { const e = await life([pill(what, '')]), t = await through(e, `Take ${what} every day`); assert.deepEqual(t.asked, [], what); assert.equal(holds(e).filter((x) => x.toLowerCase().startsWith(what)).length, 1, what); }
});
test('an Undo that takes a medicine back says its name, whatever else it takes', async () => {
  for (const [said, acts, line] of [
    ['Take the iron tablet at 7 pm today and I paid 400 for lunch', [pill('Iron tablet', '19:00', { repeat: '', day: 'today' }), { do: 'spend', what: 'Lunch', amount: '400' }], /^Back as it was: iron tablet, Lunch\.$/i],
    ['Take Metformin every day at 8 pm and I paid the plumber 600', [pill('Metformin', '20:00'), { do: 'spend', what: 'Plumber', amount: '600' }], /^Back as it was: Metformin, Plumber\.$/],
    ['I paid the plumber 600', [{ do: 'spend', what: 'Plumber', amount: '600' }], /^Back as it was: Plumber\.$/],
  ] as [string, Some[], RegExp][]) {
    const e = await life(acts), before = holds(e); await e.say(said); await e.idle(); assert.notDeepEqual(holds(e), before, said); const u = await e.say('undo'); assert.match(u.line ?? '', line, said); assert.deepEqual(holds(e), before, said);
  }
});
// ---- What a reader of #121 found
/** What repeats now, by its name and hour. */
const daily = (e: E) => holds(e).filter((x) => / day /.test(x)).sort();
test('"No, it is no medicine" takes back what that question was about, and not the answer to the question before it', async () => {
  const bp = pill('BP tablet', '21:00'), two = 'Take the BP tablet every day at 9 pm and take Xyzol every day at 8 am';
  for (const typed of [false, true]) for (const [key, hours] of [['i0900', ['BP tablet day  21:00']], ['well', ['BP tablet day  09:00', 'BP tablet day  21:00']], ['leave', ['BP tablet day  09:00']]] as const) for (const acts of [[bp, pill('Take Xyzol', '08:00')], [bp, pill('Xyzol', '08:00')]]) {
    const e = await life(acts), { id } = await e.say(two); await e.idle(); await e.run({ do: 'choose', turn: id, key }); await e.idle(); assert.equal((await e.once('turn', { id })).question?.text, 'Is Xyzol a medicine?');
    if (typed) await e.say('no'); else await e.run({ do: 'choose', turn: id, key: 'no' }); await e.idle();
    assert.deepEqual(daily(e).filter((x) => /BP/.test(x)), hours, `${key} ${typed}`); assert.equal(daily(e).filter((x) => /xyzol/i.test(x)).length, 1, `${key} ${typed}: ${daily(e).join(' / ')}`);
  }
});
test('beside a medicine of one day a medicine Vidura does not know stays on record', async () => {
  for (const [said, acts] of [['Take Xyzol every day and take the iron tablet at 7 pm today', [pill('Xyzol', ''), pill('Iron tablet', '19:00', { repeat: '', day: 'today' })]], ['Take Xyzol every day and Amma takes Ecosprin every day at 9 am', [pill('Xyzol', ''), pill('Ecosprin', '09:00', { who: 'Amma' })]]] as [string, Some[]][]) { const e = await life(acts); await through(e, said); assert.ok(daily(e).some((x) => /xyzol/i.test(x)), `${said}: ${daily(e).join(' / ')}`); }
});
test('what else the sentence had filed stays, whether "No" is tapped or typed, and whichever question was answered before', async () => {
  const z = pill('Take Zolvit', '07:00'), bp = pill('BP tablet', '22:00'), mid: [string, Some, RegExp][] = [['take calcium every day at 9 pm', pill('Calcium', '21:00'), /calcium/i], ['I paid 400 for lunch', { do: 'spend', what: 'Lunch', amount: '400' }, /lunch/i], ['call Asha tomorrow at 5 pm', { do: 'task', what: 'Call Asha', day: 'tomorrow' as Act['day'], time: '17:00' }, /call asha/i]];
  for (const [words, act, is] of mid) for (const first of ['i0900', 'well', 'leave', '']) for (const typed of [false, true]) {
    const e = await life(first ? [bp, act, z] : [act, z]), { id } = await e.say(`${first ? 'Take the BP tablet every day at 10 pm and ' : ''}${first ? words : big(words)} and take Zolvit every day at 7 am`); await e.idle(); if (first) { await e.run({ do: 'choose', turn: id, key: first }); await e.idle(); }
    assert.equal((await e.once('turn', { id })).question?.text, 'Is Zolvit a medicine?', `${words} ${first}`); if (typed) await e.say('no'); else await e.run({ do: 'choose', turn: id, key: 'no' }); await e.idle(); const now = holds(e), at = `${words}, ${first || 'nothing'} before, ${typed ? 'typed' : 'tapped'}: ${now.join(' / ')}`;
    assert.equal(now.filter((x) => is.test(x)).length, 1, at); assert.equal(now.filter((x) => /zolvit/i.test(x)).length, 1, at); assert.deepEqual(now.filter((x) => /^BP/.test(x)).map((x) => x.slice(-5)), first === 'i0900' ? ['22:00'] : first === 'well' ? ['09:00', '22:00'] : ['09:00'], at);
    e.tick(); assert.deepEqual(holds(e), now, at);
  }
});
test('of several medicines after one "take" each is asked for its hour, by the bare name too, and none ends as one record with both names (#121)', async () => {
  for (const [said, names] of [['Take Metformin and Xyzol every day', ['Metformin', 'Xyzol']], ['Take Xyzol and Metformin every day', ['Xyzol', 'Metformin']], ['take metformin and xyzol every day', ['Metformin', 'Xyzol']], ['Take Xyzol and Zyrafen every day', ['Xyzol', 'Zyrafen']], ['Take Metformin, Xyzol and Zyrafen every day', ['Metformin', 'Xyzol', 'Zyrafen']],
    ['I need to take Metformin and also my Xyzol daily', ['Metformin', 'Xyzol']], ['Tomar Metformin y Xyzol todos los días', ['Metformin', 'Xyzol']], ['Take Metformin and Ecosprin every day', ['Metformin', 'Ecosprin']], ['Take Ecosprin, Metformin and Crocin every day', ['Ecosprin', 'Metformin', 'Crocin']], ['Take both Metformin and Ecosprin every day', ['Metformin', 'Ecosprin']], ['Metformin and Ecosprin every day', ['Metformin', 'Ecosprin']]] as [string, string[]][]) {
    const e = await life(names.map((n) => pill(n, ''))), { id } = await e.say(said), asked: string[] = []; await e.idle();
    for (const [i] of names.entries()) {
      asked.push((await e.once('turn', { id })).question?.text ?? ''); const own = await e.say(`${names.length + 5 - i} pm`); await e.idle();
      if (own.question) { assert.equal(own.question.options[0].key, 'yes', said); await e.run({ do: 'choose', turn: own.id, key: 'yes' }); await e.idle(); }   // "Is Xyzol a medicine?"
    }
    names.forEach((n, i) => { assert.ok(asked[i].includes(n) && !names.some((m) => m !== n && asked[i].includes(m)), `${said}: ${asked.join(' / ')}`); });
    assert.deepEqual(daily(e).filter((x) => !/^BP/.test(x)), names.map((n, i) => `${n} day  ${names.length + 17 - i}:00`).sort(), said); assert.equal((await e.once('turn', { id })).question, undefined, said);
  }
  // Written with "the" it is not sure enough to be filed, so it is asked, and never silent.
  for (const said of ['Take the Xyzol every day']) { const e = await life([pill('Xyzol', '')]), t = await e.say(said); assert.ok(t.question, said); }
});
test('what somebody does beside a medicine every day, or takes without swallowing it, is asked for no hour', async () => {
  for (const what of ['pray', 'meditate', 'stretch', 'journal', 'walk', 'yoga', 'a shower', 'water', 'exercise', 'write', 'call Asha', 'skip breakfast', 'weigh myself', 'sleep early', 'eat well', 'gargle', 'fast', 'sudoku', 'squats', 'drive Arjun']) { const e = await life([pill('Metformin', ''), pill(what, '')]), t = await through(e, `Take Metformin and ${what} every day`); assert.deepEqual(t.asked, ['At what time, for Metformin?'], what); }
  for (const what of ['minutes', 'register', 'tram', 'ferry', 'dictation', 'subway', 'escalator', 'shuttle', 'bins', 'kids']) { const e = await life([pill(what, '')]), t = await through(e, `Take the ${what} every day`); assert.deepEqual(t.asked, [], what); }
  for (const [said, what] of [['Start karate every day', 'Karate'], ['I have to have lunch every day', 'Lunch']]) { const e = await life([pill(what, '')]), t = await through(e, said); assert.deepEqual(t.asked, [], said); }
});
// Until #151 it stood there without an hour, and nobody asked for one. Now it is asked about like the other, so this looks after the answers and no longer before them.
test('of several medicines with a condition behind them the unknown one stays on record, and the condition is not lost (#121)', async () => {
  const M = (m: Partial<Act> = {}) => [pill('Metformin', '', m), pill('Xyzol', '', m)], sun = { repeat: 'weekly' as const, day: 'sun' as Act['day'] };
  for (const [said, acts] of [['Take Metformin and Xyzol every day except Sunday', M()], ['Take Metformin and Xyzol every Sunday', M(sun)], ['Take Metformin and Xyzol on weekdays', M()], ['Take Metformin and Xyzol every other day', M()], ['Take Metformin and Xyzol every 8 hours', M()], ['Take Metformin and Xyzol every day at 8 am', M()], ['Take Metformin and Xyzol every day for 10 days', M()], ['Take Metformin and Xyzol every day until 5 January', M()], ['Take Metformin and Xyzol twice a day', M()],
    ['Take both Metformin and Xyzol every day except Sunday', M()], ['Take both Metformin and Xyzol for 10 days', M()], ['Take Metformin and Xyzol every day but not Xyzol on Sunday', M()], ['Take Metformin and Xyzol every day but not Xyzol on travel days', M()], ['Take Metformin and Xyzol every day, whichever is there first', M()], ['Take Metformin and Xyzol at 8 am and 8 pm', M()], ['Take 2 Metformin and 3 Xyzol every day', M()], ['Take Metformin 500 and Xyzol 75 every day', M()], ['Take Metformin at 8 am and Xyzol every day', [pill('Metformin', '08:00'), pill('Xyzol', '')]], ['Remind Amma to take Metformin and Xyzol every day', M()], ['Take Metformin and Xyzol every day and water the plants every Sunday', [...M(), pill('Water the plants', '', sun)]]] as [string, Some[]][]) {
    const e = await life(acts); await e.say(said); await e.idle(); const asked = await answered(e, said), names = e.store.things('rhythm').map((x) => x.name); assert.ok(names.some((x) => /xyzol/i.test(x) && !/metformin/i.test(x)), `${said}: ${names.join(' / ')}, asked: ${asked.join(' / ')}`);
  }
});
/** Every question is answered, also the one that an answer asks itself: "Is that right?", "Is Xyzol a medicine?". Two hours where two are asked for. */
async function answered(e: E, said: string): Promise<string[]> {
  const first = await e.say(said), asked: string[] = []; await e.idle(); let own = '';
  for (let i = 0; i < 20; i++) {
    const open = async (id: string) => { const q = id ? (await e.once('turn', { id })).question : undefined; return q && !(q.options.length && q.options.every((o) => o.key === 'once')) ? q : undefined; }, mine = await open(own), q = mine ?? await open(first.id); if (!q) return asked;
    asked.push(q.text); if (/At what times/.test(q.text) || (/does not ring yet/.test(q.text) && q.options.every((o) => o.key === 'none'))) own = (await e.say('8 am and 10 pm')).id; else if (/At what time|A qué hora/.test(q.text)) own = (await e.say('10 pm')).id; else { const key = q.options[0]?.key; assert.ok(key && key !== 'none', `${said}: ${q.text}`); await e.run({ do: 'choose', turn: mine ? own : first.id, key }); } await e.idle();
  }
  return assert.fail(`${said}: it asks without end: ${asked.join(' / ')}`);
}
/** What each stands as, without its name, by name. */
const stood = async (said: string, acts: Some[], names: string[]) => { const e = await life(acts); await answered(e, said); const all = e.store.things('rhythm').filter((x) => !e.store.isOff(x.id) && x.state !== 'dropped' && !/^BP/.test(x.name)); return { all, of: names.map((n) => all.filter((x) => x.name.includes(n)).map((x) => `${x.name.replace(n, '…')} ${JSON.stringify(x.rule)}`).sort()) }; };
test('of several medicines behind one "take" each ends as it does when it is said alone, with the condition, and none shares a record (#151)', async () => {
  const sun = { repeat: 'weekly' as const, day: 'sun' as Act['day'] }; let rang = 0;
  for (const [lead, tail, m] of [['Take ', ' every day except Sunday'], ['Take ', ' every Sunday', sun], ['Take ', ' on weekdays'], ['Take ', ' every other day'], ['Take ', ' every 8 hours'], ['Take ', ' every day for 10 days'], ['Take ', ' every day until 5 January'], ['Take ', ' every day at 8 am', { time: '08:00' }], ['Take ', ' every Sunday at 9 am', { ...sun, time: '09:00' }], ['Take ', ' every day except 25 December'], ['Take ', ' every day if I have eaten'],
    ['Take ', ' twice a day'], ['I need to take my ', ' every Sunday', sun], ['Every Sunday I take ', '', sun], ['Give Amma ', ' every day', { who: 'Amma' }], ['Remind Amma to take ', ' every Sunday', { ...sun, who: 'Amma' }]] as [string, string, Partial<Act>?][]) for (const names of [['Metformin', 'Xyzol'], ['Xyzol', 'Metformin'], ['Metformin', 'Ecosprin'], ['Metformin', 'Xyzol', 'Ecosprin']]) {
    const said = `${lead}${names.slice(0, -1).join(', ')} and ${names.at(-1)}${tail}`, got = await stood(said, names.map((n) => pill(n, '', m)), names); rang += got.all.filter((x) => x.rule?.at).length;
    for (const [i, n] of names.entries()) { const alone = await stood(`${lead}${n}${tail}`, [pill(`Take ${n}`, '', m)], [n]); assert.deepEqual(got.of[i], alone.of[0], `${said}: ${n}`); }
    assert.ok(got.all.every((x) => names.filter((n) => x.name.includes(n)).length === 1), `${said}: ${got.all.map((x) => x.name).join(' / ')}`);
  }
  assert.ok(rang > 150, `only ${rang} of them ring`);
});
test('a name that stands in another one is a medicine of its own (#151)', async () => {
  for (const names of [['Telma', 'Telma H'], ['Telma H', 'Telma']]) for (const tail of ['every day except Sunday', 'every day for 10 days', 'every day at 8 am']) {
    const e = await life(names.map((n) => pill(n, /8 am/.test(tail) ? '08:00' : ''))), said = `Take ${names.join(' and ')} ${tail}`; await answered(e, said); const all = holds(e).filter((x) => /^Telma/.test(x)); assert.deepEqual(all.map((x) => x.replace(/ (?:day|week) .*/, '')).sort(), ['Telma', 'Telma H'], `${said}: ${all.join(' / ')}`); assert.ok(all.every((x) => /\d\d:\d\d$/.test(x)), all.join(' / '));
  }
});
test('how much of each is no hour, and stays with its own name (#151)', async () => {
  for (const [said, acts, names] of [['Take 2 Metformin and 3 Ecosprin every day', [pill('Metformin', ''), pill('Ecosprin', '')], ['Metformin', 'Ecosprin']], ['Take Metformin 500 and Ecosprin 75 every day', [pill('Metformin', ''), pill('Ecosprin', '')], ['Metformin 500', 'Ecosprin 75']], ['Take Metformin 500 mg and Xyzol 75 mg every Sunday', [pill('Metformin 500 mg', '', { repeat: 'weekly', day: 'sun' }), pill('Xyzol 75 mg', '', { repeat: 'weekly', day: 'sun' })], ['Metformin 500 mg', 'Xyzol 75 mg']]] as [string, Some[], string[]][]) {
    const e = await life(acts); await answered(e, said); const all = holds(e).filter((x) => !/^BP|^Dentist/.test(x)); assert.equal(all.length, 2, `${said}: ${all.join(' / ')}`); assert.ok(all.every((x) => x.endsWith('22:00')), `${said}: ${all.join(' / ')}`);
    for (const n of names) assert.ok(all.some((x) => x.startsWith(`${n} `)), `${said}: ${n}: ${all.join(' / ')}`);
  }
});
test('what is said of something else is none of the medicines before it: no day, and no hour (#151)', async () => {
  const two = [pill('Metformin', ''), pill('Xyzol', '')], ring = ['Metformin day  22:00', 'Xyzol day  22:00'];
  for (const [said, acts] of [['Take Metformin and Xyzol every day and water the plants every Sunday', [...two, pill('Water the plants', '', { repeat: 'weekly', day: 'sun' })]], ['Take Metformin and Xyzol every day and call Asha tomorrow at 5 pm', [...two, { do: 'task', what: 'Call Asha', day: 'tomorrow' as Act['day'], time: '17:00' }]], ['Take Metformin and Xyzol every day, water the plants on Sunday and call Asha tomorrow', [...two, { do: 'task', what: 'Water the plants', day: 'sun' as Act['day'] }, { do: 'task', what: 'Call Asha', day: 'tomorrow' as Act['day'] }]], ['Call Kiran at 5 pm and take Metformin and Xyzol every day', [{ do: 'task', what: 'Call Kiran', time: '17:00' }, ...two]], ['Call Kiran at 5 pm every Friday and take Metformin and Xyzol every day', [{ do: 'task', what: 'Call Kiran', time: '17:00', repeat: 'weekly', day: 'fri' as Act['day'] }, ...two]], ['Take Metformin and Xyzol every day and I paid the plumber 600', [...two, { do: 'spend', what: 'Plumber', amount: '600' }]]] as [string, Some[]][]) {
    const e = await life(acts); await answered(e, said); assert.deepEqual(holds(e).filter((x) => /Metformin|Xyzol/.test(x)).sort(), ring, said);
  }
});
test('where nobody can tell which condition is whose, nothing is shared out (#151)', async () => {
  const M = (m: Partial<Act> = {}, n: Partial<Act> = m) => [pill('Metformin', '', m), pill('Xyzol', '', n)];
  // Each hour of its own, a day of one of them alone, two people's, and something that is done: none of them may take the other's.
  for (const [said, acts, not] of [['Take Metformin and Ecosprin at 8 am and 9 pm', [pill('Metformin', '08:00'), pill('Ecosprin', '21:00')], /Metformin day {2}21|Ecosprin day {2}08/], ['Take Metformin and Xyzol every day but not Xyzol on Sunday', M(), /Metformin week/], ['Give Amma Metformin and my Xyzol every day', M({ who: 'Amma' }, {}), /Amma's Xyzol/], ['Take Metformin and pray every Sunday', [pill('Metformin', '', { repeat: 'weekly', day: 'sun' }), pill('Pray', '', { repeat: 'weekly', day: 'sun' })], /pray .*\d\d:/i], ['Buy Metformin and Xyzol every Sunday', [pill('Buy Metformin', '', { repeat: 'weekly', day: 'sun' }), pill('Buy Xyzol', '', { repeat: 'weekly', day: 'sun' })], /\d\d:/]] as [string, Some[], RegExp][]) {
    const e = await life(acts); await answered(e, said); const all = holds(e).filter((x) => !/^BP|^Dentist/.test(x)); assert.ok(all.length > 0, said); assert.ok(!all.some((x) => not.test(x)), `${said}: ${all.join(' / ')}`);
  }
  // A third one that the reader left out: no question holds two names.
  const e = await life(M()), said = 'Take Metformin and Xyzol every day and Ecosprin on Sunday', t = await e.say(said); assert.ok(t.question, said); assert.doesNotMatch(t.question.text, /(?:Metformin|Xyzol).*“?Ecosprin|Ecosprin.*(?:Metformin|Xyzol)/, said);
});
test('a no is heard for a medicine nobody here knows too, alone and beside another one: nothing rings, and nothing is offered (#152)', async () => {
  const M = pill('Metformin', '08:00'), X = pill('Xyzol', '08:00'); let n = 0;
  for (const no of ['Do not take', "Don't take", 'Remind me not to take', 'I stopped taking', 'Never take']) for (const [names, acts] of [['Metformin and Xyzol', [M, X]], ['Xyzol and Metformin', [X, M]], ['Xyzol', [X]], ['Xyzol', [pill('Take Xyzol', '08:00')]], ['Metformin', [M]]] as [string, Some[]][]) for (const tail of [' at 8 am', ' every day at 8 am', ' for 10 days', '']) {
    const e = await life(acts), said = `${no} ${names}${tail}`, t = await e.say(said); await e.idle(); n++; assert.equal(t.question?.text, undefined, said); assert.deepEqual(holds(e).filter((x) => /Metformin|Xyzol/.test(x) && /\d\d:/.test(x)), [], said);
  }
  assert.equal(n, 100);
  // What is refused is the one that was named, and a request is no no.
  const e = await life([M, X]); await answered(e, 'Take Metformin at 8 am, not Xyzol'); assert.deepEqual(daily(e).filter((x) => /Metformin|Xyzol/.test(x)), ['Metformin day  08:00']);
  const f = await life([X]); await answered(f, 'Take Xyzol every day at 8 am'); assert.deepEqual(daily(f).filter((x) => /Xyzol/.test(x)), ['Xyzol day  08:00']);
});
test('however two medicines are said together, each ends as it does when it is said alone (#152)', async () => {
  const AM = { who: 'Amma' }, two = (m: Partial<Act> = {}) => [pill('Metformin', '', m), pill('Xyzol', '', m)], names = ['Metformin', 'Xyzol']; let rang = 0;
  const each = async (said: string, acts: Some[], alone: [string, Some][], of = names) => {
    const got = await stood(said, acts, of); rang += got.all.filter((x) => x.rule?.at).length;
    for (const [i, [one, act]] of alone.entries()) assert.deepEqual(got.of[i], (await stood(one, [act], [of[i]])).of[0], `${said}: ${of[i]}`);
    assert.ok(got.all.every((x) => of.filter((n) => x.name.includes(n)).length < 2), `${said}: ${got.all.map((x) => x.name).join(' / ')}`);
  };
  for (const [said, one, m] of [['Take both Metformin and Xyzol every day', 'Take # every day'], ['Take both Metformin and Xyzol every day except Sunday', 'Take # every day except Sunday'], ['Take Metformin as well as Xyzol every day', 'Take # every day'], ['Take Metformin along with Xyzol for 10 days', 'Take # for 10 days'], ['Take Metformin together with Xyzol every day except Sunday', 'Take # every day except Sunday'],
    ['Metformin aur Xyzol 10 din tak lena', '# 10 din tak lena'], ['Metformin aur Xyzol roz subah 8 baje lena', '# roz subah 8 baje lena'], ['Take half a Metformin and half a Xyzol every day', 'Take half a # every day'], ['Take Metformin and Xyzol 1-0-1 for 10 days', 'Take # 1-0-1 for 10 days'], ['Toma Metformin y Xyzol cada día', 'Toma # cada día'], ['Take Metformin and Xyzol every day after food', 'Take # every day after food'],
    ['Give Metformin and Xyzol to Amma every day', 'Give Amma # every day', AM], ['Give Metformin and Xyzol to Amma for 10 days', 'Give Amma # for 10 days', AM], ['Give both Metformin and Xyzol to Amma every day except Sunday', 'Give Amma # every day except Sunday', AM], ['Dar a Amma Metformin y Xyzol cada día', 'Dar a Amma # cada día', AM]] as [string, string, Partial<Act>?][]) await each(said, two(m), names.map((n) => [one.replace('#', n), pill(`Take ${n}`, '', m)]));
  // The hour written with the first alone; a third one with an hour of its own and no verb; and a day that is taken from one of them.
  await each('Take Metformin and Xyzol at 8 am', [pill('Metformin', '08:00'), { do: 'task', what: 'Xyzol' }], names.map((n) => [`Take ${n} at 8 am`, pill(`Take ${n}`, '08:00')]));
  await each('Take Metformin and Xyzol at 8 am and 8 pm', names.map((n) => pill(n, '08:00')), names.map((n) => [`Take ${n} at 8 am and 8 pm`, pill(`Take ${n}`, '08:00')]));
  await each('Take Metformin and Xyzol at 8 am and Zorvex at 9 pm', [...two(), pill('Zorvex', '')], [['Take Metformin at 8 am', pill('Take Metformin', '')], ['Take Xyzol at 8 am', pill('Take Xyzol', '')], ['Take Zorvex at 9 pm', pill('Take Zorvex', '')]], [...names, 'Zorvex']);
  await each('Take Metformin and Xyzol every day but not Xyzol on Sunday', two(), [['Take Metformin every day', pill('Take Metformin', '')], ['Take Xyzol every day but not on Sunday', pill('Take Xyzol', '')]]);
  await each('Take Metformin and Xyzol for 10 days and pay 500 to Divya on Friday', [...two(), { do: 'task', what: 'Pay Divya', who: 'Divya', amount: '500', day: 'fri' as Act['day'] }], names.map((n) => [`Take ${n} for 10 days`, pill(`Take ${n}`, '')]));
  assert.ok(rang >= 42, `only ${rang} of them ring`);
});
test('two medicines said together in another way take nothing that is not theirs, and a no stays a no (#152)', async () => {
  const two = (m: Partial<Act> = {}) => [pill('Metformin', '', m), pill('Xyzol', '', m)], all = async (said: string, acts: Some[]) => { const e = await life(acts), asked = await answered(e, said); return { asked, on: holds(e).filter((x) => !/^BP|^Dentist (?!done)/.test(x)) }; };
  for (const said of ['Metformin aur Xyzol nahi lena', 'Do not take both Metformin and Xyzol every day', 'Do not take Metformin as well as Xyzol at 8 am']) { const x = await all(said, two()); assert.deepEqual([x.asked, x.on.filter((y) => /\d\d:/.test(y))], [[], []], said); }
  assert.deepEqual((await all('Do not give Metformin and Xyzol to Amma', two({ who: 'Amma' }))).on.filter((y) => /\d\d:/.test(y)), []);
  // What an independent reader found in the first form of this: a no with "both" and "to", a third one that is somebody else's, days that are none, and one hour for each.
  for (const said of ['Never give both Metformin and Xyzol to Kiran at 8 am', 'Do not give both Metformin and Xyzol to Amma at 8 am', 'Do not give Amma both Metformin and Xyzol at 8 am', 'Never give Metformin and Ecosprin to Amma at 8 am', 'No le des Metformin y Xyzol a Amma cada día']) { const x = await all(said, two({ time: '08:00' }).map((y) => (/Ecosprin/.test(said) && y.what === 'Xyzol' ? { ...y, what: 'Ecosprin' } : y))); assert.deepEqual([x.asked, x.on.filter((y) => /\d\d:/.test(y))], [[], []], said); }
  const E = pill('Ecosprin', '21:00'), T8 = two({ time: '08:00' }), rings = async (said: string, acts: Some[]) => (await all(said, acts)).on.filter((x) => /\d\d:\d\d$/.test(x)).sort();
  assert.deepEqual(await rings('Give both Metformin and Xyzol to Amma at 8 am and Ecosprin to me at 9 pm', [...T8, E]), ["Amma's Metformin day  08:00", "Amma's Xyzol day  08:00", 'Ecosprin day  21:00']);
  assert.ok(!(await rings('Give Amma Metformin and Xyzol at 8 am and Ecosprin to me at 9 pm', [...T8, E])).some((x) => /Amma's Ecosprin/.test(x)));
  assert.ok(!(await rings('Give Metformin and Xyzol to Amma at 8 am and to Kiran at 9 pm', T8)).some((x) => /Amma's .*21:00/.test(x)));
  assert.deepEqual(await rings('Take Metformin and Xyzol at 8 am but not Metformin on weekends', T8), ['Metformin week 1,2,3,4,5 08:00', 'Xyzol day  08:00']);
  assert.ok((await rings('Take Metformin and Xyzol at 8 am but not Xyzol on travel days', T8)).some((x) => /^Metformin day {2}08:00/.test(x)));
  assert.ok(!(await rings('Take Metformin and Xyzol at 8 am and 8 pm, one each', T8)).some((x) => /20:00/.test(x)));
  assert.ok((await rings("Give Telma and Telma H to Amma at 8 am", [pill('Telma', '08:00'), pill('Telma H', '08:00')])).some((x) => /Telma H/.test(x)));
  // What is met, and who is taken to school, is no daily dose, and the call's hour is not the tablets'.
  for (const [what, tail] of [['Meet Asha', 'meet Asha at 6 pm'], ['Badminton', 'badminton at 6 pm']] as const) assert.ok(!(await all(`Take Metformin and Xyzol at 8 am and ${tail}`, [...T8, { do: 'event', what, time: '18:00' }])).on.some((x) => / day .*18:00/.test(x)), tail);
  assert.deepEqual(await rings('Take both Kiran and Asha to school at 9 am', [{ do: 'task', what: 'Kiran', time: '09:00' }, { do: 'task', what: 'Asha', time: '09:00' }]), []);
  assert.ok(!(await rings('Take both Metformin and Xyzol every day, call the plumber at 5 pm', [...two(), { do: 'task', what: 'Call the plumber', time: '17:00' }])).some((x) => /(?:Metformin|Xyzol) .*17:00/.test(x)));
  // A no in another part of the sentence is none: these have to ring, and say so or ask.
  for (const said of ['If I do not eat, give Amma Metformin and Ecosprin at 8 am', 'I have no time, give Metformin and Ecosprin to Amma at 8 am', "Don't be late, give both Metformin and Ecosprin to Amma at 8 am", 'No breakfast, just swallow Metformin and Ecosprin at 8 am', 'No tengo hambre, tomar Metformin y Ecosprin a las 8', 'Metformin aur Ecosprin subah 8 baje lena bhoolna nahi', 'Do not forget to give Metformin and Ecosprin to Amma at 8 am']) { const x = await rings(said, [pill('Metformin', '08:00'), pill('Ecosprin', '08:00')]); for (const n of ['Metformin', 'Ecosprin']) assert.ok(x.some((y) => y.includes(n) && /08:00/.test(y)), `${said}: ${x.join(' / ')}`); }
  for (const said of ['Remind me to give both Metformin and Xyzol to Amma at 8 am', 'Do not forget to give Amma both Metformin and Xyzol at 8 am']) assert.deepEqual(await rings(said, T8), ["Amma's Metformin day  08:00", "Amma's Xyzol day  08:00"], said);
  assert.deepEqual(await rings('Amma ko Metformin aur Xyzol subah 8 baje mat dena', two()), []);
  assert.equal((await rings('Kiran is not well. Give Metformin and Ecosprin to Kiran at 8 am', [pill('Metformin', '08:00'), pill('Ecosprin', '08:00')])).length, 2);
  assert.equal((await rings("Don't be late, give both Metformin and Xyzol to Kiran at 8 am", T8)).length, 2);
  assert.equal((await rings('Take Metformin and Xyzol at 8 am, 2 pm and 9 pm', two())).length, 6);
  // "To me" is nobody's name.
  assert.ok((await all('Give Metformin and Xyzol to me every day', two())).on.every((x) => !/Me's/.test(x)));
  // Two hours for two of them, and the reader does not say which is whose: none is filed at one of them unasked.
  assert.deepEqual((await all('Take Metformin and Xyzol at 8 am and 8 pm', two())).asked.filter((x) => /At what time/.test(x)).length, 2);
  // Lunch and the dentist are no tablets, though "take" stands before them.
  for (const [what, tail] of [['Lunch', 'lunch at 1 pm'], ['Dentist', 'dentist at 5 pm']] as const) { const x = await all(`Take Metformin and Xyzol at 8 am and ${tail}`, [...two(), { do: 'event', what, time: what === 'Lunch' ? '13:00' : '17:00' }]); assert.ok(!x.asked.some((q) => q.toLowerCase().includes(what.toLowerCase())), x.asked.join(' / ')); }
});
test('what is refused by its name does not ring and is not offered, whatever a reader made of it, and a no about something else silences nothing (#152)', async () => {
  const D = (n: string) => pill(n, '08:00'), ringing = async (said: string, names: string[]) => { const e = await life(names.map(D)), asked = await answered(e, said); return { asked, on: holds(e).filter((x) => !/^BP|^Dentist/.test(x) && /\d\d:\d\d$/.test(x)) }; };
  for (const no of ['Never give # to Amma at 8 am', "Don't give Amma # at 8 am", 'At 8 am never give Amma #', 'I should not give # to Amma at 8 am', 'Stop # at 8 am', 'Stop giving Amma # at 8 am', 'No more # for Amma', 'Skip # for Amma at 8 am', 'Remind me never to give # to Amma', 'Give Amma no # at 8 am', 'Amma ko # mat dena', '# band karo', 'No le des a Amma # a las 8', 'Deja de dar # a Amma'])
    for (const names of [['Xyzol'], ['Metformin', 'Xyzol'], ['Xyzol', 'Metformin'], ['Metformin', 'Xyzol', 'Ecosprin']]) { const x = await ringing(no.replace('#', names.join(' and ').replace(' and ', names.length > 2 ? ', ' : ' and ')), names); assert.deepEqual([x.asked, x.on], [[], []], `${no}: ${names.join()}`); }
  for (const said of ['Never forget to give Amma Ecosprin at 8 am', 'If Amma has no fever, give her Ecosprin at 8 am', 'I have no time, give Amma Ecosprin at 8 am', 'No breakfast, take Ecosprin at 8 am', 'Stop the tea and take Ecosprin at 8 am', 'Take Ecosprin at 8 am, no milk', 'Ecosprin subah 8 baje lena bhoolna mat', 'Do not call Asha and give Amma Ecosprin at 8 am',])
    assert.ok((await ringing(said, ['Ecosprin'])).on.some((x) => /Ecosprin .*08:00|08:00/.test(x)), said);
  for (const said of ['Never give Amma Xyzol without food at 8 am', 'Do not give Amma Metformin and give Xyzol at 8 am']) { const x = await ringing(said, ['Xyzol']); assert.ok(x.asked.length || x.on.length, `${said}: a question, or it rings`); }
  for (const names of [['Xyzol'], ['Metformin', 'Xyzol']]) assert.equal((await ringing(`Do not let me skip ${names.join(' and ')} at 8 am`, names)).on.length > 0, true);
  { const e = await life([{ do: 'task', what: 'Zorvex' }, { do: 'task', what: 'Ecosprin' }]), t = await e.say('Never give Kiran Zorvex and Ecosprin'); assert.equal(t.question, undefined); }
  // One that rings already keeps its own answer, which says that it rings on: it is not taken out here.
  const act = (what: string) => ({ do: 'task', what, gloss: '', who: '', amount: '', day: '', time: '08:00', until: '', repeat: 'daily' }) as Act, me = (name?: string) => ({ people: [], places: [], open: [], medicines: name ? [{ id: 'm', name, at: '08:00' }] : [] }) as unknown as Parameters<typeof refused>[2];
  assert.deepEqual([refused('Stop Ecosprin at 8 am', [act('Ecosprin')], me()).length, refused('Stop Ecosprin at 8 am', [act('Ecosprin')], me('Ecosprin')).length], [1, 0]);
});
test('a no ends where something else begins, and is heard in rarer words too (#159)', async () => {
  const play = async (said: string, names: string[]) => { const e = await life(names.map((n) => pill(n, '08:00'))), t = await e.say(said); await e.idle(); return { asks: !!(await e.once('turn', { id: t.id })).question, on: holds(e).filter((x) => /\d\d:\d\d$/.test(x) && !/^(?:BP|Dentist)/.test(x)) }; };
  // Refused: nothing rings, and nothing is offered.
  for (const said of ['Xyzol stop at 8 am', 'The doctor stopped Xyzol', 'Xyzol is stopped', 'Amma must never get Xyzol at 8 am', "Can't give Xyzol to Amma at 8 am", "Xyzol: don't give to Amma", 'Do not let Amma have Xyzol at 8 am', 'I want Amma to stop Xyzol at 8 am', 'Avoid Xyzol at 8 am']) assert.deepEqual(await play(said, ['Xyzol']), { asks: false, on: [] }, said);
  // One is stopped and the other begins: only the other rings.
  for (const [said, names] of [['Stop Metformin and start Xyzol at 8 am', ['Metformin', 'Xyzol']], ['Stop Metformin and start Xyzol at 8 am', ['Xyzol']], ['Stop Zorvex and start Xyzol at 8 am', ['Zorvex', 'Xyzol']], ['The doctor stopped Zorvex and started Xyzol at 8 am', ['Zorvex', 'Xyzol']], ['Start Xyzol and stop Zorvex at 8 am', ['Xyzol', 'Zorvex']]] as [string, string[]][]) assert.deepEqual((await play(said, names)).on, ['Xyzol day  08:00'], said);
  // A no to leaving it out is none, and neither is one about something else.
  for (const said of ["I can't skip Xyzol at 8 am", 'We cannot stop Xyzol at 8 am', "The doctor hasn't stopped Xyzol at 8 am", "Don't let Amma miss Xyzol at 8 am", 'Amma stopped smoking and takes Xyzol at 8 am', "I can't sleep and need Xyzol at 8 am"]) assert.equal((await play(said, ['Xyzol'])).on.length, 1, said);
});
test('a no with a condition is asked about, and a no to leaving it out is none (#159)', async () => {
  const play = async (said: string, names: string[]) => { const e = await life(names.map((n) => pill(n, '08:00'))), t = await e.say(said); await e.idle(); const q = (await e.once('turn', { id: t.id })).question; return { q, on: holds(e).filter((x) => /\d\d:\d\d$/.test(x) && !/^(?:BP|Dentist)/.test(x)) }; };
  for (const said of ['Never give Amma Ecosprin without food at 8 am', 'Never take Ecosprin with milk at 8 am', "Don't give Ecosprin on an empty stomach at 8 am"]) { const x = await play(said, ['Ecosprin']); assert.deepEqual(x.on, [], said); assert.match(x.q?.text ?? '', /(?:Never|Don't) … (?:without food|with milk|on an empty stomach)/, said); assert.ok(x.q!.options.some((o) => /08:00, every day/.test(o.label)), said); }
  { const x = await play('Do not give Ecosprin before food, give it at 8 am', ['Ecosprin']); assert.deepEqual(x.on, []); assert.match(x.q?.text ?? '', /does not ring yet/); }
  assert.deepEqual((await play("Don't stop giving Amma Ecosprin at 8 am", ['Ecosprin'])).on, ["Amma's Ecosprin day  08:00"]);
  assert.deepEqual((await play('It is not optional: take Metformin and Ecosprin at 8 am', ['Metformin', 'Ecosprin'])).on.sort(), ['Ecosprin day  08:00', 'Metformin day  08:00']);
  // Two names never become one record, and a plain no stays one.
  { const x = await play("Don't stop giving Amma Metformin and Ecosprin at 8 am", ['Metformin', 'Ecosprin']); assert.deepEqual(x.on, []); assert.ok(x.q); }
  for (const said of ['Never give Amma Ecosprin at 8 am', 'Do not give Ecosprin with or without food at 8 am', 'Do not give Ecosprin before breakfast or after dinner at 8 am', 'It is not optional, never give Amma Ecosprin at 8 am']) { const x = await play(said, ['Ecosprin']); assert.deepEqual([x.q, x.on], [undefined, []], said); }
});
test('a tablet that somebody wants is never silenced by a no that is about something else (#159, 75 sentences of an independent reader)', async () => {
  const rings = async (said: string, names: string[]) => { const e = await life(names.map((n) => pill(n, '08:00'))), t = await e.say(said); await e.idle(); return !!(await e.once('turn', { id: t.id })).question || holds(e).some((x) => new RegExp(`${names.at(-1)}.*\\d\\d:\\d\\d$`).test(x)); };
  for (const said of ['Stop skipping Xyzol at 8 am', 'Avoid missing Xyzol at 8 am', 'I should stop forgetting Xyzol at 8 am', 'Help me stop missing Xyzol at 8 am', 'Quit skipping Xyzol at 8 am every day', 'I quit smoking and now I am on Xyzol at 8 am', 'Doctor stopped the injections and now it is Xyzol at 8 am', 'Skip breakfast then Xyzol at 8 am', 'Avoid milk near Xyzol at 8 am every day', "No it's Xyzol at 8 am every day", 'No doubt I need Xyzol at 8 am', 'Xyzol was stopped on Monday now back at 8 am every day', 'Xyzol 8 baje aur chai mat lena', "Never give Amma's Xyzol to Kiran, 8 am daily", 'To stop my allergy I need Xyzol at 8 am']) assert.ok(await rings(said, ['Xyzol']), said);
  for (const said of ['Doctor stopped Zorvex and gave me Xyzol at 8 am', 'Doctor stopped Zorvex and moved me to Xyzol at 8 am', 'Doctor stopped Zorvex for Xyzol at 8 am', 'Stop Zorvex now Xyzol at 8 am', 'No tomes Zorvex sino Xyzol a las 8', 'Zorvex stopped and Xyzol at 8 am', 'No more Zorvex, Xyzol at 8 am daily', 'Stop Zorvex, Xyzol at 8 am instead']) for (const names of [['Zorvex', 'Xyzol'], ['Xyzol']]) assert.ok(await rings(said, names), `${said}: ${names.join()}`);
});
