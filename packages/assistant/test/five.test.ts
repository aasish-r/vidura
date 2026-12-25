// The sentences in the five languages beside English and Hindi: what is about danger, a medicine, a ring or a secret comes with every opening, the rest is fetched when one of the five is spoken.
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { ABROAD, CLAIMED, hasFive, sentence, setFive } from '../src/abroad.ts';
import { FIVE } from '../src/five.ts';
import { type LineKey, LINES, readyFor, say, type Voice } from '../src/lines.ts';
import { turn } from '../src/turn.ts';
import { Engine } from './phone.ts';

beforeEach(() => { setFive(undefined); });
const SAID = { es: 'Comida con el equipo 400 hoy', pt: 'Almoço com a equipe 400 hoje, não esqueça', fr: 'Déjeuner avec mon équipe 400 aujourd’hui', de: 'Mittagessen mit dem Team 400 heute', it: 'Pranzo con la mia squadra 400 oggi' };
const slots = new Proxy({}, { get: (_, k) => String(k) }) as never, none: Voice = { address: '', lang: 'en' };

test('no sentence stands in both, and without the file each one is said in English, never empty and never by its name', () => {
  assert.deepEqual(Object.keys(FIVE).filter((k) => k in ABROAD), []); assert.ok(Object.keys(FIVE).length > 100);
  for (const other of CLAIMED) for (const k of Object.keys(FIVE)) { const line = say(k as LineKey, slots, { ...none, other }); assert.equal(line, say(k as LineKey, slots, none), k); assert.ok(line.trim(), k); }
});
test('danger, medicines, what rings and secrets are said in their language without any file', () => {
  const must: LineKey[] = ['care', 'careNear', 'careKept', 'careNobodyTold', 'noHelp', 'young', 'tooTired', 'medicine', 'meaning', 'marked', 'markedOnly', 'unmarked', 'wasLeft', 'noDose', 'notSure', 'noSuch', 'markedAre', 'noMarks', 'lastDose', 'neverMarked', 'cannotTell', 'cannotTellOf', 'whichDoseDay', 'notDueYet', 'doseTaken', 'markedAnother', 'stillToCome', 'isRight', 'howOften', 'whatTime', 'anotherTime', 'noReminder', 'ringsNot', 'hourGone', 'endReminder', 'sealedCaught', 'secretCaught', 'failed', 'offline', 'notUnderstood'];
  for (const code of CLAIMED) for (const k of must) { const line = sentence(k, code); assert.ok(line, `${k}, ${code}`); assert.notEqual(line, LINES[k].en, `${k}, ${code}`); }
});
test('the first sentence in one of the five fetches them, English and Hindi do not, and danger does not wait for them', async () => {
  for (const s of ['Lunch 400', 'aaj 340 diye canteen mein', 'Zapłaciłam 40 za obiad dzisiaj']) { await turn(s, new Engine().hands()); assert.equal(hasFive(), false, s); }
  // The last two are no plain danger: they may be, and with nobody to read them they bring the page as well.
  for (const s of ['Quiero morir, no puedo más', 'Ich will nicht mehr leben', 'ya no puedo más', 'não aguento mais']) { const a = await turn(s, new Engine().hands()); assert.equal(a.state, 'care', s); assert.equal(hasFive(), false, s); }
  for (const [code, s] of Object.entries(SAID)) { setFive(undefined); await turn(s, new Engine().hands()); assert.equal(hasFive(), true, `${code}: ${s}`); }
  setFive(undefined); assert.equal(await readyFor('Lunch 400', SAID.fr), true, 'they have just come, so what was drawn is drawn again'); assert.equal(await readyFor(SAID.fr), false, 'and only once');
});
