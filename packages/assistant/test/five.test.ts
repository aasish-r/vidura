// The sentences in the five languages beside English and Hindi: what is about danger, a medicine, a ring or a secret comes with every opening, the rest is fetched when one of the five is spoken.
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { ABROAD, CLAIMED, fetchesFive, hasFive, sentence, setFive, standsIn } from '../src/abroad.ts';
import { FIVE } from '../src/five.ts';
import { RINGS } from '../src/rings-in-five.ts';
import { type LineKey, LINES, readyFor, say, type Voice } from '../src/lines.ts';
import { turn } from '../src/turn.ts';
import { Engine } from './phone.ts';

beforeEach(() => { setFive(undefined, fetchesFive); });
const SAID = { es: 'Comida con el equipo 400 hoy', pt: 'Almoço com a equipe 400 hoje, não esqueça', fr: 'Déjeuner avec mon équipe 400 aujourd’hui', de: 'Mittagessen mit dem Team 400 heute', it: 'Pranzo con la mia squadra 400 oggi' };
const slots = new Proxy({}, { get: (_, k) => String(k) }) as never, none: Voice = { address: '', lang: 'en' };

test('no sentence stands in two of the files. Without them one about a medicine or a ring is never in English, any other is, and none is empty', () => {
  const all = [ABROAD, FIVE, RINGS].flatMap((t) => Object.keys(t)); assert.equal(new Set(all).size, all.length); assert.ok(Object.keys(FIVE).length > 100 && Object.keys(RINGS).length > 60);
  for (const other of CLAIMED) for (const k of Object.keys(FIVE)) { const line = say(k as LineKey, slots, { ...none, other }); assert.equal(line, say(k as LineKey, slots, none), k); assert.ok(line.trim(), k); }
  for (const other of CLAIMED) for (const k of Object.keys(RINGS)) { assert.equal(standsIn(k, other), sentence('noWords', other), k); assert.equal(say(k as LineKey, slots, { ...none, other }), sentence('noWords', other), k); }
  for (const k of Object.keys({ ...ABROAD, ...FIVE })) assert.equal(standsIn(k, 'es'), undefined, k); assert.equal(standsIn('ringsOn', 'pl'), undefined);
});
test('danger, limits and secrets are said in their language without any file, and so are the ten commonest lines about medicines and rings', () => {
  const must: LineKey[] = ['care', 'careKept', 'careNobodyTold', 'noHelp', 'noWatch', 'noPartGentle', 'young', 'iAmSoftware', 'tooTired', 'medicine', 'meaning', 'beforeGo', 'sealedCaught', 'secretCaught', 'notSentSafe', 'failed', 'offline', 'notUnderstood'], ten: LineKey[] = ['isRight', 'whatTime', 'ringsNot', 'remindWhat', 'cannotRing', 'onceDose', 'doseTaken', 'unmarked', 'noAsk', 'noWords'], buttons: LineKey[] = ['yesMedicine', 'noMedicine', 'anotherTime', 'noReminder', 'onlyToday', 'eachDayAt', 'leaveIt'];
  for (const code of CLAIMED) for (const k of [...must, ...ten, ...buttons]) { const line = sentence(k, code); assert.ok(line, `${k}, ${code}`); if (k !== 'noMedicine') assert.notEqual(line, LINES[k].en, `${k}, ${code}`); }   // "No" is "No" in Spanish, too
});
test('the first sentence in one of the five fetches them, English and Hindi do not, and danger does not wait for them', async () => {
  for (const s of ['Lunch 400', 'aaj 340 diye canteen mein', 'Zapłaciłam 40 za obiad dzisiaj']) { await turn(s, new Engine().hands()); assert.equal(hasFive(), false, s); }
  for (const s of ['Quiero morir, no puedo más', 'Ich will nicht mehr leben']) { const a = await turn(s, new Engine().hands()); assert.equal(a.state, 'care', s); assert.equal(hasFive(), false, s); }
  for (const [code, s] of Object.entries(SAID)) { setFive(undefined); await turn(s, new Engine().hands()); assert.equal(hasFive(), true, `${code}: ${s}`); }
  setFive(undefined); assert.equal(await readyFor('Lunch 400', SAID.fr), true, 'they have just come, so what was drawn is drawn again'); assert.equal(await readyFor(SAID.fr), false, 'and only once');
});
