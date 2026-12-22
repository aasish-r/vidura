// Which language a sentence is in, when it is neither English nor Hindi, and how the platform writes a day or a length of time there.
// Vidura's own fixed sentences exist in English and in Hindi. A line that a model writes can be in any language, and what code puts into it has to be in the same one.
import { addDays, type Day, dayNo, type Wall } from '@vidura/core';

const words = (s: string) => new Set(s.split(' '));
/** Small everyday words that point to one language. Words that are also English or Hindi in Latin letters are left out. */
const MARKS: [string, Set<string>][] = [
  ['es', words('mejor otro otra hago hacer día días el la las los un una unos unas del por para con que qué cuándo cuando cuánto cuánta cuántos cuántas cuanto cuanta cuantos cuantas cómo dónde donde quién mi mis tu su está están estoy este esta esto hoy ayer mañana noche noches semana mes año años fue fui ha hace tengo tiene puedo debo debería quiero más pero muy también gasté pagué compré ir ya le al nos y en de se última último vez voy anoche debe deben todavía aún llevo agarro cuesta me lunes martes miércoles jueves viernes')],
  ['pt', words('o os um uma uns umas da dos nas nos pelo pela com para que quando quanto quanta quantos quantas onde quem meu minha meus minhas este esta isso hoje ontem amanhã noite noites semana mês mes ano anos foi fui tenho tem posso devo deveria quero mais mas muito também não nao paguei comprei gastei ir eu está estou já ao em de e última último vez vou me ofereceram pego aulas reais ainda deve devem ou troca trocar é aí guarda no praia sábado segunda terça quarta quinta sexta')],
  ['fr', words('chez lui leur leurs voici donc alors week-end propose proposent à après avant peine dormi le la les un une des du de je tu il elle nous vous est suis quand combien où ou qui quoi comment pourquoi mon mes cette ce hier demain soir nuit nuits semaine mois année avec pour sur dans pas dois puis payé acheté dépensé et mais dernier dernière fois ai lundi mardi mercredi jeudi vendredi samedi dimanche')],
  ['de', words('der ein eine einen ich du wir ist sind habe wann wie viel wieviel viele wer wo warum meine meinen dieser diese heute gestern morgen abend nacht nächte woche monat jahr mit für auf nicht kann soll sollte und oder aber bezahlt gekauft zum zur letzte letzten mal hat hast haben den dem das mir mich neue neuer neuen neues ja nein braucht brauche muss geht kommt bin wird bei vom seine ihr montag dienstag mittwoch donnerstag freitag samstag sonntag')],
  ['it', words("il lo gli la le i un una uno di del della dell dello dei degli delle al alla allo ai agli alle nel nella nei dal dalla dai sul sulla da se e ed è c'è l'ho l'ultima l'ultimo quando quanto quanta quanti quante dove chi come perché mio mia miei mie suo sua questo questa questi queste oggi ieri domani sera stasera notte notti settimana settimane mese mesi anno anni con per che cosa ho hai ha hanno abbiamo sono sei siamo stato stata era fa mi ti ci si lui lei posso può devo deve dovrei più ma molto anche ancora non pagato comprato speso fatto preso visto scade scadenza prima dopo ultima ultimo volta volte prestato lunedì martedì mercoledì giovedì venerdì")],
  ['pl', words('ten ta za na w z do się jest nie czy ile kiedy kto gdzie dlaczego mój moja moje mam dziś dzisiaj wczoraj jutro wieczorem noc tydzień miesiąc rok kupić kupiłem kupiłam zapłaciłem zapłaciłam ostatni ostatnio raz używany mogę powinienem powinnam oraz ale')],
  ['nl', words('de het een ik jij wij zijn heb heeft wanneer hoe veel hoeveel wie waar waarom mijn deze dit vandaag gisteren morgen avond nacht nachten maand jaar met voor niet moet maar betaald gekocht laatste keer')],
  ['sv', words('jag och att det på är inte har för ska min mitt mina hos eller när vad hur idag igår imorgon ikväll vecka månad åt från kan kronor hon han vi också redan måste betalade köpte')],
  ['id', words('saya aku kamu kapan berapa siapa apa kenapa hari ini kemarin besok malam minggu bulan tahun dengan untuk dari yang tidak bisa boleh haruskah sudah belum ibu beli bayar terakhir')],
  ['sw', words('mimi wewe lini ngapi nini nani wapi vipi leo kesho usiku wiki mwezi mwaka kwa wa ni nina nilinunua nililipa nimelipa hii huu pesa shule kulipa niende nilienda mara mwisho')],
  ['fil', words('ako ikaw siya kailan magkano ilan sino saan bakit paano ngayon kahapon bukas gabi linggo buwan taon ang ng mga hindi pwede puwede dapat noong huling')],
  ['tr', words('sen bir ne zaman kaç kim nerede neden bugün dün yarın akşam gece hafta yıl için ve değil mı miyim mıyım bu')],
  // Languages of India in Latin letters. The platform writes these only in their own script, so days and counts stay in plain digits.
  ['xx', words('enna eppo eppadi evlo evvalavu naalaikku naalai innikku netru nethu indha kaalaila saayangalam manikku naan en enakku pannanum vaanganum irukku eppudu entha nenu repu eevala ivala ninna yavaga eshtu naanu ivattu nale eppol ethra njan innu naale ami amar kobe koto aajke kadhi kiti mala maza ahe aahe kyare ketla ketlu chhe mane')],
];
const ENGLISH = words("the i i'm i've my is are was were did do does how much many what when where who which should can could have has had to of for and in on at it this that with from last a an be will not we you if about so go");
const HINDI = words('aadha aadhi aadhe bachche bachcha dena lena leni deni lun loon jau jaun chahiye raha rahi rahe wala wali saath agar toh phir abhi hai hain tha thi ka ki ke ko mein se kya kab kitna kitne kitni aaj kal nahi aur par pe hua hui gaya gayi liya diya karna karu kar mera meri mere maine raat subah shaam');
const SCRIPTS: [string, RegExp][] = [['ta', /[\u0b80-\u0bff]/], ['te', /[\u0c00-\u0c7f]/], ['kn', /[\u0c80-\u0cff]/], ['ml', /[\u0d00-\u0d7f]/], ['bn', /[\u0980-\u09ff]/], ['gu', /[\u0a80-\u0aff]/], ['pa', /[\u0a00-\u0a7f]/], ['ur', /[ٹڈڑےں]/], ['ar', /[\u0600-\u06ff]/], ['uk', /[іїєґ]/i], ['ru', /[\u0400-\u04ff]/], ['el', /[\u0370-\u03ff]/], ['he', /[\u0590-\u05ff]/], ['th', /[\u0e00-\u0e7f]/], ['ko', /[\uac00-\ud7af]/], ['ja', /[\u3040-\u30ff]/], ['zh', /[\u4e00-\u9fff]/], ['am', /[\u1200-\u137f]/]];

