// A medicine and an hour, read on the phone alone: "Remind me thyroid tablet at 6", "roz subah 6 baje BP ki goli". Whoever says no to a model takes tablets too.
// Every word has to be the medicine's name, a part of when, or one of the small words below. With any other word the sentence is not read, as before.
import { act, type Act } from './acts.ts';
import type { Medicine } from './hands.ts';
import { daySaid } from './daywords.ts';
import { doseIn, ERRAND, leftOut, norm, saysMedicine, SHOP, timesADay } from './medicine.ts';
import { hoursIn, partSaid } from './which.ts';

/** What stands round a name and an hour and changes neither. No word for "not", for a day, for "once" or for something that happened is among them. */
const ROUND = new Set(('remind reminder me to of about for take taking have need my the a an at by in on every each day daily everyday please pls oclock and i '
  + 'roz rozana har din mujhe muje yaad dilana dilao dilaana dila dena do baje ko ki ka ke meri mera apni lena leni lene hai hain khana khani leta leti hoon hun subah-subah aur '
  + 'recuerdame recordar tomar tomo cada dia dias todos los las la el mi a de por del y favor '
  + 'lembra lembre me lembrar todo todos os as minha meu da as e '
  + 'rappelle rappelez moi prendre prends je tous les jours chaque jour le ma mon du au matin heures heure h et '
  + 'erinner erinnere mich an meine mein die das den nehmen nehme ich jeden tag taglich um uhr am und bitte '
  + 'ricordami prendere prendo ogni giorno tutti i giorni il mia mio alle ore di per favore').split(' '));
