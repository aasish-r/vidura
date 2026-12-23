// "Remind me an hour before": how long, and what is left of the sentence. In every language we answer in.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { aheadIn } from '../src/ahead.ts';

test('how long before is read from the words, and the rest is a sentence of its own', () => {
  for (const [said, minutes, rest] of [['Dentist on Friday at 5 pm, remind me an hour before', 60, 'Dentist on Friday at 5 pm'], ['Remind me an hour before the dentist on Friday at 5 pm', 60, 'dentist on Friday at 5 pm'], ['Dentist on Friday at 5 pm. Remind me two hours before.', 120, 'Dentist on Friday at 5 pm.'], ['Dentist on Friday at 5 pm and remind me half an hour before it please', 30, 'Dentist on Friday at 5 pm'],
    ['Meeting tomorrow at 3 pm, remind me 15 min before', 15, 'Meeting tomorrow at 3 pm'], ['Remind me to call the bank on Friday at 5 pm, 10 minutes before', 10, 'call the bank on Friday at 5 pm'], ['Flight on Sunday at 6 am, remind me the day before', 1440, 'Flight on Sunday at 6 am'], ['Remind me 1.5 hours before the train on Sunday at 6 am', 90, 'train on Sunday at 6 am'], ['remind me an hour before', 60, ''],
    ['Dentist kal 5 baje, ek ghanta pehle yaad dilana', 60, 'Dentist kal 5 baje'], ['दांत का डॉक्टर शुक्रवार 5 बजे, एक घंटा पहले याद दिलाना', 60, 'दांत का डॉक्टर शुक्रवार 5 बजे'], ['Dentista el viernes a las 17:00, recuérdamelo una hora antes', 60, 'Dentista el viernes a las 17:00'], ['Dentista na sexta às 17h, me lembre meia hora antes', 30, 'Dentista na sexta às 17h'],
    ['Dentiste vendredi à 17 h, rappelle-moi une demi-heure avant', 30, 'Dentiste vendredi à 17 h'], ['Erinnere mich eine halbe Stunde vor dem Zahnarzt am Freitag um 17 Uhr', 30, 'Zahnarzt am Freitag um 17 Uhr'], ["Dentista venerdì alle 17, avvisami mezz'ora prima", 30, 'Dentista venerdì alle 17']] as const) assert.deepEqual(aheadIn(said), { minutes, rest }, said);
});
test('it is left alone where it is something else: a thing to do by itself, a tablet, a story, or no length of time', () => {
  for (const said of ['Remind me to call Asha an hour before the dentist on Friday at 5 pm', 'Remind me to take my tablet half an hour before dinner', 'I got there an hour before', 'Remind me to push the code fix before standup tomorrow', 'Remind me to finish the Python assignment before the lab on Tuesday', 'Remind me at 8 to buy milk', 'Dentist on Friday at 5 pm']) assert.equal(aheadIn(said), undefined, said);
});
