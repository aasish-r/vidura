// A medicine and an hour, read on the phone alone: "Remind me thyroid tablet at 6", "roz subah 6 baje BP ki goli". Whoever says no to a model takes tablets too.
// Every word has to be the medicine's name, a part of when, or one of the small words below. With any other word the sentence is not read, as before.
import { act, type Act } from './acts.ts';
import type { Medicine } from './hands.ts';
import { daySaid } from './daywords.ts';
import { doseIn, ERRAND, leftOut, namedIn, namesOne, norm, oddName, saysMedicine, saysWhich, SHOP, timesADay } from './medicine.ts';
import { mealed, mealPart, plain } from './meals.ts';
import { figures, isAmount, isMeasure } from './amount.ts';
import { hoursIn, isNumber, partSaid } from './which.ts';

/** What stands round a name and an hour and changes neither. No word for "not", for a day, for "once" or for something that happened is among them. */
const ROUND = new Set(('remind reminder me to of about for take taking have need my the a an at by in on every each day daily everyday please pls oclock and i '
  + 'roz rozana har din mujhe muje yaad dilana dilao dilaana dila dena do baje ko ki ka ke meri mera apni lena leni lene hai hain khana khani leta leti hoon hun subah-subah aur '
  + 'recuerdame recordar tomar tomo cada dia dias todos todas los las la el mi a de por del y favor '
  + 'lembra lembre me lembrar todo todos os as minha meu o os da as e '
  + 'rappelle rappelez moi rappelle-moi rappelez-moi prendre prends je tous toutes les jours chaque jour le ma mon du au matin heures heure h et '
  + 'erinner erinnere mich an meine mein die das den nehmen nehme nimm ich jeden jede tag taglich um uhr am und bitte '
  + 'ricordami prendere prendo ogni giorno tutti i giorni il mia mio alle ore di per favore mealbreakfast meallunch mealdinner mealany '
  + 'gantalaku gantalaki gantala gantaku gantege gante manikku maniku manikk mani vajata vajta vaje vagye vage tay ta roju rojoo pratiroju dinamum tinamum tinamu pratidin protidin roj dararoj daroj pratidina dinavu divasavum ennum').split(' '));
/** To ask for a reminder, to take, every day, please and thank you, in the other languages, as `plain` writes them. They say nothing that a medicine would have to keep to. No word for "not" and none for a day is here. No native speaker has read them. */
const ASKING = new Set((
  'naku maku gurtu cheyi cheyandi cheyyi cheyyandi cheyu gurtucheyi gurtucheyandi vesukovali vesukovalani tisukovali tisukovalani prati roju pratiroju dayachesi ki ku gantalaku gantaku ani undi '
  + 'enakku en napakappatuttu napakappatuttunkal napakappatuttavum ninaivuttu ninaivuttunkal ninaivupatuttu ninaivupatuttunkal chappit etukk pot tinamum tinam ovvoru nalum nal tayavucheytu ventum etuttukkoll '
  + 'nanage nanna nenapisu nenapisi nenapu madu madi tagobeku tegedukollabeku tegedukollalu tagollalu prati dina pratidina dayavittu '
  + 'enikk enre ormmippikkanan ormmippikku ormmippikkuka ormmappetuttanan kalikkanan kalikkan etukkanan ella divasavun divasena dayavayi '
  + 'mala majhi majhe athavan kar kara karun de dya ghyayachi ghyayala ghenyachi dararoj roj dar divashi kripaya '
  + 'amake amar mane kariye karabe dio dao debe diyo khete khaoyar khabo habe roj pratidin prati din daya kare '
  + 'mane mari yad karavajo karavo karav apavajo apavo levani leva levi dararoj roj dar divase kripa karine '
  + 'mainun meri yad karao karauna karava dio divao laini lain roj har din rojana kirapa karake '
  + 'mujhe meri yad dilana dilao dila dena do leni lena lene khana khani khane hai ke lie roj rojana har din ki kripaya '
  + 'مجھے میری یاد دلانا دلاو دلا دینا لینی لینا کھانی ہے روز روزانہ ہر دن کی کے لیے '
  + 'thank you thanks thankyou kindly dhanyavad shukriya gracias porfavor obrigado obrigada merci danke grazie bitte favor eraan herinner mij mijn nemen innemen elke dag dagelijks graag paminn mig om att ta varje tack przypomnij mi wziac codziennie dziekuje prosze'
  // The word beside an hour, where the languages of India and of Europe have theirs above.
  + ' gurthu gurtuku gurthuku cheyyandi gnapakam nyabagam nyabagapaduthu nyapakapaduthu nenapu ormippikku ormippikkanam clock hrs hour الساعة ሰዓት ማታ ጠዋት saat jam gio час часа часов годині годин ωρα ora hodin hodiny godzina godzinie klokken kl klo kello').split(' '));
