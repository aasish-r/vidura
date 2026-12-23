// The days that a sentence names, in the languages whose days are read. Monday 28 December 2026.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { daysNamed } from '../src/days-said.ts';
import { movedFrom, someoneElse } from '../src/right-one.ts';

const T = '2026-12-28';
test('every day that a sentence names, and a weekday beside its date is one with it', () => {
  for (const [said, days] of [
    ['Move yoga on 6 January to Thursday 7 January', ['2027-01-06', '2027-01-07']], ['Move yoga from Wednesday to Thursday', ['2026-12-30', '2026-12-31']], ['Move yoga from January 6 to the 7th of January', ['2027-01-06', '2027-01-07']], ['Move yoga next Wednesday to Friday', ['2027-01-06', '2027-01-01']], ['Move tomorrow\'s yoga to Saturday', ['2026-12-29', '2027-01-02']],
    ['Mueve el yoga del 6 de enero al 7 de enero', ['2027-01-06', '2027-01-07']], ['Pasa el yoga del miércoles al jueves', ['2026-12-30', '2026-12-31']], ['Déplace le yoga du 6 janvier au jeudi 7 janvier', ['2027-01-06', '2027-01-07']], ['Verschiebe Yoga vom 6. Januar auf Donnerstag, den 7. Januar', ['2027-01-06', '2027-01-07']], ['Sposta lo yoga dal 6 gennaio al 7 gennaio', ['2027-01-06', '2027-01-07']],
    ['योग 6 जनवरी से 7 जनवरी को करो', ['2027-01-06', '2027-01-07']], ['Budhvar ka yoga guruvar ko karo', ['2026-12-30', '2026-12-31']], ['Move yoga to eight', []], ['Mueve el yoga del próximo miércoles al viernes', ['2027-01-01']],
  ] as const) assert.deepEqual(daysNamed(said, T), days, said);
});
const weekly = { names: [], repeats: true, turns: ['2026-12-30', '2027-01-06', '2027-01-13'].map((day) => ({ id: `y@${day}`, day, at: `${day}T19:00` as const })) };
test('in another language too the class that was named is moved', () => {
  assert.equal(movedFrom({ day: '2027-01-07' }, weekly, daysNamed('Déplace le yoga du 6 janvier au jeudi 7 janvier', T)).turn?.day, '2027-01-06'); assert.equal(movedFrom({ day: '2027-01-08' }, weekly, daysNamed('Mueve el yoga del 6 de enero al 8 de enero', T)).turn?.day, '2027-01-06');
  assert.equal(movedFrom({ day: '2027-01-07' }, weekly, daysNamed('Déplace le yoga du 5 janvier au 7 janvier', T)).none, '2027-01-05'); assert.equal(movedFrom({ day: '2027-01-07' }, weekly, daysNamed('Mueve el yoga al 7 de enero', T)).ask?.length, 2);
});
test('a German noun is nobody, and a person beside "mit" is somebody', () => {
  assert.equal(someoneElse({ what: 'Mittagessen' }, 'Sag das Mittagessen am Freitag ab', 'Mittagessen mit Asha', []), false); assert.equal(someoneElse({ what: 'Mittagessen mit Divya' }, 'Sag das Mittagessen mit Divya ab', 'Mittagessen mit Asha', []), true);
});
