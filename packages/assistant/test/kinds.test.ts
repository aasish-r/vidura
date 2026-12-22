// What kind of question a choice is, and what is said when the answer is in another language than the question. From the answers that two readers turned down in round six, by cause and with other people.
import assert from 'node:assert/strict'; import { test } from 'node:test';
import type { Fact } from '@vidura/core';
import type { Weighed } from '../src/hands.ts';
import { LINES, onlyEnglish, voiceFor } from '../src/lines.ts';
import { Mask } from '../src/mask.ts';
import { askBack, empty } from '../src/nameless.ts';
import { atTheWheel, either, forGood, inPerson, noWayOut, plan, soldLater } from '../src/costs.ts';
import { daysNamed } from '../src/moments.ts';
import { recall, weigh } from '../src/speak.ts';
import { bareNames, codeOf, foreign, readable } from '../src/tongues.ts';
import { Engine } from './phone.ts';

const f = (id: string, side: 'yes' | 'no', kind: string, text: string, n?: number) => ({ id, side, kind, text, ...(n ? { value: { n, unit: kind === 'sleep' ? 'min' : 'INR' } } : {}) }) as unknown as Fact;
const ask = async (said: string, facts: Fact[] = [], out?: object, more: Partial<Weighed> = {}, people: { name: string; is: string }[] = []) => { const e = new Engine(out ? { weigh: { tongue: '', kind: 'cost', line: '', quote: '', ...out } } : {}), h = e.hands('turn-1'); h.me.people = [...h.me.people, ...people.map((p, i) => ({ id: `q${i}`, ...p }))] as typeof h.me.people; return { ...await weigh(said, { facts, ways: [], ...more }, h, new Mask(h.me), h.send, voiceFor('', said)), asked: e.sent.length, sent: JSON.stringify(e.sent) }; };

