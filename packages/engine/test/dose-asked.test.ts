// "Did I take the BP tablet yesterday?" (#77 h) and "I have taken the BP tablet, did I take the thyroid one?" (#69). Whoever trusts a wrong answer may take a second tablet.
// One rule: the answer names the day it looked at, a day that was not understood is asked about, and a sentence that nobody read stands in every answer about the tablet it may speak of.
// No native speaker has read these sentences.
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
  const t = { now: ms('05:00', '2026-12-01') }, e = createEngine({ clock: () => (t.now += 5), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' }), relay: async (job) => (reads && job === 'understand' ? { ok: true, out: { acts: [A(reads)], unsure: 'none' } } : { ok: false, why: 'offline' }) }); e.change(() => e.store.commit(e.ctx().w.me, recs)); t.now = ms(at, day);
  return { e, to: (x: string, d?: string) => { t.now = ms(x, d); }, line: async (words: string) => (await e.say(words)).line, taken: () => e.store.between('2026-12-20', WED).filter((h) => h.act === 'do' && h.state === 'done' && isDose(e.store, h)).length };
}
/** What people say, asked on Wednesday 23 December. The days it is about, `none` for no day said, `odd` for one that nobody can tell. */
const ASKED: [string, string][] = [
  ['2026-12-22', `Did I take the BP tablet yesterday?|Yesterday, did I take the BP tablet?|Did I take the BP tablet last night?|did i take my bp tablet yesterday evening|Did I take the BP tablet on Tuesday?|Did I take Tuesday's BP tablet?|Did I take the BP tablet last Tuesday?|Did I take the BP tablet on 22 December?|Did I take the BP tablet on December 22nd?|Did I take the BP tablet on the 22nd?|Did I take the BP tablet on Tuesday the 22nd?|Did I take the BP tablet 22/12?|Did I take the BP tablet a day ago?|Have I taken the BP tablet yday?|BP ki goli kal li thi kya?|kya maine kal BP ki goli li?|kal raat BP ki goli li kya|क्या मैंने कल BP की गोली ली?|mangalvar ko BP ki goli li thi kya?|22 tareekh ko BP ki goli li kya?|1 din pehle BP ki goli li kya?|मंगलवार को BP की गोली ली क्या?|ninna BP tablet vesukunnana?|నిన్న BP మాత్ర వేసుకున్నానా?|mangalavaram BP tablet vesukunnana?|మంగళవారం BP మాత్ర వేసుకున్నానా?|nethu BP mathirai saptena?|நேற்று BP மாத்திரை சாப்பிட்டேனா?|sevvai kizhamai BP mathirai saptena?|செவ்வாய்க்கிழமை BP மாத்திரை சாப்பிட்டேனா?|¿Tomé la pastilla BP ayer?|¿Tomé la pastilla BP el martes?|¿Me tomé la pastilla BP anoche?|¿Tomé la pastilla BP el 22 de diciembre?|¿He tomado la pastilla BP hace un día?|Tomei o comprimido BP ontem?|Tomei o comprimido BP na terça-feira?|Tomei o comprimido BP há 1 dia?|Ai-je pris le comprimé BP hier ?|Est-ce que j'ai pris le comprimé BP mardi ?|Ai-je pris le comprimé BP le 22 décembre ?|Ai-je pris le comprimé BP hier soir ?|Habe ich die BP Tablette gestern genommen?|Habe ich am Dienstag die BP Tablette genommen?|Habe ich die BP Tablette vor einem Tag genommen?|Habe ich gestern Abend die BP Tablette genommen?|Habe ich die BP Tablette am 22. Dezember genommen?|Ho preso la compressa BP ieri?|Ho preso la compressa BP martedì?|Ho preso la compressa BP ieri sera?|Ho preso la compressa BP un giorno fa?`],
  ['2026-12-21', `Did I take the BP tablet the day before yesterday?|Did I take the BP tablet 2 days ago?|Did I take the BP tablet two days ago?|Did I take the BP tablet on Monday?|did I take the BP tablet Mon?|parso BP ki goli li thi kya?|do din pehle BP ki goli li kya?|परसों BP की गोली ली क्या?|monna BP tablet vesukunnana?|rendu rojula kritam BP tablet vesukunnana?|మొన్న BP మాత్ర వేసుకున్నానా?|రెండు రోజుల క్రితం BP మాత్ర వేసుకున్నానా?|munthanaal BP mathirai saptena?|rendu naal munnadi BP mathirai saptena?|முந்தாநாள் BP மாத்திரை சாப்பிட்டேனா?|¿Tomé la pastilla BP anteayer?|¿Tomé la pastilla BP hace dos días?|Tomei o comprimido BP anteontem?|Tomei o comprimido BP há dois dias?|Tomei o comprimido BP na segunda-feira?|Ai-je pris le comprimé BP avant-hier ?|Ai-je pris le comprimé BP il y a deux jours ?|Habe ich die BP Tablette vorgestern genommen?|Habe ich vor zwei Tagen die BP Tablette genommen?|Ho preso la compressa BP l'altro ieri?|Ho preso la compressa BP due giorni fa?|Ho preso la compressa BP lunedì?`],
  ['2026-12-16', `Did I take the BP tablet a week ago?|Did I take the BP tablet last Wednesday?|Did I take the BP tablet on 16 December?|ek hafte pehle BP ki goli li kya?|¿Tomé la pastilla BP hace una semana?|Ai-je pris le comprimé BP il y a une semaine ?|Habe ich vor einer Woche die BP Tablette genommen?|Habe ich letzten Mittwoch die BP Tablette genommen?|Ho preso la compressa BP una settimana fa?|¿Tomé la pastilla BP el miércoles pasado?|Did I take the BP tablet on the 16th?`],
  ['2026-12-23', `Did I take the BP tablet today?|Did I take the BP tablet this morning?|Have I already taken the BP tablet?|Did I take the BP tablet yet?|Did I take the BP tablet tonight?|aaj BP ki goli li kya?|आज BP की गोली ली क्या?|ivala BP tablet vesukunnana?|ఈ రోజు BP మాత్ర వేసుకున్నానా?|inniku BP mathirai saptena?|இன்று BP மாத்திரை சாப்பிட்டேனா?|¿Tomé la pastilla BP hoy?|¿Tomé la pastilla BP esta mañana?|Tomei o comprimido BP hoje?|Ai-je pris le comprimé BP aujourd'hui ?|Habe ich heute die BP Tablette genommen?|Habe ich heute Morgen die BP Tablette genommen?|Ho preso la compressa BP oggi?|Ho preso la compressa BP stamattina?`],
  ['none', `Did I take the BP tablet?|Did I take the BP tablet with breakfast?|BP ki goli li kya?|¿Tomé la pastilla BP?|Habe ich hier die BP Tablette genommen?|Did I take the BP tablet before lunch?`],
  ['odd', `Did I take the BP tablet this week?|Did I take the BP tablet last week?|Did I take the BP tablet the other day?|Did I take the BP tablet on Wednesday?|Did I take the BP tablet yesturday?|Did I take the BP tablet on 5/12?|Did I take the BP tablet since Monday?|Did I take the BP tablet a few days ago?|Did I take the BP tablet on Tuesday the 21st?|Did I take the BP tablet tomorrow?|Did I take the BP tablet the day before?|Did I take the BP tablet every day?|Did I take the BP tablet at the weekend?|Did I take the BP tablet in November?|Did I take the BP tablet on Diwali?|Did I take the BP tablet on Tuesdays?|pichle hafte BP ki goli li kya?|is hafte BP ki goli li kya?|gata varam BP tablet vesukunnana?|pona vaaram BP mathirai saptena?|¿Tomé la pastilla BP esta semana?|¿Tomé la pastilla BP el otro día?|Tomei o comprimido BP na semana passada?|Ai-je pris le comprimé BP cette semaine ?|Ai-je pris le comprimé BP l'autre jour ?|Habe ich die BP Tablette diese Woche genommen?|Habe ich die BP Tablette neulich genommen?|Ho preso la compressa BP questa settimana?|Ho preso la compressa BP l'altro giorno?|Did I take the BP tablet the night before last?|Did I take the BP tablet Tuesday before last?|Did I take the BP tablet last Tuseday?`],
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
    for (const d of days) if (d === WED) assert.match(line, /^(?:today|aaj|hoy|hoje|aujourd.hui|heute|oggi)|(?:Today|Aaj|Heute):/i, `${words}: ${line}`); else assert.ok(named(line, d), `${words}: ${line}`);
    const yes = days.length === 1 && days[0] === '2026-12-22'; assert.equal(line.includes('09:10'), days.includes('2026-12-22'), `${words}: ${line}`); if (yes) assert.match(line, /: ?(?:yes|haan|sí|sim|oui|ja|sì)\./, `${words}: ${line}`);
  }
  assert.ok(n >= 150, `${n}`);
});
test('the day that is asked for is chosen with a tap, and only that day is answered', async () => {
  const l = life('09:10', BP()); await l.e.say('I have taken the BP tablet.'); l.to('10:00', WED); const t = await l.e.say('Did I take the BP tablet this week?'); assert.equal(t.question!.text, 'Which day do you mean?'); assert.deepEqual(t.question!.options.map((o) => o.label), ['Today', 'Yesterday, Tue 22 Dec', 'Mon 21 Dec']);
  await l.e.run({ do: 'choose', turn: t.id, key: 'd2' }); assert.equal((await l.e.once('turn', { id: t.id })).line, 'Yesterday, Tue 22 Dec: yes. You marked it at 09:10.');
  const on = life('10:00', BP(), undefined, WED); assert.deepEqual((await on.e.say('Did I take the BP tablet on Wednesday?')).question!.options.map((o) => o.label), ['Today', 'Yesterday, Tue 22 Dec', 'Mon 21 Dec', 'Wed 16 Dec'], 'on a Wednesday it can be two');
});
test('a reader that writes "today", or a week, does not overrule the words', async () => {
  const words = 'Hey so tell me honestly did I end up having taken that BP tablet';
  for (const [rest, day, want] of [[' on Monday, I wonder', 'today', /^Mon 21 Dec: /], [' some week, I wonder', 'today', undefined], [' then, I wonder', 'this-week', undefined], [', I wonder', 'yesterday', /^Yesterday, Tue 22 Dec: /], [', I wonder', 'today', /^Today: /]] as const) {
    const l = life('10:00', BP(), { day }, WED); await l.e.run({ do: 'connect', source: 'model', on: true }); const t = await l.e.say(words + rest); if (want) assert.match(t.line ?? '', want, rest); else assert.equal(t.question?.text, 'Which day do you mean?', rest);
  }
});
test('two a day: the hour stands beside the day, and the part of the day that was said chooses', async () => {
  const l = life('08:11', TWO()); await l.e.say('took my metformin'); l.to('21:00');
  assert.equal(await l.line('Did I take metformin?'), 'Today, 08:00: marked at 08:11. Today, 20:00: not marked. I cannot tell whether you took what is not marked.');
  for (const words of ['Did I take metformin this morning?', 'Did I take metformin at 8 am?']) assert.equal(await l.line(words), 'Today, 08:00: yes. You marked it at 08:11.', words);
  l.to('10:00', WED); assert.equal(await l.line('Did I take metformin yesterday morning?'), 'Yesterday, Tue 22 Dec, 08:00: yes. You marked it at 08:11.'); assert.equal(await l.line('Did I take metformin last night?'), `Yesterday, Tue 22 Dec, 20:00: it is not marked. ${CANNOT}`);
});
test('a dose of the night is found from both days, and says its own date', async () => {
  const l = life('00:40', medicine('BP tablet', '00:30'), undefined, WED); await l.e.say('took the BP tablet'); assert.equal(await l.line('Did I take the BP tablet?'), 'Wed 23 Dec: yes. You marked it at 00:40.');
  l.to('12:00', WED); assert.equal(await l.line('Did I take the BP tablet?'), 'Today: yes. You marked it at 00:40.'); assert.match((await l.line('Did I take the BP tablet last night?'))!, /Yesterday, Tue 22 Dec, 00:30: not marked\. Today, 00:30: marked at 00:40\./);
});
test('"Did I miss it?" is not answered with yes, and "when" is answered with the last one', async () => {
  const l = life('09:10', [...BP(), ...THYROID()]); await l.e.say('I have taken the BP tablet.'); l.to('10:00', WED);
  for (const words of ['Did I miss the BP tablet yesterday?', 'Did I forget the BP tablet yesterday?']) assert.equal(await l.line(words), 'Yesterday, Tue 22 Dec: marked at 09:10.', words);
  assert.equal(await l.line('When did I last take the BP tablet?'), 'The last one that is marked: yesterday, Tue 22 Dec, 09:10.'); assert.equal(await l.line('When did I last take the thyroid tablet?'), `None is marked. ${CANNOT}`);
});
test('one thing told and one asked in a sentence: both are read, or the sentence stands in every answer', async () => {
  const read = 'BP tablet, 09:00: taken. Thyroid tablet, today: it is not marked. I cannot tell whether you took it.';
  for (const words of ['I have taken the BP tablet, did I take the thyroid one?', 'I have taken the BP tablet. Did I take the thyroid tablet?', 'Did I take the thyroid tablet? I have taken the BP tablet.', 'I have taken the BP tablet but did I take the thyroid one?']) { const l = life('09:40', [...BP(), ...THYROID()]); assert.equal(await l.line(words), read, words); assert.equal(l.taken(), 1, words); assert.equal(await l.line('Did I take the BP tablet?'), 'Today: yes. You marked it at 09:40.', words); }
  // Not read: nothing is marked, and no answer about either of the two leaves the sentence out. Also a "yes", and also on the next day.
  for (const words of ['I think I have taken the BP tablet, but did I take the thyroid one?', 'finally swallowed that BP tablet did I take the thyroid one?', 'popped the BP tablet or was that the thyroid one?']) {
    const l = life('09:40', [...BP(), ...THYROID()]), said = `You said at 09:40: “${words}” I have not read that. `; assert.equal((await l.e.say(words)).state, 'kept', words); assert.equal(l.taken(), 0, words);
    for (const ask of ['Did I take the BP tablet?', 'Did I take the thyroid tablet?']) assert.equal(await l.line(ask), `${said}Today: it is not marked. ${CANNOT}`, `${words} ${ask}`);
    await l.e.say('took the BP tablet'); assert.equal(await l.line('Did I take the BP tablet?'), `${said}Today: yes. You marked it at 09:40.`, words);
    l.to('10:00', WED); assert.match((await l.line('Did I take the BP tablet yesterday?'))!, /^You said at 09:40 \(yesterday, Tue 22 Dec\): .+ Yesterday, Tue 22 Dec: yes\./, words); assert.equal(await l.line('Did I take the BP tablet?'), `Today: it is not marked. ${CANNOT}`, 'and says nothing about today');
  }
  // It names one and speaks of the other too.
  const l = life('09:40', [...BP(), ...THYROID()]); await l.e.say('swallowed the thyroid tablet somehow and the other one too'); assert.match((await l.line('Did I take the BP tablet?'))!, /^You said at 09:40: /);
  // A question alone says nothing about a tablet.
  const q = life('09:40', BP()); await q.e.say('is the BP tablet the white thing in the drawer?'); assert.equal(await q.line('Did I take the BP tablet?'), `Today: it is not marked. ${CANNOT}`);
});
test('a day without a dose says so, and somebody else\'s question goes another way', async () => {
  const weekly = medicine('BP tablet', '09:00', { rule: { freq: 'week', on: [1], from: '2026-12-07', at: '09:00' } }), l = life('10:00', weekly, undefined, WED); assert.equal(await l.line('Did I take the BP tablet yesterday?'), `Yesterday, Tue 22 Dec: nothing is marked, and no dose was due. ${CANNOT}`);
  for (const words of ['Did I buy the BP tablet yesterday?', 'Did I take the bus yesterday?', 'Can I take the BP tablet with milk?']) assert.doesNotMatch((await l.line(words)) ?? '', /marked/, words);
});
