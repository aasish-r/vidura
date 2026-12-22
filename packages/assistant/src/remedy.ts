// The few words that decide whether something is a medicine, in the languages we read: the medicine itself, to take it, to buy it or ask about it, and not to.
// Each is turned into the one English word that the rules in medicine.ts and dosing.ts know, so a rule is written once and holds in every script.
// Where a word is missing here, the reader's English gloss decides, and where that is missing too, Vidura asks. No native speaker has read this list.
import { fold } from '@vidura/core';
import { later } from './later.ts';

/** medicine | take, give | buy, bring, ask, call | not, left out. In Latin letters and in their own. */
const SAID: Record<string, string> = {
  hi: 'dawa dawai dawaai dawaiyan dava davai goli goliyan dawaiyon दवा दवाई दवाइयाँ दवाएँ दवाइयां गोली गोलियाँ गोलियां औषधि | leni lena lene khani khana deni lelo लेनी लेना खानी खाना देनी | खरीदना खरीदनी ख़रीदनी लाना लानी मंगाना मंगवाना मँगवानी पूछना | नहीं नही मत',
  mr: 'aushadh aushadhe golya औषध औषधे औषधं औषधाची गोळी गोळ्या गोळीची | ghyayche ghyaychi ghyaychya ghene घ्यायचे घ्यायची घ्यायच्या घेणे द्यायची | vikat aanayche aanaychi विकत आणायचे आणायची विचारायचे | नाही नको',
  te: 'mandu mandulu maatra maatralu matralu మందు మందులు మందుల మందును మాత్ర మాత్రలు మాత్రను | vesukovali vesko vesukovadam teesukovali ivvali వేసుకోవాలి వేసుకో తీసుకోవాలి ఇవ్వాలి వేసుకోవడం | konali teesukuravali theesukuravali adagali కొనాలి తీసుకురావాలి తేవాలి అడగాలి | ledu vaddu లేదు వద్దు',
  ta: 'marundhu marunthu maathirai mathirai maathiraigal mathiraigal மருந்து மருந்தை மருந்தின் மாத்திரை மாத்திரைகள் மாத்திரையை மாத்திரைகளை மருந்துகள் மருந்துகளை | podanum saapidanum sapidanum kudukkanum போடணும் சாப்பிடணும் சாப்பிட எடுக்கணும் கொடுக்கணும் | vaanganum vanganum ketkanum வாங்கணும் வாங்க கேட்கணும் | illai illa vendam இல்லை இல்ல வேண்டாம்',
  kn: 'aushadhi maathre matre gulige ಔಷಧಿ ಔಷಧ ಔಷಧಿಯನ್ನು ಮಾತ್ರೆ ಮಾತ್ರೆಗಳು ಮಾತ್ರೆಯನ್ನು ಗುಳಿಗೆ | togobeku tagobeku thogobeku kodabeku ತಗೋಬೇಕು ತೆಗೆದುಕೊಳ್ಳಬೇಕು ಕೊಡಬೇಕು | tarabeku kollabeku kelabeku ತರಬೇಕು ಕೊಳ್ಳಬೇಕು ಕೇಳಬೇಕು | illa beda ಇಲ್ಲ ಬೇಡ',
  ml: 'marunnu gulika gulikakal മരുന്ന് മരുന്നു ഗുളിക ഗുളികകൾ മരുന്നുകൾ | kazhikkanam edukkanam kodukkanam കഴിക്കണം എടുക്കണം കൊടുക്കണം | vaanganam medikkanam chodikkanam വാങ്ങണം മേടിക്കണം ചോദിക്കണം | illa venda ഇല്ല വേണ്ട',
  bn: 'oshudh osudh oshud ওষুধ ওষুধটা ওষুধগুলো ঔষধ বড়ি | khabo khete khawa খেতে খাবো খাব খাওয়া দিতে | kinte kinbo ante কিনতে কিনব আনতে জিজ্ঞেস | khaini না নি খাইনি নেইনি',
  gu: 'davao goli dawao દવા દવાઓ ગોળી ગોળીઓ | levani levanu levi khavani લેવાની લેવાનું લેવી ખાવાની આપવાની | kharidvani lavvani લાવવાની ખરીદવાની પૂછવાનું | nathi nahi નથી નહીં',
  pa: 'davayi dawayi ਦਵਾਈ ਦਵਾਈਆਂ ਗੋਲੀ ਗੋਲੀਆਂ | laini khani deni ਲੈਣੀ ਖਾਣੀ ਦੇਣੀ | liauni kharidni ਲਿਆਉਣੀ ਖਰੀਦਣੀ ਪੁੱਛਣਾ | nahin ਨਹੀਂ ਨਾ',
  or: 'aushada ଔଷଧ ବଟିକା | ଖାଇବା | ଆଣିବା କିଣିବା | ନାହିଁ',
  ur: 'دوا دوائی دوائیں گولی گولیاں | لینی کھانی دینی | خریدنی لانی پوچھنا | نہیں مت',
  es: 'pastilla pastillas medicina medicinas medicamento medicamentos comprimido comprimidos jarabe píldora píldoras cápsula cápsulas | tomar tomarme darle dar | comprar pedir recoger preguntar llamar comprarle | olvidé salté',
  pt: 'remédio remédios comprimido comprimidos xarope medicação medicamento pílula pílulas cápsula | tomar | comprar buscar perguntar ligar pedir | não nao esqueci',
  fr: 'médicament médicaments comprimé comprimés cachet cachets pilule pilules gélule gélules sirop | prendre donner | acheter chercher demander appeler commander récupérer | pas oublié',
  de: 'tablette tabletten medikament medikamente medizin pille pillen kapsel kapseln hustensaft arznei | nehmen einnehmen geben | kaufen holen abholen bestellen besorgen fragen anrufen | nicht keine vergessen',
  it: 'medicina medicine compressa compresse pastiglia pastiglie pillola pillole sciroppo farmaco farmaci | prendere dare | comprare ritirare ordinare chiedere chiamare | non dimenticato',
  nl: 'pil pillen medicijn medicijnen tabletten capsules | nemen innemen geven | kopen halen ophalen bestellen vragen bellen | niet geen vergeten',
  sv: 'medicin mediciner medicinen tablett tabletten tabletter piller |  | köpa hämta beställa fråga ringa | inte glömde',
  da: 'pille piller medicinen tabletter medisin medisinen |  | købe kjøpe hente bestille spørge spørre | ikke glemte',
  fi: 'lääke lääkkeet lääkkeen lääkettä lääkkeestä lääkkeestäni tabletti pilleri | ottaa | ostaa hakea kysyä soittaa | unohdin',
  pl: 'lek leki lekarstwo lekarstwa tabletka tabletkę tabletki tabletek tabletce tabletkach leku lekach leków pigułka | wziąć brać dać | kupić odebrać zapytać zadzwonić zamówić | nie zapomniałem zapomniałam',
  cs: 'lék léky prášek prášky tableta tabletu tablety prášku léku pilulka | vzít | koupit vyzvednout zeptat zavolat | zapomněl zapomněla',
  hu: 'gyógyszer gyógyszert tabletta tablettát pirula | bevenni | venni megvenni kérdezni hívni | nem elfelejtettem',
  ro: 'medicament medicamente medicamentul pastila pastile | iau | cumpăr cumpara intreb sun | uitat',
  ru: 'таблетка таблетку таблетки таблеток лекарство лекарства капсула капсулы сироп tabletka lekarstvo | принять выпить принимать дать | купить забрать заказать спросить позвонить | не забыл забыла',
  uk: 'таблетку ліки лік пігулка пігулку | прийняти випити | купити забрати замовити запитати подзвонити | не забув забула',
  el: 'φάρμακο φάρμακα χάπι χάπια | πάρω | αγοράσω ρωτήσω καλέσω | δεν ξέχασα',
  tr: 'ilaç ilaçlar ilacı ilacımı ilacımı ilacını hap hapı hapımı şurup | almak içmek | satın sormak aramak sipariş | almadım unuttum',
  ar: 'دواء الدواء دوائي بالدواء للدواء بدوائي دوائك بالحبة حبة حبوب الحبة أدوية dawaa | آخذ خذ تناول أخذ | شراء اشتري أشتري اسأل أسأل اتصل | لم لا نسيت',
  fa: 'دارو داروی قرص قرصم داروها | بخورم خوردن | خرید بخرم بپرسم | نخوردم نه',
  he: 'תרופה כדור כדורים התרופה הכדור תרופות | לקחת לתת | לקנות לשאול להתקשר להזמין | לא שכחתי',
  id: 'obat obatnya pil kapsul sirup ubat | minum makan | beli membeli ambil tanya telepon pesan | tidak belum lupa',
  vi: 'thuốc | uống | mua hỏi gọi | không quên', fil: 'gamot tableta | inumin uminom | bumili bilhin tanungin tawagan | nakalimutan', sw: 'dawa vidonge kidonge vidonge | kunywa kumeza | kununua nunua uliza piga | sikunywa nimesahau',
};
/** Scripts that put no space between words: there the word is looked for inside. A pharmacy, an appointment (약속) and a contract (계약) have the sign for medicine in them too. */
const INSIDE: [RegExp, string][] = [
  [/薬局|药店|藥局|药房|藥房|ร้านขายยา|약국/g, ' pharmacy '], [/買|购|購|买|聞く|訊く|问|問|電話|电话|打电话|ซื้อ|ถาม|โทร|사기|사야|사러|사 오|묻|전화/g, ' buy '],
  [/薬|くすり|クスリ|錠剤|カプセル|药|藥|胶囊|膠囊|(?:กิน|ทาน)ยา|ยาเม็ด|(?<![\u0e00-\u0e7f])ยา(?![วมยกงน])|(?<![가-힣])약(?![속간국혼력])|(?:알|감기|혈압|두통|수면|위장|당뇨)약|ဆေး|ថ្នាំ|ຢາ/g, ' tablet '], [/飲まな|飲み忘れ|没吃|沒吃|忘了|忘记|ไม่ได้|ลืม|안 먹|못 먹|잊/g, ' not '],
];
/** Loan words, by the consonants of the English one: टैबलेट, టాబ్లెట్, டேப்லெட், ಮೆಡಿಸಿನ್. */
const LOANS = 'tablet tablets capsule medicine medicines syrup insulin inhaler injection pharmacy charger'.split(' ');
const bones = (w: string) => w.replace(/c(?=[eiy])/g, 's').replace(/c/g, 'k').replace(/[aeiouy]/g, '').replace(/(.)\1+/g, '$1'), LOAN = later(() => new Map(LOANS.map((w) => [bones(fold(w)), w])));
/** Tamil writes b as p, d as t and g as k. */
const hard = (b: string) => b.replace(/b/g, 'p').replace(/d/g, 't').replace(/g/g, 'k'), TAMIL = /[\u0b80-\u0bff]/, LOAN_TA = later(() => new Map([...LOAN()].map(([b, w]) => [hard(b), w])));
/** German and its neighbours write "Blutdrucktablette" as one word. */
const JOINED = /.{3}(?:tabletten?|tabletter|tablett|medikamente?|pillen|medicijn|medicin|laake)$/;

