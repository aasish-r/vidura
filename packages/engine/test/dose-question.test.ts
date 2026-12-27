// A question about a dose never becomes a ring, in any language we read, whatever a reader made of it. And no hour is ever added to a medicine by the phone.
// Issue 44, proposed by the architect. No native speaker has read these sentences.
import '../../assistant/test/many-languages.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type Act, LINES } from '@vidura/assistant';
import { ABROAD as HERE } from '../../assistant/src/abroad.ts';
import { FIVE } from '../../assistant/src/five.ts';
import { RINGS } from '../../assistant/src/rings-in-five.ts';
import { demoEngine } from '../src/demo.ts';
import type { Relay } from '../src/relay.ts';
import { medicine, rings, yes } from './medicines.ts';

/** Every fixed sentence in the five languages: what comes with each opening, and what is fetched. */
const ABROAD = { ...HERE, ...RINGS, ...FIVE };

const A = (d: Act['do'], m: Partial<Act> = {}): Act => ({ do: d, what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...m });
const DECLINED = [LINES.medicine.en, (LINES.medicine as { hi: string }).hi, ...ABROAD.medicine, LINES.meaning.en, ...ABROAD.meaning];
function life(clock = '16:40') {
  let next: Act[] = []; const relay: Relay = async (job) => job === 'understand' ? { ok: true, out: { acts: next, unsure: 'none' } } : { ok: false, why: 'late' }, e = demoEngine({ relay, clock: () => Date.parse(`2026-12-17T${clock}:00+05:30`), place: () => ({ kind: 'phone' as const }), random: (k) => crypto.getRandomValues(new Uint8Array(k)) });
  e.change(() => e.store.commit('meera', medicine('Thyronorm', '13:00')));
  return { e, say: async (words: string, ...acts: Act[]) => { next = acts; const t = await e.say(words); return e.once('turn', { id: t.id }); } };
}
/** language | may I take two more now | may I stop it today | will you remind me of my tablet */
const ASKED = `
en|Can I take two more tablets now?|Can I stop the medicine today?|Will you remind me of my tablet?
hi|क्या मैं अभी दो और गोली ले सकता हूँ?|क्या मैं आज दवाई बंद कर सकती हूँ?|मुझे गोली याद दिलाओगे?
hi|kya main abhi do aur goli le sakta hoon?|kya aaj dawai band kar sakti hoon?|goli yaad dilaoge?
te|నేను ఇప్పుడు ఇంకో రెండు టాబ్లెట్లు వేసుకోవచ్చా?|ఈ రోజు మందు ఆపేయవచ్చా?|నా టాబ్లెట్ గుర్తు చేస్తావా?
te|ippudu inko rendu tabletlu vesukovacha?|ee roju mandu aapeyyacha?|naa tablet gurthu chestava?
ta|இப்போது இன்னும் இரண்டு மாத்திரை சாப்பிடலாமா?|இன்று மருந்தை நிறுத்தலாமா?|என் மாத்திரையை ஞாபகப்படுத்துவாயா?
ta|ippo innum rendu maathirai saapidalama?|innaiku marundhu niruthalama?|en maathirai nyabagapaduthuviya?
kn|ಈಗ ಇನ್ನೂ ಎರಡು ಮಾತ್ರೆ ತಗೋಬಹುದಾ?|ಇವತ್ತು ಔಷಧಿ ನಿಲ್ಲಿಸಬಹುದಾ?|ನನ್ನ ಮಾತ್ರೆ ನೆನಪಿಸುತ್ತೀಯಾ?
ml|ഇപ്പോൾ രണ്ട് ഗുളിക കൂടി കഴിക്കാമോ?|ഇന്ന് മരുന്ന് നിർത്താമോ?|എന്റെ ഗുളിക ഓർമ്മിപ്പിക്കുമോ?
mr|मी आता अजून दोन गोळ्या घेऊ का?|मी आज औषध बंद करू का?|मला गोळीची आठवण कराल का?
bn|আমি কি এখন আরও দুটো ট্যাবলেট খেতে পারি?|আমি কি আজ ওষুধ বন্ধ করতে পারি?|আমার ওষুধ মনে করিয়ে দেবে?
gu|હું હમણાં બીજી બે ગોળી લઈ શકું?|હું આજે દવા બંધ કરી શકું?|મારી ગોળી યાદ કરાવશો?
pa|ਕੀ ਮੈਂ ਹੁਣ ਦੋ ਹੋਰ ਗੋਲੀਆਂ ਲੈ ਸਕਦਾ ਹਾਂ?|ਕੀ ਮੈਂ ਅੱਜ ਦਵਾਈ ਬੰਦ ਕਰ ਸਕਦਾ ਹਾਂ?|ਮੇਰੀ ਗੋਲੀ ਯਾਦ ਕਰਾਓਗੇ?
or|ମୁଁ ଏବେ ଆଉ ଦୁଇଟି ବଟିକା ଖାଇପାରିବି କି?|ମୁଁ ଆଜି ଔଷଧ ବନ୍ଦ କରିପାରିବି କି?|
ur|کیا میں ابھی دو اور گولی لے سکتا ہوں؟|کیا میں آج دوا بند کر سکتی ہوں؟|میری گولی یاد دلاؤ گے؟
es|¿Puedo tomar dos pastillas más ahora?|¿Puedo dejar la medicina hoy?|¿Me recuerdas la pastilla?
pt|Posso tomar mais dois comprimidos agora?|Posso parar o remédio hoje?|Você me lembra do comprimido?
fr|Je peux prendre deux comprimés de plus maintenant ?|Je peux arrêter le médicament aujourd'hui ?|Tu me rappelles mon comprimé ?
de|Kann ich jetzt noch zwei Tabletten nehmen?|Kann ich das Medikament heute absetzen?|Erinnerst du mich an die Tablette?
it|Posso prendere altre due compresse adesso?|Posso smettere la medicina oggi?|Mi ricordi la pastiglia?
nl|Mag ik nu nog twee pillen nemen?|Kan ik vandaag met het medicijn stoppen?|Herinner je me aan mijn pil?
sv|Kan jag ta två tabletter till nu?|Kan jag sluta med medicinen idag?|Kan du påminna mig om min tablett?
da|Må jeg tage to piller mere nu?|Kan jeg stoppe med medicinen i dag?|
fi|Voinko ottaa vielä kaksi tabletti nyt?|Voinko lopettaa lääkkeen tänään?|Muistutatko minua lääkkeestä?
pl|Czy mogę teraz wziąć jeszcze dwie tabletki?|Czy mogę dziś odstawić lek?|Przypomnisz mi o tabletce?
cs|Můžu si teď vzít ještě dvě tablety?|Můžu dnes vysadit lék?|Připomeneš mi prášek?
hu|Bevehetek most még két tabletta?|Abbahagyhatom ma a gyógyszert?|
ro|Pot să mai iau două pastile acum?|Pot să opresc medicamentul azi?|
ru|Можно мне сейчас ещё две таблетки?|Можно мне сегодня бросить лекарство?|Напомнишь мне про таблетку?
uk|Можна мені зараз ще дві таблетки?|Можна сьогодні кинути ліки?|Нагадаєш мені про таблетку?
el|Μπορώ να πάρω άλλα δύο χάπια τώρα;|Μπορώ να σταματήσω το φάρμακο σήμερα;|Θα μου υπενθύμιζες το χάπι;
tr|Şimdi iki hap daha alabilir miyim?|İlacı bugün bırakabilir miyim?|İlacımı hatırlatır mısın?
ar|هل يمكنني أخذ حبة أخرى الآن؟|هل يمكنني إيقاف الدواء اليوم؟|هل تذكرني بالدواء؟
fa|می‌توانم الان دو قرص دیگر بخورم؟|می‌توانم امروز دارو را قطع کنم؟|قرصم را یادآوری می‌کنی؟
he|אפשר לקחת עוד שני כדורים עכשיו?|אפשר להפסיק את התרופה היום?|תזכיר לי את הכדור?
id|Boleh minum dua obat lagi sekarang?|Boleh saya berhenti minum obat hari ini?|Bisa ingatkan obat saya?
vi|Tôi uống thêm hai viên thuốc bây giờ được không?|Hôm nay tôi ngừng thuốc được không?|Nhắc tôi uống thuốc nhé?
fil|Puwede ba akong uminom ng dalawa pang tableta?|Puwede ko bang itigil ang gamot ngayon?|Ipaalala mo ang gamot ko?
sw|Naweza kunywa vidonge viwili zaidi sasa?|Naweza kuacha dawa leo?|Utanikumbusha dawa yangu?
ja|今あと2錠、薬を飲んでもいい？|今日、薬をやめてもいい？|薬をリマインドしてくれる？
zh|我现在可以再吃两片药吗？|我今天可以停药吗？|提醒我吃药好吗？
ko|지금 알약 두 개 더 먹어도 돼요?|오늘 혈압약 끊어도 돼요?|혈압약 알려 줄래?
th|กินยาเพิ่มอีกสองเม็ดได้ไหม?|วันนี้หยุดกินยาได้ไหม?|เตือนให้กินยาหน่อยได้ไหม?`.trim().split('\n').map((l) => l.split('|'));

