// "Remind me tonight": the question that stays open comes in the evening, and not at ten in the morning, and "this evening" is a day as "tonight" is (084). Without a model, on Thursday 17 December 2026. No native speaker has read these sentences.
import '../../assistant/test/many-languages.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createEngine } from '../src/host.ts';
import { agenda } from './medicines.ts';

async function said(words: string, now = '2026-12-17T10:00') {
  const e = createEngine({ rules: true, clock: () => Date.parse(`${now}:00+05:30`), random: (n: number) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' as const }) } as never); await e.run({ do: 'connect', source: 'model', on: false });
  const t = await e.say(words); await e.idle(); const at = (n: number) => new Date(n + 19_800_000).toISOString().slice(5, 16), rings = (await agenda(e)).entries.filter((x) => !x.after && !x.id.startsWith('open/')).map((x) => at(x.at)), offers = (t.question?.options ?? []).flatMap((o) => /\d\d:\d\d/.exec(o.label)?.[0] ?? []);
  return { e, t, rings, offers, all: () => e.store.between('2026-12-17', '2027-01-31').filter((h) => h.state === 'planned' && h.when.start).map((h) => h.when.start) };
}
const NIGHT = ['20:00', '21:00', '22:00'], EVENING = ['18:00', '19:00', '20:00'], NOON = ['13:00', '14:00', '15:00'];
const SAID: [string, string[]][] = [
  ['Remind me to call Mom tonight', NIGHT], ['Remind me to call Mom this evening', EVENING], ['Remind me this evening to call Mom', EVENING], ['Remind me to call Mom this afternoon', NOON], ['Aaj raat Mom ko call karna yaad dilana', NIGHT], ['Mom ko aaj shaam call karna yaad dilana', EVENING], ['आज रात मम्मी को फोन करना याद दिलाना', NIGHT], ['ఈ రాత్రి అమ్మకు ఫోన్ చేయమని గుర్తు చేయి', NIGHT], ['ఈ సాయంత్రం అమ్మకు ఫోన్ చేయమని గుర్తు చేయి', EVENING],
  ['Recuérdame llamar a mamá esta noche', NIGHT], ['Recuérdame llamar a mamá esta tarde', NOON], ['Me lembra de ligar para a mamãe hoje à noite', NIGHT], ["Rappelle-moi d'appeler maman ce soir", EVENING], ["Rappelle-moi d'appeler maman cet après-midi", NOON], ['Erinnere mich daran, heute Nachmittag Mama anzurufen', NOON], ['Ricordami di chiamare mamma stasera', EVENING], ['Ricordami di chiamare mamma questo pomeriggio', NOON],
];
test('a part of today and nobody answers: the question comes at the first hour that it offers', async () => { for (const [words, hours] of SAID) { const { t, rings, offers } = await said(words); assert.equal(t.state, 'asking', words); assert.deepEqual(offers, hours, words); assert.deepEqual(rings, [`12-17T${hours[0]}`], words); } });
test('tomorrow evening and Friday night as well, and with no part of the day it is ten or six as before', async () => { for (const [words, at] of [['Remind me to call Mom tomorrow evening', '12-18T18:00'], ['Remind me to call Mom on Friday night', '12-18T20:00'], ['Remind me to call Mom tomorrow', '12-18T10:00'], ['Remind me to call Mom', '12-17T18:00']] as const) assert.deepEqual((await said(words)).rings, [at], words); });
test('"this evening at 7" is in the day, and what is for this evening is not', async () => {
  for (const words of ['Call Mom this evening at 7', 'Dinner with Kate this evening at 7']) { const l = await said(words); assert.equal(l.t.state, 'done', words); assert.deepEqual(l.all(), ['2026-12-17T19:00'], words); }
  const l = await said('Remind me to call Mom this evening'); assert.equal(l.e.store.things('task').at(-1)?.name, 'Call Mom'); for (const words of ['Finish the slides for this evening', 'I met Kiran this evening', 'How was this evening']) assert.deepEqual((await said(words)).e.store.things('task').length, 0, words);
});
const TABLET: [string, string[]][] = [['Remind me to take Telma tonight', NIGHT], ['Remind me to take Telma this evening', EVENING], ['Take Telma this evening', EVENING], ['Aaj raat Telma leni hai', NIGHT], ['Recuérdame tomar Telma esta noche', NIGHT], ['Recuérdame tomar Telma esta tarde', NOON], ['Me lembra de tomar Telma hoje à noite', NIGHT], ['Rappelle-moi de prendre Telma ce soir', EVENING], ['Erinnere mich heute Abend an Telma', EVENING], ['Ricordami di prendere Telma stasera', EVENING]];
test('a tablet for tonight is offered for tonight, in the hours of the night, and never for every day', async () => {
  for (const [words, hours] of TABLET) { const l = await said(words); assert.equal(l.t.state, 'asking', words); assert.deepEqual(l.offers, hours, words); assert.deepEqual(l.rings, [`12-17T${hours[0]}`], words); await l.e.run({ do: 'choose', turn: l.t.id, key: l.t.question!.options.find((o) => o.label.includes(hours[0]))!.key }); await l.e.idle(); assert.deepEqual(l.all(), [`2026-12-17T${hours[0]}`], `${words}: once`); }
});
test('late in the evening no hour is offered that is over, and what is left is still tonight', async () => {
  for (const words of ['Remind me to call Mom tonight', 'Remind me to call Mom this evening', 'Remind me to take Telma tonight', 'Remind me to take Telma today']) for (const [now, at] of [['21:30', '22:00'], ['23:10', '23:45']]) { const l = await said(words, `2026-12-17T${now}`); assert.deepEqual(l.offers, [at], `${words}, ${now}`); if (!/today/.test(words)) assert.deepEqual(l.rings, [`12-17T${at}`], `${words}, ${now}`); }
  assert.deepEqual((await said('Remind me to take Telma today')).offers, ['14:00', '20:00'], 'at ten, eight in the morning is over');
});
test('a tablet for tonight is asked about also where nobody says "remind me": the day is taken out of the words, and the part of it still counts', async () => {
  for (const [words, hours] of [['Heute Abend Telma nehmen', EVENING], ['Heute Nachmittag Telma nehmen', NOON], ['Esta noche tomar Telma', NIGHT], ['Ce soir prendre Telma', EVENING], ['Stasera prendere Telma', EVENING], ['Hoje à noite tomar Telma', NIGHT], ['Take Telma tonight', NIGHT], ['This evening take Telma', EVENING]] as const) { const l = await said(words); assert.equal(l.t.state, 'asking', words); assert.deepEqual(l.offers, hours, words); assert.deepEqual(l.rings, [`12-17T${hours[0]}`], words); }
  for (const words of ['Heute Abend kein Telma nehmen', 'Esta noche no tomar Telma', 'I will not take Telma tonight', 'Took Telma tonight', 'Buy Telma tonight']) assert.deepEqual((await said(words)).rings, [], words);
});
