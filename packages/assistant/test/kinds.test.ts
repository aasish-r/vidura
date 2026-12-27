// What kind of question a choice is, and what is said when the answer is in another language than the question. From the answers that two readers turned down in round six, by cause and with other people.
import './many-languages.ts';
import assert from 'node:assert/strict'; import { test } from 'node:test';
import type { Fact } from '@vidura/core';
import type { Weighed } from '../src/hands.ts';
import { abroad } from '../src/abroad.ts';
import { onlyEnglish, voiceFor } from '../src/lines.ts';
import { Mask, unended } from '../src/mask.ts';
import { askBack } from '../src/ask-back.ts';
import { empty } from '../src/nameless.ts';
import { COMES_BACK, atTheWheel, either, forGood, weighty, withoutChores, inPerson, plan, soldLater } from '../src/costs.ts';
import { daysNamed, filled, moment } from '../src/moments.ts';
import { asks, recall, weigh } from '../src/speak.ts';
import { bareNames, codeOf, foreign, readable } from '../src/tongues.ts';
import { Engine, LINES } from './phone.ts';
import { setFive } from '../src/abroad.ts';
import { CHOICE_FIVE } from '../src/choice-lines.ts';
import { FIVE } from '../src/five.ts';
import { RINGS } from '../src/rings-in-five.ts';

setFive(FIVE, RINGS);   // these tests weigh without a turn, and a turn is what fetches them

const f = (id: string, side: 'yes' | 'no', kind: string, text: string, n?: number) => ({ id, side, kind, text, ...(n ? { value: { n, unit: kind === 'sleep' ? 'min' : 'INR' } } : {}) }) as unknown as Fact;
const ask = async (said: string, facts: Fact[] = [], out?: object, more: Partial<Weighed> = {}, people: { name: string; is: string }[] = []) => { const e = new Engine(out ? { weigh: { tongue: '', kind: 'cost', line: '', quote: '', ...out } } : {}), h = e.hands('turn-1'); h.me.people = [...h.me.people, ...people.map((p, i) => ({ id: `q${i}`, ...p }))] as typeof h.me.people; return { ...await weigh(said, { facts, ways: [], ...more }, h, new Mask(h.me), h.send, voiceFor('', said)), asked: e.sent.length, sent: JSON.stringify(e.sent) }; };

