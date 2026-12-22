// A medicine with an hour and without a day rings every day, in every language and script we read. Or it is asked about once. It never becomes one ring in silence.
// No native speaker has read these words.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { doseIn, leftOut } from '../src/medicine.ts';

const at8 = (what: string, gloss = '') => doseIn({ what, gloss, time: '20:00', day: '', repeat: '' }, [], ['Asha', 'Kiran']), lines = (s: string) => s.trim().split('\n').map((x) => x.trim());
/** language | in Latin letters | in its own script. What a reader puts in `what` for "remind me of ... at eight". */
export const SAID = lines(`
hi|shaam ki dawai|शाम की दवाई
hi|bp ki goli|बीपी की गोली
hi|tablet leni hai|टैबलेट लेनी है
hi|dawa|दवा
mr|aushadh ghyayche|औषध घ्यायचे
mr|bp chi goli|बीपीची गोळी
te|raatri tablet|రాత్రి టాబ్లెట్
te|mandulu vesukovali|మందులు వేసుకోవాలి
te|bp maatra|బీపీ మాత్ర
ta|marundhu saapidanum|மருந்து சாப்பிடணும்
ta|maathirai|மாத்திரை
ta|night tablet|நைட் டேப்லெட்
kn|maathre togobeku|ಮಾತ್ರೆ ತಗೋಬೇಕು
kn|bp tablet|ಬಿಪಿ ಟ್ಯಾಬ್ಲೆಟ್
ml|marunnu kazhikkanam|മരുന്ന് കഴിക്കണം
ml|gulika|ഗുളിക
bn|oshudh khete hobe|ওষুধ খেতে হবে
bn|tablet|ট্যাবলেট
gu|dava levani chhe|દવા લેવાની છે
gu|goli|ગોળી
pa|davai laini hai|ਦਵਾਈ ਲੈਣੀ ਹੈ
pa|goli|ਗੋਲੀ
or|aushada|ଔଷଧ
ur|dawai leni hai|دوائی لینی ہے
es|pastilla de la tensión|
es|tomar la pastilla|
pt|remédio da pressão|
fr|prendre le comprimé|
fr|médicament pour la tension|
de|Tablette nehmen|
de|Blutdrucktablette|
it|medicina della pressione|
it|prendere la compressa|
nl|pil innemen|
sv|ta medicinen|
fi|lääke|
pl|wziąć tabletkę|
cs|vzít prášek|
hu|bevenni a gyógyszert|
ro|iau pastila|
ru|tabletka|принять таблетку
uk||випити ліки
el||πάρω το χάπι
tr|ilacımı almak|
ar|dawaa|دواء الضغط
fa||قرص فشار
he||לקחת כדור
id|minum obat|
vi|uống thuốc|
fil|inumin ang gamot|
sw|kunywa dawa|
ja||薬を飲む
zh||吃药
ko||혈압약 먹기
th||กินยา
`).map((l) => l.split('|'));
test('a medicine is one in every language and in both ways of writing, by its own word alone', () => { for (const [lang, ...both] of SAID) for (const w of both) if (w) assert.equal(at8(w)?.sure, true, `${lang} ${w}`); });
test('its name stays as it was said, without the word for taking it', () => { for (const [what, name] of [['टैबलेट लेनी है', 'टैबलेट'], ['రాత్రి టాబ్లెట్', 'రాత్రి టాబ్లెట్'], ['మందులు వేసుకోవాలి', 'మందులు'], ['marundhu saapidanum', 'marundhu'], ['ওষুধ খেতে হবে', 'ওষুধ'], ['prendre le comprimé', 'le comprimé'], ['Blutdrucktablette', 'Blutdrucktablette']]) assert.equal(at8(what)?.name, name); });
test('where the word is not on any list, the English beside it decides', () => {
  for (const [w, g] of [['ክኒን', 'medicine'], ['xyz ilagan', 'take the pill'], ['წამალი', 'take medicine'], ['la de la tiroides', 'thyroid pill before coffee'], ['შაქრის', 'take metformin'], ['ಬೆಳಗಿನದು', 'morning tablet']]) assert.equal(at8(w, g)?.sure, true, w);
  for (const [w, g] of [['ክኒን', 'buy medicine'], ['დოქტორი', 'see the doctor about my pills'], ['శ్యామ్', 'call Shyam'], ['పాలు', 'milk'], ['ಔಷಧಿ ಅಂಗಡಿ', 'medicine shop'], ['टैबलेट', 'tablet charger']]) assert.equal(at8(w, g), undefined, w);
});
test('another script, a word nobody can place and no English beside it: asked, and never let go in silence', () => { for (const w of ['कोरवानिल', 'కోర్వానిల్', 'ክኒን', 'კორვანილი']) assert.equal(at8(w)?.sure, false, w); });
test('buying it, asking about it, a charger, a pharmacy and an ordinary evening are no dose, in any script', () => { for (const w of lines(`
दवाई लानी है
दवा खरीदना
डॉक्टर से दवाई पूछना
टैबलेट चार्जर
मीटिंग
रिव्यू
दूध लेना
जिम
మందులు తీసుకురావాలి
డెంటిస్ట్
మీటింగ్
மருந்து வாங்கணும்
டாக்டர்
ಔಷಧಿ ತರಬೇಕು
മരുന്ന് വാങ്ങണം
ওষুধ কিনতে হবে
દવા લાવવાની છે
ਦਵਾਈ ਲਿਆਉਣੀ ਹੈ
comprar pastillas
recoger la medicina
acheter le sirop
chercher les médicaments à la pharmacie
Tabletten kaufen
comprare le medicine
купить таблетки
薬を買う
薬局
ร้านขายยา
买药
약국
약속
예약
Levi
call Davy
meeting
gym
Tage planen
dare un libro a Kiran
prendre le train
le lekh
cuore
`)) assert.equal(at8(w), undefined, w); });
// "I have not taken it" read as "taken" hides a missed medicine. Every language here has both.
const NOT_TAKEN = ["não tomei o remédio","hoje nao tomei o comprimido","esqueci o remédio","no tomé la pastilla","se me olvidó la pastilla","je n'ai pas pris le cachet","j'ai oublié mon comprimé","ich habe die Tablette nicht genommen","Tablette vergessen","keine Tablette genommen","non ho preso la medicina","ho dimenticato la pastiglia","ik heb de pil niet genomen","jag tog inte medicinen","jeg har ikke tatt medisinen","nie wziąłem tabletki","nevzal jsem si prášek","nem vettem be a gyógyszert","saya belum minum obat","ilacımı almadım","ilacımı unuttum","не принял таблетку","забыл таблетку","не випив ліки","δεν πήρα το χάπι","لم آخذ الدواء","قرصم رو نخوردم","לא לקחתי את הכדור","薬を飲まなかった","薬を飲み忘れた","没吃药","약 안 먹었어","ลืมกินยา","ไม่ได้กินยา","na tablet vesukoledu","dawai na li","न दवाई ली","दवाई नहीं ली","मैंने दवा छोड़ दी","औषध घेतले नाही","మాత్ర వేసుకోలేదు","மாத்திரை சாப்பிடவில்லை","maathirai saapidala","ಮಾತ್ರೆ ತಗೊಂಡಿಲ್ಲ","ഗുളിക കഴിച്ചില്ല","ওষুধ খাইনি","ওষুধ খেতে ভুলে গেছি","દવા નથી લીધી","ਦਵਾਈ ਨਹੀਂ ਲਈ","دوا نہیں لی","quên uống thuốc","chưa uống thuốc","nakalimutan ko ang gamot","sijanywa dawa","ho saltato la pillola","I didn't take my tablet","sauté mon comprimé"];
const IS_TAKEN = ["tomei o remédio no almoço","he tomado mi pastilla","tomé la pastilla","j'ai pris mon cachet","Tablette genommen","ho preso la medicina","ik heb de pil genomen","jag tog medicinen","minum obat tadi","ilacımı aldım","принял таблетку","πήρα το χάπι","أخذت الدواء","לקחתי את הכדור","薬を飲んだ","吃了药","약 먹었어","กินยาแล้ว","నేను నా మాత్ర వేసుకున్నాను","naa tablet vesukunnanu","na tablet vesukunna","நான் மாத்திரை சாப்பிட்டேன்","ಮಾತ್ರೆ ತಗೊಂಡೆ","ഗുളിക കഴിച്ചു","ওষুধ খেয়েছি","દવા લીધી","ਦਵਾਈ ਲੈ ਲਈ","दवाई ले ली","औषध घेतले","دوا لے لی","uống thuốc rồi","uminom ako ng gamot","nimekunywa dawa","took my tablet"];
test('not taken is never taken, in every language we read', () => { for (const s of NOT_TAKEN) assert.ok(leftOut(s), s); });
test('and taken is not left out', () => { for (const s of IS_TAKEN) assert.ok(!leftOut(s), s); });
