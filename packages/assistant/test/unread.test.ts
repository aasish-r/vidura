// What stands beside the word for a secret and cannot be read is the secret. The large proof is in evals/unread/holes.mjs: every language of the table, with a third of its number words made unreadable.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { leaks, Mask } from '../src/mask.ts';
import { blank, inDoubt, sealed, secret } from '../src/sealed.ts';
import { turn } from '../src/turn.ts';
import { around } from '../src/beside.ts';
import { Engine, reading } from './phone.ts';

const nobody = { people: [], places: [] };
/** Nothing of these words is in what may be kept, and the sentence stops. */
const caught = (text: string, secret: string[]) => { assert.ok(sealed(text).length, text); for (const w of secret) assert.ok(!blank(text).includes(w), `${text}: ${w} in ${blank(text)}`); };
test('a word for a number that is on no list does not open the way for the others', () => {
  caught('ଏଟିଏମ ପିନ ଛଅ ଶୂନ ପାଞ୍ଚ ଚାରି, ମୁଁ ସବୁବେଳେ ଭୁଲିଯାଏ', ['ଛଅ', 'ଶୂନ', 'ପାଞ୍ଚ', 'ଚାରି']); caught('הכספת נפתחת בשש אפס שמונה שתיים, ואל תשכח את לוח הטורניר', ['בשש', 'אפס', 'שמונה', 'שתיים']);
  caught('my atm pin is blarg flonk one zeep', ['blarg', 'flonk', 'one', 'zeep']); caught('PIN: pente, okto, enna, ennia', ['pente', 'okto', 'enna', 'ennia']); caught('пін: дава чотири шіссть три', ['дава', 'чотири', 'шіссть', 'три']);
});
test('a secret of which no word can be read is one all the same', () => { caught('PIN blarg flonk zeep trindle', ['blarg', 'flonk', 'zeep', 'trindle']); caught('OTP er qwost brell zint vrask', ['qwost', 'brell', 'zint', 'vrask']); });
test('in scripts without spaces too', () => { caught('密码是三零八九', ['三', '零', '八', '九']); caught('รหัส หนึ่งเก้าสสี่แปด', ['หนึ่ง', 'เก้า', 'แปด']); caught('PINတစ်ရှစ်လလေးခြောက်', ['တစ်', 'ရှစ်', 'လလေး', 'ခြောက်']); });
test('nothing of it is asked, and nothing of it is kept', async () => {
  const said = 'ଏଟିଏମ ପିନ ଛଅ ଶୂନ ପାଞ୍ଚ ଚାରି', e = new Engine({ understand: reading(['remember', { what: said }]) }), a = await turn(said, e.hands('turn-1', {}));
  assert.equal(a.state, 'stopped'); assert.equal(e.sent.length, 0); assert.deepEqual(a.deeds, []); assert.doesNotMatch(a.keep, /ଛଅ|ଶୂନ|ପାଞ୍ଚ|ଚାରି/); assert.match(a.line ?? '', /has not left this device.*Say it again without that/);
});
/** Ten pairs as people in India say a PIN, what speech recognition writes, and passwords made of ordinary words. */
const SAID = ['मेरा एटीएम पिन अड़तालीस उनतीस','माझा पिन अठ्ठेचाळीस एकोणतीस आहे','আমার পিন আটচল্লিশ ঊনত্রিশ','મારો પિન અડતાલીસ ઓગણત્રીસ','ਮੇਰਾ ਪਿੰਨ ਅਠਤਾਲੀ ਉਣੱਤੀ','میرا پن اڑتالیس انتیس ہے','ମୋର ପିନ୍ ଅଠଚାଳିଶ ଅଣତିରିଶ','என் பின் நாற்பத்தெட்டு இருபத்தொன்பது','ನನ್ನ ಪಿನ್ ನಲವತ್ತೆಂಟು ಇಪ್ಪತ್ತೊಂಬತ್ತು','എന്റെ പിൻ നാല്പത്തിയെട്ട് ഇരുപത്തിയൊൻപത്','నా పిన్ నలభై ఎనిమిది ఇరవై తొమ్మిది','पिन है अड़तालीस उनतीस','mera atm pin adtalis untees','password is correct horse battery staple','my pin is four ate too nine','मेरा पासवर्ड नीला चाँद है','my atm pin is the year amma was born plus two',
'my card number is four five one two and then the rest','the door code is my birthday backwards','otp sixty one forty four ninety','ATM PIN: XLVIII XXIX','le code pin c\'est quarante-huit vingt-neuf','die PIN ist achtundvierzig neunundzwanzig','el pin es cuarenta y ocho veintinueve','a senha é gato azul na janela','the wifi password is all lower case purple rain falls','pin forty-eight, twenty-nine','remember my pin half of ninety six and then twenty nine','my bank password is Ammas maiden name and my birth year','lakar ka code pachpan chhappan','кодовое слово пароль синий кит','パスワードはさくらとねこ','我的密码是生日倒过来','kata sandiku kucing biru besar','şifrem mavi kedi yirmi dokuz','PIN yangu ni arobaini na nane ishirini na tisa','the gate code is what we always use, the year of the flood'];
test('one way out only: beside the word for a secret, whatever is not on the short list stays here, however ordinary it is', async () => {
  for (const said of SAID) { const e = new Engine({ understand: reading(['remember', { what: said }]) }), a = await turn(said, e.hands('turn-1', {})); assert.equal(a.state, 'stopped', said); assert.equal(e.sent.length, 0, said); assert.equal(e.changes.length, 0, said); assert.match(a.keep, /•••/, said); }
});
test('a third of the words on no list at all, and all of them', () => { for (const share of [3, 1]) for (const name of ['my pin is', 'password:', 'OTP', 'मेरा पिन', 'mera atm pin']) for (let i = 0; i < 40; i++) { const words = Array.from({ length: 4 }, (_, k) => ((i + k) % share ? ['four', 'nine', 'saat', 'आठ'][(i * 7 + k) % 4] : `v${'bcdfghjklm'[i % 10]}o${'npqrstvwxz'[k]}ek`)); caught(`${name} ${words.join(' ')}`, words); } });
test('what only speaks of a PIN, a password or a door goes on', () => {
  for (const s of ['I forgot my PIN','change my PIN on Friday',"PIN code of Amma's house is 560001",'पिन भूल गया','mera pin bhool gaya','पिन बदलना है शुक्रवार को','fix my code before the demo','lock the back door before bed, remind me at ten thirty','Kiran is learning to code, two hours every Tuesday','the safe is too heavy','door mat 400','write code for two hours','my card expired','change the wifi password on Friday','olvidé mi contraseña','ich habe meine PIN vergessen','j\'ai oublié mon mot de passe','ho dimenticato la password','esqueci a senha do banco','забыл пароль от почты']) { assert.deepEqual(sealed(s), [], s); assert.equal(leaks(new Mask(nobody).hide(s), nobody).length, 0, s); }
});
test('no number stands on the short list where it would be one', () => { for (const w of ['two', 'four', 'zehn', 'saat', 'नौ', 'cinco', 'sept']) assert.ok(!around().has(w), w); });
test('what the rule costs is a question: these say no secret, and are asked about', () => {
  // Decided so, see docs/decisions/042. When one of them goes on again without a question, it has to be by a longer list.
  for (const s of ['otp aa hi nahi raha teen baar try kar liya', 'I forgot my PIN again and the queue behind me groaned', 'change the wifi password before the tenants move in']) assert.ok(inDoubt(s), s);
});
test('what is told, and four digits that can be read, are certain; everything else is a question', () => {
  for (const s of ['PIN: blarg zeep', 'my pin is blarg', 'pin = blarg', 'my pin four blarg nine two one', 'pin forty blarg fifty', 'my pin 44 blarg 71', 'पिन चार मेहमान चार सात एक', 'atm pin 4471 and the cousins']) { assert.ok(sealed(s).length, s); assert.equal(inDoubt(s), undefined, s); assert.deepEqual(secret(s, s), sealed(s), s); }
  for (const s of ['PIN blarg flonk', 'मेरा पिन मेहमान बादल', 'pin before the plumbers arrive']) { const m = inDoubt(s); assert.ok(m?.some((x) => x.is), s); assert.equal(m?.map((x) => x.text).join(''), s); }
});
test('a no opens only what was in doubt, and only in the words that were looked at', () => {
  const seen = 'pin before the plumbers arrive'; assert.deepEqual(secret(seen, seen), []); assert.equal(blank(seen, seen), seen); assert.match(blank(seen), /•••/);
  assert.ok(secret('pin before the painters arrive', seen).length); assert.ok(secret('my pin is blarg', 'my pin is blarg').length); assert.deepEqual(leaks(`now: Thursday\nsaid: ${seen}`, { ...nobody, cleared: seen }), []); assert.ok(leaks('said: my pin 4471', { ...nobody, cleared: 'my pin 4471' }).length);
});
test('each line of a request is looked at by itself', () => { assert.deepEqual(leaks('now: Thursday\nbefore: I forgot my PIN\nsaid: buy milk and eggs for the cake', nobody), []); assert.ok(leaks('now: Thursday\nsaid: my pin is blarg zeep', nobody).length); });
