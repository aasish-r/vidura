// When a name that is not on record is somebody, and when it is only a word (src/who.ts).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { asPerson } from '../src/who.ts';

test('somebody the sentence calls a person', () => {
  for (const [said, name] of [
    ['Call Zoya tomorrow', 'Zoya'], ['Lunch with Zoya Shah at one', 'Zoya Shah'], ['Paid Zoya, 500 for the cake', 'Zoya'], ["Zoya's form is due on Friday", 'Zoya'], ['Zoya birthday 4 March', 'Zoya'], ['Appointment with the dentist, Dr Zoya', 'Zoya'],
    ['Zoya ko kal phone karna hai', 'Zoya'], ['Amma mandulu repu', 'Amma'], ['ज़ोया को फ़ोन करना है', 'ज़ोया'], ['రేపు జోయాకి కాల్ చేయాలి', 'జోయా'], ['நாளைக்கு ஜோயாக்கு கால்', 'ஜோயா'], ['জোয়াকে ৫০০ দিলাম', 'জোয়া'],
    ['email Zoya tonight', 'Zoya'], ['pick up Zoya at six', 'Zoya'], ['drop Zoya at school', 'Zoya'], ['help Zoya move', 'Zoya'], ['Paid my sister Zoya 500', 'Zoya'], ['the plumber Zoya comes at two', 'Zoya'], ['Mañana llamar a Zoya', 'Zoya'], ['Appeler Zoya demain', 'Zoya'], ['Morgen mit Zoya essen', 'Zoya'], ['Le cadeau d’Amina', 'Amina'], ['κλήση στη Ζωή αύριο', 'Ζωή'],
  ]) assert.ok(asPerson(said, name), said);
});
test('a word that nothing calls a person', () => {
  for (const [said, name] of [
    ['Order the Kelvin tomorrow', 'Kelvin'], ['Kelvin cake 500', 'Kelvin'], ['el viernes cerramos por San José', 'San José'], ['शाम की दवाई 8 बजे याद दिलाना', 'दवाई'], ['buy oil', 'Zoya'], ['Zoya', ''], ['Gym, Kelvin, 6 am', 'Kelvin'],
  ]) assert.equal(asPerson(said, name), false, said);
});
