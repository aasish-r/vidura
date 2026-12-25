// A medicine and an hour, read on the phone alone. What is not wholly understood is not read, because a dose at a guessed hour is worse than a question.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as fc from 'fast-check';
import { doseAlone, dosesAlone, hoursSaid, onlyWhen } from '../src/dose-alone.ts';
import { readsAlone } from '../src/index.ts';
import { ABROAD as HERE, CLAIMED } from '../src/abroad.ts';
import { FIVE } from '../src/five.ts';
import { RINGS } from '../src/rings-in-five.ts';
import { LINES } from '../src/lines.ts';

/** Every fixed sentence in the five languages: what comes with each opening, and what is fetched. */
const ABROAD = { ...HERE, ...RINGS, ...FIVE };

const TWO = (h: string) => [`0${h}:00`, `${+h + 12}:00`];
test('a medicine with its hour is read in the order people say it, in the languages we speak', () => {
  for (const [said, name, hours] of [['Remind me thyroid tablet at 6.', 'thyroid tablet', [TWO('6')]], ['at 6 thyroid tablet', 'thyroid tablet', [TWO('6')]], ['Thyroid tablet every day at 6 in the morning', 'Thyroid tablet', [['06:00']]], ['roz subah 6 baje thyroid ki goli', 'thyroid ki goli', [['06:00']]], ['BP ki goli raat 9 baje', 'BP ki goli', [['21:00']]],
    ['I take Thyronorm at 6 am', 'Thyronorm', [['06:00']]], ['thyroid tablet at 6:30 pm please', 'thyroid tablet', [['18:30']]], ['Insulin at 8 am and 8 pm', 'Insulin', [['08:00'], ['20:00']]], ['Thyroid tablet twice a day', 'Thyroid tablet', []], ['Remind me thyroid tablet', 'thyroid tablet', []],
    ['pastilla de la tiroides a las 8 de la mañana', 'pastilla de la tiroides', [['08:00']]], ['remédio da pressão todos os dias às 8', 'remédio da pressão', [TWO('8')]], ['comprimé pour la tension tous les jours à 8 heures', 'comprimé pour la tension', [TWO('8')]], ['Schilddrüsentablette jeden Tag um 6 Uhr morgens', 'Schilddrüsentablette', [['06:00']]], ['pastiglia per la pressione ogni giorno alle 8', 'pastiglia per la pressione', [TWO('8')]]] as const) {
    const r = doseAlone(said); assert.deepEqual([r?.act.what, r?.hours], [name, hours], said); assert.ok(readsAlone(said), said);
  }
});
test('any word that is on no list, and it stays unread: another day, once, not, how many, what happened, what somebody said, an errand', () => {
  for (const said of ['2 tablets at 6', 'thyroid tablet tomorrow at 6', 'thyroid tablet on Monday at 6', 'thyroid tablet at 6 once', 'buy thyroid tablet at 6', 'I took my tablet at 6', 'skip the thyroid tablet at 6', 'not the thyroid tablet at 6', "don't take tablet at 6", 'doctor said thyroid tablet at 6', 'charge my tablet at 6', 'tablet cover at 6', 'Should I take my tablet at 6?', 'thyroid tablet 340', 'Lunch at 1', 'Remind me to call Amma at 6', 'meeting at 6 every day'])
    assert.equal(doseAlone(said), undefined, said);
  for (const said of ['thyroid tablet on Monday at 6', 'BP tablet, not at 6', 'the doctor wants a tablet at 6', 'Lunch at 1']) assert.equal(doseAlone(said, [], [], true), undefined, `also when a task was asked for: ${said}`);
  assert.deepEqual(doseAlone('BP tablet, 9 pm, daily, the white one', [], [], true)?.hours, [['21:00']]);
});
test('a no is never read as a yes, in any language: not by itself, and not when a task was asked for', () => {
  for (const said of ['no tomar la pastilla a las 8', 'na goli lena 8 baje', 'I have no tablet at 6', 'não tomar o remédio às 8', 'nahi leni goli 8 baje', 'goli mat lena raat 9 baje', 'ne pas prendre le comprimé à 8 heures', 'die Tablette nicht um 8 nehmen', 'keine Tablette um 8', 'non prendere la pastiglia alle 8', 'tablet at 8, no', 'sin pastilla a las 8', 'never the thyroid tablet at 6', 'no more thyroid tablet at 6', 'without the tablet at 6'])
    for (const asked of [false, true]) assert.equal(doseAlone(said, [], [], asked), undefined, `${said} (${asked})`);
  assert.deepEqual(doseAlone('remédio no almoço às 13:00')?.hours, [['13:00']], '"no almoço" is at lunch, and no no');
});
test('an hour that can be two is written down as none of them', () => { assert.equal(doseAlone('remind me about the tablet at 9')?.act.time, ''); assert.equal(doseAlone('thyroid tablet at 6 in the morning')?.act.time, '06:00'); });
test('how much is not an hour, and a day in front of the word is a day', () => {
  assert.deepEqual(doseAlone('insulin 10 at 8')?.hours ?? [['08:00', '20:00']], [['08:00', '20:00']]); assert.deepEqual(doseAlone('thyroid tablet 6')?.hours, [['06:00', '18:00']], 'the only figure');
  for (const said of ['insulin 10 8', 'insulin 10 at 8 and 12']) assert.ok(!(doseAlone(said)?.hours ?? []).flat().some((h) => h === '10:00' || h === '22:00'), said);
  for (const said of ['sunday tablet at 8', 'monday thyroid tablet at 6 am', 'itwaar ko goli 8 baje', 'lunes pastilla a las 8', 'dimanche comprimé à 8 heures', 'tablet today at 8']) assert.equal(doseAlone(said), undefined, said);
});
test('a figure or a word that stands alone is no hour, also when no unit is beside it', () => {
  for (const said of ['thyroid tablet at 6 am, 5', 'BP tablet 5 daily 9 pm 3', 'thyroid tablet seven daily at 6 am', 'BP tablet at 9 pm nine']) { assert.equal(doseAlone(said), undefined, said); assert.equal(hoursSaid(said).length, 1, said); }
});
test('when, and not what', () => {
  for (const said of ['Every day at 6 in the morning, please.', 'roz subah 6 baje', 'cada día a las 8 de la mañana']) assert.ok(onlyWhen(said), said); for (const said of ['Lunch at 1', 'Every day', 'Move it to 6', 'Every day at 6?']) assert.ok(!onlyWhen(said), said);
  for (const said of ['Remind me to water the plants every day at 6 in the morning, please', 'Yoga every Monday at 7 in the evening']) assert.ok(readsAlone(said), said);
});
test('the sentence to try after a no is one that this device reads, in every language it is offered in', () => {
  for (const k of ['worksHere', 'sayMoney', 'sayDose'] as const) { const all = [LINES[k].en, LINES[k].hi, ...ABROAD[k]]; assert.equal(all.length, CLAIMED.length + 2); for (const said of all) assert.ok(readsAlone(said), said); }
});
const SHANTA = 'Remind me to take my thyroid tablet at 6 before breakfast and BP tablet at 9 after breakfast, please';
const each = (said: string) => dosesAlone(said)?.map((d) => [d.act.what, d.hours]);
test('two medicines in one breath, each with its own hour, and the meal says which half of the day', () => {
  assert.deepEqual(each(SHANTA), [['thyroid tablet', [['06:00']]], ['BP tablet', [['09:00']]]]);
  for (const [said, a, b] of [['thyroid ki goli subah nashte se pehle 6 baje aur BP ki goli nashte ke baad 9 baje', '06:00', '09:00'], ['Recuérdame la pastilla de la tiroides a las 6 antes del desayuno y la pastilla para la tensión a las 9 después de la cena, por favor', '06:00', '21:00'],
    ['Me lembre o comprimido da tireoide às 6 antes do café da manhã e o comprimido da pressão às 9 depois do jantar', '06:00', '21:00'], ['Rappelle-moi le comprimé pour la thyroïde à 6 heures avant le petit-déjeuner et le comprimé pour la tension à 9 heures après le dîner', '06:00', '21:00'],
    ['Erinnere mich an die Schilddrüsentablette um 6 Uhr vor dem Frühstück und die Blutdrucktablette um 9 Uhr nach dem Abendessen, bitte', '06:00', '21:00'], ['Ricordami la compressa per la tiroide alle 6 prima di colazione e la compressa per la pressione alle 9 dopo cena', '06:00', '21:00'],
    ['Thyroid tablet at 6 before breakfast, BP tablet at 9 after dinner', '06:00', '21:00'], ['every day thyroid tablet at 6 am and sugar tablet at 1 after lunch', '06:00', '13:00']] as const) assert.deepEqual(dosesAlone(said)?.map((d) => d.hours), [[[a]], [[b]]], said);
  assert.deepEqual(each('thyroid tablet at 6 am and 8 pm and BP tablet at 9 am'), [['thyroid tablet', [['06:00'], ['20:00']]], ['BP tablet', [['09:00']]]]);
});
test('a meal chooses between the two hours that were said, and only where one of them fits it', () => {
  for (const [said, hours] of [['BP tablet at 11 before lunch', ['11:00']], ['BP tablet at 1 after lunch', ['13:00']], ['BP tablet at 8 after dinner', ['20:00']], ['BP tablet at 12 after dinner', ['00:00', '12:00']], ['BP tablet at 8 after food', ['08:00', '20:00']], ['BP tablet at 21:00 before breakfast', ['21:00']]] as const) assert.deepEqual(doseAlone(said)?.hours, [hours], said);
  assert.deepEqual(doseAlone('BP tablet after breakfast')?.hours, [], 'no hour is made of a meal');
});
test('with several medicines too, what is not wholly understood is not read', () => {
  for (const said of ['thyroid tablet at 6 and BP tablet', 'thyroid tablet at 6 and call Asha at 9', 'thyroid tablet at 6 and not the BP tablet at 9', 'thyroid tablet at 6 and BP tablet at 9 tomorrow', 'thyroid tablet at 6 and buy BP tablet at 9', 'thyroid tablet at 6 after the gym', 'thyroid tablet at 6 without breakfast', 'thyroid tablet at 6 am and dinner at 9 pm', 'breakfast at 8 and BP tablet at 9 am', 'Lunch at 1 and BP tablet at 2 pm']) assert.equal(dosesAlone(said), undefined, said);
});
test('a word before "tablet" that no list knows is no name by itself: at the start it is asked about, and elsewhere nothing is read', () => {
  for (const said of ['Avoid tablet at 6', 'pause tablet at 6', 'quit tablet at 6']) assert.equal(doseAlone(said)?.odd, true, said);
  for (const said of ['remind me to avoid the tablet at 6', 'hide BP tablet at 6']) assert.equal(doseAlone(said), undefined, said);
  for (const said of ['Losartan tablet at 6 am', 'white tablet at 6 am', 'remind me Shelcal tablet at 6 am', 'vitamin D tablet at 6 am', 'dil ki goli subah 6 baje']) assert.ok(doseAlone(said), said);
  assert.ok(doseAlone('my shelcal tablet at 6 am', [{ id: 'm', name: 'Shelcal' }]), 'on record');
});
test('"every night" says every day, in the languages we speak', () => {
  for (const said of ['take the tablet at 9 every night', 'BP tablet every morning at 8', 'har raat 9 baje BP ki goli', 'la pastilla para la tensión todas las noches a las 9', 'o remédio da pressão todas as noites às 9', 'le comprimé pour la tension tous les soirs à 9 heures', 'die Blutdrucktablette jeden Abend um 9 Uhr', 'la compressa per la pressione ogni sera alle 9']) assert.deepEqual([doseAlone(said)?.act.repeat, doseAlone(said)?.hours.length], ['daily', 1], said);
});
test('a sentence that breaks off, or is made of short pieces, is read or not read, and never brings the reading down', async () => {
  // The dice found it in digits.test.ts: "fire, nul, nul, et". "Buy milk, eggs, bread and" did the same.
  for (const s of ['Buy milk, eggs, bread and', 'milk, eggs, bread, and', 'fire, nul, nul, et', 'BP tablet, Metformin and']) assert.doesNotThrow(() => { dosesAlone(s, []); doseAlone(s, []); readsAlone(s); hoursSaid(s); }, s);
  const bit = fc.constantFrom('and', 'aur', 'et', 'und', 'at', 'um', 'by', 'to', 'or', '8', '08:30', '2', 'am', 'pm', 'baje', 'BP', 'tablet', 'Metformin', 'units', '10', 'every', 'day', 'morning', 'milk', 'half', 'one', 'not', 'till', 'the', ',', '.', '-');
  await fc.assert(fc.property(fc.array(bit, { minLength: 1, maxLength: 9 }), fc.constantFrom(' ', ', '), (x, gap) => { const s = x.join(gap); dosesAlone(s, []); doseAlone(s, []); readsAlone(s); hoursSaid(s); onlyWhen(s); }), { numRuns: 3000 });
});