test('nothing was named: the phone asks which, and claims to have looked at nothing', async () => {
  for (const [s, k] of [['this one or that one', 'whichTwo'], ['first or second?', 'whichTwo'], ['idhu venuma adhu venuma', 'whichTwo'], ['haan bolun kya', 'yesToWhat'], ['shall i say yes', 'yesToWhat'], ['karun ya nahi', 'doWhat'], ['செய்யலாமா வேண்டாமா', 'doWhat'], ['ঐটা', '']] as const) { if (!k) continue; if (s.startsWith('idhu')) { assert.equal(askBack(s), k); continue; } assert.ok(empty(s), s); const a = await ask(s, [], { line: 'The day has room for it.' }); assert.equal(a.asked, 0, s); assert.ok(a.what && a.bare); assert.ok([LINES[k].en, LINES[k].hi].includes(a.line as never), `${s}: ${a.line}`); }
  const unknown = await ask('kini tabi eyi', [], { kind: 'which', tongue: 'Yoruba' }); assert.equal(unknown.asked, 1); assert.ok(unknown.what); assert.equal(unknown.line, LINES.doWhat.en);
});
test('with nothing on record there is no day and no room to speak of', async () => {
  const s = 'do i tell my sister what her husband said'; assert.equal(plan({ facts: [], ways: [] }, s).form, 'open'); assert.equal((await ask(s)).line, LINES.yours.en);
  for (const line of ['The day has room for it.', 'I did not find a place for it.', 'There is time for that talk.', 'It fits on Sunday.']) { const a = await ask(s, [], { kind: 'theirs', line }); assert.equal(a.line, LINES.yours.en, line); assert.ok(a.bare); }
  const good = 'That is between you and your sister, and yours to decide.', a = await ask(s, [], { kind: 'theirs', line: good }); assert.equal(a.line, good); assert.ok(a.bare); assert.doesNotMatch(a.sent, /<facts>/);
  assert.equal((await ask('tea at the corner this afternoon?', [], undefined, { ways: [{ id: 'W1', moves: [] }] })).line, LINES.fitsFree.en.replace('{, address}', ''));
});
test('beside grief stands no price', async () => {
  const facts = [f('F1', 'no', 'less', '{F1} less for Kitchen', 900000)], s = 'mums sewing machine. my cousin wants to buy it and i cant even take the cover off yet', a = await ask(s, facts, { kind: 'theirs', line: 'Keeping it leaves {F1} less for the kitchen.' });
  assert.doesNotMatch(a.sent, /Kitchen/); assert.equal(a.line, LINES.nothingNow.en); assert.ok(a.bare); assert.equal((await ask(s, facts)).line, LINES.nothingNow.en);
  assert.match((await ask('sell the old sewing machine, 9000?', facts, { line: 'Keeping it leaves {F1} less for the kitchen.' })).line, /9,000/);
});
test('what is sold later is not lost, what ends for good is not left out this once, and long awake at a wheel is a danger', async () => {
  const less = f('F1', 'no', 'less', '{F1} less for Tractor', 500000), skip = f('F1', 'yes', 'skipped', 'Football practice, this time');
  for (const s of ['sell the onions now or keep them in cold storage', 'pyaaz abhi bechun ya baad mein']) { assert.ok(soldLater(less, s), s); const a = await ask(s, [less], { line: 'X' }); assert.match(a.sent, /later and not now/); assert.doesNotMatch(a.sent, /less for/); assert.doesNotMatch((await ask(s, [less])).line, /less/); }
  for (const s of ['sell the bike?', 'keep the bike or not']) assert.ok(!soldLater(less, s), s);
  assert.ok(forGood(skip, 'my son wants to quit football')); assert.ok(!forGood(skip, 'can he quit early today')); assert.match((await ask('my son wants to quit football. let him?', [skip], { line: 'X' })).sent, /would end/); assert.doesNotMatch((await ask('my son wants to quit football. let him?', [skip])).line, /this time|once/);
  const sleep = f('F1', 'yes', 'sleep', '{F1} of sleep', 180), t = await ask('they want me to drive the late truck too, up since 4', [sleep], { line: 'X' }); assert.match(t.sent, /awake very long/); assert.match((await ask('they want me to drive the late truck too, up since 4', [sleep])).line, /^After so long awake/); assert.ok(!atTheWheel('drive to the fair on sunday?'));
});
test('"this or that" is heard in the languages that are only read', () => {
  for (const [s, c] of [['kávé vagy tea', 'hu'], ['ਚਾਹ ਜਾਂ ਕੌਫੀ', 'pa'], ['ಚಹಾ ಅಥವಾ ಕಾಫಿ', 'kn'], ['چائے یا کافی', 'ur'], ['चाय या कॉफी', 'en'], ['chaha gheu ka coffee gheu', 'mr'], ['coffee illa tea', 'ta'], ['tea leka coffee', 'te'], ['চা না কফি নেব', 'bn']] as const) assert.ok(either(s, c), s);
  assert.ok(!either('চা নেব না', 'bn')); assert.ok(!either('do i forgive him or not at all'));
});
test('a language is named when it is sure, and never wrongly', () => {
  for (const [s, c] of [['पाण्याची टाकी कधी भरली?', 'mr'], ['पानी की टंकी कब भरी?', undefined], ['चाचा को पैसे दूँ?', undefined], ['mennyi pénz kell holnap', 'hu'], ['ମୁଁ ଯିବି କି', 'or'], ['tusi kehnde ho ki main jawan', 'pa']] as const) assert.equal(foreign(s), c, s);
  for (const s of ['kal kitna kharch hua', 'should i go to the fair', 'paid the milkman 300', 'raat ko neend nahi aayi']) assert.equal(onlyEnglish(voiceFor('', s)), '', s);
  const v = voiceFor('', 'mirchi ippude ammala leka tarvata'); assert.match(onlyEnglish(v, 'Telugu'), /^I read Telugu,/); assert.match(onlyEnglish(v, 'Kannada'), /^I can read this, but/, 'two that do not agree name none');
  assert.match(onlyEnglish(voiceFor('', 'kini tabi eyi'), 'Yoruba'), /^I read Yoruba,/); assert.equal(onlyEnglish(voiceFor('', 'kini tabi eyi'), 'Martian'), ''); assert.equal(onlyEnglish(voiceFor('', 'tea or coffee'), 'English'), ''); assert.equal(onlyEnglish(voiceFor('', '¿té o café?'), 'Spanish'), '');
  assert.equal(codeOf('Bengali'), 'bn'); assert.equal(codeOf('kannada'), 'kn'); assert.equal(codeOf(''), undefined);
});
test('a name stands as it is on record, goes out hidden with any ending, and can be read', async () => {
  for (const [s, n, c, want] of [['odaadtam Zolinak', 'Zoli', 'hu', 'odaadtam Zoli'], ['edzés Áronnal', 'Áron', 'hu', 'edzés Áron'], ['Annával és Annamarival', 'Anna', 'hu', 'Annával és Annamarival'], ["Kerem'in okulu", 'Kerem', 'tr', 'Kerem okulu'], ['Leelage helali', 'Leela', 'kn', 'Leela helali'], ['Zolinak', 'Zoli', undefined, 'Zolinak']] as const) assert.equal(bareNames(s, [n], c), want, s);
  const a = await ask('hétfőn odaadjam Zolinak a kulcsot, vagy vigyem holnap?', [], { kind: 'theirs', line: 'P1 can have it either day.' }, {}, [{ name: 'Zoli', is: 'coach' }]); assert.doesNotMatch(a.sent, /Zoli/); assert.match(a.line, /^Zoli can have/);
  assert.equal(readable('The market with ମିନତି waits.'), 'The market with Minati waits.'); assert.equal(readable('You said "ಪವನ್".'), 'You said "ಪವನ್".');
});
test('a question is never pasted into an answer', async () => {
  const e = new Engine({}), h = e.hands(), s = 'what did grandma call the blue boat', r = await recall(s, { found: [], sums: [], missing: [] }, h, new Mask(h.me), h.send, voiceFor('', s)); assert.equal(r.line, LINES.notTold.en);
});
test('a house by its number may be called that, and no other figure comes in with it', async () => {
  const facts = [f('F1', 'no', 'less', '{F1} less for Boat', 9000)], s = 'no 40 wants her gutters done saturday';
  assert.equal((await ask(s, facts, { line: 'Without number 40 there is {F1} less for the boat.' })).why, undefined); assert.match((await ask(s, facts, { line: 'Without number 41 there is {F1} less for the boat.' })).why ?? '', /figure of its own/); assert.match((await ask(s, facts, { line: 'It takes 40 minutes, and {F1} less for the boat.' })).why ?? '', /figure of its own/);
});
test('two things at one hour, and they said so: the clash is not told back', () => {
  const x = { facts: [f('F1', 'yes', 'clash', 'Birthday is at the same hour'), f('F2', 'no', 'without', 'Camp')], ways: [] }; for (const [s, c] of [['camp or the birthday? both at the same time', 'en'], ['tábor vagy születésnap? ugyanakkor van', 'hu']] as const) assert.equal(plan(x, s, c).form, 'told', s); assert.equal(plan(x, 'camp or the birthday?').form, 'either');
});
test('flowers or a cake for a wedding are work that somebody else can see to; the wedding itself is not', () => {
  const at = (text: string) => [f('F1', 'yes', 'clash', text)];
  for (const s of ['Wedding flowers for Divya', 'Birthday cake order', 'Fotos']) { assert.ok(!inPerson('take the extra shift?', at(s)), s); assert.ok(!noWayOut('take the extra shift?', at(s)), s); }
  for (const s of ['Wedding of Divya', 'Court hearing', 'Cresima di Kiran', 'Taufe von Asha', 'First communion']) { assert.ok(inPerson('take the extra shift?', at(s)), s); assert.ok(noWayOut('take the extra shift?', at(s)), s); }
  assert.ok(noWayOut('the wedding flowers or not', at('Court hearing')));
});
test('a day they named in their own script or language may stand in the answer, and no other', async () => {
  for (const [s, c, want] of [['रविवार को चलूँ?', undefined, 'sunday'], ['ശനിയാഴ്ച പോകണോ', 'ml', 'saturday'], ['କାଲି ଯିବି କି', 'or', 'tomorrow'], ['কালকে যাব?', 'bn', 'tomorrow'], ['zaterdag naar zee?', 'nl', 'saturday']] as const) assert.equal(daysNamed(s, c), want, s);
  assert.equal(daysNamed('कलम खरीदूँ?'), '');
  const move = [f('F1', 'yes', 'skipped', 'Painting the fence, this time')], line = 'A Saturday at the sea leaves out painting the fence this once.';
  assert.equal((await ask('zaterdag een dagje naar zee?', move, { line, tongue: 'Dutch' })).line, line); assert.notEqual((await ask('zondag een dagje naar zee?', move, { line, tongue: 'Dutch' })).line, line);
});
test('a confirmation has no stand-in: a line that sends somebody else is thrown away, and the phone says what a no costs', async () => {
  const s = 'ciro mi chiede il turno domenica, ma ho la cresima di kiran', facts = [f('F1', 'yes', 'clash', 'Cresima di Kiran is at the same hour'), f('F2', 'no', 'less', '{F2} less for August', 11000)];
  const good = 'Coprire il turno vuol dire perdere la cresima. Senza, ci sono {F2} in meno per agosto.'; assert.match((await ask(s, facts, { line: good })).line, /^Coprire.*110/);
  for (const out of [undefined, { line: 'Qualcun altro potrebbe andare alla cresima?' }]) { const a = await ask(s, facts, out); assert.match(a.line, /110/); assert.doesNotMatch(a.line, /[Qq]ualcu/); }
  const b = await ask('they want me on sunday but i have my exam at the same time', [f('F1', 'yes', 'clash', 'Exam is at the same hour')]); assert.doesNotMatch(b.line, /[Ss]omeone/); assert.match(b.line, /exam/i);
});