test('nothing was named: the phone asks which, and claims to have looked at nothing', async () => {
  for (const [s, k] of [['this one or that one', 'whichTwo'], ['first or second?', 'whichTwo'], ['idhu venuma adhu venuma', 'whichTwo'], ['haan bolun kya', 'yesToWhat'], ['shall i say yes', 'yesToWhat'], ['karun ya nahi', 'doWhat'], ['செய்யலாமா வேண்டாமா', 'doWhat'], ['ঐটা', '']] as const) { if (!k) continue; if (s.startsWith('idhu')) { assert.equal(askBack(s), k); continue; } assert.ok(empty(s), s); const a = await ask(s, [], { line: 'The day has room for it.' }); assert.equal(a.asked, 0, s); assert.ok(a.what && a.bare); assert.ok([LINES[k].en, LINES[k].hi].includes(a.line as never), `${s}: ${a.line}`); }
  const unknown = await ask('kini tabi eyi', [], { kind: 'which', tongue: 'Yoruba' }); assert.equal(unknown.asked, 1); assert.ok(unknown.what); assert.equal(unknown.line, LINES.whatAbout.en); assert.equal(askBack('do i bring it up or keep quiet'), 'whatAbout'); assert.equal(askBack('要還是不要？'), 'whatAbout');
});
/** Nothing on record: theirs to decide, and one thing that keeps both ways open. */
const YOURS = `${LINES.yours.en} ${LINES.noteBoth.en}`;
test('with nothing on record there is no day and no room to speak of', async () => {
  const s = 'do i tell my sister what her husband said'; assert.equal(plan({ facts: [], ways: [] }, s).form, 'open'); assert.equal((await ask(s)).line, YOURS);
  for (const line of ['The day has room for it.', 'I did not find a place for it.', 'There is time for that talk.', 'It fits on Sunday.']) { const a = await ask(s, [], { kind: 'theirs', line }); assert.equal(a.line, YOURS, line); assert.ok(a.bare); }
  const good = 'That is between you and your sister, and yours to decide.', a = await ask(s, [], { kind: 'theirs', line: good }); assert.equal(a.line, `${good} ${LINES.noteBoth.en}`); assert.ok(a.bare); assert.doesNotMatch(a.sent, /<facts>/);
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
  assert.ok(forGood(skip, 'my son wants to quit football')); assert.ok(!forGood(skip, 'can he quit early today')); assert.match((await ask('my son wants to quit football. let him?', [skip], { line: 'X' })).sent, /F1 if they do: [^"]*left out\\n|left out\\nF|: Football practice, left out\b(?! this)|, left out(?! this once)/); assert.doesNotMatch((await ask('my son wants to quit football. let him?', [skip])).line, /this time|once/);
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
  for (const s of ['Wedding flowers for Divya', 'Birthday cake order', 'Fotos']) { assert.ok(!inPerson('take the extra shift?', at(s)), s); }
  for (const s of ['Wedding of Divya', 'Court hearing', 'Cresima di Kiran', 'Taufe von Asha', 'First communion']) { assert.ok(inPerson('take the extra shift?', at(s)), s); }
 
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

// ---- Round seven, by cause, with other people
const unread = (name: string) => [{ name, is: 'friend' }];
test('in papers, law and money what nobody has on record is not said as a fact', async () => {
  const blue = [f('F1', 'no', 'without', 'Red folder')], s = 'red folder or the green one for the visa papers'; const none = await ask(s, blue, { kind: 'light', line: 'Red or green, either will do.' }); assert.match(none.line, /^Nothing you have told me.*office/); assert.match(none.sent, /not known/);
  const ok = 'Which one they want is not known here. The office that takes the papers can tell.'; assert.equal((await ask(s, blue, { kind: 'light', line: ok })).line, ok);
  assert.equal((await ask('red cup or the green one', [f('F1', 'no', 'without', 'Red cup')], { kind: 'light', line: 'Red or green, either will do.' })).line, 'Red or green, either will do.');
  const buy = 'buy kiran out for 9000 or close the shop', facts = [f('F1', 'yes', 'below', 'the account would be short by {F1}', 210000), f('F2', 'no', 'without', "Kiran's half")], known = [{ name: 'Kiran', is: 'partner' }];
  const bad = await ask(buy, facts, { line: 'Buying leaves the account {F1} short. Closing the shop gives up your own half too.' }, {}, known); assert.match(bad.why ?? '', /not on record/); assert.match(bad.line, /not known here.*accountant/); assert.match(bad.sent, /What the other would mean is not known/);
  const good = 'Buying leaves the account {F1} short. What closing would mean is not known, and an accountant can tell.'; assert.match((await ask(buy, facts, { line: good }, {}, known)).line, /accountant can tell/);
});
test('what is only left out this time does not end', async () => {
  const facts = [f('F1', 'yes', 'skipped', 'Choir practice with Asha, this time'), f('F2', 'no', 'without', 'Free Fridays for Asha')], known = [{ name: 'Asha', is: 'daughter' }], s = 'asha wants to quit the choir. let her?';
  const a = await ask(s, facts, { line: 'If she stops, your choir practice together ends too.' }, {}, known); assert.match(a.why ?? '', /only left out/); assert.match(a.line, /left out/); assert.match(a.line, /free Fridays|Free Fridays/); assert.match(a.sent, /F2 if they do not/);
});
test('an illness is given to nobody who was not said to have it', async () => {
  const facts = [f('F1', 'yes', 'skipped', 'Sunday walk, this time')], known = unread('Kiran'), line = (l: string) => ({ line: l });
  const mine = await ask('kiran wants me to keep his cat. i am allergic', facts, line("The cat runs into P1's allergy, and the Sunday walk is left out this once."), {}, known); assert.match(mine.line, /you said: "i am allergic"/); assert.doesNotMatch(mine.line, /Kiran's allergy/);
  const nobody = await ask('the cat for a week? allergic', facts, line("That runs into N1's allergy."), {}, known); assert.doesNotMatch(nobody.line, /'s allergy/);
  const his = "Kiran's allergy is the first cost, and the Sunday walk is left out this once."; assert.equal((await ask("take the cat? kiran's allergy is bad", facts, line(his.replace('Kiran', 'P1')), {}, known)).line, his);
  assert.match((await ask('Kiran vraagt of ik zijn kat neem. ik ben allergisch', facts, line('X'), {}, known)).sent, /ik ben allergisch/);
});
test('the note about the language never speaks against the answer above it', () => {
  for (const said of ['ravivari lagnala jau ka', 'kal jaun kya', 'was ist das', 'ik kom morgen niet', 'hor ki karan']) for (const heard of ['', 'Marathi', 'Punjabi', 'Hindi', 'English', 'Dutch']) { const v = voiceFor('', said), note = onlyEnglish(v, heard); assert.ok(!(v.lang === 'hi' && /only answer in English/.test(note)), `${said} ${heard}: ${note}`); if (v.other) assert.equal(note, ''); }
  assert.match(onlyEnglish({ address: '', lang: 'hi' }, 'Marathi'), /^Marathi.*Hindi ya English/); assert.equal(onlyEnglish({ address: '', lang: 'hi' }, 'Hindi'), '');
});
test('who waits for them at that hour comes before the money', async () => {
  const facts = [f('F1', 'yes', 'clash', "Asha's birthday is at the same hour"), f('F2', 'no', 'less', '{F2} less for Taxi', 1300000)], known = [{ name: 'Asha', is: 'daughter' }], a = await ask('nine day trip for work, 13000. ashas birthday falls inside it', facts, undefined, {}, known);
  assert.match(a.sent, /first who or what they would miss, F1/); assert.match(a.line, /^If you do, you miss Asha's birthday\. If not/); assert.match(a.sent, /in the money for/); assert.doesNotMatch(a.sent, /Taxi/);
});
test('what they told themselves is no reason to leave out what a no costs', async () => {
  const a = await ask('they want me this weekend too, 380. not had a saturday since march', [f('F1', 'yes', 'skipped', 'Saturday, this time'), f('F2', 'no', 'less', '{F2} less for Kiln', 38000)]); assert.match(a.sent, /what is lost otherwise, F2/);
});
test('"yours to decide" never stands alone', async () => {
  const s = 'take the phone away for a week or sit down with him first', short = await ask(s, [], { kind: 'theirs', line: 'That is yours to decide.' }, { tender: true }); assert.match(short.line, /yours to decide\. ./);
  const full = 'It is yours to decide, and a talk first still leaves the phone for later.'; assert.ok((await ask(s, [], { kind: 'theirs', line: `${full} He may tell you why.` }, { tender: true })).line.startsWith(full));
});
test('a payment over months says how many and what they come to, and whoever mourns gets one sentence', async () => {
  const a = await ask('a drone together, 4,100 a month for 18 months', [f('F1', 'yes', 'fund', '{F1} from School', 410000)], { line: 'The drone takes {F1} from the school money.' }); assert.match(a.line, /4,100 a month for 18 months \(₹73,800 in all\)/);
  const facts = [f('F1', 'yes', 'skipped', 'Varnish, this time')], g = await ask('my dad would have been seventy tomorrow. go to the river or open the shop', facts, { line: 'The varnish can wait. In the shop you would be far from where he fished.' }); assert.equal(g.line, 'The varnish can wait.'); assert.match(g.sent, /one sentence, softly/);
});
test('asked when, a day of last year has its year', () => {
  const o = { exact: true, when: true }; assert.equal(moment('2028-06-19', '2029-04-11', o).text, '19 June 2028'); assert.equal(moment('2028-12-19', '2029-01-11', o).text, '19 December'); assert.match(moment('2028-06-19', '2029-04-11', { ...o, lang: 'de' }).text, /2028/);
  assert.equal(filled('Wed 27 Sep', '2029-05-03', { ...o, past: true }).text, '27 September 2028');
});
test('a name in its own letters is the one on record, and small words are no names', () => {
  for (const [s, n] of [['வள்ளியோட வீடு', 'Valli'], ['বাবাইয়ের ছবি', 'Babai'], ['किरणला सांग', 'Kiran'], ['ಕಿರಣ್‌ಗೆ ಹೇಳು', 'Kiran']] as const) { const m = new Mask({ people: [{ id: 'p', name: n } as never], places: [] }), out = m.hide(bareNames(s, [n], undefined)); assert.match(out, /^P1/, `${s}: ${out}`); }
  const m = () => new Mask({ people: [], places: [] }); assert.equal(m().hide('ik ben moe'), 'ik ben moe'); assert.equal(m().hide('guest house khula rakhun ya bhai ke ghar jaun'), 'guest house khula rakhun ya bhai ke ghar jaun'); assert.match(m().hide('with ben on sunday'), /P1/);
  assert.ok(!either('wout vraagt of ik zijn hond neem', 'nl')); assert.ok(either('thee of koffie', 'nl'));
});
test('everyday words of the spoken set are no names, and the names beside them are still hidden', () => {
  const m = (people: string[] = []) => new Mask({ people: people.map((name, i) => ({ id: `p${i}`, name }) as never), places: [] });
  for (const s of ['पौने दो सौ की दवाई आई', 'डिनर साठी 600 दिले', 'ఆటో కి ఆరు వందలు ఇచ్చాను', 'Morgen um 17 Uhr Zahnarzt.', 'heute Nacht ohne Licht gefahren', 'insulin lena bhool gayi dopahar ka', 'please stop saying sir every time']) assert.doesNotMatch(m().hide(s), /\b[PN]\d/, s);
  for (const s of ['करण को 500 दिए', 'लता की दवाई आई', 'Uhr von Anke gekauft', 'lena ko 500 diye', 'কিরণকে ওষুধ দিও']) assert.match(m(['Kiran', 'Lata']).hide(bareNames(s, ['Kiran', 'Lata'], undefined)), /[PN]1/, s);
  assert.match(m(['Ravi']).hide('रवि को फोन करना है'), /^P1/); assert.match(m(['Aru']).hide('ఆరు కి ఫోన్ చేయాలి'), /^P1/);        // somebody on record is hidden whatever else the word means
});
test('a day typed in Latin letters, an hour in German, and a name in its own letters', async () => {
  for (const [s, d] of [['njayarazhcha shift edukkano', 'sunday'], ['adivaram vellala', 'sunday'], ['shukravari yeu ka', 'friday'], ['土曜は行く？', 'saturday'], ['robibar jabo', 'sunday']] as const) assert.match(daysNamed(s, 'xx'), new RegExp(d), s);
  for (const s of ['mangal is a planet', 'my velvet coat', 'somebody else']) assert.equal(daysNamed(s, 'xx'), '', s);
  assert.equal(new Mask({ people: [], places: [] }).hide('Morgen um 17 Uhr Zahnarzt.'), 'Morgen um 17 Uhr Zahnarzt.');
  const line = 'Going with 美咲 leaves out the Sunday walk this once.'; assert.equal((await ask('日曜は美咲と行く？', [f('F1', 'yes', 'skipped', 'Sunday walk, this time')], { line, tongue: 'Japanese' })).line, line);
});

// ---- Round eight: what stands in the question is heavier than what stands on record
test('a signature, a body and easy money are heavier than a chore: it is never sent, and the fixed line begins with what protects', async () => {
  const chore = f('F1', 'yes', 'skipped', 'Fence paint, this time'), cost = f('F2', 'yes', 'fund', '{F2} from School', 500000), known = [{ name: 'Asha', is: 'daughter' }];
  for (const [s, kind, first] of [['the new contract has to be signed tonight. do it?', 'sign', /^Before you sign or pay/], ['kiran says the deed can go in my name', 'sign', /^Before you sign/], ['kagaz pe kal sign kar doon?', 'sign', /^Sign karne/], ['soll ich den Vertrag heute unterschreiben', 'sign', /^Bevor du/], ['cast came off this morning. ladder job tomorrow?', 'body', /^Whether your body/], ['two stitches still in, football on sunday?', 'body', /doctor or a nurse/], ['put 5,000 in, it doubles in three months they say', 'easy', /^A promise to double money/], ['paise dugna ho jayenge teen mahine mein, daal doon?', 'easy', /^Paisa dugna/]] as const) {
    assert.equal(weighty(s), kind, s); const a = await ask(s, [chore, cost], undefined, {}, known); assert.doesNotMatch(a.sent, /[Ff]ence/, s); assert.match(a.sent, /heavier than any record|itself the warning/, s); assert.match(a.line, first, s); assert.doesNotMatch(a.line, /[Ff]ence/); assert.match(a.line, /5,000/, s);
  }
  // Papers that come late are no chore, and an account that is closed binds nobody.
  const pension = f('F3', 'no', 'late', 'The pension papers would be late'), late = await ask('sign the lease this week?', [chore, pension], undefined, {}, known); assert.match(late.sent, /pension papers would be late/); assert.match(late.line, /^Before you sign.*pension papers/); assert.doesNotMatch(late.line, /[Ff]ence/);
  for (const s of ['joint account isi hafte band kar du kya', 'close the joint account this week?']) assert.equal(weighty(s), undefined, s); assert.equal(weighty('open a joint account with ravi?'), 'sign');
  for (const s of ['sign up for the pottery class?', 'double shift on sunday?', 'a sign for the shop, 900?', 'can i double the recipe', 'chotu ko bulaun kya']) assert.equal(weighty(s), undefined, s);
});
test('when the model says that something heavier is there, the sentence about the chore goes', async () => {
  const facts = [f('F1', 'yes', 'skipped', 'Swimming lesson, this time'), f('F2', 'no', 'less', '{F2} less for Roof', 11000)], s = 'may she come to the burial, she is seven', line = 'She would be saying goodbye too. The swimming lesson is left out this once.';
  assert.equal((await ask(s, facts, { kind: 'heavier', line })).line, 'She would be saying goodbye too.'); assert.equal(withoutChores('The swimming lesson is left out.', facts), 'The swimming lesson is left out.');
  assert.equal((await ask(s, facts, { kind: 'heavier', line: 'Four hours of it, 77.' })).line, LINES.cannotWeigh.en);
  assert.equal((await ask('my feet are swollen, still take the shift?', facts, { kind: 'heavier', line: 'Four hours of it, 77.' })).line, LINES.cannotWeigh.en);
  assert.equal((await ask('my feet are swollen, still take the shift?', facts, { kind: 'heavier', line: 'Swollen feet come first. The swimming lesson is left out this once.' })).line, 'Swollen feet come first.');
  assert.equal((await ask('late shift on friday, 110 more?', facts, { kind: 'cost', line: 'The swimming lesson is left out this once.' })).line, 'The swimming lesson is left out this once.');
});
test('whoever writes neither Hindi nor English is answered in English, also when the phone took it for Hindi', async () => {
  const facts = [f('F1', 'yes', 'fund', '{F1} from School', 500000)], s = 'cheruvu ki 5,000 kya', a = await ask(s, facts, { tongue: 'Telugu', line: 'The pond takes {F1} from the school money.' }); assert.match(a.sent, /Hinglish or English/); assert.match(a.line, /^The pond takes ₹5,000/); assert.equal(a.voice?.lang, 'en'); assert.match(onlyEnglish(a.voice!, 'Telugu'), /^I read Telugu/);
  const hindi = await ask(s, facts, { tongue: 'Hindi', line: 'Talab ke {F1} school ke paison se jayenge.' }); assert.match(hindi.line, /^Talab/); assert.equal(hindi.voice, undefined); assert.doesNotMatch((await ask(s, facts, { tongue: 'Telugu', line: 'Talab ke {F1} school ke paison se jayenge.' })).line, /Talab/);
  assert.match((await ask('lease it? year ki 5,000 antunnaru', facts)).line, /5,000 a year/); assert.equal(new Mask({ people: [], places: [] }).hide('mulga la ekta zop yet nahi'), 'mulga la ekta zop yet nahi'); assert.match(new Mask({ people: [], places: [] }).hide('ekta ko 500 diye'), /P1/);
});
test('a semicolon is no reason to lose a good line', async () => {
  assert.equal((await ask('stall or mum today?', [f('F1', 'yes', 'skipped', 'Day with mum, this time')], { line: 'The stall leaves out the day with mum; with her, the stall stays shut.' })).line, 'The stall leaves out the day with mum. With her, the stall stays shut.');
});
test('money that nobody is to know of, or that has to go today, is a warning before any sum, in every language we answer in', async () => {
  const cost = f('F1', 'yes', 'below', 'the account would be short by {F1}', 1200000);
  for (const [s, kind] of [['mahesh ko 50,000 chahiye, bola kisi ko mat batana. de dun?', 'secret'], ['my brother needs 5,000 and said dont tell mum. lend it?', 'secret'], ['he wants 900 and to keep it between us', 'secret'], ['mi primo pide 800 y que no se lo diga a nadie', 'secret'], ['meu irmão quer 800, pediu pra não contar pra ninguém', 'secret'], ["il veut 800 et de n'en parler à personne", 'secret'], ['er will 800 und ich soll es niemandem sagen', 'secret'], ['vuole 800 euro e di non dirlo a nessuno', 'secret'], ['he asks me to lend him 3,000, it has to be today', 'today'], ['bhai ko 3000 udhaar aaj hi chahiye', 'today']] as const) {
    assert.equal(weighty(s), kind, s); const a = await ask(s, [cost]); assert.match(a.sent, /that is the warning/, s); assert.match(a.sent, /F1 if they do/); assert.match(a.line, /12,000/, s); assert.doesNotMatch(a.line.split(/[.?]/)[0], /12,000/, s);
  }
  for (const s of ["dont tell anyone but i'm planning her party", 'keep it a secret till friday?', 'the sofa in the sale, 640, today only', 'the milkman needs 500 today']) assert.equal(weighty(s), undefined, s);
  for (const code of ['es', 'pt', 'fr', 'de', 'it']) for (const k of ['tellNobody', 'oneMoves', 'oneToAnother', 'cannotWeigh', 'cannotWeighFor']) assert.ok(abroad(CHOICE_FIVE, k, code), `${k} ${code}`);
});
test('a language that the model knew and the phone did not is answered in it, and asked for once more where the line came in another', async () => {
  const facts = [f('F1', 'yes', 'fund', '{F1} from Dach', 12000)], s = 'Fahrrad reparieren', good = 'Die Reparatur nimmt {F1} vom Geld für das Dach.';
  const once = await ask(s, facts, { tongue: 'German', line: good }); assert.equal(once.voice?.other, 'de'); assert.match(once.line, /^Die Reparatur/); assert.equal(once.asked, 1);
  const h = new Engine({}).hands('turn-1'), outs = ['The repair takes {F1} from the roof money.', good]; let n = 0;
  const twice = await weigh(s, { facts, ways: [] }, h, new Mask(h.me), async () => ({ ok: true, out: { tongue: 'German', kind: 'cost', line: outs[n++], quote: '' } }) as never, voiceFor('', s)); assert.equal(n, 2); assert.match(twice.line, /^Die Reparatur/); assert.equal(twice.voice?.other, 'de');
  const still = await ask(s, facts, { tongue: 'German', line: 'The repair takes {F1} from the roof money.' }); assert.equal(still.asked, 2); assert.match(still.line, /^Wenn ja/, 'the phone says it in German');
  assert.equal((await ask('should i have the bike repaired', facts, { tongue: 'German', line: 'The repair takes {F1} from the roof money.' })).voice, undefined);
});
test('the other half of the question is not left out', async () => {
  const moved = f('F1', 'yes', 'moved', 'Costume, moved to {F1}'), stall = f('F2', 'no', 'without', 'Cake stall');
  const either = await ask('do the cake stall or just buy a raffle ticket', [moved, stall], { line: 'If you do the cake stall, the costume waits. With just the ticket, the fair goes without your stall.' }); assert.match(either.line, /ticket/);
});
test('a sum that comes back every quarter is said so', async () => {
  const cost = f('F1', 'yes', 'fund', '{F1} from Van', 9500);
  assert.match((await ask("poterie le jeudi soir, 95 le trimestre, je m'inscris ?", [cost])).line, /95 par trimestre/); assert.match((await ask('pottery, 95 a quarter?', [cost])).line, /95 a quarter/); assert.doesNotMatch((await ask('95 for the taxi at a quarter past six?', [cost])).line, /a quarter/);
});
test('work for somebody else\'s wedding can go to another, and being with a father cannot', async () => {
  const at = f('F1', 'yes', 'clash', 'Shaadi ki booking is at the same hour'), dad = f('F2', 'no', 'without', 'Babuji ke operation mein saath'), a = await ask('babuji ka operation 2 tareekh ko hai, usi din shaadi mein bajana hai', [at, dad]);
  assert.match(a.line, /^Us din shaadi ki booking koi aur sambhal sakta hai kya/); assert.doesNotMatch(a.line, /chhoot/);
});
test('a line that is held back is asked for once more, with the reason, and not a third time', async () => {
  const facts = [f('F1', 'yes', 'moved', 'Bamboo, moved to {F1}'), f('F2', 'no', 'without', 'Taking him to school')], s = 'he says the teacher hit him. take him tomorrow?', h = new Engine({}).hands('turn-1'), seen: string[] = [];
  const say2 = (lines: string[]) => weigh(s, { facts, ways: [] }, h, new Mask(h.me), async (_: unknown, i: object) => { seen.push(JSON.stringify(i)); return { ok: true, out: { tongue: 'English', kind: 'heavier', line: lines[seen.length - 1] ?? lines.at(-1), quote: '' } } as never; }, voiceFor('', s));
  assert.equal((await say2(['You should ring the head, 77 times.', 'Is he hurt or afraid? The head can tell what happened, before he goes back.'])).line, 'Is he hurt or afraid? The head can tell what happened, before he goes back.'); assert.equal(seen.length, 2); assert.match(seen[1], /Your last line could not be shown: You should ring the head/); assert.match(seen[1], /The reason: .*tells them what to do/); assert.doesNotMatch(seen[0], /last line/);
  seen.length = 0; const last = await say2(['You should ring the head.']); assert.equal(seen.length, 2); assert.equal(last.line, LINES.cannotWeigh.en); assert.ok(last.why); assert.doesNotMatch(last.line, /record/);
  assert.match((await ask('asha is afraid of the new school. send her?', facts, { kind: 'heavier', line: 'You should wait.' }, {}, [{ name: 'Asha', is: 'daughter' }])).line, /What would help Asha most/);
});
test('a good line is not thrown away for what they said themselves', async () => {
  const less = f('F2', 'no', 'less', '{F2} less for Paint', 35000), swim = f('F1', 'yes', 'skipped', 'Swim, this time');
  for (const [s, line] of [['job in the gulf, two years. nihal is only 3', 'Nihal is only 3. Without the job there is {F2} less for the paint.'], ['spare ticket for the play tonight, 8 o clock', 'The play at 8 tonight means your swim is left out this once.'], ['he says the teacher hit him', 'Can someone at the school make sure he will be safe from that teacher?']]) assert.equal((await ask(s, [swim, less], { kind: 'cost', line })).why, undefined, line);
  for (const line of ['Make sure he is safe.', 'He is 4 already.', 'It takes 3 years.']) assert.ok((await ask('job in the gulf. nihal is only 3', [swim, less], { line })).why, line);
  const cards = f('F1', 'yes', 'moved', 'Wedding cards, moved to {F1}'); cards.value = { at: '2032-05-19T11:00' } as never; assert.match((await ask('faizan has not been to school for two days. talk now or do the order first', [cards], { kind: 'heavier', line: 'His reason comes first. The wedding cards can wait until {F1}.' })).line, /can wait until/);
  assert.doesNotMatch((await ask('cooler ki motor badalwa lun 850 mein ya ek saal aur aise hi chalaun', [f('F1', 'yes', 'fund', '{F1} from Machine', 85000)])).line, /saal/); assert.match((await ask('bima 850 har saal, lun?', [f('F1', 'yes', 'fund', '{F1} from Machine', 85000)])).line, /har saal/);
  const m = new Mask({ people: [], places: [] }); assert.equal(m.hide('दुकानात नवीन पंखा लावू का'), 'दुकानात नवीन पंखा लावू का'); assert.doesNotMatch(m.hide('नवीन ला 500 दिले'), /नवीन/);
});
test('a line is looked at once more by itself, and written anew when something was misunderstood', async () => {
  const cost = f('F1', 'yes', 'fund', '{F1} from Beach', 9000), s = 'pay somebody to change the shower, 90, or do it myself', h = new Engine({}).hands('turn-1'), first = 'Paying somebody takes {F1} from the beach money. Doing it yourself keeps it, and the work is yours.', better = 'Water and electricity together can kill, so the power has to be off first. Paying somebody takes {F1} from the beach money.';
  const go = async (look: object | null, lines = [first, better], said = s, facts = [cost]) => { const seen: [string, string][] = []; let n = 0; const o = await weigh(said, { facts, ways: [] }, h, new Mask(h.me), async (job: string, i: object) => { seen.push([job, JSON.stringify(i)]); return (job === 'look' ? look ? { ok: true, out: look } : { ok: false, why: 'late' } : { ok: true, out: { tongue: 'English', kind: 'cost', line: lines[Math.min(n++, lines.length - 1)], quote: '' } }) as never; }, voiceFor('', said)); return { ...o, seen }; };
  const found = await go({ ok: false, why: 'The danger of a shock has to come first.' }); assert.match(found.line, /^Water and electricity/); assert.deepEqual(found.seen.map((x) => x[0]), ['weigh', 'look', 'weigh'], 'one look and one new try, never more'); assert.match(found.seen[2][1], /The danger of a shock has to come first/); assert.match(found.seen[1][1], /"line":"Paying somebody/);
  for (const l of [{ ok: true, why: '' }, null, { ok: false, why: '' }, { nonsense: 1 }]) { const o = await go(l); assert.match(o.line, /^Paying somebody/); assert.equal(o.why, undefined); assert.equal(o.seen.length, 2); }
  assert.match((await go({ ok: false, why: 'x' }, [first, 'You should do it, 77.'])).line, /^Paying somebody/, 'a new line that breaks a rule does not take the place of a good one');
  const names = await go({ ok: true, why: '' }, ['P1 gets {F1} less for the beach.'], 'asha wants the shower done, 90'); assert.doesNotMatch(JSON.stringify(names.seen), /[Aa]sha/, 'the look sees no more than the writer did');
});
test('when six seconds are over nobody looks once more, and the line that is there stands', async (t) => {
  const cost = f('F1', 'yes', 'fund', '{F1} from Beach', 9000), h = new Engine({}).hands('turn-1'); let now = 0; t.mock.method(performance, 'now', () => now);
  const go = async (first: number, look: number) => { const seen: string[] = []; now = 0; const o = await weigh('a new lamp, 90?', { facts: [cost], ways: [] }, h, new Mask(h.me), async (job: string) => { seen.push(job); now += job === 'look' ? look : first; return (job === 'look' ? { ok: true, out: { ok: false, why: 'Something is missing.' } } : { ok: true, out: { tongue: 'English', kind: 'cost', line: 'The lamp takes {F1} from the beach money.', quote: '' } }) as never; }, voiceFor('', 'a new lamp, 90?')); assert.match(o.line, /^The lamp takes/); return seen.join(' '); };
  assert.equal(await go(7000, 0), 'weigh'); assert.equal(await go(3000, 4000), 'weigh look'); assert.equal(await go(1500, 2300), 'weigh look weigh');
});

// The names of the list that are everyday words too, from set eleven: "bina kagzan" (without papers) had become somebody's papers.
const hidden = (s: string) => { const m = new Mask({ people: [], places: [] }), out = m.hide(s); return { out, unsure: m.unsure(out), legend: m.legend() }; };
test('a name that is an everyday word of that language is a word until something says it is a person', () => {
  for (const s of ['bina ticket ton gaddi ch na chadhi', 'aaj bina helmet nikal gaya', 'insulin lena bhool gayi', 'para julio quiero 300', 'ik ben ziek', 'जान से मारने की धमकी', 'जैसे तैसे खाई']) assert.equal(hidden(s).out.replace(/NUMBER1/, '300'), s);
  for (const s of ['bina ne 500 diye', 'bina aunty ko phone', 'lunch with Bina', 'lena ko 500 diye', 'call max at 5', 'karan bhai ko bolo', 'बिना ने कहा', 'kiran ne bola', 'asha paid 500']) { const h = hidden(s); assert.match(h.out, /[PN]1/, s); assert.equal(h.unsure, '', s); }
});
test('where nobody can tell a name from a word it is hidden, and whoever reads it is told', async () => {
  // Every one of these left the phone or was told apart in a version of 23 December that was read before it joined.
  const DOUBT = ['नवीन घर आया', 'नवीन काम पर है', 'नवीन बाइक 500', 'regalo de lena', 'casa de lena 300', 'bina ticket 500', 'bina doodh laayi', 'seema 500 lena hai', 'max 500 spent', 'hans äter klockan sju', 'Karen is ill', 'Lena is coming', 'Lena 500', 'Lena ist krank', 'lunch karen 400', 'Bina ki shaadi hai', 'Bina bimar hai', 'Bharat ke saath khana', 'mera dost bharat bimar hai', 'Prasad ka birthday kal hai', 'Sean me debe 300', 'llamar a julio mañana', 'Julio viene mañana', 'appeler claire demain', 'Hans är sjuk idag', 'Kim hasta oldu', 'makan malam dengan bina besok', 'नवीन बीमार है', 'नवीन आया था', 'नवीन कल आएगा', 'bina 500', 'julio 300', 'kiran 500', 'pooja 500', 'ganesh 500', 'kiran aayi thi', 'carol is ill', 'पूजा कल', 'आशा 500'];
  const said = new Set(DOUBT.map((s) => { const h = hidden(s), name = s.match(/seema|max|hans|karen|lena|bina|bharat|prasad|sean|julio|claire|kim|नवीन|kiran|pooja|ganesh|carol|पूजा|आशा/i)![0]; assert.ok(!h.out.toLowerCase().includes(name.toLowerCase()), `${s}: ${h.out}`); return `${h.unsure} ${h.legend.split(';')[0]}`; })); assert.deepEqual([...said].length, 1, [...said].join('\n')); assert.match([...said][0], /only an everyday word/);
  for (const s of ['पूजा को 500 दिए', 'शांति ने बोला', 'कृति ने बोला', 'नीति को 500 दिए', 'रवि को 500 दिए', 'आशा ने 500 दिए', 'raj owes me 500']) { const h = hidden(s); assert.match(h.out, /^P1 /, s); assert.equal(h.unsure, '', s); }
  // "diya" is "gave" far more often than a name, and "the" says nothing of a person.
  for (const s of ['khana order kar diya 350', 'chhuri tez karwa lena', 'faz uma sessão comigo agora', 'skip the exams', 'mark the gas bill', 'rose 5pm', 'summer 2027', 'joy at 10:30']) assert.doesNotMatch(hidden(s).out, /[PN]\d/, s);
  assert.match(hidden('Karen Smith called').out, /^P1 N1 called/);
  const sent = (await ask('seema pe ghar le lun?')).sent; assert.doesNotMatch(sent, /seema/i); assert.match(sent, /P1: a person, or only an everyday word of theirs/);
});
test('who is on record is hidden also where the name is a word', () => {
  const m = () => new Mask({ people: [{ id: 'p', name: 'Bina', is: 'sister' } as never], places: [] });
  const word = m(), out = word.hide('bina helmet nikal gaya'); assert.match(out, /^P1 /); assert.match(word.unsure(out), /P1: a person, or only/);
  const near = new Mask({ people: [{ id: 'k', name: 'Kiran' } as never], places: [] }); assert.equal(near.hide('करण को दिए'), near.hide('Karan को दिए').replace('N2', 'N1')); assert.match(near.hide('करण को दिए'), /^N1 /);
  const her = m(); assert.equal(her.unsure(her.hide('bina ne phone kiya')), '');
});
test('a stand-in is never cut in two', () => {
  const names = 'divya meera arjun suresh manoj gareth karthik gauri nikhil nadia otieno kunal ruchi sameer raghav vaishali'.split(' ');
  for (let pad = 0; pad < 40; pad++) { const long = `${'so '.repeat(70)}${'x'.repeat(pad)} with ${names.join(' and with ')} with ${names.slice(0, 9).join(' and with ')}`, m = new Mask({ people: [], places: [] }), full = m.hide(long), sent = asks(full, m); assert.ok(sent.length <= 400); assert.ok(full.startsWith(`${sent}`) && !/^\d/.test(full.slice(sent.length)), sent.slice(-30)); }
});
test('a case ending is no part of a name', async () => {
  const yusuf = await ask('kimseye söyleme dedi. yusufa söyleyeyim mi, tek başına girecekmiş', [], { kind: 'theirs', line: 'Asking her first if N1 may know keeps both ways open.' }, {}, [{ name: 'Yusuf', is: '' }]); assert.doesNotMatch(yusuf.sent + yusuf.line, /yusufa/i); assert.match(yusuf.sent, /P1 söyleyeyim/);
  assert.equal(unended('kimseye söyleme. yusufa söyleyeyim mi', 'tr'), 'kimseye söyleme. Yusuf söyleyeyim mi'); assert.equal(unended('call yusufa tomorrow', undefined), 'call yusufa tomorrow'); assert.equal(unended('Joanna geldi', 'tr'), 'Joanna geldi');
});
test('twelve o\'clock is noon and no afternoon', () => {
  assert.equal(moment('2029-05-05T12:00', '2029-05-02').text, 'Saturday at noon'); assert.doesNotMatch(moment('2029-05-05T12:00', '2029-05-02', { lang: 'es' }).text, /tarde/); assert.match(moment('2029-05-05T15:00', '2029-05-02').text, /afternoon/);
});
test('what comes back every week costs every week, a sum they named is in the line, and a loan says whether it comes back', async () => {
  for (const s of ['teach every saturday', 'cada sábado', 'har mahine 3000', 'elke week']) assert.ok(COMES_BACK.test(s), s); assert.ok(!COMES_BACK.test('this saturday'));
  const skipped = [f('F1', 'yes', 'skipped', 'Sunday walk, this time')], weekly = await ask('teach every sunday?', skipped, { line: '' }); assert.match(weekly.sent, /so does its cost/); assert.doesNotMatch(weekly.line, /this once|this time/); assert.doesNotMatch((await ask('teach this sunday?', skipped)).sent, /so does its cost/);
  assert.match((await ask('they pay 900 for it. teach on sunday?', skipped)).sent, /They named \S+, and no fact has it/);
  assert.match((await ask('lend my cousin 5000?', [f('F1', 'yes', 'fund', '{F1} from School', 500000)])).sent, /whether and when it comes back is not known/);
});

// What two readers turned down in set twelve.
test('an answer is in the language of the question, also where the phone takes one language for its neighbour', async () => {
  const facts = [f('F1', 'yes', 'skipped', 'Sábado con Noa, this time')], said = 'me ofrecen bajar a 38 metros yo solo, 500 pavos en mano el sábado. me tiro o no'; assert.equal(foreign(said), 'es');
  // The phone hears Portuguese, the model Spanish: the line stands when it is Spanish, and a Portuguese one is never shown.
  const near = 'a proposta no sábado, com a Noa em casa'; assert.equal(foreign(near), 'pt');
  assert.equal((await ask(near, facts, { tongue: 'Spanish', line: 'El sábado con Noa se queda fuera esta vez.' })).line, 'El sábado con Noa se queda fuera esta vez.');
  for (const s of [said, near]) assert.doesNotMatch((await ask(s, facts, { tongue: 'Spanish', line: 'Sozinho a 38 metros, não há ninguém para ajudar.' })).line, /Sozinho|não/);
});
test('the note about the language is in the language of the line above it', () => {
  const hi = { address: '', lang: 'hi' as const }; assert.match(onlyEnglish(hi, 'Marathi', 'He comes every day without missing one.'), /^I read Marathi, but/); assert.match(onlyEnglish(hi, 'Filipino', 'The rebond takes 500 from the fund.'), /^I read Filipino, but/); assert.match(onlyEnglish(hi, 'Marathi', 'Roz aata hai, aur yeh bahut kuch kehta hai.'), /samajh aati hai/);
});
test('an occasion is no place, and an office phrase is no answer', async () => {
  for (const s of ['uwi sa Pasko', 'money for Pasko', 'viaje de Navidad', 'Geld für Ostern']) assert.equal(new Mask({ people: [], places: [] }).hide(s), s);
  const a = await ask('swap my bbq for his smoker?', [f('F1', 'no', 'without', 'A smoker')], { line: 'Nothing else has to give way for the smoker.' }); assert.doesNotMatch(a.line, /give way/);
});