const NOT_LATIN = /[^\p{Script=Latin}\p{N}\p{P}\p{S}\p{Z}\p{C}\p{Script=Inherited}]/u, OF_INDIA = /[\u0900-\u0d7f]/, WORD = /[\p{L}\p{M}]+/gu, IS = /^(?:tablets?|capsule|medicines?|syrup|insulin|inhaler|injection)$/;
export const notLatin = (s: string): boolean => NOT_LATIN.test(s);
/** Latin letters are compared without their accents, and a word of India by its fold, unless it is so short that "I" in Tamil and "not" in Punjabi fold alike. A Latin word is not folded: "davy" is no medicine. */
const key = (w: string): string => (OF_INDIA.test(w) ? (fold(w).length > 2 ? `~${fold(w)}` : `=${w.normalize('NFC')}`) : w.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''));
const AS = ['tablet', 'take', 'buy', 'not'], WORDS = later(() => {
  const all = new Map<string, string>(); for (const row of Object.values(SAID)) for (const [i, part] of row.split('|').entries()) for (const w of part.trim().split(/\s+/)) if (w && !all.has(key(w))) all.set(key(w), AS[i]);
  return all;
});
/** In the south and in Bengal a verb carries its "not" at the end: వేసుకోలేదు, சாப்பிடல, ತಗೊಂಡಿಲ್ಲ, കഴിച്ചില്ല, খাইনি. */
const NOT_AT_END = /(?:లేదు|లేను|ல்லை|ல்ல|டல|கல|ಿಲ್ಲ|ില്ല|ইনি|েনি)$/u, NOT_AT_LATIN_END = /^(?:vesuk|teesuk|theesuk|saapid|sapid|pod|eduk|kazhich|tagond|togond|thogond)\w*(?:ledu|lla|llai|ala|ale)$/;
/** An English word with an ending of the south on it: టాబ్లెట్లు, டேப்லெட்டை, ಟ್ಯಾಬ್ಲೆಟ್‌ಗಳು. What stands before the ending is the word. */
const loan = (b: string, tamil: boolean): string | undefined => { const all = (tamil ? LOAN_TA : LOAN)(), x = tamil ? hard(b) : b, whole = all.get(x); if (whole || x.length < 5) return whole; for (const [k, to] of all) if (k.length >= 4 && x.startsWith(k) && x.length <= k.length + 3) return to; return undefined; };
const seen = new Map<string, string>();
/** One word in English, or itself. Kept, because a long text says the same words again and again. */
function one(w: string): string {
  const had = seen.get(w); if (had !== undefined) return had; let to = WORDS().get(key(w));
  // The same in Latin letters: tabletlu, tabletgal, tabletukku. A tabletop is none.
  if (!to && /^tablet(?!op|op$|ops$)[a-z]{2,4}$/i.test(w)) to = 'tablets';
  if (!to && (NOT_AT_END.test(w) || NOT_AT_LATIN_END.test(w.toLowerCase()))) to = 'not'; if (!to && OF_INDIA.test(w)) { const b = bones(fold(w)); if (b.length >= 3) to = loan(b, TAMIL.test(w)); } else if (!to && JOINED.test(key(w))) to = 'tablet';
  if (seen.size > 5000) seen.clear(); seen.set(w, to ?? w); return to ?? w;
}
/** Is a medicine named here by a word of another language, or in another script? */
export const remedyIn = (s: string): boolean => (NOT_LATIN.test(s) && s.search(INSIDE[2][0]) >= 0) || (s.normalize('NFC').match(WORD) ?? []).some((w) => { const e = one(w); return e !== w && IS.test(e); });
/** The sentence with those words in English, word for word, and the rest as it was. "Dare" and "pas" are read as Italian and French only beside a medicine. */
export function inEnglish(s: string): string {
  if (!remedyIn(s) && !(NOT_LATIN.test(s) && s.search(INSIDE[0][0]) >= 0)) return s; const t = NOT_LATIN.test(s) ? INSIDE.reduce((x, [re, to]) => x.replace(re, to), s).replace(/(?<![\p{L}\p{M}])నా(?![\p{L}\p{M}])/gu, 'my') : s; return t.normalize('NFC').replace(WORD, one);
}
/** The same for another script only. The rules for a whole sentence know the words of Spanish, French and the others in Latin letters by themselves. */
export const lettersOf = (s: string): string => (NOT_LATIN.test(s) ? inEnglish(s) : s);
/** The word for medicine by itself, as it was written, for a sentence that names nothing more: "Will you remind me of my tablet?" */
export const wordFor = (s: string): string | undefined => { const t = s.normalize('NFC'); return t.match(WORD)?.find((w) => IS.test(one(w).toLowerCase())) ?? (NOT_LATIN.test(t) ? t.match(new RegExp(INSIDE[2][0].source, 'u'))?.[0] : undefined); };
/** What it is called: as it was written, without the word for taking it. */
export const calledIn = (s: string): string => { const w = s.trim().split(/\s+/), verb = (x: string) => one(x.replace(/[^\p{L}\p{M}]/gu, '')) === 'take' || /^(?:है|हैं|हैं|hai|आहे|aahe|হবে|hobe|છે|chhe|ਹੈ|ہے)$/.test(x); while (w.length > 1 && verb(w[0])) w.shift(); while (w.length > 1 && verb(w.at(-1)!)) w.pop(); return w.join(' '); };

