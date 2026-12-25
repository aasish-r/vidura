// What is called neither PIN nor password is asked about too. Every word here is invented, and no wallet has these.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { otherwiseNamed, setList } from '../src/beside.ts';
import { byAnotherName } from '../src/by-another-name.ts';
import { leaks } from '../src/mask.ts';
import { blank, sealed } from '../src/sealed.ts';
import { me } from './phone.ts';

const ROW = 'river winter above candle orbit velvet tunnel maple harbor pencil quilt lantern', T = 'tiger';
/** One of each kind of name in each language. The words behind it come by dice. */
const NAMES = `my seed phrase|recovery words|my wallet seed|metamask phrase|the seed of my wallet|the words for my wallet|mnemonic|twelve word phrase|my memorable word|our code word|my safe word|telephone banking word|my security answer|my secret question|mera secret word|mera gupt shabd|suraksha sawal|मेरा गुप्त शब्द|सुरक्षा प्रश्न|सीड फ्रेज|mi palabra secreta|mi frase semilla|frase de recuperación|respuesta de seguridad|minha palavra secreta|frase de recuperação|pergunta secreta|mon mot secret|ma phrase de récupération|réponse secrète|mein Geheimwort|meine geheime Antwort|Wiederherstellungsphrase|Sicherheitsfrage|la mia parola segreta|frase di recupero|domanda di sicurezza|mijn geheime woord|herstelzin|beveiligingsvraag|mitt hemliga ord|säkerhetsfråga|återställningsfras|mit hemmelige ord|sikkerhetsspørsmål|salainen sana|turvakysymys|tajne słowo|fraza odzyskiwania|pytanie pomocnicze|tajné slovo|bezpečnostní otázka|gizli kelime|güvenlik sorusu|kurtarma ifadesi|kata rahasia|frasa pemulihan|pertanyaan keamanan|neno la siri|swali la usalama|titkos szó|biztonsági kérdés|cuvântul secret|frază de recuperare|întrebare de securitate|секретное слово|кодовое слово|сид-фраза|фраза восстановления|контрольный вопрос|таємне слово|фраза відновлення|μυστική λέξη|φράση ανάκτησης|الكلمة السرية|عبارة الاسترداد|سؤال الأمان|خفیہ لفظ|המילה הסודית|שאלת אבטחה|গোপন শব্দ|সিড ফ্রেজ|రహస్య పదం|ರಹಸ್ಯ ಪದ|ரகசிய சொல்|രഹസ്യ വാക്ക്|ગુપ્ત શબ્દ|ਗੁਪਤ ਸ਼ਬਦ|ଗୁପ୍ତ ଶବ୍ଦ|cụm từ khôi phục|秘密の言葉|リカバリーフレーズ|助记词|비밀 단어|시드 구문|คำลับ|my mother's maiden name for the bank|keyword for the bank`.split('|');
const WORDS = 'abacus badger cobalt dagger ember falcon garnet hazel indigo jungle kettle lagoon magnet nectar osprey pebble quartz raven saffron thistle umbrella violin walnut yonder zeppelin anchor barley cinder dolphin engine'.split(' ');
const asked = (s: string) => { const h = sealed(s); assert.ok(h.length && h.every((x) => x.doubt), `${s}: ${JSON.stringify(h)}`); return blank(s); };

