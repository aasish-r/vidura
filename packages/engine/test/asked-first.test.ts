// A medicine that is not simply every day is asked before it rings. What becomes of that question: two hours, a yes in words, a yes that comes late, and a dose that is due before anybody answered.
import '../../assistant/test/many-languages.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Act } from '@vidura/assistant';
import { isDose } from '@vidura/core';
import { createEngine } from '../src/host.ts';
import { agenda, medicine } from './medicines.ts';

const ms = (day: string, at: string) => Date.parse(`2026-12-${day}T${at}:00+05:30`), A = (m: Partial<Act>): Act => ({ do: 'task', what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...m }), ist = (at: number) => new Date(at + 19_800_000).toISOString().slice(8, 16);
/** A Tuesday, ten in the morning. `by`: what a reader made of it; without it the phone reads alone. */
function life(...by: Act[]) {
  const t = { now: ms('22', '10:00') }, e = createEngine({ rules: true, clock: () => (t.now += 5), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' }), relay: async (job) => (by.length && job === 'understand' ? { ok: true, out: { acts: by, unsure: 'none' } } : { ok: false, why: 'offline' }) });
  const rings = async () => (await agenda(e)).entries.filter((x) => x.about?.startsWith('dose@') && x.id.endsWith('/0') && !x.after).map((x) => ist(x.at)), asks = async () => (await agenda(e)).entries.filter((x) => x.about?.startsWith('hour@')), doses = () => e.store.between('2026-12-20', '2026-12-31').filter((h) => h.act === 'do' && isDose(e.store, h)).map((h) => `${h.when.start!.slice(8)} ${h.state}`);
  return { e, rings, asks, doses, to: (day: string, at: string) => { t.now = ms(day, at); }, say: async (words: string) => { if (by.length) await e.run({ do: 'connect', source: 'model', on: true }); return e.say(words); } };
}

test('two hours of one medicine fall on the same days, and the question names the first of them', async () => {
  for (const [often, days] of [['every other day', ['23', '23', '25', '25']], ['every 2 weeks', ['23', '23', '06', '06']], ['once a week', ['23', '23', '30', '30']], ['on Mondays', ['28', '28', '04', '04']], ['once a month', ['23', '23']]] as const) {
    const l = life(), t = await l.say(`Metformin at 8 am and 8 pm ${often}`); assert.match(t.question!.text, new RegExp(`First \\w+ ${days[0]} December`), often); await l.say('yes'); const got = await l.rings(); assert.deepEqual(got.slice(0, days.length), days.map((d, i) => `${d}T${i % 2 ? '20' : '08'}:00`), often);
  }
  // Every day is another matter: tonight's is not left out because this morning's hour has passed. The question says today.
  const l = life(), t = await l.say('Metformin at 8 am and 8 pm for 5 days'); assert.match(t.question!.text, /First today, then Wednesday 23 December/); await l.say('yes'); const all = await l.rings(); assert.deepEqual([all.length, all[0], all.at(-1)], [10, '22T20:00', '27T08:00']);
  const odd = life(), q = await odd.say('Metformin at 8 am and 8 pm twice a week'); await odd.e.run({ do: 'choose', turn: q.id, key: 'week' }); assert.deepEqual((await odd.rings()).slice(0, 4), ['23T08:00', '23T20:00', '30T08:00', '30T20:00'], 'also from the buttons that ask how often');
});
test('a yes or a no in words answers the question that is open, and the answer says which', async () => {
  for (const yes of ['yes', 'Yes, that is right.', 'ok', 'haan', 'haan ji', 'theek hai', 'हाँ', 'అవును', 'ஆமா', 'sí']) { const l = life(); await l.say('Methotrexate every Monday at 9 am'); const t = await l.say(yes); assert.match(t.line ?? '', /methotrexate/i, yes); assert.equal((await l.rings())[0], '28T09:00', yes); assert.deepEqual(await l.asks(), [], `${yes}: the question is over`); }
  for (const no of ['no', 'nahi', 'नहीं', 'vaddu', 'no thanks']) { const l = life(); await l.say('Methotrexate every Monday at 9 am'); const t = await l.say(no); assert.match(t.line ?? '', /Methotrexate (?:does not ring|nahi bajegi)/, no); assert.deepEqual([await l.rings(), await l.asks()], [[], []], no); }
  // Two are open: it is the one asked last, by its name, and the other still waits.
  const two = life(); await two.say('Methotrexate every Monday at 9 am'); await two.say('Azithral at 2 pm for 5 days'); assert.match((await two.say('yes')).line!, /^Azithral/); assert.equal((await two.asks()).length, 1); assert.match((await two.say('haan')).line!, /methotrexate/i); assert.deepEqual(await two.asks(), []);
  // With something else said in between, a plain "ok" may be about that.
  const other = life(); await other.say('Methotrexate every Monday at 9 am'); await other.say('Paid 300 for lunch'); await other.say('ok'); assert.deepEqual(await other.rings(), []); assert.match((await other.say('yes')).line!, /Methotrexate/);
  const three = life(); await three.say('Methotrexate every Monday at 9 am'); await three.say('Azithral at 2 pm for 5 days'); await three.say('Paid 300 for lunch'); assert.match((await three.say('yes')).line!, /^Azithral/, 'also with something else in between'); assert.equal((await three.asks()).length, 1);
  // More than a yes is no yes.
  const more = life(); await more.say('Methotrexate every Monday at 9 am'); await more.say('yes and call Asha'); assert.deepEqual(await more.rings(), []);
});
test('the other questions that have a yes take it in words as well', async () => {
  const stop = life(); stop.e.change(() => stop.e.store.commit(stop.e.ctx().w.me, medicine('BP tablet', '21:00'))); await stop.say('Stop the BP tablet'); assert.match((await stop.say('no')).line!, /Kept/); assert.ok((await stop.rings()).length > 0); await stop.say('Stop the BP tablet'); await stop.say('yes'); assert.deepEqual(await stop.rings(), []);
  const early = life(); early.e.change(() => early.e.store.commit(early.e.ctx().w.me, medicine('BP tablet', '21:00'))); await early.say('took the BP tablet'); assert.equal((await early.say('yes')).line, 'BP tablet, 21:00: taken.');
});
test('the question comes up no later than the first dose, and names nothing on a locked screen', async () => {
  for (const [words, at] of [['Azithral at 2 pm for 5 days', '22T14:00'], ['Azithral at 9 pm for 5 days', '22T18:00'], ['Methotrexate tablet every 2 weeks at 9 am', '22T18:00']] as const) { const l = life(); await l.say(words); const [q] = await l.asks(); assert.equal(ist(q.at), at, words); assert.doesNotMatch(q.locked, /azithral|methotrexate/i); assert.match(q.locked, /I have a question about it/, words); assert.doesNotMatch(q.locked, /what time/i, `${words}: its hour was said`); }
  const evening = life(); evening.to('22', '22:00'); await evening.say('Methotrexate every Wednesday at 9 am'); const [q] = await evening.asks(); assert.equal(ist(q.at), '23T09:00', 'and not at ten, after it'); assert.match(q.locked, /at 09:00\. I have a question about it, and nothing rings before you answer\./);
});
test('a yes that comes late: today\'s dose stays, days that are over are not filed, and the weeks are counted as they were said', async () => {
  const late = async (words: string, day: string, at: string) => { const l = life(), t = await l.say(words); l.to(day, at); await l.e.run({ do: 'choose', turn: t.id, key: 'right' }); return { l, line: (await l.e.once('turn', { id: t.id })).line }; };
  const five = await late('Azithral at 2 pm for 5 days', '22', '14:05'); assert.deepEqual(five.l.doses(), ['22T14:00 planned', '23T14:00 planned', '24T14:00 planned', '25T14:00 planned', '26T14:00 planned'], 'the question rang at 14:00, and five doses are five');
  const after = await late('Azithral at 2 pm for 5 days', '24', '10:00'); assert.deepEqual(after.l.doses(), ['24T14:00 planned', '25T14:00 planned', '26T14:00 planned']);
  const over = await late('Azithral at 2 pm for 5 days', '28', '10:00'); assert.match(over.line!, /^Those days are over, so Azithral was not filed/); assert.deepEqual(over.l.doses(), []);
  const weeks = await late('Methotrexate tablet every 2 weeks at 9 am', '29', '10:00'); assert.equal((await weeks.l.rings())[0], '06T09:00', 'the 23rd and then the 6th was what the question said');
});
test('a medicine that nobody knows is asked about when it is taken, and never lies in the day in silence', async () => {
  for (const [words, what] of [['Take Korvanil once a week at 9 pm', 'Korvanil'], ['Take Korvanil forte every Monday at 9 pm', 'Korvanil forte'], ['Korvanil dose every Monday at 9 pm', 'Korvanil dose'], ['tomar metotrexato todos los lunes a las 9 de la noche', 'metotrexato']] as const) { const l = life(A({ what, time: '21:00', repeat: 'weekly', day: 'mon' })), t = await l.say(words); assert.equal(t.state, 'asking', `${words}: ${t.line}`); assert.match(t.question!.text, /medicin/i, words); assert.equal(l.e.store.things('rhythm').length, 0, words); }
  for (const [words, what] of [['Take a walk every Monday at 8 am', 'walk'], ['Take Zoey to dance every Monday at 8 am', 'Zoey'], ['Take out the trash every Monday at 8 am', 'take out the trash']] as const) assert.equal((await life(A({ what, time: '08:00', repeat: 'weekly', day: 'mon' })).say(words)).state, 'done', words);
  const es = await life(A({ what: 'clase de baile', time: '09:00', repeat: 'weekly' })).say('clase de baile una vez por semana a las 9 de la mañana'); assert.doesNotMatch(es.line!, /, ,/); assert.match(es.line!, /cada (?:semana|miércoles)/);
});