/** A small everyday word of any language here. */
export const everyday = (w: string): boolean => ENGLISH.has(w) || HINDI.has(w) || MARKS.some(([, set]) => set.has(w));
/** The code of the language, `xx` for one that code cannot write, or nothing for English and Hindi. When in doubt, nothing. */
export function foreign(text: string): string | undefined {
  if (/[\u0900-\u097f]/.test(text)) return undefined; for (const [code, re] of SCRIPTS) if (re.test(text)) return code;
  const w = text.toLowerCase().normalize('NFC').match(/[\p{L}\p{M}'’]+/gu) ?? [], found = (set: Set<string>) => [...new Set(w)].filter((x) => set.has(x)), hits = (set: Set<string>) => found(set).length;
  // "Quando", "la" and "con" are at home in three languages. When two are level, the words that only one of them has decide, and when those are level too, no language is named.
  const own = /[¿¡ñ]/i.test(text) ? 'es' : /[ãõ]/i.test(text) ? 'pt' : '', ranked = MARKS.map(([code, set]) => ({ code, n: hits(set) + (code === own ? 1 : 0), only: found(set).filter((x) => MARKS.filter(([, other]) => other.has(x)).length === 1).length, sure: code === own || found(set).some((x) => x.length > 4) })).sort((a, b) => b.n - a.n || b.only - a.only), [best, next] = ranked, home = Math.max(hits(ENGLISH), hits(HINDI));
  // One short word proves nothing: "le" is French, and it is Hindi for "take".
  if (best.n > home && (best.n > 1 || (best.sure && w.length < 5))) return best.n === next.n && best.only === next.only ? 'xx' : best.code;
  return !home && w.length > 3 && w.some((x) => /[^\p{ASCII}'’]/u.test(x)) ? 'xx' : undefined;
}
/** Is this line clearly in another language than `want`? Italian once came back in Spanish. Two words more than the right language has are asked for, because neighbours share many. */
export function strays(line: string, want: string): boolean {
  if (want === 'xx') return false; const text = line.replace(/\{[^}]*\}|["“][^"”]*["”]/g, ' '), script = (t: string) => SCRIPTS.find(([, re]) => re.test(t))?.[0];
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
/** A day with an hour, in a language that is spoken here. A day more than a week away needs no hour. */
function partAs(code: string, when: Wall, today: Day, country?: string): string | undefined {
  const p = PARTS[code]; if (!p) return undefined; const day = when.slice(0, 10), away = dayNo(day) - dayNo(today), h = +when.slice(11, 13), i = h < 4 ? 3 : h < 12 ? 0 : h < 17 ? 1 : h < 21 ? 2 : 3;
  return !away ? p.today[i] : away === 1 ? p.tomorrow[i] : away > 1 && away < 7 ? p.on(write(code, country, { weekday: 'long' }).format(at(day)), i) : dayAs(code, day, today, country);
}
/** "ayer", "sábado", "3 de diciembre", and in plain digits "3/12". The day is always there. */
export function dayAs(code: string, when: Day | Wall, today: Day, country?: string): string {
  const at0 = when.length > 10 ? partAs(code, when, today, country) : undefined; if (at0) return at0;
  const day = when.slice(0, 10), away = dayNo(day) - dayNo(today), clock = when.length > 10 ? `, ${write(code, country, { hour: 'numeric', minute: '2-digit', hourCycle: 'h23' }).format(new Date(`${day}T${when.slice(11, 16)}:00Z`))}` : '';
  if (code !== 'xx' && Math.abs(away) < 2) return `${new Intl.RelativeTimeFormat(place(code, country), { numeric: 'auto' }).format(away, 'day')}${clock}`;
  if (code !== 'xx' && away > 1 && away < 7) return `${write(code, country, { weekday: 'long' }).format(at(day))}${clock}`;
  return `${write(code, country, DATED(code, Math.abs(away) > 300)).format(at(day))}${clock}`;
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