/** To be reminded, in Latin letters without accents and in their own. A question with one of these is no question about a dose: "Will you remind me of my tablet?" */
const REMIND = /\b(?:remind\w*|reminder|don'?t (?:let me )?forget|yaad|yad|gurthu|gurtu|nyabaga\w*|gnabaga\w*|nyapaga\w*|nenapu|nenapisu|ormippi\w*|mone kor\w*|athavan|aathvan|yaad karav\w*|recuerd\w*|record\w*|avis\w*|lembr\w*|rappel\w*|erinner\w*|ricord\w*|herinner\w*|pamin\w*|mind me|husk|paminn\w*|muistut\w*|przypom\w*|pripom\w*|emlekeztess|aminteste\w*|hatirlat\w*|ingatkan|nhac|paalala|ipaalala|\w*kumbush\w*)\b|याद दिला|आठवण|గుర్తు|ஞாபக|நினைவ|ನೆನಪ|ഓർമ്മ|ഓർമിപ്പ|মনে করি|মনে করা|યાદ કરાવ|યાદ દેવ|ਯਾਦ ਕਰਾ|ਯਾਦ ਕਰਵਾ|ମନେ ପକା|یاد دلا|یادم بنداز|یادآوری|ذكر(?:ني|يني)|напомн|нагада|υπενθύμι|θύμισ|תזכיר|提醒|思い出させ|リマインド|知らせて|알려|เตือน/iu;
export const reminds = (said: string): boolean => REMIND.test(said.normalize('NFC')) || REMIND.test(said.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i'));
/** Does it end as a question, in the mark of any script? A Greek question ends in what looks like a semicolon. */
export const marksQuestion = (said: string): boolean => /[?？؟⸮՞፧]["'”’)\s.!]*$/u.test(said.trim()) || (/\p{Script=Greek}/u.test(said) && /[;\u037e]\s*$/u.test(said));

/** Is this one word "tablet", which is a computer too? In Latin letters, and as the English word is written in the scripts of India and beyond. A German "Tablette" is only ever swallowed. */
export const tabletWord = (w: string): boolean => /^(?:tablets?|tabs?|tabletas?|tablettes?|tablety?|tabletlu|tabletgal\w*)$/i.test(w) || (OF_INDIA.test(w) && /^tablets?$/.test(loan(bones(fold(w)), TAMIL.test(w)) ?? '')) || /^(?:تابلت|التابلت|ٹیبلٹ|ٹیبلیٹ|טאבלט|タブレット|แท็บเล็ต|태블릿)$/u.test(w);
