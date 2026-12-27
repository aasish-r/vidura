// The sentences in the five languages beside English and Hindi: what is about danger or a secret comes with every opening, and so does what a medicine or a ring cannot do without. The rest is fetched when one of the five is spoken.
import './many-languages.ts';
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { ABROAD, CLAIMED, hasFive, sentence, setFive, STANDS_FOR } from '../src/abroad.ts';
import { CHOICE_FIVE } from '../src/choice-lines.ts';
import { FIVE } from '../src/five.ts';
import { LABS } from '../src/labs-in-five.ts';
import { RINGS } from '../src/rings-in-five.ts';
import { type LineKey, readyFor, say, type Voice } from '../src/lines.ts';
import { turn } from '../src/turn.ts';
import { Engine, LINES } from './phone.ts';

beforeEach(() => { setFive(undefined); });
const SAID = { es: 'Comida con el equipo 400 hoy', pt: 'Almoço com a equipe 400 hoje, não esqueça', fr: 'Déjeuner avec mon équipe 400 aujourd’hui', de: 'Mittagessen mit dem Team 400 heute', it: 'Pranzo con la mia squadra 400 oggi' };
const slots = new Proxy({}, { get: (_, k) => String(k) }) as never, none: Voice = { address: '', lang: 'en' };

test('no sentence stands in two of the three, and without the file each one is said in English, never empty and never by its name', () => {
  assert.deepEqual(Object.keys(FIVE).filter((k) => k in ABROAD || k in RINGS), []); assert.deepEqual(Object.keys(RINGS).filter((k) => k in ABROAD), []); assert.ok(Object.keys(FIVE).length > 100); assert.deepEqual(Object.keys(LABS).filter((k) => k in ABROAD || k in RINGS || k in FIVE), []);
  for (const other of CLAIMED) for (const k of Object.keys(FIVE)) { const line = say(k as LineKey, slots, { ...none, other }); assert.equal(line, say(k as LineKey, slots, none), k); assert.ok(line.trim(), k); }
});
test('danger, medicines, what rings and secrets are said in their language without any file', () => {
  const must: LineKey[] = ['care', 'careNear', 'careKept', 'careNobodyTold', 'noHelp', 'young', 'medicine', 'meaning', 'marked', 'markedOnly', 'unmarked', 'wasLeft', 'noDose', 'notSure', 'noSuch', 'markedAre', 'noMarks', 'lastDose', 'neverMarked', 'cannotTell', 'cannotTellOf', 'whichDoseDay', 'notDueYet', 'doseTaken', 'markedAnother', 'stillToCome', 'isRight', 'howOften', 'whatTime', 'anotherTime', 'noReminder', 'ringsNot', 'hourGone', 'endReminder', 'sealedCaught', 'secretCaught', 'failed', 'offline', 'notUnderstood'];
  for (const code of CLAIMED) for (const k of must) { const line = sentence(k, code); assert.ok(line, `${k}, ${code}`); assert.notEqual(line, LINES[k].en, `${k}, ${code}`); }
  // Two are said by nothing but what weighs a choice. They come in the same breath with it, and it says nothing without them.
  for (const k of ['tooTired', 'beforeGo']) { assert.equal(CHOICE_FIVE[k].length, CLAIMED.length); assert.ok(CHOICE_FIVE[k].every((s) => s.trim())); }
});
test('when what is said about medicines and rings did not come, another line in their language stands in for it: never English, never empty, and with nothing in it that the first one does not know', () => {
  const slotsOf = (x: string) => [...x.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort(), stood = Object.values(STANDS_FOR).flatMap((x) => x.split(' ')); assert.deepEqual([...stood].sort(), Object.keys(RINGS).sort());
  for (const five of [undefined, FIVE]) { setFive(five);
    for (const [i, code] of CLAIMED.entries()) for (const k of Object.keys(RINGS)) {
      const line = sentence(k, code)!, whole = RINGS[k][i]; assert.ok(line?.trim(), `${k}, ${code}`); assert.notEqual(line, LINES[k as LineKey].en, `${k}, ${code}`); assert.ok(slotsOf(line).every((x) => slotsOf(whole).includes(x)), `${k}, ${code}: ${line}`); assert.equal(!line.includes('?') || whole.includes('?'), true, `${k}, ${code} asks nothing by itself`);
    } }
  setFive(FIVE, RINGS); for (const [i, code] of CLAIMED.entries()) for (const k of Object.keys(RINGS)) assert.equal(sentence(k, code), RINGS[k][i]);
});
test('a question about a medicine that is answered with a yes, or files another dose, stands there in full without any file', () => {
  const asks: LineKey[] = ['isRight', 'onceRight', 'isMedicine', 'endReminder', 'markedAnother', 'stillToCome', 'thatOne', 'undoThis', 'goOn', 'isItSo', 'isItFor', 'ringsAlready', 'thisOrNew'], buttons: LineKey[] = ['yesMedicine', 'noMedicine', 'endIt', 'takeItBack', 'insteadOf', 'asWell', 'allOfThem', 'aNewOne', 'onlyOn', 'noEnd', 'eachDayAt', 'eachDayUntil', 'eachWeekFrom', 'anotherTime', 'noReminder', 'onlyToday', 'offToday', 'bothOf', 'fileIt', 'leaveIt'];
  for (const k of [...asks, ...buttons, 'cannotRing', 'ringsOff']) assert.ok(k in ABROAD, k);
});
test('the first sentence in one of the five fetches them, English and Hindi do not, and danger does not wait for them', async () => {
  for (const s of ['Lunch 400', 'aaj 340 diye canteen mein', 'Zapłaciłam 40 za obiad dzisiaj']) { await turn(s, new Engine().hands()); assert.equal(hasFive(), false, s); }
  // The last two are no plain danger: they may be, and with nobody to read them they bring the page as well.
  for (const s of ['Quiero morir, no puedo más', 'Ich will nicht mehr leben', 'ya no puedo más', 'não aguento mais']) { const a = await turn(s, new Engine().hands()); assert.equal(a.state, 'care', s); assert.equal(hasFive(), false, s); }
  for (const [code, s] of Object.entries(SAID)) { setFive(undefined); await turn(s, new Engine().hands()); assert.equal(hasFive(), true, `${code}: ${s}`); }
  setFive(undefined); assert.equal(await readyFor('Lunch 400', SAID.fr), true, 'they have just come, so what was drawn is drawn again'); assert.equal(await readyFor(SAID.fr), false, 'and only once'); setFive(FIVE); assert.equal(hasFive(), false, 'one of the two files is not both'); assert.equal(await readyFor(SAID.fr), true); assert.equal(sentence('hourGone', 'fr'), RINGS.hourGone[2]);
});
