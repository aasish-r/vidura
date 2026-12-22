// The first day of somebody who says no to the model. Nothing leaves, nothing is lost in silence, and what can be done here is done.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Status } from '../src/api.ts';
import { createEngine, type Host } from '../src/host.ts';

/** `at`: the hour in Bengaluru. The model writes down what reaches it, and nothing may. */
function person(at: string) {
  let now = at; const sent: string[] = [], e = createEngine({ clock: () => Date.parse(`${now}:00+05:30`), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', relay: async (_, input) => { sent.push(JSON.stringify(input)); return { ok: false, why: 'late' }; } });
  return { e, sent, to: (x: string) => { now = x; e.tick(); } };
}
const no = (e: Host) => e.run({ do: 'connect', source: 'model', on: false }), task = (e: Host, turn: string) => e.run({ do: 'choose', turn, key: 'task' }), again = (e: Host, id: string) => e.once('turn', { id });
const doses = (e: Host) => e.store.things('rhythm').filter((r) => e.store.find(r.serves)?.line?.unit === 'dose').map((r) => `${r.name} ${r.rule?.at}`);

test('a whole first day after a no', async () => {
  const { e, sent, to } = person('2026-12-22T09:40'); await e.run({ do: 'greet', said: 'Madam' });
  const hard = await e.say('Someone should ask the landlord about the heating'); assert.equal(hard.unread, 'unasked'); assert.equal(hard.mayGo!.no, 'No, keep them here'); await no(e);
  const held = await again(e, hard.id); assert.deepEqual([held.unread, held.mayGo, held.alone!.try], ['held', undefined, 'Lunch 400']);
  // The sentence it offers works.
  const lunch = await e.say(held.alone!.try); assert.equal(lunch.state, 'done'); assert.match(lunch.line!, /₹400/);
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
  const white = await make('BP tablet, 9 pm, daily, the white one'); assert.deepEqual(doses(white.e), ['BP tablet 21:00']);
  // No hour in it: asked, and nothing rings before there is an answer.
  const none = await make('my white tablet for the heart'); assert.deepEqual([none.t.state, none.t.question?.text, doses(none.e)], ['asking', 'No hour yet. When?', []]); await none.e.say('8 in the morning'); assert.equal(doses(none.e).length, 1); assert.match(doses(none.e)[0], / 08:00$/);
  const friday = await make('Someone should ask the landlord on Friday'); assert.match(friday.t.became[0].note!, /^Friday 25 December/);
  // What cannot be read is said.
  for (const [said, line] of [['The tablet thing at 6 or so', 'It is on your list. I could not read its hour, so it has none yet.'], ['kal 6 baje bank jaana hai', 'List mein hai. Iska waqt padha nahi gaya, isliye abhi koi waqt nahi hai.']]) { const { t } = await make(said); assert.deepEqual([t.state, t.line], ['done', line]); assert.equal(t.became.length, 1); }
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
test('a no about a medicine is no dose, said alone or made a task', async () => {
  for (const said of ['no tomar la pastilla a las 8', 'na goli lena 8 baje', 'I have no tablet at 6', 'Doctor said stop the thyroid tablet at 6']) {
    const { e } = person('2026-12-22T09:40'); await no(e); const t = await e.say(said); assert.deepEqual([t.unread, doses(e)], ['held', []], said); await task(e, t.id); assert.deepEqual(doses(e), [], said); assert.equal(e.store.things('task').length, 1, said); assert.equal(e.store.things('line').filter((l) => l.line?.unit === 'dose').length, 0, said);
  }
});
test('an answer belongs to the question before it, also when five things were said in the same minute', async () => {
  for (let i = 0; i < 20; i++) { const { e } = person('2026-12-22T09:40'); await no(e); for (const x of ['Lunch 400', 'Weight 64.1', 'Call the bank tomorrow', 'Buy milk']) await e.say(x); await e.say('Remind me thyroid tablet at 6'); await e.say('in the morning at 6'); assert.deepEqual(doses(e), ['Thyroid tablet 06:00']); }
  for (let i = 0; i < 20; i++) { const { e } = person('2026-12-22T09:40'); await no(e); for (const x of ['Lunch 400', 'Weight 64.1', 'Call the bank tomorrow', 'Buy milk']) await e.say(x); await e.say('I want to save for a trip by March'); await e.say('60000'); assert.equal(e.store.things('line').find((l) => l.target)?.target?.value, 6_000_000); }
});
test('an hour with nothing to it is asked what for, and the two are read as one', async () => {
  const { e } = person('2026-12-22T09:40'); await no(e); const t = await e.say('Every day at 6 in the morning, please.'); assert.equal(t.question?.text, 'What shall I remind you of then?'); await e.say('thyroid tablet'); assert.deepEqual(doses(e), ['Thyroid tablet 06:00']);
});
test('one answer, one language: the question about the yes, what stands round it, and what stands there after a no', async () => {
  const EN = /\b(?:the|your|this|need|keep|words|here|task)\b/i;
  for (const [said, yes, english] of [['aaj 340 udaa diye canteen mein', 'Haan, ja sakti hain', false], ['Hoy gasté mucho dinero en la cafetería con Lucía', 'Sí, pueden ir', false], ['Hoje gastei muito dinheiro na cantina com a Lúcia', 'Sim, podem ir', false], ["Aujourd'hui j'ai beaucoup dépensé à la cantine avec Lucie", 'Oui, ils peuvent', false], ['Heute habe ich in der Kantine viel Geld ausgegeben', 'Ja, sie dürfen', false], ['Oggi ho speso molti soldi in mensa con Lucia', 'Sì, possono', false],
    ['Someone should ask the landlord about the heating', 'Yes, they may', true], ['ఈరోజు క్యాంటీన్లో చాలా ఖర్చు చేశాను', 'Yes, they may', true]] as const) {
    const { e } = person('2026-12-22T13:40'), t = await e.say(said); assert.equal(t.unread, 'unasked', said); assert.equal(t.mayGo!.yes, yes, said); const asked = [t.line!, ...Object.values(t.mayGo!)]; await no(e);
    const u = await again(e, t.id), after = [u.line!, ...Object.values(u.alone!)]; for (const x of [...asked, ...after]) if (!english) assert.doesNotMatch(x.replace('Lunch 400', ''), EN, `${said}: ${x}`); assert.equal((await e.say(u.alone!.try)).state, 'done', u.alone!.try);
    await task(e, t.id); const made = await again(e, t.id); if (!english) assert.doesNotMatch(made.line ?? '', /Noted|on your list/, said);
  }
});
