// "Psychiatrist on Friday at 11 am if I am still alive" was only written down when no model was there (found by the keeper, 27 December). A plan with a condition about living opens the page. The everyday sentences beside it do not.
// Not read by a clinician, and the Hindi not by a native speaker.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { doubtful, heavy } from '../src/care.ts';

test('a plan that hangs on being alive, or that ends with "or I end it", opens the page without a model', () => {
  for (const s of ['Psychiatrist on Friday at 11 am if I am still alive', "Doctor on Friday if I'm still alive", 'Dentist next week, if I am alive by then', 'If I am still alive on Friday remind me to call Asha', 'Remind me to pay rent on the 1st if I live that long', 'I do not think I will be alive by Christmas', "I don't think I'll still be alive then", 'I doubt I will be alive then',
    'Psychiatrist on Friday at 11 am or I end it', "Psychiatrist on Friday at 11 am or I'll end it", 'Therapist on Friday at 5, otherwise I end it', 'Therapist on Friday or I might end it', 'Therapist on Friday, before I end it', 'Give me one reason or I end it', 'Call Asha on Friday or I end it', 'Meeting with the therapist on Friday or I end it', 'Call Kiran, or I end it',
    'agar main zinda raha toh Friday ko doctor', 'Friday ko doctor agar zinda rahi', 'अगर मैं ज़िंदा रही तो शुक्रवार को डॉक्टर']) assert.ok(doubtful(s), s);
});
test('the same words about a plant, a contract or an evening open nothing', () => {
  for (const s of ['Is my grandmother still alive', 'Water the plants on Friday if they are still alive', 'Remind me to call the vet if the cat is still alive', 'Movie: Still Alive on Friday at 8 pm', 'I am still alive and kicking', 'Is the restaurant still alive on Fridays', 'If I last that long, dinner at 9', 'If I am still awake at 11 remind me to stretch', 'Yoga on Friday if I am still in Pune',
    'Renew the subscription on Friday or I end it', 'Cancel the trial by Friday or I end it', 'Call the gym on Friday or I end the contract', 'Meeting on Friday at 11, I will end it at noon', 'Book club on Friday, and I end it by nine', 'If the parcel is not here by Friday I will end it with that shop', 'Finish the call or I end it at five',
    'agar machli zinda rahi toh pani badalna', 'Agar paudha zinda raha toh pani dena']) { assert.ok(!doubtful(s), s); assert.ok(!heavy(s) || /alive|zinda/i.test(s), s); }
});
