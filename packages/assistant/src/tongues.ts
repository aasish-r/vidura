// Which language a sentence is in, when it is neither English nor Hindi, and how the platform writes a day or a length of time there.
// Vidura's own fixed sentences exist in English and in Hindi. A line that a model writes can be in any language, and what code puts into it has to be in the same one.
import { addDays, type Day, dayNo, fold, latinOf, nightOf, type Wall } from '@vidura/core';

/** English only for now (#183, the owner's word of 27 December 2026). One switch. Off, seven languages are answered and many more are read, as before. What is about danger does not go by it. */
export const english = { only: true };
const words = (s: string) => new Set(s.split(' '));
/** Small everyday words that point to one language. Words that are also English or Hindi in Latin letters are left out. */
const MARKS: [string, Set<string>][] = [
  ['es', words('almuerzo desayuno mejor otro otra hago hacer día días el la las los un una unos unas del por para con que qué cuándo cuando cuánto cuánta cuántos cuántas cuanto cuanta cuantos cuantas cómo dónde donde quién mi mis tu su está están estoy este esta esto hoy ayer mañana noche noches semana mes año años fue fui ha hace tengo tiene puedo debo debería quiero más pero muy también gasté pagué compré ir ya le al nos y en de se última último vez voy anoche debe deben todavía aún llevo agarro cuesta me lunes martes miércoles jueves viernes sábado domingo reserva yo ellos ella solo sola')],
  ['pt', words('almoço o os um uma uns umas da dos nas nos pelo pela com para que quando quanto quanta quantos quantas onde quem meu minha meus minhas este esta isso hoje ontem amanhã noite noites semana mês mes ano anos foi fui tenho tem posso devo deveria quero mais mas muito também não nao paguei comprei gastei ir eu está estou já ao em de e última último vez vou me ofereceram pego aulas reais ainda deve devem ou troca trocar é aí guarda no praia sábado segunda terça quarta quinta sexta')],
  ['fr', words('déjeuner dîner chez lui leur leurs voici donc alors week-end propose proposent à après avant peine dormi le la les un une des du de je tu il elle nous vous est suis quand combien où ou qui quoi comment pourquoi mon mes cette ce hier demain soir nuit nuits semaine mois année avec pour sur dans pas dois puis payé acheté dépensé et mais dernier dernière fois ai lundi mardi mercredi jeudi vendredi samedi dimanche')],
  ['de', words('mittagessen abendessen erinnere jeden der ein eine einen ich du wir ist sind habe wann wie viel wieviel viele wer wo warum meine meinen dieser diese heute gestern morgen abend nacht nächte woche monat jahr mit für auf nicht kann soll sollte und oder aber bezahlt gekauft zum zur letzte letzten mal hat hast haben den dem das mir mich neue neuer neuen neues ja nein braucht brauche muss geht kommt bin wird bei vom seine ihr montag dienstag mittwoch donnerstag freitag samstag sonntag bestell bestelle bestellen sie ihrem ihren ihrer zu lass lasse')],
  ['it', words("pranzo colazione il lo gli la le i un una uno di del della dell dello dei degli delle al alla allo ai agli alle nel nella nei dal dalla dai sul sulla da se e ed è c'è l'ho l'ultima l'ultimo quando quanto quanta quanti quante dove chi come perché mio mia miei mie suo sua questo questa questi queste oggi ieri domani sera stasera notte notti settimana settimane mese mesi anno anni con per che cosa ho hai ha hanno abbiamo sono sei siamo stato stata era fa mi ti ci si lui lei posso può devo deve dovrei più ma molto anche ancora non pagato comprato speso fatto preso visto scade scadenza prima dopo ultima ultimo volta volte prestato lunedì martedì mercoledì giovedì venerdì")],
  ['pl', words('ten ta za na w z do się jest nie czy ile kiedy kto gdzie dlaczego mój moja moje mam dziś dzisiaj wczoraj jutro wieczorem noc tydzień miesiąc rok kupić kupiłem kupiłam zapłaciłem zapłaciłam ostatni ostatnio raz używany mogę powinienem powinnam oraz ale')],
  ['nl', words('de het een ik jij wij zijn heb heeft wanneer hoe veel hoeveel wie waar waarom mijn deze dit vandaag gisteren morgen avond nacht nachten maand jaar met voor niet moet maar betaald gekocht laatste keer')],
  ['sv', words('jag och att det på är inte har för ska min mitt mina hos eller när vad hur idag igår imorgon ikväll vecka månad åt från kan kronor hon han vi också redan måste betalade köpte')],
  ['id', words('saya aku kamu kapan berapa siapa apa kenapa hari ini kemarin besok malam minggu bulan tahun dengan untuk dari yang tidak bisa boleh haruskah sudah belum ibu beli bayar terakhir')],
  ['sw', words('mimi wewe lini ngapi nini nani wapi vipi leo kesho usiku wiki mwezi mwaka kwa wa ni nina nilinunua nililipa nimelipa hii huu pesa shule kulipa niende nilienda mara mwisho')],
  ['fil', words('ako ikaw siya kailan magkano ilan sino saan bakit paano ngayon kahapon bukas gabi linggo buwan taon ang ng mga hindi pwede puwede dapat noong huling')],
  ['tr', words('sen bir ne zaman kaç kim nerede neden bugün dün yarın akşam gece hafta yıl için ve değil mı miyim mıyım bu')],
  ['hu', words('vagy nem hogy és van volt lesz mikor mennyi hol holnap tegnap hétfőn kedden szerdán csütörtökön pénteken szombaton vasárnap nálam nekem neki utoljára ugyanakkor hagyjam akarja akarom kell menjek vegyek mit miért egy az ezt azt még már csak veszek megyek legyen')],
  ['ro', words('și sau este sunt cât când unde mâine azi ieri să mă pentru vreau trebuie cumpăr merg săptămâna')],
  ['cs', words('jsem kdy kolik zítra dnes včera mám mám-li koupit jít nebo když ještě peníze týden')],
  ['fi', words('minä onko milloin paljonko huomenna tänään eilen vai pitäisikö menenkö ostanko viikko vuosi')],
  ['vi', words('tôi không bao nhiêu hôm nay ngày mai có nên mua hay đi tiền')],
  // Languages of India in Latin letters. They are answered in English, so nothing has to be written in them, and only their name is needed.
  ['ta', words('enna eppo eppadi evlo evvalavu naalaikku naalai innikku netru nethu indha kaalaila saayangalam manikku naan en enakku unakku pannanum vaanganum irukku illa kooda pogalama pogalaama pannalama pannalaama vendama vendaama venum venam mudikkalama mudikkanum kudukkalama')],
  ['te', words('eppudu entha nenu repu eevala ivala ninna ippude ippudu naaku naku nuvvu meeru undi unnayi ledu leka leda kavali ivvali cheyyali pettala pettali ammala ammali inka enduku ekkada konala konali vellala vellali antunnaru antunnadu teesukovala teesukovali')],
  ['kn', words('yavaga eshtu naanu ivattu nale ninna helala helali nodide nodidde jote mattu beda beku yaake gottu maadali maadla hogala hogli avala avanu avalu kodla kodisla hudugi')],
  ['ml', words('eppol ethra njan innu naale enthu evide venam venda cheyyano pokano vaangano kodukkano atho undo alle')],
  ['bn', words('ami amar tumi tomar kobe koto aajke kothay keno korbo jabo nebo debo khabo kinbo eta ota holo hobe hoyeche bhalo kichu ekta naki dibo')],
  ['mr', words('kadhi kiti mala maza mazi majha majhi ahe aahe aahet gheu gheto gheun junich zala jhala zali nako pahije kuthe aata ani aani khup mhanje mhanun tula tyala tila amhi tumhi deu karaycha udya zop lagel milnar bolto nighaycha ravivari shanivari somvari ithech')],
  ['gu', words('kyare ketla ketlu ketli chhe mane tame nathi karvu javu aapvu levu joie maru tamaru kem aapu jaiye')],
  ['pa', words('kehnda kehndi kehnde milange karange karda kardi tusi tussi tenu mainu sanu ohna ohnu ehnu kithe kiddan hunda hundi vadhu jawange laina chahida chahidi painda vekh kujh hor')],
];
const ENGLISH = words("the i i'm i've my is are was were did do does how much many what when where who which should can could have has had to of for and in on at it this that with from last a an be will not we you if about so go");
const HINDI = words('aadha aadhi aadhe bachche bachcha dena lena leni deni lun loon jau jaun chahiye raha rahi rahe wala wali saath agar toh phir abhi hai hain tha thi ka ki ke ko mein se kya kab kitna kitne kitni aaj kal nahi aur par pe hua hui gaya gayi liya diya karna karu kar mera meri mere maine raat subah shaam');
const SCRIPTS: [string, RegExp][] = [['ta', /[\u0b80-\u0bff]/], ['te', /[\u0c00-\u0c7f]/], ['kn', /[\u0c80-\u0cff]/], ['ml', /[\u0d00-\u0d7f]/], ['bn', /[\u0980-\u09ff]/], ['or', /[\u0b00-\u0b7f]/], ['si', /[\u0d80-\u0dff]/], ['gu', /[\u0a80-\u0aff]/], ['pa', /[\u0a00-\u0a7f]/], ['ur', /[ٹڈڑےں]/], ['ar', /[\u0600-\u06ff]/], ['uk', /[іїєґ]/i], ['ru', /[\u0400-\u04ff]/], ['el', /[\u0370-\u03ff]/], ['he', /[\u0590-\u05ff]/], ['th', /[\u0e00-\u0e7f]/], ['ko', /[\uac00-\ud7af]/], ['ja', /[\u3040-\u30ff]/], ['zh', /[\u4e00-\u9fff]/], ['am', /[\u1200-\u137f]/]];

