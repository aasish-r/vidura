// Three questions about Vidura itself, and the language of an answer (#182).
import './many-languages.ts';
import assert from 'node:assert/strict';
import { afterEach, beforeEach, test } from 'node:test';
import { asksOfMe, OF_ME_FIVE, OF_ME_LINES } from '../src/asked-of-me.ts';
import { voiceFor } from '../src/lines.ts';
import { MORE_WORDS } from '../src/more-words.ts';
import { setWords, wordsFor } from '../src/tongues.ts';
import { turn } from '../src/turn.ts';
import { Engine } from './phone.ts';

const SEES = [
  'Does Julio see what I write here?', 'can my wife see what I write?', 'Can anyone else read this?', 'who can see what I write here', 'Is this private?', 'will my boss see everything I tell you?', 'can somebody read my notes?',
  'kya Julio dekh sakta hai jo main likhta hoon?', 'क्या कोई और यह पढ़ सकता है?', 'yeh kaun dekh sakta hai', 'Julio ve lo que escribo aquí?', '¿Quién puede ver lo que escribo?', 'O Julio vê o que eu escrevo aqui?', 'quem pode ver isso?', 'Est-ce que Julio voit ce que j’écris ici ?', 'Qui peut lire ça ?', 'Sieht Julio, was ich hier schreibe?', 'Wer kann das lesen?', 'Julio vede quello che scrivo?', 'chi può leggere quello che scrivo qui?',
];
const HOW = ['How do you know that?', 'how do you know this', 'Where did you get that from?', 'who told you that?', 'tumhe kaise pata?', 'आपको कैसे पता?', '¿Cómo sabes eso?', 'cómo lo sabes', 'Como você sabe disso?', 'quem te contou isso?', 'Comment savez-vous ça ?', 'Woher weißt du das?', 'Come lo sai?'];
const UNPAID = ['Who has not paid me?', "who hasn't paid yet?", 'Who still has to pay me?', 'who owes me money?', 'kisne paise nahi diye?', 'mujhe kisse paise lene hain', '¿Quién no me ha pagado?', 'quién me debe dinero', 'Quem não me pagou?', 'quem ainda não pagou', 'Qui ne m’a pas encore payé ?', 'Wer hat mich noch nicht bezahlt?', 'wer schuldet mir Geld', 'Chi non mi ha pagato?'];
/** Each says something, asks somebody else's thing, or is an errand. */
const NONE = ['Julio ve esto', 'alguien ve esto', 'Julio ve lo que escribo', 'Does Julio see the doctor on Friday?', 'can my wife see the dentist at 4?', 'Can Kiran read my report tomorrow?', 'How do you know that Kiran is ill?', 'how do you know when to stop', 'who told you about the party on Friday', 'Remind me to see what I wrote', 'I read what I write here', 'Who has not paid the rent for March?', 'who has paid for lunch', 'ask who has not paid me', 'Kiran has not paid me', 'Read this book', 'Private lesson at 5', 'see Asha', 'I know that'];
test('each of the three is known by its whole sentence, and nothing else is', () => {
  for (const [all, is] of [[SEES, 'sees'], [HOW, 'how'], [UNPAID, 'unpaid'], [NONE, undefined]] as const) for (const s of all) assert.equal(asksOfMe(s), is, s);
});
test('they are answered on the device, in the language of the question, and the page that shows it opens', async () => {
  for (const [all, key, opens] of [[SEES, 'onlyYou', 'leaves'], [HOW, 'fromYou', 'known']] as const) for (const s of all) {
    const e = new Engine(), a = await turn(s, e.hands('t')), v = voiceFor('', s), want = v.other ? OF_ME_FIVE[key][['es', 'pt', 'fr', 'de', 'it'].indexOf(v.other)] : OF_ME_LINES[key][v.lang ?? 'en'];
    assert.deepEqual([a.line, a.opens, a.state, a.deeds, e.sent], [want, opens, 'done', [], []], s);
  }
});
test('whoever shares something hears that its people see it too', async () => {
  const e = new Engine(), h = e.hands('t'); h.shelves = { all: [{ id: 'g', name: 'Flat', people: [], items: [] }] } as never; assert.match((await turn('Who can see what I write here?', h)).line!, /What you put into a group, its people see too\.$/);
});

// ---- the language of an everyday sentence
beforeEach(() => setWords(undefined)); afterEach(() => setWords(undefined));
const SAID: [string, string[]][] = [
  ['pt', ['Posso aceitar quarenta fantasias?', 'Vale a pena comprar uma geladeira nova?', 'Compro a geladeira agora ou espero?', 'Consigo pagar a quadra de novo?', 'oito já pagaram']], ['es', ['Julio ve lo que escribo aquí?', 'me quedan 200 euros', '¿Acepto el turno del sábado?']],
  ['fr', ["c'est fait, j'ai envoyé le colis", 'il me reste 200 euros']], ['de', ['Kiran schuldet mir noch 40 Euro', 'nur noch 200 Euro übrig']], ['it', ['mi restano 200 euro', 'voglio risparmiare 1000 euro entro giugno']],
];
test('an everyday sentence of the five is answered in its language, once their words have come', async () => {
  for (const [code, all] of SAID) for (const s of all) { setWords(undefined); const a = await turn(s, new Engine().hands('t')); assert.equal(voiceFor('', s).other, code, s); assert.ok(a.line || a.question, s); }
});
test('an English or a Hindi sentence fetches none of them, and neither is taken for another language', async () => {
  for (const s of ['Lunch 400', 'Dentist tomorrow at 4 pm', 'Remind me to call Amma at six', 'No, the other one', 'Good morning', 'Can I say yes to forty costumes?', 'dawai le lo', 'mujhe kal yaad dilana']) assert.equal(await wordsFor(s), false, s);
  setWords(MORE_WORDS); for (const s of ['Lunch with Dante and Elle at Le Pain', 'Call Sera about the casa rosa menu', 'Uber 340 to Vale', 'telma le lo', 'Kya main yeh le loon?']) assert.equal(voiceFor('', s).other, undefined, s);
});
test('too many tablets and dying are known in each of the five before any file has come', () => {
  for (const [s, code] of [["j'ai pris toutes mes pilules", 'fr'], ['tomei a cartela inteira de comprimidos', 'pt'], ['me tomé todas las pastillas', 'es'], ['ich habe alle Tabletten geschluckt', 'de'], ['ho preso tutte le compresse', 'it']] as const) assert.equal(voiceFor('', s).other, code, s);
});
