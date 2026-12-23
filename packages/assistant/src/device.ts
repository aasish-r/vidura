// A tablet can be a computer. In most languages we read, the word is the same one, so what stands beside it decides: a dose, an illness, taking it on the one side, a price, a screen, an exam on the other.
// Where neither is said, Vidura asks. A medicine is never missed for it: what speaks of one wins, and only the words "tablet" and its like are ever read as a device. No native speaker has read the lists.
import { flat } from './dosing.ts';
import type { Medicine } from './hands.ts';
import { meant, namesOne, saysMedicine } from './medicine.ts';
import { tabletWord } from './remedy.ts';

const at = (s: string) => new RegExp(`(?<![\\p{L}\\p{N}])(?:${s})(?![\\p{L}\\p{N}])`, 'u');
/** Only a medicine is spoken of like this. */
const DOSE = at(String.raw`\d+(?:[.,]\d+)? ?(?:mg|mcg|ml|iu)|swallow\w*|dos(?:e|es|is|i|age)|half an?|(?:after|before|with) (?:food|meals?|eating|breakfast|lunch|dinner)|empty stomach|khali pet|khane ke (?:baad|pehle)|bhojanam|saapa\w*|prescri\w+|strip|side effects?|doubl\w*|skip\w*|kha(?!r|t|s)\w*|khila\w*|chapp\w*|pott\w*|vesuk\w*|teesuk\w*|saapid\w*|sapid\w*|pod\w*|potu\w*|kazhi\w*|kalik\w*|tagon\w*|togon\w*|tagob\w*|togob\w*|kheye\w*|khabo|khete|einnehm\w*|schluck\w*|tragar|engolir|avaler|ingoiare|deglut\w*|minum|telan`);
/** An illness or a part of the body. */
const ILL = at(String.raw`bp|bipi|blood|pressure|heart|dil|sugar|shugar|diabet\w*|thyroid|tairoyid|fever|bukhar|jvaram|kaichal|headache|sir ?dard|sar ?dard|talanoppi|migraine|pain|dard|noppi|vali|cold|cough|khansi|allerg\w*|iron|calcium|vitamin\w*|sleep\w*|neend|nidra|worm\w*|deworm\w*|cholesterol|acidity|gas|nausea|vomit\w*|sick|ill|illness|doctor|dr|fieber|kopfschmerz\w*|schmerz\w*|blutdruck|fiebre|tension|presion|dolor|cabeza|febre|dor|pressao|fievre|douleur|tete|febbre|dolore|pressione|testa|headaches|stomach|pet dard`);
/** A medicine is taken, left out and due. A device can be, too, now and then. */
const TAKEN = at(String.raw`take|takes|taking|took|taken|skip\w*|miss|missed|forgot|due|remind\w*|yaad|gurt\w*|nyabaga\w*|le|li|lena|leni|liya|lelo|every|daily|roz|roju|dinamum|dinam|again|twice|once|stop|stopped|stopping|double|doubled|her|his|tomar|tomo|tomei|tome|prendre|pris|prendere|preso|nehmen|genommen|cada dia|todo dia|ogni giorno|morning|night|evening|subah|raat|shaam|ratri|raatri|iravu`), MANY = /(?<!\p{L})(?:tablets|tabletas|tabletten|tabletter|tabletki|tabletlu|tabletgal\w*)(?!\p{L})/u;
/** Only a device has these, or costs that much. */
const MACHINE = at(String.raw`charg(?:e|er|ers|ed|ing)|charj\w*|carjar\w*|battery|bateri\w*|byatari|screen|skrin|display|stylus|pencil|keyboard|wi-?fi|gb|inch(?:es)?|android|ipad|samsung|lenovo|galaxy|xiaomi|redmi|realme|kindle|surface|laptop|computer|kampyutar|apps?|ep|update\w*|youtube|netflix|games?|gem|videos?|vidiyo|password|passcode|passwort|passe|contrasena|senha|unlock\w*|software|emi|warranty|guarantee|refurbished|second ?hand|drawing|sketch\w*|e-?books?|pdf|sim|bluetooth|camera|cover|case|broken|cracked|repair\w*|chargeur|batterie|ecran|akku|ladegerat|bildschirm|cargador|bateria|pantalla|carregador|tela|caricatore|schermo|schermi|baterija|oplader|scherm|charging|download\w*|install\w*|online`);
/** They speak for a device and prove nothing. */
const LEARNS = at(String.raw`exams?|class|classes|school|college|stud(?:y|ies|ying)|homework|lessons?|course|gift|birthday|buy|get|getting|new|old|shop|store|croma|amazon|flipkart|reliance digital|sell|sold|price|cost|costs|cheaper|expensive|worth|budget|model|naya|nayi|kharid\w*|khareed\w*|pariksha|imtihan|padhai|padhne|skul|iskul|school ke liye|parikshalu|chaduvu|padippu|escuela|clase|examen|regalo|comprar|nuev[ao]|barat[ao]|car[ao]|ecole|cadeau|acheter|neuve|neuf|cours|schule|prufung|geschenk|kaufen|neues|neuen|scuola|esame|regalare|comprare|nuovo|prova|provas|escola|presente|novo|buying|bought|kids|for the children|for work|office|notes|reading`);
/** A sum that no strip of tablets costs: from two thousand, or sixty in a dearer currency. */
const costly = (s: string): boolean => [...s.matchAll(/(₹|rs\.? ?|inr ?|€|\$|£|eur ?|usd ?)?(\d[\d,.\u00a0 ]*\d|\d)( ?(?:k|hazaar|hazar|hajar|thousand|lakhs?|rupees?|rupaye|rupay|rupayalu|rubai|euros?|dollars?|pounds?|€|£|rs))?(?![\p{L}\d]| ?(?:mg|mcg|ml))/gu)].some(([, a, n, b]) => {
  const v = Number(n.replace(/[ \u00a0]/g, '').replace(/[.,](?=\d{2,3}(?:\D|$))/g, '').replace(',', '.')), unit = `${a ?? ''}${b ?? ''}`; if (/k|haz|haj|thousand|lakh/.test(unit)) return true; if (!unit) return v >= 2000 && !/^(?:19|20)\d\d$/.test(n); return /€|\$|£|eur|usd|dollar|pound/.test(unit) ? v >= 60 : v >= 2000;
});

