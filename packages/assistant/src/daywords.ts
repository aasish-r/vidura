// The words that say which part of the day, and which day, in the languages we read. A reader fills in "today" by itself, and a medicine that rings today and never again
// is worse than one ring too many. So for a medicine a day counts only when a word of the sentence says it. No native speaker has read this list.
import { latinOf } from '@vidura/core';

export const bare = (s: string): string => latinOf(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/ı/g, 'i').replace(/ß/g, 'ss');
const words = (s: string): string[] => bare(s).match(/[\p{L}\p{M}\p{N}]+/gu) ?? [], set = (s: string) => new Set(words(s));
const later = <T>(make: () => T): (() => T) => { let had: T | undefined; return () => had ??= make(); };

const PARTS = later(() => ({
  morning: set(`morning mornings subah subh savera savere saver sakali sakal sakale savare savar savarni shokal sokal shokale sokale belagge beligge ravile rave kaalai kalai kaalaila udayam poddunna podhunna poddunne manana madrugada manha matin matins morgens fruh vormittag vormittags mattina mattino stamattina ochtend ochtends formiddag formiddagen morgon morgonen morgenen aamulla aamuisin reggel dimineata rano utrom utra vranci sabah sabahlari pagi sang umaga asubuhi
    सुबह सवेरे सकाळी సకాళ ఉదయం పొద్దున పొద్దున్న காலை காலையில் ಬೆಳಿಗ್ಗೆ രാവിലെ সকালে সকাল સવારે સવાર ਸਵੇਰੇ ਸਵੇਰ ସକାଳେ صبح صباحا الصباح πρωι בבוקר утром утра вранці ранку`),
  afternoon: set('afternoon afternoons dopahar dupari dupur dupure bapore madhyahnam mathiyam madhyahna uchakku nachmittag nachmittags mittags pomeriggio apresmidi ogledensonra popołudniu tarde tardes middag middags eftermiddag eftermiddagen iltapaivalla delutan odpoledne popoludniu dnem siang chieu hapon mchana दोपहर दुपारी మధ్యాహ్నం மதியம் ಮಧ್ಯಾಹ್ನ ഉച്ചയ്ക്ക് দুপুরে બપોરે ਦੁਪਹਿਰੇ دوپہر ظهرا بعدازظهر צהריים дня'),
  evening: set(`evening evenings shaam sham sandhyakali sanjh sanje sayantram saayantram sayankalam saayangalam maalai malai vaikunneram bikel bikele shondha sondha sanjhe soir soirs abend abends sera stasera avond avonds kvall kvallen aften aftenen illalla iltaisin este seara vecer wieczorem vecherom uvecheri aksam aksamlari sore gabi jioni शाम संध्याकाळी సాయంత్రం மாலை மாலையில் ಸಂಜೆ വൈകുന്നേരം বিকেলে সন্ধ্যায় সন্ধ্যা સાંજે ਸ਼ਾਮ ਸ਼ਾਮੀਂ ସନ୍ଧ୍ୟା شام مساء عصر βραδυ בערב вечером вечера ввечері вечора`),
  night: set(`night nights tonight raat raati raatri ratri ratre raatre rat rate raate iravu rathri raathri noche noches noite noites nuit nachts nacht notte stanotte natten ejjel noaptea noc nocy nochyu gece geceleri malam dem usiku bedtime रात रात्री రాత్రి இரவு ರಾತ್ರಿ രാത്രി রাতে রাত રાત્રે રાત ਰਾਤ ਰਾਤੀਂ ରାତି رات رات لیل ليلا الليل شب νυχτα בלילה ночью ночи вночі ночі`),
}));
const INSIDE = { morning: /朝|早上|早晨|上午|아침|오전|เช้า/u, afternoon: /昼|下午|中午|오후|점심|บ่าย/u, evening: /夕方|傍晚|저녁|เย็น/u, night: /夜|晚上|晚|睡前|밤|คืน|ค่ำ/u };
export type DayPart = 'morning' | 'afternoon' | 'evening' | 'night';
/** The part of the day of one word, or of a script that puts no space between them. */
export const partOf = (word: string): DayPart | undefined => { const w = bare(word), all = PARTS(); return (Object.keys(all) as DayPart[]).find((p) => all[p].has(w)) ?? (/[\u0e00-\u0e7f\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/.test(word) ? (Object.keys(INSIDE) as DayPart[]).find((p) => INSIDE[p].test(word)) : undefined); };

const DAYS = later(() => {
  const out = set(`today tonight tomorrow tmrw tmw yesterday now once aaj kal parso parson abhi aaji udya parva nale naale repu ellundi eeroju eroju ivala ivvala innaiku innaikku inniku indru naalai naalaikku nalaiku ivattu indu innu nale naale nalle aj aajke ajke agamikal kalke aaje kale ajj ajji bhalke hoy manana anoche hoje amanha aujourd demain heute morgen uebermorgen ubermorgen oggi domani stasera stamattina stanotte dopodomani vandaag vanavond vanmorgen overmorgen idag ikvall imorgon dag tanaan huomenna dzis dzisiaj jutro dnes zitra ma holnap azi maine segodnya zavtra bugun yarin hari besok nanti hom ngay ngayon bukas mamaya leo kesho sasa
    आज कल परसों अभी उद्या परवा ఈరోజు ఇవాళ ఇవ్వాళ రేపు ఇప్పుడు இன்று இன்னைக்கு நாளை நாளைக்கு இப்போ இப்போது ಇವತ್ತು ಇಂದು ನಾಳೆ ಈಗ ഇന്ന് നാളെ ഇപ്പോൾ আজ আজকে কাল আগামীকাল এখন આજે કાલે હમણાં ਅੱਜ ਕੱਲ੍ਹ ਕੱਲ ਹੁਣ ଆଜି କାଲି آج کل ابھی اليوم غدا الليلة الآن امروز فردا امشب الان σημερα αυριο αποψε τωρα היום מחר הלילה עכשיו сегодня завтра сейчас сьогодні завтра зараз`);
  // The days of the week, from the platform itself, whole and as people shorten them in English.
  for (const code of 'en hi mr te ta kn ml bn gu pa or ur es pt fr de it nl sv da fi pl cs hu ro ru uk el tr ar fa he id vi fil sw'.split(' ')) for (let i = 0; i < 7; i++) { const w = words(new Intl.DateTimeFormat(code, { weekday: 'long', timeZone: 'UTC' }).format(Date.UTC(2026, 11, 20 + i))); if (w.length === 1 || w[0]?.length > 3) out.add(w[0]); }
  for (const w of 'mon tue tues wed weds thu thur thurs fri sat sun somvar somwar mangal mangalvar mangalwar budh budhvar budhwar guruvar guruwar veervar shukra shukravar shukrawar shanivar shaniwar ravivar raviwar itvaar itwar somavaram mangalavaram budhavaram guruvaram sukravaram shanivaram adivaram thingal sevvai budhan vyazhan velli sani nyayiru'.split(' ')) out.add(w);
  for (const w of ['di', 'thu', 'hari', 'dag', 'ma', 'sun', 'nu', 'o', 'den'].filter((x) => x !== 'thu' && x !== 'sun')) out.delete(w); return out;
});
/** Two words that say a day: "ee roju", "to night", "hari ini", "i dag", "this evening". */
const PAIRS = /\b(?:ee roju|e roju|i roju|hari ini|malam ini|i dag|i kvall|i morgon|hom nay|toi nay|ngay mai|gabi ito|leo usiku|ce soir|ce matin|cette nuit|esta noche|esta tarde|esta manana|hoje a noite|heute abend|heute nacht|this (?:morning|afternoon|evening|night)|aaj raat|bu (?:aksam|gece|sabah)|ma este|day after|next (?:week|month)|dzis wieczorem|\d{1,2}(?:st|nd|rd|th)|(?:on|the) \d{1,2} \p{L}{3,}|\d{1,2} (?:tareekh|tarikh|jan\w*|feb\w*|mar\w*|apr\w*|may|jun\w*|jul\w*|aug\w*|sep\w*|oct\w*|nov\w*|dec\w*)|(?:in|after) (?:\d+|an?|one|half an?) (?:hours?|minutes?|mins?|days?))\b/u;
const DAY_INSIDE = /今日|明日|今夜|今晩|今天|明天|今晚|现在|今|오늘|내일|지금|วันนี้|พรุ่งนี้|คืนนี้|ตอนนี้/u;
/** The short English names of days. "সাত" and "सात" are seven, and "sat" only once they are in Latin letters: these count only where they were written so. */
export const SHORT = /^(?:sun|mon|tues?|weds?|thurs?|thu|thur|fri|sat|sats|suns|mons)$/;
const inLatin = (w: string): boolean => /^[\p{Script=Latin}\p{M}]+$/u.test(w);
/** Does a word of the sentence say which day? */
export const daySaid = (said: string): boolean => { const all = DAYS(), short = (w: string): boolean => SHORT.test(w) && !(said.match(/[\p{L}\p{M}]+/gu) ?? []).some((x) => inLatin(x) && words(x).includes(w)); return words(said).some((w) => all.has(w) && !short(w)) || PAIRS.test(words(said).join(' ')) || DAY_INSIDE.test(said) || /\d{4}-\d\d-\d\d|\d{1,2}[/.]\d{1,2}(?![\d:])/.test(said); };