const SPOKEN = new Set(['es', 'pt', 'fr', 'de', 'it']);
/** Read, never written, and known here by a few words only. */
const UNSPOKEN = new Set(['hu', 'ro', 'cs', 'fi', 'vi', 'ta', 'te', 'kn', 'ml', 'bn', 'mr', 'gu', 'pa']);
/** What is said of too many tablets and of dying. It comes with every opening, because danger waits for no file. */
const GRAVE: Record<string, string> = { es: 'he tomé tomado pastilla pastillas morir matarme quitarme', pt: 'tomei engoli comprimido comprimidos remédio morrer matar', fr: "j'ai pris avalé comprimé comprimés pilules pilule plaquette toutes mourir", de: 'tablette tabletten geschluckt genommen alle sterben umbringen', it: 'preso ingoiato compresse compressa pastiglie pillole morire tutte uccidermi' };
let told: [string, Set<string>][] | undefined, more: Record<string, string> | undefined;
/** Every word that `foreign` goes by. One that is also English or Hindi here does not count twice. */
const TOLD = (): [string, Set<string>][] => told ??= MARKS.map(([code, set]) => [code, GRAVE[code] ? new Set([...set, ...`${GRAVE[code]} ${more?.[code] ?? ''}`.split(' ').filter((x) => x && !ENGLISH.has(x) && !HINDI.has(x))]) : set]);
/** For the tests, which take them away. */
export const setWords = (words: Record<string, string> | undefined): void => { more = words; told = undefined; };
const TWINS = new Set(['no', 'me', 'a', 'as', 'do', 'so', 'to', 'on', 'in', 'an', 'is', 'at', 'he', 'die', 'war', 'us']);
/** Small words that English or Hindi sentences have as well: "remind me", "no", "le lo". Alone they fetch nothing. */
const NEAR = words('le ho de di lo du ya come');
/** A few that stand in many a sentence with no other word of the list above. They only fetch. */
const HINT = words('agora ahora jetzt pagar comprar euro euros quedan restano');
/** Could this be one of the five? A letter with a mark, or one small word of theirs. */
const looksLike = (text: string): boolean => /[à-öø-ÿœ¿¡]/iu.test(text) || (text.toLowerCase().match(/[\p{L}'’]+/gu) ?? []).some((x) => !TWINS.has(x) && !NEAR.has(x) && !ENGLISH.has(x) && !HINDI.has(x) && (HINT.has(x) || MARKS.some(([code, set]) => SPOKEN.has(code) && set.has(x))));
/** What is fetched before an answer: four seconds and no longer, and when it does not come, `without`. */
export const inTime = async (came: Promise<boolean>, without: boolean): Promise<boolean> => { let late: ReturnType<typeof setTimeout> | undefined; try { return await Promise.race([came, new Promise<boolean>((no) => { late = setTimeout(no, 4000, without); })]); } catch { return without; } finally { clearTimeout(late); } };
/** Before the language of a sentence is asked for: may it be one of the five, their other words are fetched. Without them it goes by the few above. True when they have just come. */
export const wordsFor = async (...said: string[]): Promise<boolean> => !more && said.some(looksLike) && inTime(import('./more-words.ts').then((m) => { setWords(m.MORE_WORDS); return true; }), false);
/** A small everyday word of any language here. */
export const everyday = (w: string): boolean => ENGLISH.has(w) || HINDI.has(w) || MARKS.some(([, set]) => set.has(w));
/** Marathi and Nepali share their letters with Hindi. These words, and the letter that Hindi does not have, tell them apart. */
const NAGARI: [string, RegExp][] = [
  ['mr', /ळ|(?<![\p{L}\p{M}])(?:आहेत?|नाहीत?|केव्हा|कधी|किती|मला|तुला|त्याला|तिला|आणि|झाल[ाीेो]|बदलल[ाीे]|शेवटच[ाीे]|माझ[ाीे]|माझ्या|घेऊ|करू|जाऊ|देऊ|हवं|हवे|नको|काय|कुठे|आज|उद्या|काल)(?![\p{L}\p{M}])|(?<![\p{L}\p{M}])[\p{L}\p{M}]{2,}(?:ीच[ाीे]|च्या)(?![\p{L}\p{M}])/gu],
  ['ne', /(?<![\p{L}\p{M}])(?:छन?|छु|छैन|हुन्छ|गर्ने|गर्नु|गरेको|भयो|कति|कहिले|मलाई|तिमी|हामी|भोलि|हिजो|लाई)(?![\p{L}\p{M}])/gu],
];
/** "आज" and "करू" are at home in both, so one such word alone is no proof. */
const SHARED = /^(?:आज|काल|काय|जाऊ|करू|कति)$/u;
/** Two small words of English at least. */
export const looksEnglish = (text: string): boolean => new Set((text.toLowerCase().match(/[\p{L}'’]+/gu) ?? []).filter((x) => ENGLISH.has(x))).size > 1;
/** "What can you do?", as a whole sentence, in each language that is spoken here. So short a question has too few words to be known by them, and its answer has to be in its own language. */
const CAN: [string, RegExp][] = [
  ['en', /^(?:(?:so |and |but )?what (?:all )?can (?:you|u|i) (?:do|say|ask)(?: for me)?|what do you do|how (?:can|do) you help(?: me)?|help(?: me)?)$/],
  ['hi', /^(?:(?:tu|tum|aap|aur|to|bhai|yaar|vidura) )*(?:mere liye )?ky?a+(?: ky?a+)?(?: sab)? (?:(?:kar|bata|de|madad kar) sak(?:ta|te|ti)(?: hai| ho| hain| h)?|kart[aei](?: hai| ho| hain| h)?)(?: (?:tu|tum|aap|bhai|yaar))*$|^(?:तू |तुम |आप )?क्या(?: क्या)? (?:कर सक(?:ता|ते|ती)|कर(?:ता|ते|ती)) (?:है|हो|हैं)$/],
  ['es', /^(?:y )?(?:qué|que) (?:(?:puedes|sabes|puede|sabe)(?: tú| usted)? hacer|haces|puedo (?:decir|pedir|preguntar)(?:te)?)(?: por mí| por mi)?$/], ['pt', /^(?:e )?(?:o )?(?:que|quê) (?:(?:você |tu |vc )?(?:pode|podes|sabe|sabes|consegue) fazer|(?:você |vc )?faz|(?:eu )?posso (?:dizer|pedir|perguntar))(?: por mim)?$/],
  ['fr', /^(?:et )?(?:que (?:peux[ -]tu|pouvez[ -]vous|sais[ -]tu|savez[ -]vous) faire|qu['’]est[ -]ce que (?:tu peux|vous pouvez|tu sais|vous savez) faire|(?:tu peux|vous pouvez|tu sais) faire quoi|que puis[ -]je (?:dire|demander))$/], ['de', /^(?:und )?was (?:kannst du|können sie|kann ich)(?: alles)?(?: (?:tun|machen|sagen|fragen))?$/],
  ['it', /^(?:e )?(?:(?:che )?cosa|che) (?:(?:puoi|sai|può|sa) fare|fai|posso (?:dire|chiedere)(?:ti)?)(?: per me)?$/]];
export const asksWhatICan = (said: string): string | undefined => { const t = said.toLowerCase().normalize('NFC').replace(/[¿?!.,।…]+/g, ' ').replace(/\s+/g, ' ').trim(); return t.length > 60 ? undefined : CAN.find(([, re]) => re.test(t))?.[0]; };
/** English has these as well: "No, Kiran Rao owes me 500" is not Portuguese. By themselves they prove no other language. */
/** The code of the language, `xx` for one that code cannot write, or nothing for English and Hindi. When in doubt, nothing. */
export function foreign(text: string): string | undefined {
  if (/[\u0900-\u097f]/.test(text)) return NAGARI.find(([, re]) => { const hit = text.match(re) ?? []; return hit.length > 1 || (hit.length === 1 && !SHARED.test(hit[0])); })?.[0]; for (const [code, re] of SCRIPTS) if (re.test(text)) return code;
  const can = asksWhatICan(text); if (can) return can === 'en' || can === 'hi' ? undefined : can;
  const w = text.toLowerCase().normalize('NFC').match(/[\p{L}\p{M}'’]+/gu) ?? [], found = (set: Set<string>) => [...new Set(w)].filter((x) => set.has(x)), hits = (set: Set<string>) => found(set).length;
  // "Quando", "la" and "con" are at home in three languages. When two are level, the words that only one of them has decide, and when those are level too, no language is named.
  const own = /[¿¡ñ]/i.test(text) ? 'es' : /[ãõ]/i.test(text) ? 'pt' : '', ranked = TOLD().map(([code, set]) => ({ code, n: hits(set) + (code === own ? 1 : 0), only: found(set).filter((x) => TOLD().filter(([, other]) => other.has(x)).length === 1).length, sure: code === own || found(set).some((x) => x.length > 4) })).sort((a, b) => b.n - a.n || b.only - a.only), [best, next] = ranked, home = Math.max(hits(ENGLISH), hits(HINDI));
  // One short word proves nothing: "le" is French, and it is Hindi for "take".
  if (best.n > home && (best.code === own || !found(TOLD().find(([c]) => c === best.code)![1]).every((x) => TWINS.has(x))) && (best.n > 1 || (best.sure && w.length < 5))) {
    if (best.n === next.n && best.only === next.only) return 'xx';
    // "la ... chi", "ta ... na": two scraps of three letters are at home in Marathi and Bengali as well. A longer word of another list, or no longer word at all in a language that is only read, and nobody can be sure.
    const mine = found(TOLD().find(([c]) => c === best.code)![1]); if (best.n < 3 && best.code !== own && mine.every((x) => x.length < 4) && (!SPOKEN.has(best.code) || TOLD().some(([c, set]) => c !== best.code && found(set).some((x) => x.length > 3 && !mine.includes(x))))) return 'xx';
    // Neighbours such as Telugu and Kannada share words, and a wrong name is worse than none: two words that no other list has, or it stays without a name.
    return UNSPOKEN.has(best.code) && best.only < 2 ? 'xx' : best.code;
  }
  return !home && w.length > 3 && w.some((x) => /[^\p{ASCII}'’]/u.test(x)) ? 'xx' : undefined;
}
/** Is this line clearly in another language than `want`? Italian once came back in Spanish. Two words more than the right language has are asked for, because neighbours share many. */
export function strays(line: string, want: string): boolean {
  if (want === 'xx') return false; const text = line.replace(/\{[^}]*\}|["“][^"”]*["”]/g, ' ');
  // Spanish and Portuguese share most of their small words, and not these letters.
  if ((want === 'es' && /\p{L}(?:ão|ões|ção)(?!\p{L})|(?<!\p{L})(?:não|você|então|já|há)(?!\p{L})/iu.test(text)) || (want === 'pt' && /[¿¡ñ]/i.test(text))) return true;
  const script = (t: string) => SCRIPTS.find(([, re]) => re.test(t))?.[0];
  const theirs = script(text), wanted = SCRIPTS.some(([c]) => c === want); if (theirs || wanted) return theirs !== want && !(wanted && !text.trim());
  const w = new Set(text.toLowerCase().normalize('NFC').match(/[\p{L}\p{M}'’]+/gu) ?? []), hits = (set: Set<string>) => [...w].filter((x) => set.has(x)).length, all: [string, Set<string>][] = [...MARKS.filter(([c]) => c !== 'xx'), ['en', ENGLISH], ['hi', HINDI]];
  const right = hits(all.find(([c]) => c === want)?.[1] ?? new Set()); return all.some(([c, set]) => c !== want && hits(set) > right + 1);
}
/** What a model is told to answer in. */
export const named = (code: string): string => (code === 'xx' ? '' : new Intl.DisplayNames(['en'], { type: 'language' }).of(code) ?? '');

// ---- The platform's own formats

const place = (code: string, country = 'IN') => { const l = `${code === 'xx' ? 'en' : code}-${country}`; try { return Intl.getCanonicalLocales(l)[0]; } catch { return code === 'xx' ? 'en-GB' : code; } };
const at = (d: Day) => new Date(`${d}T00:00:00Z`), write = (code: string, country: string | undefined, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(place(code, country), { timeZone: 'UTC', ...o });
const DATED = (code: string, year: boolean): Intl.DateTimeFormatOptions => ({ day: 'numeric', month: code === 'xx' ? 'numeric' : 'long', ...(year ? { year: 'numeric' } : {}) });
/** Morning, afternoon, evening and night of today, of tomorrow and of a day in the week, as people say them: "lunes por la mañana", "stasera", "Montagabend". A clock time after a comma reads like a form. */
const PARTS: Record<string, { today: string[]; tomorrow: string[]; on: (day: string, i: number) => string }> = {
  es: { today: ['esta mañana', 'esta tarde', 'esta tarde', 'esta noche'], tomorrow: ['mañana por la mañana', 'mañana por la tarde', 'mañana por la tarde', 'mañana por la noche'], on: (d, i) => `${d} por la ${['mañana', 'tarde', 'tarde', 'noche'][i]}` },
  pt: { today: ['hoje de manhã', 'hoje à tarde', 'hoje à noite', 'hoje à noite'], tomorrow: ['amanhã de manhã', 'amanhã à tarde', 'amanhã à noite', 'amanhã à noite'], on: (d, i) => `${d} ${['de manhã', 'à tarde', 'à noite', 'à noite'][i]}` },
  fr: { today: ['ce matin', 'cet après-midi', 'ce soir', 'cette nuit'], tomorrow: ['demain matin', 'demain après-midi', 'demain soir', 'demain dans la nuit'], on: (d, i) => `${d} ${['matin', 'après-midi', 'soir', 'dans la nuit'][i]}` },
  de: { today: ['heute Morgen', 'heute Nachmittag', 'heute Abend', 'heute Nacht'], tomorrow: ['morgen früh', 'morgen Nachmittag', 'morgen Abend', 'morgen Nacht'], on: (d, i) => `${d}${['morgen', 'nachmittag', 'abend', 'nacht'][i]}` },
  it: { today: ['stamattina', 'oggi pomeriggio', 'stasera', 'stanotte'], tomorrow: ['domani mattina', 'domani pomeriggio', 'domani sera', 'domani notte'], on: (d, i) => `${d} ${['mattina', 'pomeriggio', 'sera', 'notte'][i]}` },
};
const NOON: Record<string, (day: string) => string> = { es: (d) => `${d} al mediodía`, pt: (d) => `${d} ao meio-dia`, fr: (d) => `${d} à midi`, de: (d) => (/tag$|woch$/.test(d) ? `${d}mittag` : `${d} Mittag`), it: (d) => `${d} a mezzogiorno` };
/** A day with an hour, in a language that is spoken here. A day more than a week away needs no hour. */
function partAs(code: string, when: Wall, today: Day, country?: string): string | undefined {
  const p = PARTS[code]; if (!p) return undefined; const day = nightOf(when), away = dayNo(day) - dayNo(today), h = +when.slice(11, 13), i = h < 4 ? 3 : h < 12 ? 0 : h < 17 ? 1 : h < 21 ? 2 : 3;
  if (/T12:[0-2]/.test(when) && away >= 0 && away < 7) return NOON[code](away < 2 ? new Intl.RelativeTimeFormat(place(code, country), { numeric: 'auto' }).format(away, 'day') : write(code, country, { weekday: 'long' }).format(at(day)));
  return !away ? p.today[i] : away === 1 ? p.tomorrow[i] : away > 1 && away < 7 ? p.on(write(code, country, { weekday: 'long' }).format(at(day)), i) : dayAs(code, when.slice(0, 10), today, country);
}
/** "ayer", "sábado", "3 de diciembre", and in plain digits "3/12". The day is always there. */
export function dayAs(code: string, when: Day | Wall, today: Day, country?: string, year = false): string {
  const at0 = when.length > 10 ? partAs(code, when, today, country) : undefined; if (at0) return at0;
  const day = when.slice(0, 10), away = dayNo(day) - dayNo(today), clock = when.length > 10 ? `, ${write(code, country, { hour: 'numeric', minute: '2-digit', hourCycle: 'h23' }).format(new Date(`${day}T${when.slice(11, 16)}:00Z`))}` : '';
  if (code !== 'xx' && Math.abs(away) < 2) return `${new Intl.RelativeTimeFormat(place(code, country), { numeric: 'auto' }).format(away, 'day')}${clock}`;
  if (code !== 'xx' && away > 1 && away < 7) return `${write(code, country, { weekday: 'long' }).format(at(day))}${clock}`;
  return `${write(code, country, DATED(code, year || Math.abs(away) > 300)).format(at(day))}${clock}`;
}
export const spanAs = (code: string, from: Day, to: Day, today: Day, country?: string): string => write(code, country, DATED(code, dayNo(today) - dayNo(from) > 300)).formatRange(at(from), at(to));
/** "2 horas", "1 h 30 min". */
export function lengthAs(code: string, minutes: number, country?: string): string {
  const h = Math.floor(minutes / 60), m = minutes % 60; if (code === 'xx') return [h && `${h} h`, (m || !h) && `${m} min`].filter(Boolean).join(' ');
  const one = (n: number, unit: string, unitDisplay: 'long' | 'short') => new Intl.NumberFormat(place(code, country), { style: 'unit', unit, unitDisplay }).format(n), both = h && m ? 'short' : 'long'; return [h && one(h, 'hour', both), (m || !h) && one(m, 'minute', both)].filter(Boolean).join(' ');
}
/** "2 días": a small count of days, weeks or months. Nothing for a unit that the platform does not know, such as nights. */
export function unitsAs(code: string, n: string, of: string, country?: string): string | undefined {
  const unit = of.match(/^(day|week|month)s?$/)?.[1]; return unit && code !== 'xx' && /^\d+$/.test(n) ? new Intl.NumberFormat(place(code, country), { style: 'unit', unit, unitDisplay: 'long' }).format(+n) : undefined;
}
/** "this week", "last month", in that language. Not every platform knows every one. */
export const aroundNow = (code: string, by: number, unit: 'day' | 'week' | 'month' | 'year', country?: string): string | undefined => (code === 'xx' ? undefined : new Intl.RelativeTimeFormat(place(code, country), { numeric: 'auto' }).format(by, unit));
/** The seven weekdays, to notice one that a model wrote by itself. */
export const weekdays = (code: string): string[] => (code === 'xx' ? [] : Array.from({ length: 7 }, (_, i) => write(code, undefined, { weekday: 'long' }).format(at(addDays('2026-12-14', i)))));

// ---- A name as it stands on record

/** What languages hang on to a name. In an answer in another language only the name is wanted: "Zoli", and not "Zolinak". */
const ENDINGS: Record<string, string> = {
  hu: 'nak|nek|val|vel|\\p{L}al|\\p{L}el|t|at|et|ot|öt|hoz|hez|höz|tól|től|ról|ről|nál|nél|ra|re|ba|be|ban|ben|ból|ből|ért|é|éval|ig|ék|éknak|éknál', tr: "['’](?:a|e|ya|ye|ı|i|u|ü|yı|yi|yu|yü|nın|nin|nun|nün|ın|in|un|ün|da|de|ta|te|dan|den|tan|ten|la|le|yla|yle)", fi: 'n|lle|lla|lta|lle|ssa|sta|a|ä|lle|ksi',
  ta: 'kku|ku|oda|kitta|ode|a', te: 'ki|ku|ni|nu|tho|to|di', kn: 'ge|na|nige|alli|du|inda', ml: 'inu|nu|inte|nte|ude|odu|e', bn: 'er|r|ke|der|te', mr: 'la|cha|chi|che|ne|shi|sathi', gu: 'ne|no|ni|na|nu|e', pa: 'nu|da|di|de|ne',
};
const heard = (w: string) => fold(w).replace(/a+$/, '');
/** The same for names written in their own letters: "বাবাইয়ের" is Babai's, "വള്ളിയുടെ" Valli's. The ending stays behind a hyphen, because it says whose. */
const OWN_ENDINGS = /(?:யோடு?|யோட|வோடு?|வோட|ோடு?|ோட|க்கு|வுக்கு|யுக்கு|ுக்கு|யின்|வின்|ின்|யை|வை|கிட்ட|యొక్క|కి|కు|ని|తో|గారి|ಗೆ|ನಿಗೆ|ಳಿಗೆ|ಯ|ನ|ಳ|ಜೊತೆ|യുടെ|ന്റെ|ിന്റെ|ക്ക്|യ്ക്ക്|ിന്|യെ|യോട്|വിനു|വിന്|ിനു|നു|വിനെ|നെ|വിന്റെ|য়ের|ের|র|কে|য়|ને|નો|ની|નું|નાં|ના|ਨੂੰ|ਦਾ|ਦੀ|ਦੇ|ଙ୍କ|ଙ୍କୁ|କୁ|ର|ला|चा|ची|चे|च्या|ने|शी)$/u;
const plainly = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** The endings of a language, for a name that nobody has on record: "yusufa" is Yusuf in Turkish. */
export const endingsOf = (code: string | undefined): RegExp | undefined => (code && ENDINGS[code] ? new RegExp(`^(\\p{L}{3,}?)(?:${ENDINGS[code]}${code === 'tr' ? '|y?[aeıiuü]|[dt][ae]n?|n[ıiuü]n|l[ae]' : ''})$`, 'iu') : undefined);
export function bareNames(text: string, names: string[], code: string | undefined): string {
  if (/[\u0900-\u0d7f]/.test(text)) { const sounds = new Set(names.filter((n) => n.length > 2 && !/\s/.test(n)).map((n) => heard(n))); text = text.replace(/[\u0900-\u0d7f][\u0900-\u0d7f\u200c\u200d]*/g, (w) => { if (sounds.has(heard(w))) return w; for (let s = w, i = 0; i < 2; i++) { const end = s.match(OWN_ENDINGS); if (!end || end.index! < 2) break; s = s.slice(0, end.index); if (sounds.has(heard(s))) return `${s}-${w.slice(s.length)}`; } return w; }); }
  const ends = code && ENDINGS[code]; if (!ends) return text; const known = new Set(names.map((n) => n.toLowerCase()));
  return names.filter((n) => n.length > 2 && !/\s/.test(n)).reduce((s, n) => s.replace(new RegExp(`(?<![\\p{L}\\p{M}])(${plainly(n)})-?(?:${ends})(?![\\p{L}\\p{M}])`, 'giu'), (m, own: string) => (known.has(m.toLowerCase()) ? m : own)), text);
}
/** Words in a script of India, outside quotation marks, in Latin letters: for whoever is answered in English, a name has to be readable there. `all`: a title in quotation marks as well, in a line that code wrote. */
export const readable = (line: string, all = false): string => line.replace(/(?<=[\u0900-\u0d7f])-(?=[\u0900-\u0d7f])/g, '').split(/(["“][^"”]*["”])/).map((part, i) => (i % 2 && !all ? part : part.replace(/[\u0900-\u0d7f][\u0900-\u0d7f\u200c\u200d]*/g, (w) => { const s = latinOf(w); return s.replace(/^\p{Ll}/u, (c) => c.toUpperCase()); }))).join('');

/** The code of a language by its English name, as a model gives it: "Kannada". Nothing for a name nobody knows. */
const CODES = 'en hi es pt fr de it pl nl sv id sw fil tr hu ro cs fi vi ta te kn ml bn or mr ne gu pa ur ar uk ru el he th ko ja zh am si no da is et lv lt sk sl hr sr bs bg mk sq ca eu gl cy ga mt af zu xh yo ig ha so rw mg ms jv su ceb my km lo ka hy az kk uz mn fa ps ku pcm as sd ks'.split(' ');
export const codeOf = (name: string): string | undefined => { const n = name.trim().toLowerCase(); return n ? CODES.find((c) => { const known = named(c).toLowerCase(); return known === n || (n === 'bengali' && c === 'bn') || (n === 'oriya' && c === 'or') || (n === 'tagalog' && c === 'fil') || (n === 'hinglish' && c === 'hi'); }) : undefined; };