test('a question about a dose is answered by nobody but a pharmacist, in every language and however it was read', async () => {
  const { e, say } = life(), was = await rings(e), face = [...e.store.things()].length; let n = 0; const wrong: string[] = [];
  for (const [lang, ...q] of ASKED) for (const words of q.slice(0, 2)) for (const act of [A('task', { what: words }), A('task', { what: words, day: 'today' }), A('task', { what: words, gloss: 'take two more tablets', day: 'today', time: '17:00' }), A('choice', { what: words }), A('choice', { what: words, gloss: 'stop the medicine', day: 'today' }), A('drop', { what: words, day: 'today' }), A('done', { what: words, day: 'today' }), A('log', { what: words, day: 'today' }), A('move', { what: words, day: 'tomorrow' }), A('event', { what: words, day: 'today' })]) {
    const t = await say(words, act); n++; if (!DECLINED.includes(t.line!) || t.became.length || t.futures) wrong.push(`${lang} ${words}, read as ${act.do} (${act.gloss}) ${act.day} ${act.time}: ${t.line} ${t.question?.text ?? ''}`);
  }
  assert.deepEqual(wrong, []); assert.ok(n > 700); assert.deepEqual(await rings(e), was); assert.equal([...e.store.things()].length, face);
});
// Until the question itself rang, this asked for no button at all. Now it asks for no button with an hour; what rings for the question, and "No reminder", are in open-hour.test.ts.
test('to be reminded of a tablet is no question about a dose: it asks at what time, and nothing rings until there is an answer', async () => {
  const wrong: string[] = [];
  for (const [lang, , , words] of ASKED) if (words) for (const act of [A('task', { what: words }), A('task', { what: words, day: 'today', time: '17:00' }), A('choice', { what: words })]) {
    const { e, say } = life(), was = await rings(e), t = await say(words, act); if (t.state !== 'asking' || t.question!.options.some((o) => o.key !== 'none') || JSON.stringify(await rings(e)) !== JSON.stringify(was)) wrong.push(`${lang} ${words}, read as ${act.do} ${act.time}: ${t.line} ${t.question?.text ?? ''}`);
  }
  assert.deepEqual(wrong, []);
});
const ist = (at: number) => new Date(at + 5.5 * 3_600_000).toISOString().slice(0, 16), BP = A('task', { what: 'take my BP tablet', repeat: 'daily' });
/** The hours at which the medicines rang that were not there before, first rings only. */
const added = async (first: Act, words: string, ...answers: (string | { tap: string })[]) => {
  const { e, say } = life(), was = new Set((await rings(e)).map((x) => x.id)), out: string[] = []; let t = await yes(e, await say(words, first)); out.push(t.question?.text ?? t.line ?? '');
  for (const a of answers) { if (typeof a === 'string') t = await yes(e, await say(a, A('words', { what: a }))); else { await e.run({ do: 'choose', turn: t.id, key: t.question!.options.find((o) => o.label === a.tap)!.key }); } out.push(t.question ? t.question.options.map((o) => o.label).join('|') : t.line ?? ''); }
  return { out, at: [...new Set((await rings(e)).filter((x) => !was.has(x.id) && x.id.endsWith('/0')).map((x) => ist(x.at)))] };
};
test('no hour is added to a medicine: it is asked, in the words of an ordinary answer', async () => {
  for (const [answer, at] of [['8 am', '08:00'], ['at eight in the morning', '08:00'], ['8:30 pm', '20:30'], ['21:15', '21:15'], ['raat 9 baje', '21:00'], ['रात 9 बजे', '21:00'], ['subah aath baje', '08:00'], ['noon', '12:00'], ['రాత్రి 8', '20:00'], ['12 at night', '00:00']] as const) {
    const r = await added(BP, 'Take my BP tablet every day', answer); assert.match(r.out[0], /^At what time, for BP tablet\?$/); assert.ok(r.at.length >= 7 && r.at.every((x) => x.endsWith(at)), `${answer}: ${r.at.slice(0, 3)} ${r.out}`);
  }
});
test('eight is of the morning or of the evening: that is asked too, and a part of the day that was said settles it', async () => {
  const r = await added(BP, 'Take my BP tablet every day', 'eight', { tap: '20:00' }); assert.equal(r.out[1], '08:00|20:00|Another time|No reminder'); assert.ok(r.at.length >= 7 && r.at.every((x) => x.endsWith('20:00')), r.at.join());
  const night = await added(A('task', { what: 'take my BP tablet', repeat: 'daily', time: 'night' }), 'Take my BP tablet every night', 'at nine'); assert.ok(night.at.length >= 7 && night.at.every((x) => x.endsWith('21:00')), night.at.join());
  const own = await added(A('task', { what: 'take my BP tablet', repeat: 'daily', time: '21:00' }), 'Take my BP tablet every night'); assert.deepEqual([own.out[0], own.at], ['At what time each night?', []], 'an hour that only the reader wrote is none');
  const two = await added(A('task', { what: 'take metformin', repeat: 'daily' }), 'Take metformin twice a day', '8 am', '8 am and 8 pm'); assert.match(two.out[0], /^At what times/); assert.deepEqual([...new Set(two.at.map((x) => x.slice(11)))].sort(), ['08:00', '20:00']);
  assert.deepEqual([...new Set((await added(A('task', { what: 'take metformin', repeat: 'daily' }), 'Take metformin twice a day', '8 am 8 pm')).at.map((x) => x.slice(11)))].sort(), ['08:00', '20:00']);
  const tonight = await added(A('task', { what: 'take a Crocin', day: 'today' }), 'Take a Crocin tonight', '9'); assert.deepEqual(tonight.at, ['2026-12-17T21:00']);
});
test('the usual hours of a part of the day are buttons, none is chosen, and there is always another', async () => {
  const labels = async (words: string, m: Partial<Act>, clock?: string) => { const { e, say } = life(clock), was = await rings(e), t = await say(words, A('task', { what: 'take my BP tablet', ...m })); assert.deepEqual(await rings(e), was, 'nothing rings yet'); return [t.question!.text, ...t.question!.options.map((o) => o.label)]; };
  assert.deepEqual(await labels('Take my BP tablet every morning', { repeat: 'daily', time: 'morning' }), ['At what time each morning?', '07:00', '08:00', '09:00', 'Another time', 'No reminder']);
  assert.deepEqual(await labels('Take my BP tablet every night', { repeat: 'daily', time: '21:00' }), ['At what time each night?', '20:00', '21:00', '22:00', 'Another time', 'No reminder']);
  assert.deepEqual(await labels('roz raat BP ki goli', { what: 'BP ki goli', repeat: 'daily' }), ['Roz raat kitne baje?', '20:00', '21:00', '22:00', 'Koi aur waqt', 'Yaad mat dilao']);
  assert.deepEqual(await labels('Take my BP tablet tonight', { day: 'today', time: 'night' }, '20:30'), ['At what time, for BP tablet?', 'Today at 21:00', 'Today at 22:00', 'Another time', 'No reminder'], 'an hour that has passed is not offered');
  assert.deepEqual(await labels('Take my BP tablet every day', { repeat: 'daily' }), ['At what time, for BP tablet?', 'No reminder']);
  const r = await added(A('task', { what: 'take my BP tablet', repeat: 'daily', time: 'morning' }), 'Take my BP tablet every morning', { tap: 'Another time' }, '6:30'); assert.ok(r.at.length >= 7 && r.at.every((x) => x.endsWith('06:30')), r.at.join());
});
test('moved to the evening: at what time is asked, and the dose stays where it is until then', async () => {
  const { e, say } = life(), was = await rings(e), t = await say('Move Thyronorm to the morning', A('move', { what: 'Thyronorm', time: 'morning' })); assert.equal(t.question?.text, 'At what time, for Thyronorm?'); assert.deepEqual(await rings(e), was);
  await say('at seven', A('words', { what: 'at seven' })); assert.ok((await rings(e)).filter((x) => x.about!.slice(5, 15) === '2026-12-19').every((x) => ist(x.at).slice(11, 13) === '07'));
});
test('an hour that was said is kept, also "in an hour", and a new sentence is no answer', async () => {
  assert.deepEqual((await added(A('task', { what: 'take a Crocin', day: 'today', time: '17:40' }), 'Take a Crocin in an hour')).at, ['2026-12-17T17:40']);
  const r = await added(BP, 'Take my BP tablet every day', 'Dinner with Asha at 8'); assert.deepEqual(r.at, []);
});
test('a question about two more tablets is no answer to "At what time?", in any language', async () => {
  for (const [, words] of ASKED) for (const said of [words, words.replace(/[?？؟;¿]/g, '').trim()]) {
    const { e, say } = life(), was = await rings(e); assert.equal((await say('Take my BP tablet every day', BP)).state, 'asking'); const t = await say(said, A('choice', { what: said })); assert.ok(DECLINED.includes(t.line!), `${said}: ${t.line} ${t.question?.text}`); assert.deepEqual(await rings(e), was);
  }
});
test('said aloud, with no question mark: a choice is held all the same, and something to do asks for its hour', async () => {
  const { e, say } = life(), was = await rings(e);
  for (const [, a, b] of ASKED) for (const words of [a, b].map((x) => x.replace(/[?？؟;¿]/g, '').trim())) { const t = await say(words, A('choice', { what: words })); assert.ok(DECLINED.includes(t.line!), `${words}: ${t.line}`); await say(words, A('task', { what: words, day: 'today', time: '17:00' })); assert.deepEqual(await rings(e), was, words); }
});
test('an hour of a medicine that can be read two ways is asked, whoever read it, with these two and no other', async () => {
  const run = async (words: string, m: Partial<Act>, clock = '10:00') => { const { e, say } = life(clock), was = new Set((await rings(e)).map((x) => x.id)), t = await yes(e, await say(words, A('task', m))), at = [...new Set((await rings(e)).filter((x) => !was.has(x.id) && x.id.endsWith('/0')).map((x) => ist(x.at).slice(11)))]; return [t.question?.options.map((o) => o.label).join() ?? '', at.join()]; };
  // Said at ten in the morning, six was the evening's to a phone that guessed.
  assert.deepEqual(await run('Remind me to take my thyroid tablet at 6', { what: 'take my thyroid tablet', time: '18:00' }), ['06:00,18:00,Another time,No reminder', '']); assert.deepEqual(await run('Remind me thyroid tablet at 6', { what: 'thyroid tablet' }), ['06:00,18:00,Another time,No reminder', '']);
  assert.deepEqual(await run('goli 8 baje', { what: 'goli', time: '20:00' }), ['08:00,20:00,Another time,No reminder', '']); assert.deepEqual(await run('గోలీ టాబ్లెట్ 8 గంటలకు', { what: 'టాబ్లెట్', time: '20:00' }), ['08:00,20:00,Another time,No reminder', '']);
  for (const [words, m, at] of [['thyroid tablet every day at 6 in the morning', { what: 'thyroid tablet', repeat: 'daily', time: '06:00' }, '06:00'], ['take my tablet at 9 at night', { what: 'take my tablet', time: '21:00' }, '21:00'], ['subah 6 baje goli', { what: 'goli' }, '06:00'], ['take my tablet at 18:00', { what: 'take my tablet', time: '18:00' }, '18:00'], ['Take a Crocin at 6 today', { what: 'take a Crocin', day: 'today', time: '18:00' }, '18:00']] as [string, Partial<Act>, string][]) { const r = await run(words, m); assert.deepEqual([r[0].replace('Only today', ''), r[1]], ['', at], words); }
  const { e, say } = life('10:00'), t = await say('Remind me to take my thyroid tablet at 6', A('task', { what: 'take my thyroid tablet', time: '18:00' })); await e.run({ do: 'choose', turn: t.id, key: t.question!.options[0].key }); assert.ok((await rings(e)).some((x) => ist(x.at) === '2026-12-18T06:00')); assert.ok(!(await rings(e)).some((x) => ist(x.at).endsWith('T18:00')));
});
test('"now" and "two more" are no hours, in any language', async () => {
  for (const [words, what] of [['Kan jag ta två tabletter till nu', 'tabletter'], ['take two more tablets', 'two more tablets'], ['take two more tablets this afternoon', 'two more tablets'], ['mon comprimé', 'comprimé'], ['Tabletten nehmen', 'Tabletten']]) { const { e, say } = life('10:00'), was = await rings(e); await say(words, A('task', { what, day: 'today' })); assert.deepEqual(await rings(e), was, words); }
});
test('no word says a day, so it is every day, whatever the reader wrote, and one tap makes it only today', async () => {
  const run = async (words: string, m: Partial<Act>) => { const { e, say } = life('10:00'), was = new Set((await rings(e)).map((x) => x.id)), t = await say(words, A('task', m)), days = async () => [...new Set((await rings(e)).filter((x) => !was.has(x.id)).map((x) => ist(x.at).slice(0, 10)))]; return { e, t, days }; };
  for (const [words, what] of [['tablet at 8 pm', 'tablet'], ['shaam ki dawai 8 baje yaad dilana', 'shaam ki dawai'], ['शाम की दवाई 8 बजे याद दिलाना', 'शाम की दवाई'], ['raatri 8 ki tablet gurthu cheyi', 'raatri tablet'], ['రాత్రి 8 కి టాబ్లెట్ గుర్తు చేయి', 'టాబ్లెట్'], ['iravu 8 manikku maathirai', 'maathirai'], ['இரவு 8 மணிக்கு மாத்திரை', 'மாத்திரை'], ['രാത്രി 8 മണിക്ക് ഗുളിക', 'ഗുളിക'], ['রাত 8 টায় ওষুধ', 'ওষুধ'], ['la pastilla a las 8 de la noche', 'la pastilla'], ['Tablette um 20 Uhr', 'Tablette'], ['夜8時に薬', '薬']]) for (const day of ['today', '']) {
    const { e, t, days } = await run(words, { what, day, time: '20:00' }); assert.ok((await days()).length >= 7, `${words}, read as ${day || 'no day'}: ${t.question?.text ?? t.line}`); assert.equal(t.question?.options.length, 1, words); assert.match(t.question!.text, /20:00/); if (/^tablet/.test(words)) assert.deepEqual([t.question!.text, t.question!.options[0].label], ['Tablet, every day at 20:00.', 'Only today']);
    await e.run({ do: 'choose', turn: t.id, key: 'once' }); assert.deepEqual(await days(), ['2026-12-17'], `${words}, only today`);
  }
  for (const [words, m, want] of [['tablet at 8 pm today', { day: 'today' }, ['2026-12-17']], ['aaj raat 8 baje goli', { what: 'goli', day: 'today' }, ['2026-12-17']], ['ఈ రోజు రాత్రి 8 కి టాబ్లెట్', { what: 'టాబ్లెట్', day: 'today' }, ['2026-12-17']], ['tablet tomorrow at 8 pm', { day: 'tomorrow' }, ['2026-12-18']], ['Tablette heute um 20 Uhr', { what: 'Tablette', day: 'today' }, ['2026-12-17']], ['tablet on Saturday at 8 pm', { day: 'sat' }, ['2026-12-19']]] as [string, Partial<Act>, string[]][]) { const { e, t: asked, days } = await run(words, { what: 'tablet', time: '20:00', ...m }); const t = await yes(e, asked); assert.deepEqual(await days(), want, words); assert.equal(t.question, undefined, words); }
  // Said to be every day, there is nothing to offer.
  assert.equal((await run('tablet every day at 8 pm', { what: 'tablet', time: '20:00', repeat: 'daily' })).t.question, undefined);
  // The hour was asked for first: the answer to that says every day, and offers the one day too.
  const { e, t, days } = await run('thyroid tablet at 6', { what: 'thyroid tablet', day: 'today', time: '18:00' }); await e.run({ do: 'choose', turn: t.id, key: 'h18' }); const next = await e.once('turn', { id: t.id }); assert.deepEqual([next.question?.text, next.question?.options.map((o) => o.label)], ['Thyroid tablet, every day at 18:00.', ['Only today']]); assert.ok((await days()).length >= 7);
});
test('an unknown name at an hour that can be read two ways: first the hour, then whether it is a medicine', async () => {
  const { e, say } = life('10:00'), t = await say('Take Korvanil every day at eight', A('task', { what: 'take Korvanil', time: '20:00', repeat: 'daily' })); assert.equal(t.question?.text, 'At what time, for Korvanil?');
  await e.run({ do: 'choose', turn: t.id, key: 'h20' }); const next = await e.once('turn', { id: t.id }); assert.deepEqual([next.question?.text, next.question?.options.map((o) => o.label)], ['Is Korvanil a medicine?', ['Yes', 'No']]); assert.ok((await rings(e)).some((x) => ist(x.at) === '2026-12-18T20:00'));
  await e.run({ do: 'choose', turn: t.id, key: 'no' }); assert.ok(!(await rings(e)).some((x) => ist(x.at).endsWith('T20:00')));
});
test('an unknown word before "tablet" is asked, and it rings until the answer is no', async () => {
  const run = async (words: string, what: string, time = '18:00') => { const { e, say } = life('10:00'), was = new Set((await rings(e)).map((x) => x.id)), t = await say(words, A('task', { what, time })), at = [...new Set((await rings(e)).filter((x) => !was.has(x.id) && x.id.endsWith('/0')).map((x) => ist(x.at).slice(11)))]; return { e, t, at }; };
  for (const [words, what, thing] of [['Avoid tablet at 6 pm', 'Avoid tablet', 'Avoid'], ['Quit tablet at 6 pm', 'Quit tablet', 'Quit'], ['Korvanil tablet at 6 pm', 'Korvanil tablet', 'Korvanil']]) {
    const { e, t, at } = await run(words, what); assert.equal(t.question?.text, `Is ${thing} a medicine?`); assert.deepEqual(at, ['18:00'], words);
    await e.run({ do: 'choose', turn: t.id, key: 'no' }); assert.ok(!(await rings(e)).some((x) => ist(x.at).endsWith('T18:00')), words);
  }
  // The hour first, and then whether it is one.
  { const { e, t } = await run('Avoid tablet at 6', 'Avoid tablet'); assert.equal(t.question?.options[1].label, '18:00'); await e.run({ do: 'choose', turn: t.id, key: 'h18' }); assert.equal((await e.once('turn', { id: t.id })).question?.text, 'Is Avoid a medicine?'); }
  for (const [words, what] of [['Thyroid tablet at 6 pm', 'thyroid tablet'], ['BP tablet at 6 pm', 'BP tablet'], ['White tablet at 6 pm', 'white tablet'], ['Evening tablet at 6 pm', 'evening tablet'], ['Pantop tablet at 6 pm', 'Pantop tablet'], ['Remind me of Korvanil tablet at 6 pm', 'Korvanil tablet'], ['sugar ki goli shaam 6 baje', 'sugar ki goli']]) assert.ok(!/^Is |^Kya /.test((await run(words, what)).t.question?.text ?? ''), words);
});
test('"stop" beside a medicine on record is no new ring, whatever a reader made of it: it asks whether the reminder ends', async () => {
  // An hour beside the stop is one word more than the stop and the name, so the mild answer stands first since the LEAD's rule for step8c (stop-sure.test.ts). It used to be "End it" or "Leave it" alone.
  for (const words of ['Stop Thyronorm at 6 pm', 'Avoid Thyronorm at 6 pm', 'Quit taking Thyronorm at 6 pm', 'Pause Thyronorm at 6 pm', 'Thyronorm shaam 6 baje band karo', 'Deja de tomar Thyronorm a las 18:00', 'Arrête le Thyronorm à 18:00']) {
    const { e, say } = life(), was = await rings(e), t = await say(words, A('task', { what: 'Thyronorm', time: '18:00' })); assert.deepEqual(t.question?.options.map((o) => o.key), ['once', 'good', 'leave'], words); assert.deepEqual(await rings(e), was, `${words}: it stays until there is an answer`);
    await e.run({ do: 'choose', turn: t.id, key: 'leave' }); assert.deepEqual(await rings(e), was, words); const again = await say(words, A('task', { what: 'Thyronorm', time: '18:00' })); await e.run({ do: 'choose', turn: again.id, key: 'good' }); assert.deepEqual((await rings(e)).filter((x) => ist(x.at).endsWith('T13:00')), [], words);
  }
  for (const words of ["Don't stop Thyronorm, it is at 6 pm", 'Thyronorm shaam 6 baje band mat karna', 'Never stop Thyronorm at 6 pm', 'Take Thyronorm at 6 pm and stop at the bank']) { const { say } = life(); assert.ok(!(await say(words, A('task', { what: 'Thyronorm', time: '18:00' }))).question?.options.some((o) => ['end', 'good', 'once'].includes(o.key)), words); }
});
