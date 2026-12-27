// "Did I take the BP tablet yesterday?" (#77 h) and "I have taken the BP tablet, did I take the thyroid one?" (#69). Whoever trusts a wrong answer may take a second tablet.
// The answer states what stands on record, with the name, the day and the hour, and never a bare yes or no. What is not on record comes first. A day that was not understood is asked about. A sentence that nobody read stands in every answer about the tablet it may speak of.
// No native speaker has read these sentences.
import '../../assistant/test/many-languages.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Act } from '@vidura/assistant';
import { isDose, type Rec } from '@vidura/core';
import { createEngine } from '../src/host.ts';
import { medicine } from './medicines.ts';

const ms = (at: string, day = '2026-12-22') => Date.parse(`${day}T${at}:00+05:30`), WED = '2026-12-23', BP = () => medicine('BP tablet', '09:00'), THYROID = () => medicine('Thyroid tablet', '06:00'), TWO = () => [...medicine('Metformin', '08:00'), { ...medicine('Metformin', '20:00')[1], id: 'evening' } as Rec];
const A = (m: Partial<Act>): Act => ({ do: 'ask_records', what: 'BP tablet', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...m }), CANNOT = 'I cannot tell whether you took it.';
/** `reads`: a model that reads the sentence, with a reading given by hand. Without it the phone is alone. */
function life(at: string, recs: Rec[], reads?: Partial<Act>, day?: string) {
  const t = { now: ms('05:00', '2026-12-01') }, e = createEngine({ rules: true, clock: () => (t.now += 5), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' }), relay: async (job) => (reads && job === 'understand' ? { ok: true, out: { acts: [A(reads)], unsure: 'none' } } : { ok: false, why: 'offline' }) }); e.change(() => e.store.commit(e.ctx().w.me, recs)); t.now = ms(at, day);
  return { e, to: (x: string, d?: string) => { t.now = ms(x, d); }, line: async (words: string) => (await e.say(words)).line, taken: () => e.store.between('2026-12-20', WED).filter((h) => h.act === 'do' && h.state === 'done' && isDose(e.store, h)).length };
}
/** What people say, asked on Wednesday 23 December. The days it is about, `none` for no day said, `odd` for one that nobody can tell. */
const ASKED: [string, string][] = [
  ['2026-12-22', `Did I take the BP tablet yesterday?|Yesterday, did I take the BP tablet?|Did I take the BP tablet last night?|did i take my bp tablet yesterday evening|Did I take the BP tablet on Tuesday?|Did I take Tuesday's BP tablet?|Did I take the BP tablet last Tuesday?|Did I take the BP tablet on 22 December?|Did I take the BP tablet on December 22nd?|Did I take the BP tablet on the 22nd?|Did I take the BP tablet on Tuesday the 22nd?|Did I take the BP tablet 22/12?|Did I take the BP tablet a day ago?|Have I taken the BP tablet yday?|BP ki goli kal li thi kya?|kya maine kal BP ki goli li?|kal raat BP ki goli li kya|क्या मैंने कल BP की गोली ली?|mangalvar ko BP ki goli li thi kya?|22 tareekh ko BP ki goli li kya?|1 din pehle BP ki goli li kya?|मंगलवार को BP की गोली ली क्या?|ninna BP tablet vesukunnana?|నిన్న BP మాత్ర వేసుకున్నానా?|mangalavaram BP tablet vesukunnana?|మంగళవారం BP మాత్ర వేసుకున్నానా?|nethu BP mathirai saptena?|நேற்று BP மாத்திரை சாப்பிட்டேனா?|sevvai kizhamai BP mathirai saptena?|செவ்வாய்க்கிழமை BP மாத்திரை சாப்பிட்டேனா?|¿Tomé la pastilla BP ayer?|¿Tomé la pastilla BP el martes?|¿Me tomé la pastilla BP anoche?|¿Tomé la pastilla BP el 22 de diciembre?|¿He tomado la pastilla BP hace un día?|Tomei o comprimido BP ontem?|Tomei o comprimido BP na terça-feira?|Tomei o comprimido BP há 1 dia?|Ai-je pris le comprimé BP hier ?|Est-ce que j'ai pris le comprimé BP mardi ?|Ai-je pris le comprimé BP le 22 décembre ?|Ai-je pris le comprimé BP hier soir ?|Habe ich die BP Tablette gestern genommen?|Habe ich am Dienstag die BP Tablette genommen?|Habe ich die BP Tablette vor einem Tag genommen?|Habe ich gestern Abend die BP Tablette genommen?|Habe ich die BP Tablette am 22. Dezember genommen?|Ho preso la compressa BP ieri?|Ho preso la compressa BP martedì?|Ho preso la compressa BP ieri sera?|Ho preso la compressa BP un giorno fa?`],
  ['2026-12-21', `Did I take the BP tablet the day before yesterday?|Did I take the BP tablet 2 days ago?|Did I take the BP tablet two days ago?|Did I take the BP tablet on Monday?|did I take the BP tablet Mon?|parso BP ki goli li thi kya?|do din pehle BP ki goli li kya?|परसों BP की गोली ली क्या?|monna BP tablet vesukunnana?|rendu rojula kritam BP tablet vesukunnana?|మొన్న BP మాత్ర వేసుకున్నానా?|రెండు రోజుల క్రితం BP మాత్ర వేసుకున్నానా?|munthanaal BP mathirai saptena?|rendu naal munnadi BP mathirai saptena?|முந்தாநாள் BP மாத்திரை சாப்பிட்டேனா?|¿Tomé la pastilla BP anteayer?|¿Tomé la pastilla BP hace dos días?|Tomei o comprimido BP anteontem?|Tomei o comprimido BP há dois dias?|Tomei o comprimido BP na segunda-feira?|Ai-je pris le comprimé BP avant-hier ?|Ai-je pris le comprimé BP il y a deux jours ?|Habe ich die BP Tablette vorgestern genommen?|Habe ich vor zwei Tagen die BP Tablette genommen?|Ho preso la compressa BP l'altro ieri?|Ho preso la compressa BP due giorni fa?|Ho preso la compressa BP lunedì?`],
  ['2026-12-16', `Did I take the BP tablet a week ago?|Did I take the BP tablet last Wednesday?|Did I take the BP tablet on 16 December?|ek hafte pehle BP ki goli li kya?|¿Tomé la pastilla BP hace una semana?|Ai-je pris le comprimé BP il y a une semaine ?|Habe ich vor einer Woche die BP Tablette genommen?|Habe ich letzten Mittwoch die BP Tablette genommen?|Ho preso la compressa BP una settimana fa?|¿Tomé la pastilla BP el miércoles pasado?|Did I take the BP tablet on the 16th?`],
  ['2026-12-23', `Did I take the BP tablet today?|Did I take the BP tablet this morning?|Have I already taken the BP tablet?|Did I take the BP tablet yet?|Did I take the BP tablet tonight?|aaj BP ki goli li kya?|आज BP की गोली ली क्या?|ivala BP tablet vesukunnana?|ఈ రోజు BP మాత్ర వేసుకున్నానా?|inniku BP mathirai saptena?|இன்று BP மாத்திரை சாப்பிட்டேனா?|¿Tomé la pastilla BP hoy?|¿Tomé la pastilla BP esta mañana?|Tomei o comprimido BP hoje?|Ai-je pris le comprimé BP aujourd'hui ?|Habe ich heute die BP Tablette genommen?|Habe ich heute Morgen die BP Tablette genommen?|Ho preso la compressa BP oggi?|Ho preso la compressa BP stamattina?`],
  ['none', `Did I take the BP tablet?|Did I take the BP tablet with breakfast?|BP ki goli li kya?|¿Tomé la pastilla BP?|Habe ich hier die BP Tablette genommen?|Did I take the BP tablet before lunch?`],
  // A week is told day by day (#77 j, the LEAD, 8116407015). Until 27 December it was asked which day is meant.
  ['2026-12-21,2026-12-22,2026-12-23', `Did I take the BP tablet this week?|is hafte BP ki goli li kya?`],
  ['2026-12-14,2026-12-15,2026-12-16,2026-12-17,2026-12-18,2026-12-19,2026-12-20', `Did I take the BP tablet last week?|pichle hafte BP ki goli li kya?`],
  ['odd', `Did I take the BP tablet the other day?|Did I take the BP tablet on Wednesday?|Did I take the BP tablet yesturday?|Did I take the BP tablet on 5/12?|Did I take the BP tablet since Monday?|Did I take the BP tablet a few days ago?|Did I take the BP tablet on Tuesday the 21st?|Did I take the BP tablet tomorrow?|Did I take the BP tablet the day before?|Did I take the BP tablet every day?|Did I take the BP tablet at the weekend?|Did I take the BP tablet in November?|Did I take the BP tablet on Diwali?|Did I take the BP tablet on Tuesdays?|gata varam BP tablet vesukunnana?|pona vaaram BP mathirai saptena?|¿Tomé la pastilla BP esta semana?|¿Tomé la pastilla BP el otro día?|Tomei o comprimido BP na semana passada?|Ai-je pris le comprimé BP cette semaine ?|Ai-je pris le comprimé BP l'autre jour ?|Habe ich die BP Tablette diese Woche genommen?|Habe ich die BP Tablette neulich genommen?|Ho preso la compressa BP questa settimana?|Ho preso la compressa BP l'altro giorno?|Did I take the BP tablet the night before last?|Did I take the BP tablet Tuesday before last?|Did I take the BP tablet last Tuseday?`],
  ['2026-12-22,2026-12-23', `Did I take the BP tablet yesterday and today?|kal aur aaj BP ki goli li kya?|Habe ich gestern und heute die BP Tablette genommen?`],
  ['2026-12-21,2026-12-22', `Did I take the BP tablet on Monday and Tuesday?`],
];
/** The figure of the day in the date that the answer names. */
const named = (line: string, day: string) => new RegExp(`(?<!\\d)${+day.slice(8)}(?!\\d)`).test(line);

test('the day that was said is the day that is looked at, in every language, and the answer names it', async () => {
  let n = 0;
  for (const [want, all] of ASKED) for (const words of all.split('|')) {
    // Whether the phone reads it alone, or a reader does that writes "today" to everything.
    const l = life('09:10', [...BP(), ...THYROID()]); await l.e.say('I have taken the BP tablet.'); assert.equal(l.taken(), 1); l.to('10:00', WED); let t = await l.e.say(words); n++;
    if (t.state === 'kept') { const r = life('09:10', [...BP(), ...THYROID()], { day: 'today' }); await r.e.say('I have taken the BP tablet.'); await r.e.run({ do: 'connect', source: 'model', on: true }); r.to('10:00', WED); t = await r.e.say(words); }
    if (want === 'odd') { assert.equal(t.state, 'asking', `${words}: ${t.line}`); assert.equal(t.line, undefined, words); assert.ok(t.question!.options.length >= 3); continue; }
    assert.equal(t.state, 'done', `${words}: ${t.question?.text}`); const line = t.line!, days = want === 'none' ? [WED] : want.split(',');
    if (days.length > 2) { for (let d = 14; d <= 31; d++) assert.equal(named(line, `2026-12-${d}`), days.includes(`2026-12-${d}`), `${words}: ${line}`); assert.match(line, days.includes(WED) ? /(?:marked|mark hai): Tue 22 Dec\./ : /^BP tablet, (?:not marked|mark nahi hai): Mon 14 Dec/, words); continue; }
    for (const d of days) if (d === WED) assert.match(line, /, (?:today|aaj|hoy|hoje|aujourd.hui|heute|oggi) ?:/i, `${words}: ${line}`); else assert.ok(named(line, d), `${words}: ${line}`);
    assert.ok(line.includes('BP tablet, '), `${words}: ${line}`); assert.doesNotMatch(line, /(?:^|[:.] )(?:yes|no|haan|nahi|sí|sim|não|oui|non|ja|nein|sì)[.,]/i, `${words}: ${line}`); assert.equal(line.includes('09:10'), days.includes('2026-12-22'), `${words}: ${line}`);
  }
  assert.ok(n >= 150, `${n}`);
});
test('the day that is asked for is chosen with a tap, and only that day is answered', async () => {
  const l = life('09:10', BP()); await l.e.say('I have taken the BP tablet.'); l.to('10:00', WED); const t = await l.e.say('Did I take the BP tablet the other day?'); assert.equal(t.question!.text, 'Which day do you mean?'); assert.deepEqual(t.question!.options.map((o) => o.label), ['Today', 'Yesterday, Tue 22 Dec', 'Mon 21 Dec']);
  await l.e.run({ do: 'choose', turn: t.id, key: 'd2' }); assert.equal((await l.e.once('turn', { id: t.id })).line, 'BP tablet, yesterday, Tue 22 Dec: marked at 09:10.');
  const on = life('10:00', BP(), undefined, WED); assert.deepEqual((await on.e.say('Did I take the BP tablet on Wednesday?')).question!.options.map((o) => o.label), ['Today', 'Yesterday, Tue 22 Dec', 'Mon 21 Dec', 'Wed 16 Dec'], 'on a Wednesday it can be two');
});
test('a reader that writes "today", or a week, does not overrule the words', async () => {
  const words = 'Hey so tell me honestly did I end up having taken that BP tablet';
  for (const [rest, day, want] of [[' on Monday, I wonder', 'today', /^BP tablet, Mon 21 Dec: /], [' some week, I wonder', 'today', undefined], [' then, I wonder', 'this-week', undefined], [', I wonder', 'yesterday', /^BP tablet, yesterday, Tue 22 Dec: /], [', I wonder', 'today', /^BP tablet, today: /]] as const) {
    const l = life('10:00', BP(), { day }, WED); await l.e.run({ do: 'connect', source: 'model', on: true }); const t = await l.e.say(words + rest); if (want) assert.match(t.line ?? '', want, rest); else assert.equal(t.question?.text, 'Which day do you mean?', rest);
  }
});
test('two a day: the hour stands beside the day, and the part of the day that was said chooses', async () => {
  const l = life('08:11', TWO()); await l.e.say('took my metformin'); l.to('21:00');
  const MANY = 'I cannot tell whether you took what is not marked.'; for (const words of ['Did I take metformin?', 'Did I take metformin twice today?', 'Did I take two metformin tablets?']) assert.equal(await l.line(words), `Metformin, today, 08:00: marked at 08:11. Metformin, today, 20:00: not marked. ${MANY}`, words);
  for (const words of ['Did I take metformin this morning?', 'Did I take metformin at 8 am?']) assert.equal(await l.line(words), 'Metformin, today, 08:00: marked at 08:11.', words); assert.equal(await l.line('Did I take metformin tonight?'), `Metformin, today, 20:00: not marked. ${CANNOT}`);
  l.to('10:00', WED); assert.equal(await l.line('Did I take metformin yesterday morning?'), 'Metformin, yesterday, Tue 22 Dec, 08:00: marked at 08:11.'); assert.equal(await l.line('Did I take metformin last night?'), `Metformin, yesterday, Tue 22 Dec, 20:00: not marked. ${CANNOT}`);
});
test('"last night" is one night in the morning, and after midnight both that it can be', async () => {
  const l = life('21:05', medicine('BP tablet', '21:00')); await l.e.say('took the BP tablet'); l.to('00:40', WED); const both = 'BP tablet, yesterday, Mon 21 Dec: not marked. BP tablet, today, Tue 22 Dec: marked at 21:05. I cannot tell whether you took what is not marked.';
  for (const words of ['Did I take the BP tablet last night?', 'Did I take the BP tablet yesterday?']) assert.equal(await l.line(words), both, words); assert.equal(await l.line('Did I take the BP tablet?'), 'BP tablet, today, Tue 22 Dec: marked at 21:05.');
  l.to('07:30', WED); for (const words of ['Did I take the BP tablet last night?', 'Did I take the BP tablet at night?', 'Did I take the BP tablet yesterday?']) assert.equal(await l.line(words), 'BP tablet, yesterday, Tue 22 Dec: marked at 21:05.', words); assert.match((await l.line('raat ko BP ki goli li kya?'))!, /^BP tablet, kal, Tue 22 Dec: 21:05/); assert.equal(await l.line('Did I take the BP tablet?'), 'BP tablet, today: not marked. It is due at 21:00. I cannot tell whether you took it.');
});
test('a dose of the night is found from both days, and says its own date', async () => {
  const l = life('00:40', medicine('BP tablet', '00:30'), undefined, WED); await l.e.say('took the BP tablet'); const own = 'BP tablet, Wed 23 Dec, 00:30: marked at 00:40.'; assert.equal(await l.line('Did I take the BP tablet?'), own);
  l.to('12:00', WED); assert.equal(await l.line('Did I take the BP tablet?'), 'BP tablet, today, 00:30: marked at 00:40.'); assert.equal(await l.line('Did I take the BP tablet last night?'), 'BP tablet, today, 00:30: marked at 00:40.');
});
test('what is not on record comes first, and nobody gets the mark of another tablet for it', async () => {
  const l = life('10:00', BP()); await l.e.say('took the BP tablet'); l.to('10:08');
  for (const [words, thing] of [['Did I take the thyroid tablet?', 'thyroid tablet'], ['Did I take the thyroid one?', 'thyroid tablet'], ['Did I take the syrup?', 'syrup'], ['Did I take the insulin?', 'insulin'], ["Did I take Papa's BP tablet?", "Papa's BP tablet"], ['Did I take my vitamin tablet?', 'vitamin tablet'], ['Did I take Dolo?', 'Dolo'], ['thyroid tablet vesukunnana?', 'thyroid tablet'], ['thyroid mathirai saptena?', 'thyroid']] as const) { const line = (await l.line(words))!; assert.ok(line.startsWith(`I know of no ${thing}`) && line.endsWith('. Marked today: BP tablet, 10:00.'), `${words}: ${line}`); }
  for (const words of ['¿Tomé la pastilla para la tiroides?', 'Tomei o xarope?', "Ai-je pris le comprimé pour la thyroïde ?", 'Habe ich die Schilddrüsen Tablette genommen?', 'Ho preso la pillola della tiroide?', 'thyroid ki goli li kya?', 'Papa ki goli li kya?']) assert.match((await l.line(words))!, /^(?:No me consta|Não tenho|Je n'ai rien|Das steht|Non ho nulla|Thyroid ki goli mere|Papa ki goli mere|I know of no xarope).*BP tablet, 10:00\.$/, words);
  assert.equal(await l.line('Did I take the BP tablet and the syrup?'), 'I know of no syrup. BP tablet, today: marked at 10:00.'); assert.equal(await l.line('Did I take the thyroid tablet yesterday?'), `I know of no thyroid tablet. BP tablet, yesterday, Mon 21 Dec: not marked. ${CANNOT}`);
  // Two people: each has their own.
  const two = life('10:00', [...BP(), ...medicine("Papa's BP tablet", '08:00', {}, 'papa')]); await two.e.say('took my BP tablet'); assert.equal(await two.line('Did I take my BP tablet?'), 'BP tablet, today: marked at 10:00.'); assert.equal(await two.line("Did I take Papa's BP tablet?"), "Papa's BP tablet, today: not marked. I cannot tell whether it was taken.");
  // Nothing on record at all.
  const none = life('10:00', []); assert.equal(await none.line('Did I take the thyroid tablet?'), `I know of no thyroid tablet. Today: nothing is marked. ${CANNOT}`); assert.equal(await none.line('Did I take my tablet?'), `Today: nothing is marked. ${CANNOT}`);
});
test('a mark on a day when nothing was due is stated, also when it was said without an hour', async () => {
  const l = life('10:00', medicine('BP tablet', '09:00', { rule: { freq: 'week', on: [1], from: '2026-12-07', at: '09:00' } }), undefined, WED); await l.e.say('I took the BP tablet');
  for (const words of ['Did I take it?', 'Did I take the BP tablet?']) assert.equal(await l.line(words), 'BP tablet, today: marked at 10:00.', words); assert.equal(await l.line('Did I take the BP tablet yesterday?'), `BP tablet, yesterday, Tue 22 Dec: nothing is marked, and nothing was due. ${CANNOT}`); assert.equal(await l.line('When did I last take the BP tablet?'), 'BP tablet: last marked today, 10:00.');
  // Said twice there are two marks, and the hour of each tells them apart.
  l.to('13:16', WED); await l.e.say('I took the BP tablet'); assert.equal(await l.line('Did I take the BP tablet?'), 'BP tablet, today: marked at 10:00. BP tablet, today: marked at 13:16.');
});
test('left out, undone and moved are stated as they stand', async () => {
  const said = async (...words: string[]) => { const l = life('09:05', BP()); for (const w of words) await l.e.say(w); return l.line('Did I take the BP tablet?'); };
  assert.equal(await said('skip my BP tablet today'), 'BP tablet, today: left out.'); assert.equal(await said('took the BP tablet', 'undo'), `BP tablet, today: not marked. ${CANNOT}`); assert.equal(await said('move my BP tablet to 11 am today'), 'BP tablet, today: not marked. It is due at 11:00. I cannot tell whether you took it.');
});
test('"Did I miss it?" gets the same statement, and "when" the last mark, with what nobody read', async () => {
  const l = life('09:10', [...BP(), ...THYROID()]); await l.e.say('I have taken the BP tablet.'); l.to('10:00', WED);
  for (const words of ['Did I miss the BP tablet yesterday?', 'Did I forget the BP tablet yesterday?']) assert.equal(await l.line(words), 'BP tablet, yesterday, Tue 22 Dec: marked at 09:10.', words);
  for (const words of ['When did I last take the BP tablet?', 'When did I take the BP tablet?']) assert.equal(await l.line(words), 'BP tablet: last marked yesterday, Tue 22 Dec, 09:10.', words);
  const u = life('10:00', BP()); await u.e.say('finally swallowed that BP tablet, was late'); u.to('10:00', WED); assert.equal(await u.line('When did I last take the BP tablet?'), 'You said at 10:00 (yesterday, Tue 22 Dec): “finally swallowed that BP tablet, was late” I have not read that. BP tablet: no mark is on record. I cannot tell whether you took it.');
});
test('one thing told and one asked in a sentence: both are read, or the sentence stands in every answer', async () => {
  const read = `BP tablet, 09:00: taken. Thyroid tablet, today: not marked. ${CANNOT}`;
  for (const words of ['I have taken the BP tablet, did I take the thyroid one?', 'I have taken the BP tablet. Did I take the thyroid tablet?', 'Did I take the thyroid tablet? I have taken the BP tablet.', 'I have taken the BP tablet but did I take the thyroid one?']) { const l = life('09:40', [...BP(), ...THYROID()]); assert.equal(await l.line(words), read, words); assert.equal(l.taken(), 1, words); assert.equal(await l.line('Did I take the BP tablet?'), 'BP tablet, today: marked at 09:40.', words); }
  // Not read: nothing is marked, and no answer about either of the two leaves the sentence out. Also a "yes", and also on the next day.
  // Only the half that tells is quoted: a question is nothing that was said. A doubt of their own is, whole, and for both tablets that it names.
  for (const [words, half] of [['I think I have taken the BP tablet, but did I take the thyroid one?', 'I think I have taken the BP tablet'], ['finally swallowed that BP tablet did I take the thyroid one?', 'finally swallowed that BP tablet'], ['popped the BP tablet or was that the thyroid one?', 'popped the BP tablet or was that the thyroid one?']]) {
    const l = life('09:40', [...BP(), ...THYROID()]), said = `You said at 09:40: “${half}” I have not read that. `; assert.equal((await l.e.say(words)).state, 'kept', words); assert.equal(l.taken(), 0, words);
    assert.equal(await l.line('Did I take the BP tablet?'), `${said}BP tablet, today: not marked. ${CANNOT}`, words);
    await l.e.say('took the BP tablet'); assert.equal(await l.line('Did I take the BP tablet?'), `${said}BP tablet, today: marked at 09:40.`, words);
    l.to('10:00', WED); assert.match((await l.line('Did I take the BP tablet yesterday?'))!, /^You said at 09:40 \(yesterday, Tue 22 Dec\): .+ BP tablet, yesterday, Tue 22 Dec: marked at 09:40\.$/, words); assert.equal(await l.line('Did I take the BP tablet?'), `BP tablet, today: not marked. ${CANNOT}`, 'and says nothing about today');
  }
  // It names one and speaks of the other too.
  const l = life('09:40', [...BP(), ...THYROID()]); await l.e.say('swallowed the thyroid tablet somehow and the other one too'); assert.match((await l.line('Did I take the BP tablet?'))!, /^You said at 09:40: /);
  // A question alone says nothing about a tablet.
  const q = life('09:40', BP()); for (const w of ['is the BP tablet the white thing in the drawer?', 'is it the white one, the BP tablet?', 'where is the BP tablet box']) await q.e.say(w); assert.equal(await q.line('Did I take the BP tablet?'), `BP tablet, today: not marked. ${CANNOT}`);
});
test('a name fits by a word of it, whatever hour, amount or script stands beside it, and is not denied', async () => {
  const at = (recs: Rec[]) => life('08:10', recs), denied = /know of no|record mein nahi|consta|steht bei mir/, M = 'Metformin, today, 08:00: ';
  const two = at(TWO()); await two.e.say('took metformin'); for (const words of ['Did I take the 8 am metformin?', 'Did I take metformin 500?', 'Did I take the 500 mg metformin tablet?']) assert.equal(await two.line(words), `${M}marked at 08:10.`, words);
  const hindi = at(medicine('बीपी की गोली', '08:00')); for (const words of ['बीपी की गोली ली क्या?', 'Did I take the BP tablet?', 'गोली ली क्या?']) { const line = (await hindi.line(words))!; assert.match(line, /^बीपी की गोली, /, words); assert.doesNotMatch(line, denied, words); }
  const b12 = at(medicine('Vitamin B12 tablet', '08:00')); for (const words of ['Did I take B12?', 'Did I take vitamin B12?', 'Did I take my vitamins?', 'Did I take the vitamin?', 'Did I take my vitamin tablet?']) assert.match((await b12.line(words))!, /^Vitamin B12 tablet, today: not marked/, words); for (const words of ['Did I take Vitamin D?', 'Did I take the vitamin D tablet?']) assert.match((await b12.line(words))!, /^I know of no vitamin D/i, words);
  for (const words of ['Did I take my BP?', 'Did I take the BP?']) { const bp = at(BP()); assert.equal(await bp.line(words), 'BP tablet, today: not marked. It is due at 09:00. I cannot tell whether you took it.', words); }
  const own = at(medicine('Thyronorm', '08:00')); for (const words of ['Did I take the thyroid tablet?', 'Habe ich die Schilddrüsen Tablette genommen?', '¿Tomé la pastilla para la tiroides?']) { const line = (await own.line(words))!; assert.match(line, /^Thyronorm, /, words); assert.doesNotMatch(line, denied, words); }
  assert.equal(await own.line('Did I take the BP tablet?'), `I know of no BP tablet. Thyronorm, today: not marked. ${CANNOT}`, 'and what is on record is not left out where it is not marked');
  const both = at([...medicine('BP tablet', '08:00'), ...medicine('Calcium', '08:00')]); await both.e.say('took the BP tablet'); for (const words of ['Did I take the calcium and BP tablets?', 'Did I take the BP tablet and the calcium?', 'Which tablets did I take today?', 'How many tablets did I take today?']) { const line = (await both.line(words))!; assert.match(line, /BP tablet, today: marked at 08:10\./, words); assert.match(line, /Calcium, today: not marked\./, words); assert.doesNotMatch(line, denied, words); }
  // "The vitamin" is every one that is called so, each by its name.
  const vits = at([...medicine('Vitamin D', '08:00'), ...medicine('Vitamin B12 tablet', '08:00', {}, 'b'), ...medicine('Calcium', '08:00', {}, 'c')]); for (const words of ['Did I take the vitamin?', 'Did I take my vitamins?']) { const line = (await vits.line(words))!; assert.match(line, /Vitamin D, today: not marked\. Vitamin B12 tablet, today: not marked\./, words); assert.doesNotMatch(line, /Calcium|sure/, words); }
  const none = at([]); assert.equal(await none.line('When did I last take my tablet?'), 'No medicine with an hour is on record.'); assert.equal(await none.line('When did I last take the thyroid tablet?'), 'I know of no thyroid tablet.');
});
test('a name that nobody can match for certain is said to be unsure, all marks are listed, and none is picked', async () => {
  const asks = async (recs: Rec[], words: string, mark = true) => { const l = life('08:10', recs); if (mark) for (const h of l.e.store.between('2026-12-22', '2026-12-22').filter((x) => x.act === 'do')) await l.e.run({ do: 'tick', id: h.id, done: true }); return (await l.line(words))!; };
  const unsure = /^(?:I am not sure which one you mean\. |Pakka nahi ki kaunsi dawai ki baat hai\. )/;
  // Another script on either side, half a name, a slip in it, another strength, another kind.
  for (const [name, all] of [['बीपी की गोली', 'थायरॉइड की गोली ली क्या?|पापा की गोली ली क्या?|Did I take the thyroid tablet?|Did I take Metformin?'], ['BP tablet', 'थायरॉइड की गोली ली क्या?|थायराइड की गोली ली क्या?|థైరాయిడ్ మాత్ర వేసుకున్నానా?'], ['బీపీ మాత్ర', 'థైరాయిడ్ మాత్ర వేసుకున్నానా?'], ['பிபி மாத்திரை', 'தைராய்டு மாத்திரை சாப்பிட்டேனா?'], ['बीपी की गोली', 'पापा की बीपी की गोली ली क्या?|किरण की बीपी की गोली ली क्या?'], ['पापा की बीपी की गोली', 'बीपी की गोली ली क्या?|Did I take the BP tablet?'], ['BP tablet', 'పాపా BP మాత్ర వేసుకున్నానా?'], ['Thyronorm 50', 'Did I take Thyronrom?|Did I take Thyronorm 25?'], ['Metformin', 'Did I take Metformin SR?']]) for (const words of all.split('|')) {
    const line = await asks(medicine(name, '08:00'), words); assert.match(line, unsure, `${name}: ${words}: ${line}`); assert.ok(line.includes(`${name}, 08:10.`), `${words}: ${line}`); const open = await asks(medicine(name, '08:00'), words, false); assert.match(open, unsure, words); assert.match(open, /(?:I cannot tell whether you took it|kehna mushkil hai)\.$/, `${words}: not marked is not "not taken"`);
  }
  assert.equal(await asks([...medicine('BP tablet', '08:00'), ...medicine('Calcium', '08:00', {}, 'other')], 'थायरॉइड की गोली ली क्या?'), 'Pakka nahi ki kaunsi dawai ki baat hai. Aaj mark hai: BP tablet, 08:10; Calcium, 08:10.', 'all of them, and none is picked');
  assert.match(await asks([...medicine('Calcium', '08:00'), ...medicine('Vitamin D', '08:00', {}, 'other')], 'Did I take vitamin C?'), /^I know of no vitamin C\. /, 'and this one is certain');
});
test('two names in one tablet, and "everything"', async () => {
  const l = life('09:10', medicine('Calcium and Vitamin D', '09:00')); for (const words of ['Did I take vitamin D?', 'Did I take the calcium?', 'Did I take my vitamins?', 'Did I take Calcium and Vitamin D?', 'Did I take everything today?']) assert.equal(await l.line(words), `Calcium and Vitamin D, today: not marked. ${CANNOT}`, words); assert.match((await l.line('Did I take vitamin C?'))!, /^I know of no vitamin C\./);
  const none = life('09:10', BP()); await none.e.run({ do: 'connect', source: 'model', on: false }); assert.notEqual((await none.e.say('Did I pack everything today?')).noTask, true);
});
test('a question about a tablet is read without its mark, is not quoted, and nobody offers to make a task of it', async () => {
  const l = life('09:10', BP()); assert.equal(await l.line('maine BP goli li kya'), `BP tablet, today: not marked. ${CANNOT}`); await l.e.say('took the BP tablet'); assert.equal(await l.line('Have I already had my BP tablet today?'), 'BP tablet, today: marked at 09:10.');
  const u = life('09:10', BP()); await u.e.run({ do: 'connect', source: 'model', on: false }); const t = await u.e.say('is the BP tablet the white thing in the drawer?'); assert.equal(t.unread, 'held'); assert.equal(t.noTask, true); assert.ok((await u.e.once('day', { day: '2026-12-22' })).waiting!.every((w) => !w.held));
  const other = await u.e.say('is the blue thing in the drawer hers?'); assert.equal(other.unread, 'held'); assert.equal(other.noTask, undefined);
});
test('somebody else\'s question goes another way', async () => {
  const l = life('10:00', BP()); for (const words of ['Did I buy the BP tablet yesterday?', 'Did I take the bus yesterday?', 'Can I take the BP tablet with milk?', 'Should I take the BP tablet?', 'Have I taken a decision on the flat?', 'When did I last take a holiday?', 'When did I last take a photo of the bill?', 'Did I have a meeting on Tuesday?', 'Did I take it to the shop?', 'Did I do it?', 'Did I take it seriously?', 'Did I take my tablet to work?', 'Did I take my medicines with me?', 'Did I take my BP reading?']) { const t = await l.e.say(words); assert.doesNotMatch(t.line ?? '', /marked/, words); assert.equal(t.question, undefined, words); }
});