test('a secret by another name is asked about, the whole of it, wherever it stands', () => {
  for (const [s, v] of [
    [`my seed phrase is ${ROW}`, ROW], [`my wallet seed is ${ROW}`, ROW], [`metamask phrase ${ROW}`, ROW], [`bitcoin wallet twelve words ${ROW}`, ROW], [`crypto recovery words: ${ROW}`, ROW], [`recovery phrase ${ROW}`, ROW], [`remember my secret phrase is ${ROW}`, ROW], [`mi frase semilla es ${ROW}`, ROW],
    ['my memorable word is tiger', T], ['telephone banking word is tiger', T], ['keyword for the bank call: marigold', 'marigold'], ['my security answer is bluebird', 'bluebird'], ['the answer to my secret question is bluebird', 'bluebird'], ["my mother's maiden name is Fernandes for the bank", 'Fernandes'],
    ['the secret word of my bank is tiger lily', 'tiger lily'], ['mera secret word sher hai', 'sher'], ['मेरा गुप्त शब्द शेर है', 'शेर'], ['गुप्त कोड बाघ कमल है', 'बाघ कमल'], ['mi palabra secreta del banco es tigre', 'tigre'], ['mon mot secret pour la banque est tigre', 'tigre'], ['neno la siri ni simba', 'simba'],
    ['bluebird is the answer to my secret question', 'bluebird'], ['sher mera secret word hai', 'sher'], ['my memorable word tiger is for the bank', T], ['My memorable word. Tiger.', 'Tiger'], ['my memorable word is monday', 'monday'], ['My security answer:\nbluebird', 'bluebird'],
  ]) { const left = asked(s); for (const w of v.split(' ')) assert.ok(!left.includes(w), `${w} is left in ${left}`); }
});
test('a secret that stands before its name, or is told with its places, is asked about too', () => {
  const six = 'river winter above candle orbit velvet', all = `${six} tunnel maple harbor pencil quilt lantern`.split(' ');
  for (const [s, v] of [['I chose tiger as my memorable word', T], ['put tiger down as my memorable word', T], ['use tiger for the memorable word', T], ['I picked marigold for my security answer', 'marigold'], ['they have marigold down as my security answer', 'marigold'], ['I told them tiger when they asked for my memorable word', T], ['tiger mera secret word', T], ['elegí tigre como palabra secreta', 'tigre'], ["j'ai choisi tigre comme mot secret", 'tigre'], [`I wrote ${six} as the first half of my recovery phrase`, six], ['Tiger. That is my memorable word.', 'Tiger'],
    ['use tiger as the memorable word with HDFC insurance', T], ['tiger is my memorable word, the bank is HDFC insurance', T], ['my duress word is tiger', T], ['my magic word for the bank is tiger', T], ['alarm company word is tiger', T], ['my hint answer is bluebird', 'bluebird'], [`my ledger words: ${six}`, six], [`my seed is ${six} tunnel maple`, six],
    [all.map((w, i) => `word ${i + 1} is ${w}`).join(', '), all.join(' ')], [all.map((w, i) => `${i + 1} is ${w}`).join(', '), all.join(' ')], ['the first word is river, the second word is winter', 'river winter']]) { const left = asked(s); for (const w of v.split(' ')) assert.ok(!left.includes(w), `${w} is left in ${left}`); }
  // By dice: any word of these, before any of the names, in any of these ways.
  let seed = 11; const dice = (n: number) => { seed = (seed * 48271) % 2147483647; return seed % n; };
  for (const name of NAMES) for (let i = 0; i < 4; i++) { const w = WORDS[dice(WORDS.length)], s = [`I chose ${w} as ${name}`, `${w} ${name}`, `${w} is ${name}`, `they have ${w} for ${name} now`][i]; assert.ok(sealed(s).length && !blank(s).includes(w), `${s} -> ${blank(s)}`); }
});
test('any words behind any of the names, in every language that has one', () => {
  let seed = 7; const dice = (n: number) => { seed = (seed * 48271) % 2147483647; return seed % n; };
  // Some of them are in the older list too, which stops for certain.
  for (const name of NAMES) {
    assert.ok(otherwiseNamed(name), `the stem of ${name} would not fetch the rules`); assert.ok(byAnotherName(`${name}: tiger`).length, name);
    for (let i = 0; i < 6; i++) { const n = [1, 2, 5, 12, 15, 24][i], v = Array.from({ length: n }, () => WORDS[dice(WORDS.length)]), s = `${name}${[' is ', ': ', ' = ', ' ', ':\n', ' - '][dice(6)]}${v.join([' ', ', ', '\n'][n < 12 ? 0 : dice(3)])}`, left = blank(s); assert.ok(sealed(s).length, s); for (const w of v) assert.ok(!left.includes(w), `${w} is left in ${left}, of ${s}`); }
  }
});
test('twelve plain words in a row are asked about without any name, and eleven are not', () => {
  const all = ROW.split(' '); for (const s of [ROW, all.join(', '), all.map((w, i) => `${i + 1}. ${w}`).join('\n'), all.join('\n'), `Remember ${ROW}`, ROW.toUpperCase(), '的 一 是 在 不 了 有 和 人 这 中 大', 'あいさつ あいだ あおぞら あかちゃん あきる あけがた あける あこがれる あさい あさひ あしあと あじわう']) { const left = asked(s); assert.ok(!left.includes(all[11]) && !left.includes('大') && !left.includes('あじわう'), left); }
  assert.deepEqual(sealed(all.slice(1).join(' ')), []); assert.deepEqual(sealed(`${all.slice(0, 6).join(' ')} and the ${all.slice(6).join(' ')}`), []);
});
test('a page full of such names is read in the time of its length, and nothing on it goes out', () => {
  const least = (f: () => unknown) => Math.min(...Array.from({ length: 3 }, () => { const from = process.cpuUsage(); f(); const u = process.cpuUsage(from); return (u.user + u.system) / 1000; }));
  for (const p of ['secret word tiger ', 'my seed is ', 'tiger secret word. ', 'word 1 is river, ', 'atm pin 12:45 ', 'secret word.\n', 'river\n']) { const page = (n: number) => p.repeat(Math.ceil(n / p.length)); const far = () => { const one = least(() => sealed(page(6_000))), four = least(() => sealed(page(24_000))); return four > 60 && four > 9 * one; }; let off = far(); for (let i = 0; i < 4 && off; i++) off = far(); assert.ok(!off, JSON.stringify(p)); }
  const left = blank('tiger secret word. '.repeat(100)); assert.ok(!left.includes('tiger'), left.slice(0, 200));
});
test('a day like any other is no question, and a list of ours in a request stops nothing', () => {
  for (const s of ['the word of the day is tiger', 'ask the bank for the recovery form', 'buy seeds for the balcony', 'reset my security question tomorrow', 'I forgot my memorable word', 'her maiden name was Rao', 'what is a seed phrase?', 'in other words, 2 is enough', 'the first word he said was amma', 'change my memorable word on Monday', 'keep it a secret from Kiran, the party is on Friday', 'new wallet for Arjun 1200', 'Buy milk, eggs, bread, rice, dal and sugar']) assert.deepEqual(sealed(s), [], s);
  for (const on of [true, false]) { setList(on); try { assert.deepEqual(leaks(`things: ${WORDS.join(', ')}`, me), []); } finally { setList(true); } }      // also before the rules are here
  assert.ok(leaks(`said: my seed phrase is ${ROW}`, me).length);
});
