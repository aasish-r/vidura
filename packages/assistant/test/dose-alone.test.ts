// A medicine and an hour, read on the phone alone. What is not wholly understood is not read, because a dose at a guessed hour is worse than a question.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { doseAlone, onlyWhen } from '../src/dose-alone.ts';
import { readsAlone } from '../src/index.ts';
import { ABROAD, CLAIMED } from '../src/abroad.ts';
import { LINES } from '../src/lines.ts';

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
  assert.deepEqual(doseAlone('remédio no almoço às 13:00')?.hours ?? 'unread', 'unread', 'a meal is on no list yet, so it is left');
});
test('an hour that can be two is written down as none of them', () => { assert.equal(doseAlone('remind me about the tablet at 9')?.act.time, ''); assert.equal(doseAlone('thyroid tablet at 6 in the morning')?.act.time, '06:00'); });
test('how much is not an hour, and a day in front of the word is a day', () => {
  assert.deepEqual(doseAlone('insulin 10 at 8')?.hours ?? [['08:00', '20:00']], [['08:00', '20:00']]); assert.deepEqual(doseAlone('thyroid tablet 6')?.hours, [['06:00', '18:00']], 'the only figure');
  for (const said of ['insulin 10 8', 'insulin 10 at 8 and 12']) assert.ok(!(doseAlone(said)?.hours ?? []).flat().some((h) => h === '10:00' || h === '22:00'), said);
  for (const said of ['sunday tablet at 8', 'monday thyroid tablet at 6 am', 'itwaar ko goli 8 baje', 'lunes pastilla a las 8', 'dimanche comprimé à 8 heures', 'tablet today at 8']) assert.equal(doseAlone(said), undefined, said);
});
test('when, and not what', () => {
  for (const said of ['Every day at 6 in the morning, please.', 'roz subah 6 baje', 'cada día a las 8 de la mañana']) assert.ok(onlyWhen(said), said); for (const said of ['Lunch at 1', 'Every day', 'Move it to 6', 'Every day at 6?']) assert.ok(!onlyWhen(said), said);
  for (const said of ['Remind me to water the plants every day at 6 in the morning, please', 'Yoga every Monday at 7 in the evening']) assert.ok(readsAlone(said), said);
});
test('the sentence to try after a no is one that this device reads, in every language it is offered in', () => {
  const all = [LINES.worksHere.en, LINES.worksHere.hi, ...ABROAD.worksHere]; assert.equal(all.length, CLAIMED.length + 2); for (const said of all) assert.ok(readsAlone(said), said);
});