const DAILY = /\b(?:(?:every|each) ?(?:day|morning|afternoon|evening|night)|har (?:subah|dopahar|shaam|sham|raat|rat)|cada (?:manana|tarde|noche|manha|noite)|todas (?:las|as) (?:mananas|tardes|noches|manhas|noites)|(?:tous|toutes) les (?:matins|soirs|nuits)|chaque (?:matin|soir|nuit)|jeden (?:morgen|abend)|jede nacht|ogni (?:mattina|sera|notte)|daily|roz|rozana|har din|cada dia|todos (?:los|os) dias|tous les jours|chaque jour|jeden tag|taglich|ogni giorno|tutti i giorni)\b/;
/** Its words, with an hour kept in one piece: 6, 6:30, 6 am. */
const wordsOf = (s: string): string[] => figures(s).replace(/([ap])\.\s?m\b\.?/g, '$1m').replace(/(\d)(?=ta\p{L}*(?!\p{L}))/gu, '$1 ').replace(/(\d)\.(?=\d\d\b)/g, '$1:').match(/\d{1,2}:\d\d|\d+(?=[ap]m\b)|[\p{L}\p{N}'-]+/gu) ?? [];
const BEFORE = /^(?:at|by|as|las|um|alle|a|and|y|e|et|und|aur)$/, AFTER = /^(?:am|pm|baje|bje|o'?clock|uhr|h|heures?|ore|gant\w+|mani\w*|vaj\w+|vag\w+|ta|tay)$/;
/** Is the word at this place an hour? A figure is, when it is the only one or stands where an hour stands: in "insulin 10 at 8" the ten is how much. A word is only where an hour can stand: "once" is eleven in Spanish, and "jeden" is one in Polish. */
const isHour = (w: string[], i: number): boolean => !isAmount(w, i, isNumber) && (/^\d{1,2}(?::\d\d)?$/.test(w[i]) ? hoursIn(w[i]).length > 0 && (/:/.test(w[i]) || w.filter((x) => /^\d/.test(x)).length === 1 || BEFORE.test(w[i - 1] ?? '') || AFTER.test(w[i + 1] ?? '') || isPart(w[i + 1] ?? '') || (isPart(w[i - 1] ?? '') && !AFTER.test(w[i - 1]))) : !ROUND.has(w[i]) && !/'/.test(w[i]) && hoursIn(w[i]).length > 0 && (BEFORE.test(w[i - 1] ?? '') || AFTER.test(w[i + 1] ?? '')));
const isPart = (x: string) => /^(?:am|pm)$/.test(x) || partSaid(x) !== undefined;
/** The hours in these words, and nothing that only looks like one. */
const hoursOf = (w: string[]): string[][] => { const t = w.filter((x, i) => isHour(w, i) || isPart(x) || /^(?:and|aur|y|et|und|meal\w+)$/.test(x)).join(' '); return hoursIn(t, partSaid(t)); };
/** A word for "no" or "not", wherever it stands. Then nothing is read, because a no that is taken for a yes rings every day. "No" and "na" are small words in Portuguese, and a sentence with them stays unread too. */
const NO = /(?<![\p{L}'])(?:no|not|never|none|without|don'?t|won'?t|can'?t|cannot|nahi+n?|nai|na|mat|nao|nunca|jamas|sem|sin|non|mai|senza|ne|pas|jamais|sans|nicht|nie|niemals|kein\p{L}*|ohne|stop\p{L}*|skip\p{L}*|band)(?![\p{L}'])/u;
export const saysNo = (said: string): boolean => NO.test(plain(said)) || leftOut(plain(said));
/** A day was said, so it is not every day's. "De la mañana" is the morning, and not tomorrow. */
const someDay = (said: string): boolean => daySaid(said.replace(/\b(?:de|por) la mañana/giu, ' '));
/** Who said it, or what is to happen with it. None of these is in the name of a medicine. */
const NO_NAME = /^(?:doctor|dr|said|says|told|tell|ask|he|she|they|we|you|it|is|was|new|which|what|when|if|not|no|never|don'?t|stop|skip|miss|took|taken|after|before|with|without|until|or|but|than|instead|double|half|two|three|once|next|last|nahi|mat|band|nicht|kein\w*|sin|sem|sans|ohne|senza|charge|charger|cover|screen)$/;
const JOINS = /^(?:ki|ka|ke|de|del|da|do|para|pour|per|for|fur|gegen|contre|contra)$/, THE = /^(?:the|my|la|el|los|las|o|a|os|as|le|les|il|lo|die|den|das|mi|minha|meine|ma|mia)$/;

/** `act`: with its hour only where one was said that can be no other. The question about any other is asked where a medicine is filed (turn.ts). `hours`: every one that was said, with two for one that can be of the morning or of the evening. */
/** `odd`: a word before "tablet" that no list knows. It may be a name, and it may be "avoid". `stray`: beside it stands something that nobody understood, such as "for 5 days". */
export interface DoseAlone { act: Act; hours: string[][]; odd?: boolean; stray?: true }
/** `asked`: they tapped "Make it a task", so words that say nothing about when may stand beside it: "BP tablet, 9 pm, daily, the white one". A day may not, because then it is not every day's. */
export function doseAlone(raw: string, medicines: Medicine[] = [], names: string[] = [], asked = false): DoseAlone | undefined {
  const text = raw.trim().replace(/[.!]+$/, ''), s = mealed(plain(text)); if (/[?;"“”]/.test(raw) || s.length > (asked ? 200 : 90) || ERRAND.test(s) || SHOP.test(s) || saysNo(s) || someDay(text)) return undefined;
  const often = timesADay(text), w = wordsOf(often ? s.replace(/\b(?:once|twice|thrice|(?:two|three|2|3) times|(?:do|teen|2|3) baar)(?: (?:a|per|each|every))?(?: day| din)?(?: mein| me)?\b/g, ' daily ') : s), round = (x: string) => ROUND.has(x) || isPart(x) || isHour(w, w.indexOf(x));
  // A name we know, or one on record, counts as much as the word "tablet".
  const as = text.match(/(?:[\p{L}\p{M}\p{N}'-]|\u200c|\u200d)+/gu) ?? [], nouns = new Set(as.filter(saysMedicine).map(plain)), noun = (x: string) => nouns.has(x) || saysMedicine(x), called = (x: string) => x !== ',' && !round(x) && (namesOne(x) || namedIn(x, medicines).length > 0), first = w.findIndex(noun), i = first < 0 && asked ? w.findIndex(called) : first; let a: number, b: number;
  if (i < 0) { a = w.findIndex((x) => !round(x)); if (a < 0) return undefined; b = a; while (b + 1 < w.length && !round(w[b + 1])) b++; }   // by its own name alone: "Thyronorm at 6"
  else {
    a = i; b = i; while (a > 0 && i - a < 4 && (!round(w[a - 1]) || (JOINS.test(w[a - 1]) && a > 1 && !round(w[a - 2])))) a--;
    if (JOINS.test(w[b + 1] ?? '')) { let c = b + 2; while (THE.test(w[c] ?? '')) c++; const from = c; while (c < w.length && !round(w[c]) && c - from < 3) c++; if (c > from) b = c - 1; }
  }
  // How much of it is part of its name, as they said it. It is never read as an hour and never reckoned with: "insulin 10 at 8".
  if (/^\d+(?:units?|iu|mg|mcg|ml)?$/.test(w[b + 1] ?? '') ? !isHour(w, b + 1) : isNumber(w[b + 1] ?? '') && isMeasure(w[b + 2] ?? '')) { b++; if (isMeasure(w[b + 1] ?? '')) b++; }
  const rest = [...w.slice(0, a), ',', ...w.slice(b + 1)]; if (b - a > 6 || w.slice(a, b + 1).some((x) => NO_NAME.test(x)) || (asked ? i < 0 || w.some((x) => NO_NAME.test(x)) : !rest.every((x) => x === ',' || round(x)))) return undefined;
  // Beside words that nobody understood, a second hour may be somebody's dinner, and a second medicine would be lost.
  if (!rest.every((x) => x === ',' || round(x)) && (hoursOf(rest).length > 1 || rest.some((x) => noun(x) || called(x)))) return undefined;
  // A name we know, what it is for, what it looks like, or a name by its capital. The first word of a sentence has one in any case.
  const stray = rest.every((x) => x === ',' || round(x)) ? undefined : true as const, capital = new Set(as.slice(1).filter((x) => /\p{Lu}/u.test(x)).map(plain)), odd = first >= 0 && !/[^\p{Script=Latin}\p{M}\p{N}\s\p{P}]/u.test(text) && w.slice(a, i).some((x, k) => { const at = a + k; return !saysWhich(x) && !JOINS.test(x) && !JOINS.test(w[at + 1] ?? '') && !namedIn(x, medicines).length && !capital.has(x); }); if (odd && !asked && !oddName(text, w.slice(a, b + 1).join(' '), medicines, names)) return undefined;
  // "2 tablets at 6": the first figure is how many, and that is not for a pattern.
  if (/^\d/.test(w[a])) return undefined; if (/^\d+$/.test(w[a - 1] ?? '') && !/^(?:at|by|um|a|as|las|alle|ore)$/.test(w[a - 2] ?? '')) return undefined;
  const hours = hoursOf(rest); if (hours.length > 4 || (!hours.length && !often && !asked && !partSaid(rest.join(' ')) && !rest.some((x) => /^meal(?!any)/.test(x)) && !DAILY.test(s) && !/^(?:please )?(?:remind|yaad|recuerda|lembr|rappel|erinner|ricorda)/.test(s))) return undefined;
  // Its name as it was written, with its capitals and its accents.
  const from = as.findIndex((_, k) => w.slice(a, b + 1).every((x, j) => plain(as[k + j] ?? '') === x)), what = from < 0 ? w.slice(a, b + 1).join(' ') : as.slice(from, from + b - a + 1).join(' ');
  const made = act('task', { what, ...(often || DAILY.test(s) ? { repeat: 'daily' as const } : {}), ...(hours.length === 1 && hours[0].length === 1 ? { time: hours[0][0] } : {}) }), is = doseIn({ ...made, repeat: 'daily' }, medicines, names); return is && (is.sure || odd) && (i >= 0 || is.name.toLowerCase() === what.toLowerCase()) ? { act: made, hours, ...(odd ? { odd } : {}), ...(stray ? { stray } : {}) } : undefined;
}
/** Several medicines in one breath, each with its own hour: "thyroid tablet at 6 before breakfast and BP tablet at 9 after breakfast, please". Each part has to be wholly understood by itself, or none is read. `said`: the words of that one, so that no hour is taken for its neighbour's. */
export function dosesAlone(raw: string, medicines: Medicine[] = [], names: string[] = []): (DoseAlone & { said: string })[] | undefined {
  const one = doseAlone(raw, medicines, names); if (one) return [{ ...one, said: raw }]; if (raw.length > 240 || /[?;"“”]/.test(raw)) return undefined;
  const parts: string[] = [], small = (x: string) => { const w = wordsOf(mealed(plain(x))); return w.every((y, i) => ROUND.has(y) || isPart(y) || isHour(w, i)); }; let before = '';
  // Words with no medicine in them belong to the one before: "and 8 pm", "please". At the start they belong to the first.
  for (const x of raw.trim().replace(/[.!]+$/, '').split(/\s*,\s*(?:(?:and|aur|then|y|e|et|und|और|आणि|మరియు|மற்றும்|এবং|আর|અને|ಮತ್ತು)\s+)?|\s+(?:and|aur|then|also|phir|y|e|et|puis|und|dann|poi|&|और|आणि|మరియు|மற்றும்|এবং|আর|અને|ಮತ್ತು)\s+/iu)) { if (!x.trim()) continue; if (!small(x)) { parts.push(`${before}${x}`); before = ''; } else if (parts.length) parts[parts.length - 1] += ` and ${x}`; else before += `${x} `; }
  if (parts.length < 2 || parts.length > 4) return undefined; const all = parts.map((said) => { const d = doseAlone(said, medicines, names); return d && (d.hours.length || partSaid(said) || mealPart(said)) ? { ...d, said } : undefined; });
  return all.every((d) => !!d) && new Set(all.map((d) => d!.act.what.toLowerCase())).size === all.length ? all as (DoseAlone & { said: string })[] : undefined;
}
/** "Every day at 6 in the morning, please": when, and not what. */
export function onlyWhen(raw: string): boolean {
  const s = mealed(plain(raw.trim().replace(/[.!]+$/, ''))), w = wordsOf(s); return !/[?;"“”]/.test(raw) && w.length > 1 && w.length < 14 && w.every((x, i) => ROUND.has(x) || isPart(x) || isHour(w, i)) && hoursOf(w).length > 0;
}
/** The hours in a sentence about a medicine that nobody understood wholly, without the figures that say how much. */
export const hoursSaid = (raw: string, part?: string): string[][] => { const sure = hoursOf(wordsOf(mealed(plain(raw.trim().replace(/[.!]+$/, ''))))); return sure.length ? sure : hoursIn(raw, part ?? partSaid(raw)); };
/** What was said and has no place in what would ring, as it was written: "not on Sunday", "every other day", "Amma's". `name`: what the medicine is called. */
export function wordsLeft(raw: string, name = ''): string {
  const s = mealed(plain(raw.trim().replace(/[.!]+$/, ''))), w = wordsOf(s), own = new Set(wordsOf(plain(name))), as = raw.match(/(?:[\p{L}\p{M}\p{N}'-]|\u200c|\u200d)+/gu) ?? [];
  // "Thyroid and BP tablet": both say which. The "other" of "every other day" does not.
  const names = (i: number): boolean => saysWhich(w[i]) && w.slice(i + 1, i + 4).some((y, k, near) => saysMedicine(y) && near.slice(0, k).every((z) => saysWhich(z) || /^(?:and|aur|y|e|et|und|ki|ka)$/.test(z)));
  const odd = new Set(w.filter((x, i) => !ROUND.has(x) && !ASKING.has(x) && !isPart(x) && !isHour(w, i) && !(isAmount(w, i, isNumber) && (isMeasure(w[i + 1] ?? '') || saysMedicine(w[i + 1] ?? ''))) && !isMeasure(x) && !own.has(x) && !saysMedicine(x) && !names(i) && !/^\d/.test(x) && x.length > 1));
  const at = as.map((x) => odd.has(plain(x))), runs: string[] = []; for (let i = 0; i < as.length; i++) {
    if (!at[i]) continue; let a = i, b = i; while (a > 0 && /^(?:for|on|not|but|only|from|until|every|each|in|with|a|the|next|to|\d+)$/i.test(as[a - 1])) a--;
    for (let k = b + 1; k <= b + 4 && k < as.length && !/^\d/.test(as[k]); k++) if (at[k]) b = k; if (/^(?:other|alternate|second|third)$/i.test(as[b]) && /^days?$/i.test(as[b + 1] ?? '')) b++; runs.push(as.slice(a, b + 1).join(' ')); i = b;
  } return runs.join(', ').slice(0, 80);
}
