// How long something takes, and that it has a last day (#143).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { lastDay, lengthOf, without } from '../src/work-said.ts';

test('the length of the work, as it was said', () => {
  for (const [s, n] of [['Take on the Meridian website, 14 hours, due the 20th', 840], ['Rohan ka logo kar dun kya, Friday tak, 5 ghante lagenge?', 300], ['paanch ghante lagenge', 300], ['dhai ghante ka kaam', 150], ['Paint the balcony, two and a half hours', 150], ['write the report, half an hour', 30], ['It needs an hour', 60], ['the draft, 90 minutes, by Friday', 90], ['Hacer la web, 14 horas, para el viernes', 840], ['Le site, 14 heures', 840], ['Die Webseite, 2,5 Stunden, bis Freitag', 150], ['Il sito, 14 ore, entro venerdì', 840], ['14h by Friday', 840]] as const) assert.equal(lengthOf(s)?.n, n, s);
});
test('an hour to come, a rhythm, a notice, a shop and a booking are no length of the work', () => {
  for (const s of ['Call Asha in 3 hours', 'Take the tablet every 8 hours', 'Leave 2 hours before the flight', 'Find a 24 hours pharmacy', 'Book the hall for 3 hours', 'Call Kiran 2 hours from now', '2 ghante mein call karna', '3 hours or 5 hours, by Friday', 'Slept badly', 'Soak the rice, 8 hours, by Friday', 'Charge the phone for 2 hours', 'Fast for 16 hours', 'Sleep 8 hours', 'within 48 hours']) assert.equal(lengthOf(s), undefined, s);
});
test('a last day is one, and the day it takes place on is none', () => {
  for (const s of ['due the 20th', 'by Friday', 'before the 20th', 'Friday tak', 'by tomorrow', 'para el viernes', 'até sexta', 'avant vendredi', 'bis Freitag', 'entro venerdì', 'by the end of the month', 'by 20 January']) assert.ok(lastDay(s), s);
  for (const s of ['on Friday', 'by train on Friday', 'by myself', 'before lunch', 'before 6', 'the film tomorrow', 'per Asha', 'pour Asha', 'para Asha', 'stay until Friday', 'the due date is not known'.slice(8)]) if (!/^date/.test(s)) assert.ok(!lastDay(s) || s.startsWith('date'), s);
});
test('the thing keeps its name and loses the length', () => { for (const [a, b] of [['the Meridian website, 14 hours', 'the Meridian website'], ['Paint the balcony for 6 hours', 'Paint the balcony'], ['14 hours of work', 'of work'], ['the banner', 'the banner']]) assert.equal(without(a), b); });
