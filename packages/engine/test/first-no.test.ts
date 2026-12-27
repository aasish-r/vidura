// The first day of somebody who says no to the model. Nothing leaves, nothing is lost in silence, and what can be done here is done.
import '../../assistant/test/many-languages.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Status } from '../src/api.ts';
import { createEngine, type Host } from '../src/host.ts';

/** `at`: the hour in Bengaluru. The model writes down what reaches it, and nothing may. */
function person(at: string) {
  let now = at; const sent: string[] = [], e = createEngine({ rules: true, clock: () => Date.parse(`${now}:00+05:30`), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', relay: async (_, input) => { sent.push(JSON.stringify(input)); return { ok: false, why: 'late' }; } });
  return { e, sent, to: (x: string) => { now = x; e.tick(); } };
}
const no = (e: Host) => e.run({ do: 'connect', source: 'model', on: false }), task = (e: Host, turn: string) => e.run({ do: 'choose', turn, key: 'task' }), again = (e: Host, id: string) => e.once('turn', { id });
const doses = (e: Host) => e.store.things('rhythm').filter((r) => e.store.find(r.serves)?.line?.unit === 'dose').map((r) => `${r.name} ${r.rule?.at}`);

test('a whole first day after a no', async () => {
  const { e, sent, to } = person('2026-12-22T09:40'); await e.run({ do: 'greet', said: 'Madam' });
  const hard = await e.say('Someone should ask the landlord about the heating'); assert.equal(hard.unread, 'unasked'); assert.equal(hard.mayGo!.no, 'No, keep it here'); await no(e);
  const held = await again(e, hard.id); assert.deepEqual([held.unread, held.mayGo, held.alone!.try], ['held', undefined, 'What now?']);
  // The sentence it offers works.
  const had = e.store.recs.size, now = await e.say(held.alone!.try!); assert.deepEqual([now.state, now.shows?.view, e.store.recs.size - had, now.became], ['done', 'whatNow', 1, []], 'and files nothing but the sentence itself');
  // The tablet of the issue: asked, answered by a tap, on the day and with its ring.
  const tablet = await e.say('Remind me thyroid tablet at 6.'); assert.deepEqual([tablet.state, tablet.question!.options.map((o) => o.label).slice(0, 2), doses(e)], ['asking', ['06:00', '18:00'], []]);
  const typed = await e.say('Every day at 6 in the morning, please.'); assert.equal(typed.state, 'done', typed.line ?? typed.question?.text); assert.deepEqual(doses(e), ['Thyroid tablet 06:00']);
  await task(e, hard.id); assert.equal((await again(e, hard.id)).state, 'done');
  await e.say('Dentist on Thursday at 4'); await e.say('Call the bank tomorrow'); await e.say('Weight 64.1');
  // In the evening, and the next morning.
  to('2026-12-22T21:30'); assert.equal((await e.once('day', { day: '2026-12-22' })).waiting, undefined, 'nothing waits to be read');
  to('2026-12-23T06:05'); const d = await e.once('day', { day: '2026-12-23' }), all = [...d.above, ...d.today ?? [], ...d.below].map((r) => r.name); assert.ok(all.includes('Thyroid tablet') && all.includes('Call the bank'), all.join());
  let s: Status | undefined; e.status((x) => { s = x; }); await e.idle(); await new Promise((r) => { setTimeout(r, 5); }); assert.equal(s!.model, 'no'); assert.deepEqual(sent, [], 'nothing left this device');
});
test('"Make it a task" keeps what was said: the day, the hour, and a medicine is one', async () => {
  const make = async (said: string) => { const { e } = person('2026-12-22T09:40'); await no(e); const t = await e.say(said); assert.equal(t.unread, 'held', said); assert.ok((await task(e, t.id)).ok, said); return { e, t: await again(e, t.id) }; };
  { const { e } = person('2026-12-22T09:40'); await no(e); const t = await e.say('BP tablet, 9 pm, daily, the white one'); assert.deepEqual([t.state, t.unread, doses(e), t.question!.options[0].label], ['asking', undefined, [], '21:00, every day'], 'a medicine and an hour are the request, and what nobody understood is asked'); await e.run({ do: 'choose', turn: t.id, key: t.question!.options[0].key }); assert.deepEqual(doses(e), ['BP tablet 21:00']); }
  // No hour in it: asked, and nothing rings before there is an answer.
  const none = await make('my white tablet for the heart'); assert.deepEqual([none.t.state, none.t.question?.text, doses(none.e)], ['asking', 'This page cannot ring. When is it for?', []]); await none.e.say('8 in the morning'); assert.equal(doses(none.e).length, 1); assert.match(doses(none.e)[0], / 08:00$/);
  const friday = await make('Someone should ask the landlord on Friday'); assert.match(friday.t.became[0].note!, /^Friday 25 December/);
  // What cannot be read is said.
  for (const [said, line, hours] of [['The plumber thing at 6 or so', 'This page cannot ring. When is it for?', ['Today at 18:00', 'Wed 23 at 06:00']], ['kal 6 baje bank jaana hai', 'Yeh page baj nahi sakta. Yeh kab ke liye hai?', ['Wed 23, 06:00', 'Wed 23, 18:00']]] as const) { const { t } = await make(said); assert.deepEqual([t.state, t.question?.text], ['asking', line]); assert.deepEqual(t.question!.options.slice(0, 2).map((o) => o.label), hours); assert.equal(t.became.length, 1); }
});
test('a question that nobody answers is no silence: the phone rings with it at each hour it could be, also for a task made after a no', async () => {
  const rings = async (e: Host) => { let all: { at: number; title?: string; locked?: string }[] = []; const stop = e.agenda((a) => { all = a.entries as never; }); await new Promise((r) => { setTimeout(r, 10); }); stop(); return all; };
  const hours = async (e: Host) => new Set((await rings(e)).map((x) => new Date(x.at + 5.5 * 3_600_000).toISOString().slice(11, 16)));
  for (const [said, made] of [['Remind me thyroid tablet at 6.', false], ['My thyroid tablet, at 6, the small one', true]] as const) {
    const { e } = person('2026-12-22T09:40'); await no(e); const t = await e.say(said); if (made) await task(e, t.id); assert.equal((await again(e, t.id)).state, 'asking', said); assert.deepEqual(doses(e), [], 'nothing is filed');
    const at = await hours(e); assert.ok(at.has('06:00') && at.has('18:00'), `${said}: ${[...at].join()}`); for (const x of await rings(e)) assert.doesNotMatch(JSON.stringify(x), /thyroid/i, 'without its name');
    await e.run({ do: 'choose', turn: t.id, key: (await again(e, t.id)).question!.options[0].key }); const after = await hours(e); assert.ok(after.has('06:00') && !after.has('18:00'), `answered: ${[...after].join()}`);
  }
});
test('a no about a medicine is no dose and no question: nothing is filed, nothing is offered, and that nothing rings is said', async () => {
  for (const [said, line] of [['no tomar la pastilla a las 8', /No suena nada/], ['na goli lena 8 baje', /kuch nahi bajega/], ['I have no tablet at 6', /Nothing rings/], ['Doctor said stop the thyroid tablet at 6', /Nothing rings/], ['Remind me not to take my BP tablet at 9 pm', /Nothing rings/]] as const) {
    const { e } = person('2026-12-22T09:40'); await no(e); const t = await e.say(said); assert.match(t.line ?? '', line, said); assert.deepEqual([t.question, t.unread, doses(e), e.store.things('task').length], [undefined, undefined, [], 0], said); assert.deepEqual(await ringing(e), [], said);
  }
});
test('a no about a medicine that is made a task by a tap stays the words it is, and asks for no hour', async () => {
  for (const said of ["I won't take the BP tablet", 'BP tablet nahi chahiye']) { const { e } = person('2026-12-22T09:40'); await no(e); const t = await e.say(said); await e.run({ do: 'choose', turn: t.id, key: 'task' }); const v = await e.once('turn', { id: t.id }); assert.deepEqual([v.question, doses(e), e.store.things('task').map((x) => x.name)], [undefined, [], [said]], said); assert.deepEqual(await ringing(e), [], said); }
});
test('an answer belongs to the question before it, also when five things were said in the same minute', async () => {
  for (let i = 0; i < 20; i++) { const { e } = person('2026-12-22T09:40'); await no(e); for (const x of ['Lunch 400', 'Weight 64.1', 'Call the bank tomorrow', 'Buy milk']) await e.say(x); await e.say('Remind me thyroid tablet at 6'); await e.say('in the morning at 6'); assert.deepEqual(doses(e), ['Thyroid tablet 06:00']); }
  for (let i = 0; i < 20; i++) { const { e } = person('2026-12-22T09:40'); await no(e); for (const x of ['Lunch 400', 'Weight 64.1', 'Call the bank tomorrow', 'Buy milk']) await e.say(x); await e.say('I want to save for a trip by March'); await e.say('60000'); assert.equal(e.store.things('line').find((l) => l.target)?.target?.value, 6_000_000); }
  // Two questions stand open, both of this minute: the answer is for the later one.
  for (let i = 0; i < 20; i++) { const { e } = person('2026-12-22T09:40'); await no(e); await e.say('I want to save for a trip by March'); await e.say('I want to save for a bike by June'); await e.say('60000'); assert.deepEqual(e.store.things('line').filter((l) => l.target?.value).map((l) => /bike/i.test(l.name)), [true]); }
});
test('an hour with nothing to it is asked what for, and the two are read as one', async () => {
  const { e } = person('2026-12-22T09:40'); await no(e); const t = await e.say('Every day at 6 in the morning, please.'); assert.equal(t.question?.text, 'This page cannot ring. What is that hour for?'); await e.say('thyroid tablet'); assert.deepEqual(doses(e), ['Thyroid tablet 06:00']);
});
test('one answer, one language: the question about the yes, what stands round it, and what stands there after a no', async () => {
  const EN = /\b(?:the|your|this|need|keep|words|here|task|wrote|understand|nothing)\b/i;
  for (const [said, yes, english] of [['aaj canteen mein bahut paise kharch ho gaye yaar', 'Haan, poochh lein', false], ['Hoy gasté mucho dinero en la cafetería con Lucía', 'Sí, puedes', false], ['Hoje gastei muito dinheiro na cantina com a Lúcia', 'Sim, pode', false], ["Aujourd'hui j'ai beaucoup dépensé à la cantine avec Lucie", 'Oui, allez-y', false], ['Heute habe ich in der Kantine viel Geld ausgegeben', 'Ja, gern', false], ['Oggi ho speso molti soldi in mensa con Lucia', 'Sì, puoi', false],
    ['Someone should ask the landlord about the heating', 'Yes, you may', true], ['ఈరోజు క్యాంటీన్లో చాలా ఖర్చు చేశాను', 'Yes, you may', true]] as const) {
    const { e } = person('2026-12-22T13:40'), t = await e.say(said); assert.equal(t.unread, 'unasked', said); assert.equal(t.mayGo!.yes, yes, said); const asked = [t.line!, ...Object.values(t.mayGo!)]; await no(e);
    const u = await again(e, t.id), after = [u.line!, ...Object.values(u.alone!)]; for (const x of [...asked, ...after]) if (!english) assert.doesNotMatch(x.replace('Lunch 400', ''), EN, `${said}: ${x}`); assert.equal((await e.say(u.alone!.try!)).state, 'done', u.alone!.try);
    await task(e, t.id); const made = await again(e, t.id); if (!english) assert.doesNotMatch(made.line ?? '', /Noted|on your list/, said);
  }
});
const SHANTA = 'Remind me to take my thyroid tablet at 6 before breakfast and BP tablet at 9 after breakfast, please';
const ringing = async (e: Host) => { let all: { at: number; title?: string; locked?: string; after?: string; id: string }[] = []; const stop = e.agenda((a) => { all = a.entries as never; }); await new Promise((r) => { setTimeout(r, 10); }); stop(); return all.map((x) => ({ ...x, when: new Date(x.at + 5.5 * 3_600_000).toISOString().slice(0, 16) })); };
test('the day of Shanta: she says no, and her two tablets ring all the same', async () => {
  // She says it before she is asked anything, and nobody has to be asked.
  const { e, sent, to } = person('2026-12-22T09:40'); await e.run({ do: 'greet', said: 'Madam' }); const t = await e.say(SHANTA);
  assert.deepEqual([t.state, t.unread, t.mayGo, doses(e)], ['done', undefined, undefined, ['Thyroid tablet 06:00', 'BP tablet 09:00']]); assert.match(t.line!, /thyroid tablet in your day at 06:00 each morning.*BP tablet in your day at 09:00 each morning/); assert.doesNotMatch(t.line!, /kept|until/i);
  const hard = await e.say('Someone should ask the landlord about the heating'); assert.equal(hard.unread, 'unasked'); await no(e); await task(e, hard.id); assert.doesNotMatch((await again(e, hard.id)).line!, /until it has a day/);
  const at = (await ringing(e)).filter((x) => !x.after).map((x) => x.when); for (const w of ['2026-12-23T06:00', '2026-12-23T09:00', '2026-12-24T06:00', '2026-12-24T09:00']) assert.ok(at.includes(w), `${w}: ${at.slice(0, 6).join()}`);
  to('2026-12-23T06:05'); const d = await e.once('day', { day: '2026-12-23' }); assert.deepEqual([...d.above, ...d.today, ...d.below].map((r) => r.name), ['Thyroid tablet', 'BP tablet']); assert.deepEqual(sent, []);
});
test('somebody who asked to be reminded is never left with "kept": it says that it does not ring yet, and an hour is one tap', async () => {
  for (const said of ['Remind me to call Asha', 'Remind me that the gas man should be asked about the pipe', 'Remind me to call the bank in the evening', 'Erinnere mich an den Zahnarzt', 'yaad dilana doodh lana hai']) {
    const { e } = person('2026-12-22T09:40'); await no(e); const t = await e.say(said); assert.equal(t.state, 'asking', said); assert.match(t.question!.text, /cannot ring|kann nicht klingeln|baj nahi sakta/, said); assert.equal(e.store.things('task').length, 1, `${said}: it stands on the list already`);
    // Nobody answers: the question itself rings, and what it is about does not, unless its button was pressed.
    const before = await ringing(e); assert.ok(before.some((x) => !x.after && x.title === 'One thing needs an answer'), said); assert.ok(before.every((x) => !!x.after || !/Asha|bank/.test(`${x.title}`)), said);
    const o = t.question!.options.find((x) => /\d\d:00/.test(x.label))!; await e.run({ do: 'choose', turn: t.id, key: o.key }); assert.equal(e.store.things('task').filter((x) => x.state !== 'dropped').length, 1, `${said}: one, and not two`);
    const after = (await ringing(e)).filter((x) => !x.after); assert.deepEqual(after.map((x) => x.when.slice(0, 13)), [`2026-12-22T${/(\d\d):00/.exec(o.label)![1]}`], said);
  }
});
test('the answer may be said as well, a day that was said stays, and what is done or let go asks no more', async () => {
  const at = async (said: string, answer: string) => { const { e } = person('2026-12-22T09:40'); await no(e); await e.say(said); const t = await e.say(answer); assert.equal(t.state, 'done', `${said}, ${answer}: ${t.question?.text}`); assert.equal(e.store.things('task').length, 1, said); return (await ringing(e)).filter((x) => !x.after).map((x) => x.when); };
  assert.deepEqual(await at('Remind me to call Asha', '7 pm'), ['2026-12-22T19:00']); assert.deepEqual(await at('Remind me to call Asha', '8 am'), ['2026-12-23T08:00'], 'the next time that hour comes'); assert.deepEqual(await at('Remind me to call Asha tomorrow', '7 pm'), ['2026-12-23T19:00']);
  const { e } = person('2026-12-22T09:40'); await no(e); const t = await e.say('Remind me to call Asha'); await e.run({ do: 'choose', turn: t.id, key: 'none' }); assert.deepEqual(await ringing(e), []); assert.equal(e.store.things('task').length, 1);
  const u = await e.say('Remind me to oil the door'); assert.ok((await e.once('day', { day: '2026-12-22' })).asks?.length); await e.run({ do: 'tick', id: u.became[0].id, done: true }); assert.equal((await e.once('day', { day: '2026-12-22' })).asks, undefined);
});
test('an hour beside something else is not given to a medicine by itself: it is a button', async () => {
  for (const said of ['Remind me thyroid tablet at 6 am and dinner at 9 pm', 'Remind me about my thyroid tablet and the BP tablet at 9 am']) { const { e } = person('2026-12-22T09:40'); await no(e); const t = await e.say(said); assert.deepEqual([t.state, doses(e)], ['asking', []], said); assert.ok(t.question!.options.some((o) => o.label === '09:00, every day' || o.label === '21:00, every day'), said); }
});
test('a reminder that waited for the yes becomes the question after a no, and with other words nothing changes', async () => {
  const { e } = person('2026-12-22T09:40'), gas = await e.say('Remind me that the gas man should be asked about the pipe'), other = await e.say('Someone should ask the landlord about the heating'); assert.equal(gas.unread, 'unasked'); await no(e);
  assert.equal((await again(e, gas.id)).question?.text, 'This page cannot ring. When is it for?'); assert.equal((await again(e, other.id)).unread, 'held');
});
test('two medicines of which one is only for today: the other one stays', async () => {
  const { e } = person('2026-12-22T09:40'); await no(e); const t = await e.say('thyroid tablet at 6 before breakfast and BP tablet at 9 after dinner'); assert.ok(!t.question?.options.some((o) => o.label === 'Only today'), 'of two, nobody could tell which one it means'); for (const o of t.question?.options ?? []) await e.run({ do: 'choose', turn: t.id, key: o.key }); assert.deepEqual(doses(e), ['Thyroid tablet 06:00', 'BP tablet 21:00']);
});
test('"One thing has no day", and right under it stands which one', async () => {
  const { e, to } = person('2026-12-10T09:40'); await no(e); await e.say('Call the landlord'); to('2026-12-22T21:30'); const d = await e.once('day', { day: '2026-12-22' }); assert.equal(d.empty, 'Nothing is fixed today. One thing has no day.'); assert.deepEqual(d.loose?.map((r) => [r.name, r.go]), [['Call the landlord', { to: 'task', id: e.store.things('task')[0].id }]]);
});
test('the day of Shanta, in the languages: two medicines, two hours, nothing asked, and it is said when each rings', async () => {
  for (const said of [SHANTA, 'thyroid ki goli subah nashte se pehle 6 baje aur BP ki goli nashte ke baad 9 baje', 'Recuérdame la pastilla de la tiroides a las 6 antes del desayuno y la pastilla para la tensión a las 9 después del desayuno, por favor', 'Me lembre o comprimido da tireoide às 6 antes do café da manhã e o comprimido da pressão às 9 depois do café da manhã', 'Rappelle-moi le comprimé pour la thyroïde à 6 heures avant le petit-déjeuner et le comprimé pour la tension à 9 heures après le petit-déjeuner', 'Erinnere mich an die Schilddrüsentablette um 6 Uhr vor dem Frühstück und die Blutdrucktablette um 9 Uhr nach dem Frühstück, bitte', 'Ricordami la compressa per la tiroide alle 6 prima di colazione e la compressa per la pressione alle 9 dopo colazione']) {
    const { e } = person('2026-12-22T09:40'); await no(e); await e.say('Lunch 400'); const t = await e.say(said); assert.equal(t.state, 'done', `${said}: ${t.question?.text}`); assert.deepEqual(doses(e).map((x) => x.slice(-5)), ['06:00', '09:00'], said); assert.match(t.line!, /06:00.*09:00/, said);
  }
});
test('an errand rings under its own name once an hour is pressed on a phone that is locked, and is no tablet', async () => {
  const { e } = person('2026-12-22T09:40'); await no(e); await e.say('Remind me to call Asha'); const then = (await ringing(e)).filter((x) => !!x.after); assert.ok(then.length); for (const x of then) { assert.equal(x.title, 'Call Asha'); assert.match(x.locked!, /^A reminder, /); }
});
test('of two medicines each is asked about with the hours of its own words', async () => {
  const { e } = person('2026-12-22T09:40'); await no(e); const t = await e.say('Remind me thyroid tablet before breakfast and BP tablet after dinner'); assert.deepEqual(t.question?.options.slice(0, 3).map((o) => o.label), ['07:00', '08:00', '09:00']); await e.run({ do: 'choose', turn: t.id, key: t.question!.options[0].key });
  const u = await again(e, t.id); assert.deepEqual(u.question?.options.slice(0, 3).map((o) => o.label), ['18:00', '19:00', '20:00']); await e.run({ do: 'choose', turn: t.id, key: u.question!.options[2].key }); assert.deepEqual(doses(e), ['Thyroid tablet 07:00', 'BP tablet 20:00']);
});
test('after midnight, while the day before is still drawn, the next time an hour comes is still ahead', async () => {
  const { e } = person('2026-12-23T00:36'); await no(e); const t = await e.say('Remind me to call Asha'); await e.run({ do: 'choose', turn: t.id, key: 'h09' }); const at = (await ringing(e)).filter((x) => !x.after).map((x) => x.when); assert.deepEqual(at, ['2026-12-23T09:00']);
  // The same hour said and not tapped goes another road.
  const said = person('2026-12-23T00:36'); await no(said.e); await said.e.say('Remind me to call Asha'); await said.e.say('9 am'); assert.deepEqual((await ringing(said.e)).filter((x) => !x.after).map((x) => x.when), ['2026-12-23T09:00']);
});
test('money in everyday words is filed; one number that could be money is one question, a yes files it, a no leaves the words unread', async () => {
  const { e, sent } = person('2026-12-22T13:40'); await no(e);
  const plain = await e.say('aaj 340 udaa diye canteen mein'); assert.equal(plain.state, 'done'); assert.match(plain.line!, /₹340/); assert.equal(plain.became.length, 1);
  assert.equal((await e.say('aaj 340 udaa diye')).became[0].name, 'Spent', 'no row without a word on it');
  const t = await e.say('340 yaar scene hai canteen'); assert.equal(t.state, 'asking'); assert.equal(t.alone, undefined, 'no example beside a question'); assert.match(t.question!.text, /^340: /); assert.deepEqual(t.question!.options.map((o) => o.label), ['Haan, ₹340', 'Nahi']);
  const counted = () => e.store.between('2026-12-01', '2026-12-31').filter((h) => h.effects?.length).length, before = counted();
  assert.ok((await e.run({ do: 'choose', turn: t.id, key: 'yes' })).ok); assert.match((await again(e, t.id)).line!, /₹340/); assert.equal(counted(), before + 1);
  const u = await e.say('trip pe 220 yaar'); await e.run({ do: 'choose', turn: u.id, key: 'no' }); const left = await again(e, u.id);
  assert.deepEqual([left.state, left.unread, left.alone!.try], ['kept', 'held', undefined], 'still unread, and no example under a sentence with a number'); assert.equal(counted(), before + 1); assert.deepEqual(sent, []);
});
/** One device of its own, whose phone may ring or a page in a browser. */
const other = (place: object) => createEngine({ rules: true, clock: () => Date.parse('2026-12-22T09:40:00+05:30'), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => place as never });
test('the example under a sentence that was not read is a question in every language, and sending it files nothing', async () => {
  for (const said of ['Someone should ask the landlord about the heating', 'aaj canteen mein bahut paise kharch ho gaye yaar', 'Hoy gasté mucho dinero en la cafetería con Lucía', 'Hoje gastei muito dinheiro na cantina com a Lúcia', "Aujourd'hui j'ai beaucoup dépensé à la cantine avec Lucie", 'Heute habe ich in der Kantine viel Geld ausgegeben', 'Oggi ho speso molti soldi in mensa con Lucia']) {
    const e = other({ kind: 'web' }), t = await e.say(said), example = t.alone!.try!; assert.match(example, /\?$/, said); const had = e.store.recs.size, u = await e.say(example); assert.deepEqual([u.state, u.unread, u.became, e.store.recs.size - had], ['done', undefined, [], 1], example);
  }
});
test('"What can you do?" is answered with things to say, in the language it was asked in, and each of them works there', async () => {
  for (const [asked, title] of [['kya kar sakta hai tu', 'Rakhne ke liye'], ['aap kya kya kar sakte hain?', 'Rakhne ke liye'], ['तुम क्या कर सकते हो?', 'Rakhne ke liye'], ['¿Qué puedes hacer?', 'Para guardar'], ['O que você pode fazer?', 'Para guardar'], ['Que peux-tu faire ?', 'À garder'], ['Was kannst du?', 'Zum Aufheben'], ['Cosa puoi fare?', 'Da conservare'], ['what can you do for me', 'To keep']] as const) {
    const e = other({ kind: 'web' }), t = await e.say(asked); assert.deepEqual([t.state, t.could?.[0].title], ['done', title], asked);
    for (const x of t.could!.flatMap((g) => g.say)) { const one = other({ kind: 'web' }), u = await one.say(x); assert.ok(u.state !== 'kept' && !u.unread, x); if (title !== 'To keep') assert.doesNotMatch(u.line ?? '', /Noted|This page/, `${x} is answered in its own language`); }
  }
  for (const no of ['What can the landlord do', 'kya kar raha hai Kiran', 'was kann ich gegen den Lärm tun']) assert.equal((await other({ kind: 'web' }).say(no)).could, undefined, no);
});
test('a name between "no" and "me" is no Portuguese, and a place in Delhi neither', async () => { assert.match((await other({ kind: 'web' }).say('Visit Jantar Mantar tomorrow at 10')).line!, /^Noted/); const t = await other({ kind: 'web' }).say('No, Kiran Rao owes me 500'); assert.match(t.line!, /^I wrote that down/); });
test('who asks to be reminded is told so, where the phone will ring, and nowhere else', async () => {
  for (const [said, phone, web] of [['Remind me to drink water at 11:48', 'I will remind you to drink water today at 11:48.', 'I will keep today at 11:48 for drinking water.'], ['Remind me to call Asha tomorrow at 10', 'I will remind you to call Asha tomorrow at 10:00.', 'I will keep tomorrow at 10:00 for calling Asha.'], ['Remind me to not call Asha at 5 pm', 'I will remind you not to call Asha today at 17:00.', 'I will keep today at 17:00 for “Do not call Asha”.'],
    ['Remind me to lock the gate every day at 9 pm', 'I will remind you to lock the gate at 21:00 each night.', 'I will put locking the gate in your day each night at 21:00.'], ['Dentist tomorrow at 10', 'I will keep tomorrow at 10:00 for the dentist.', 'I will keep tomorrow at 10:00 for the dentist.']] as const)
    for (const [place, line] of [[{ kind: 'phone', ring: 'yes' }, phone], [{ kind: 'phone', ring: 'no' }, web], [{ kind: 'web' }, web]] as const) { const t = await other(place).say(said); assert.ok(t.line!.startsWith(`Noted. ${line}`), `${said}, ${JSON.stringify(place)}: ${t.line}`); }
});
test('"I will remind you" is said only when what rings at exactly what was said is all that was said, and the phone holds it already', async () => {
  const phone = () => other({ kind: 'phone', ring: 'yes' }), promise = /I will remind you/;
  for (const said of ['Remind me to call Asha at 5 pm and pay the milkman at 6 pm', 'Remind me to call Asha at 9 am, 1 pm and 6 pm', 'Remind me to call Asha at 9 am and 6 pm', 'Dentist on 14 January at 5 pm, remind me an hour before', 'Remind me an hour before the dentist on 25 March at 5 pm', 'Remind me to call Asha on 14 January at 10 am', 'Remind me to call Asha on 25 March at 10 am', 'Remind me to call the bank after 3 pm', 'Remind me to call Asha every day at 9 pm except Sunday', 'Remind me to call Asha at 5 pm if it rains', 'Remind me to buy milk and call Asha at 5 pm tomorrow at 6 pm', 'Remind me to call Asha tomorrow at 10 and on Friday', 'Remind me to take out the bins on Monday and Thursday at 9 pm', 'Remind me at 5 pm today and tomorrow to call Asha', 'Remind me twice to call Asha at 5 pm',
    'Remind me to call Asha on Fridays at 5 pm', 'Remind me to call Asha next week at 5 pm', 'Remind me to call Asha on March 5th at 5 pm', 'Remind me to call Asha on Christmas at 5 pm', 'Remind me to call Asha on Republic Day at 5 pm', 'Remind me to call Asha on 5 and 6 January at 10 am', 'Remind me to call Asha at five or six pm', 'Remind me to call Asha morning and evening at 7', 'Remind me to call Asha between Monday and Friday at 5 pm', 'Remind me to call Asha at the weekend at 5 pm']) { const t = await phone().say(said); assert.doesNotMatch(`${t.line ?? ''} ${t.question?.text ?? ''}`, promise, said); }
  for (const said of ['Remind me to call Asha on 11 January at 10 am', 'Please remind me to call Asha at 5 pm today', 'Remind me to buy bread and milk tomorrow at 10', 'Remind me to pay the rent on Friday at 9 am', 'Remind me to drink water at 11:48', 'Remind me to thank Meera at 5 pm', 'Remind me to turn on the geyser at 5 pm', 'Remind me to stretch at 5 pm', 'Remind me to send the form to Kiran tomorrow at 10', 'Call the bank tomorrow at 10', 'Remind me an hour before the dentist tomorrow at 10']) {
    const e = phone(), t = await e.say(said); assert.match(t.line ?? t.question?.text ?? '', promise, said); const rings = await new Promise<number[]>((yes) => { const stop = e.agenda((a) => { yes(a.entries.map((x) => x.at)); queueMicrotask(() => stop()); }); }); assert.equal(rings.length, 1, said);
  }
});