const DAILY = /\b(?:every ?day|each day|daily|roz|rozana|har din|cada dia|todos (?:los|os) dias|tous les jours|chaque jour|jeden tag|taglich|ogni giorno|tutti i giorni)\b/;
const plain = (s: string) => norm(s).normalize('NFD').replace(/\p{M}/gu, '');
/** Its words, with an hour kept in one piece: 6, 6:30, 6 am. */
const wordsOf = (s: string): string[] => s.replace(/([ap])\.\s?m\b\.?/g, '$1m').replace(/(\d)\.(?=\d\d\b)/g, '$1:').match(/\d{1,2}:\d\d|\d+(?=[ap]m\b)|[\p{L}\p{N}'-]+/gu) ?? [];
const BEFORE = /^(?:at|by|as|las|um|alle|a|and|y|e|et|und|aur)$/, AFTER = /^(?:am|pm|baje|bje|o'?clock|uhr|h|heures?|ore)$/;
/** Is the word at this place an hour? A figure is, when it is the only one or stands where an hour stands: in "insulin 10 at 8" the ten is how much. A word is only where an hour can stand: "once" is eleven in Spanish, and "jeden" is one in Polish. */
const isHour = (w: string[], i: number): boolean => /^\d{1,2}(?::\d\d)?$/.test(w[i]) ? hoursIn(w[i]).length > 0 && (/:/.test(w[i]) || w.filter((x) => /^\d/.test(x)).length === 1 || BEFORE.test(w[i - 1] ?? '') || AFTER.test(w[i + 1] ?? '') || isPart(w[i + 1] ?? '') || isPart(w[i - 1] ?? '')) : !ROUND.has(w[i]) && !/'/.test(w[i]) && hoursIn(w[i]).length > 0 && (BEFORE.test(w[i - 1] ?? '') || AFTER.test(w[i + 1] ?? ''));
const isPart = (x: string) => /^(?:am|pm)$/.test(x) || partSaid(x) !== undefined;
/** The hours in these words, and nothing that only looks like one. */
const hoursOf = (w: string[]): string[][] => { const t = w.filter((x, i) => isHour(w, i) || isPart(x) || /^(?:and|aur|y|et|und)$/.test(x)).join(' '); return hoursIn(t, partSaid(t)); };
/** A word for "no" or "not", wherever it stands. Then nothing is read, because a no that is taken for a yes rings every day. "No" and "na" are small words in Portuguese, and a sentence with them stays unread too. */
const NO = /(?<![\p{L}'])(?:no|not|never|none|without|don'?t|won'?t|can'?t|cannot|nahi+n?|nai|na|mat|nao|nunca|jamas|sem|sin|non|mai|senza|ne|pas|jamais|sans|nicht|nie|niemals|kein\p{L}*|ohne|stop\p{L}*|skip\p{L}*|band)(?![\p{L}'])/u;
export const saysNo = (said: string): boolean => NO.test(plain(said)) || leftOut(said);
/** A day was said, so it is not every day's. "De la mañana" is the morning, and not tomorrow. */
const someDay = (said: string): boolean => daySaid(said.replace(/\b(?:de|por) la mañana/giu, ' '));
/** Who said it, or what is to happen with it. None of these is in the name of a medicine. */
const NO_NAME = /^(?:doctor|dr|said|says|told|tell|ask|he|she|they|we|you|it|is|was|new|which|what|when|if|not|no|never|don'?t|stop|skip|miss|took|taken|after|before|with|without|until|or|but|than|instead|double|half|two|three|once|next|last|nahi|mat|band|nicht|kein\w*|sin|sem|sans|ohne|senza|charge|charger|cover|screen)$/;
const JOINS = /^(?:ki|ka|ke|de|del|da|do|para|pour|per|for|fur|gegen|contre|contra)$/, THE = /^(?:the|my|la|el|los|las|o|a|os|as|le|les|il|lo|die|den|das|mi|minha|meine|ma|mia)$/;

/** `act`: with its hour only where one was said that can be no other. The question about any other is asked where a medicine is filed (turn.ts). `hours`: every one that was said, with two for one that can be of the morning or of the evening. */
export interface DoseAlone { act: Act; hours: string[][] }
/** `asked`: they tapped "Make it a task", so words that say nothing about when may stand beside it: "BP tablet, 9 pm, daily, the white one". A day may not, because then it is not every day's. */
export function doseAlone(raw: string, medicines: Medicine[] = [], names: string[] = [], asked = false): DoseAlone | undefined {
  const text = raw.trim().replace(/[.!]+$/, ''), s = plain(text); if (/[?;"“”]/.test(raw) || s.length > (asked ? 200 : 90) || ERRAND.test(s) || SHOP.test(s) || saysNo(text) || someDay(text)) return undefined;
  const often = timesADay(text), w = wordsOf(often ? s.replace(/\b(?:once|twice|thrice|(?:two|three|2|3) times|(?:do|teen|2|3) baar)(?: (?:a|per|each|every))?(?: day| din)?(?: mein| me)?\b/g, ' daily ') : s), round = (x: string) => ROUND.has(x) || isPart(x) || isHour(w, w.indexOf(x));
  const own = wordsOf(text), i = w.findIndex((x, k) => saysMedicine(x) || (own.length === w.length && saysMedicine(own[k]))); let a: number, b: number;
  if (i < 0) { a = w.findIndex((x) => !round(x)); if (a < 0) return undefined; b = a; while (b + 1 < w.length && !round(w[b + 1])) b++; }   // by its own name alone: "Thyronorm at 6"
  else {
    a = i; b = i; while (a > 0 && i - a < 4 && (!round(w[a - 1]) || (JOINS.test(w[a - 1]) && a > 1 && !round(w[a - 2])))) a--;
    if (JOINS.test(w[b + 1] ?? '')) { let c = b + 2; while (THE.test(w[c] ?? '')) c++; const from = c; while (c < w.length && !round(w[c]) && c - from < 3) c++; if (c > from) b = c - 1; }
  }
  const rest = [...w.slice(0, a), ',', ...w.slice(b + 1)]; if (b - a > 6 || w.slice(a, b + 1).some((x) => NO_NAME.test(x)) || (asked ? i < 0 || w.some((x) => NO_NAME.test(x)) : !rest.every((x) => x === ',' || round(x)))) return undefined;
  // "2 tablets at 6": the first figure is how many, and that is not for a pattern.
  if (/^\d/.test(w[a])) return undefined; if (/^\d+$/.test(w[a - 1] ?? '') && !/^(?:at|by|um|a|as|las|alle|ore)$/.test(w[a - 2] ?? '')) return undefined;
  const hours = hoursOf(rest); if (hours.length > 4 || (!hours.length && !often && !asked && !partSaid(rest.join(' ')) && !DAILY.test(s) && !/^(?:please )?(?:remind|yaad|recuerda|lembr|rappel|erinner|ricorda)/.test(s))) return undefined;
  // Its name as it was written, with its capitals and its accents.
  const as = wordsOf(text), from = as.findIndex((_, k) => w.slice(a, b + 1).every((x, j) => plain(as[k + j] ?? '') === x)), what = from < 0 ? w.slice(a, b + 1).join(' ') : as.slice(from, from + b - a + 1).join(' ');
  const made = act('task', { what, ...(often || DAILY.test(s) ? { repeat: 'daily' as const } : {}), ...(hours.length === 1 && hours[0].length === 1 ? { time: hours[0][0] } : {}) }), is = doseIn({ ...made, repeat: 'daily' }, medicines, names); return is?.sure && (i >= 0 || is.name.toLowerCase() === what.toLowerCase()) ? { act: made, hours } : undefined;
}
/** "Every day at 6 in the morning, please": when, and not what. */
export function onlyWhen(raw: string): boolean {
  const s = plain(raw.trim().replace(/[.!]+$/, '')), w = wordsOf(s); return !/[?;"“”]/.test(raw) && w.length > 1 && w.length < 14 && w.every((x, i) => ROUND.has(x) || isPart(x) || isHour(w, i)) && hoursOf(w).length > 0;
}