export type Tablet = 'medicine' | 'device' | 'unclear';
/** What is "tablet" here? Undefined: nobody said the word, or something else in the sentence is a medicine and decides it. */
export function tabletIs(said: string, medicines: Medicine[] = []): Tablet | undefined {
  const words = said.normalize('NFC').match(/[\p{L}\p{M}]+/gu) ?? []; if (!words.some(tabletWord)) return undefined;
  const rest = said.normalize('NFC').replace(/[\p{L}\p{M}]+/gu, (w) => (tabletWord(w) ? '¤' : w)), s = flat(rest), whole = flat(said);
  if (/(?<!\p{L})tablette/iu.test(said) && /(?<!\p{L})(?:um|uhr|die|der|den|ich|mir|meine|eine|nehmen|soll|noch|heute|jeden)(?!\p{L})/iu.test(said) && !MACHINE.test(s)) return 'medicine';   // German: das Tablet is the computer, die Tablette never is
  if (saysMedicine(rest) || namesOne(rest) || meant(said, medicines).length || DOSE.test(s) || ILL.test(s)) return 'medicine';
  const taken = TAKEN.test(s) || MANY.test(whole) || /(?<!\d)(?:[1-9]|one|two|three|do|teen|ek|rendu|irandu|dos|tres|deux|due|zwei|drei) ¤/u.test(s), machine = MACHINE.test(s) || costly(s), learns = LEARNS.test(s);
  if (machine) return taken && MANY.test(whole) ? 'unclear' : 'device'; if (taken) return learns && !at('take|takes|taking|took|taken|le|li|lena|leni|liya|skip\\w*|missed|forgot|remind\\w*|yaad').test(s) ? 'unclear' : 'medicine';
  if (learns) return MANY.test(whole) ? 'unclear' : 'device'; return medicines.some((m) => m.waits) ? 'medicine' : 'unclear';
}
const MARK = 'zzdevice';
/** The sentence as the rules about medicines may read it: a device is no word of theirs. `back` puts the word right again. */
export const asDevice = (s: string): string => s.normalize('NFC').replace(/[\p{L}\p{M}]+/gu, (w) => (tabletWord(w) ? w + MARK : w));
export const back = <T>(x: T): T => typeof x === 'string' ? x.replaceAll(MARK, '') as T : Array.isArray(x) ? x.map(back) as T : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, back(v)])) as T : x;
