// Which language a sentence is in, when it is neither English nor Hindi, and how the platform writes a day or a length of time there.
// Vidura's own fixed sentences exist in English and in Hindi. A line that a model writes can be in any language, and what code puts into it has to be in the same one.
import { addDays, type Day, dayNo, type Wall } from '@vidura/core';

const words = (s: string) => new Set(s.split(' '));
/** Small everyday words that point to one language. Words that are also English or Hindi in Latin letters are left out. */
const MARKS: [string, Set<string>][] = [
  ['es', words('el la las los un una unos unas del por para con que qué cuándo cuando cuánto cuánta cuántos cuántas cuanto cuanta cuantos cuantas cómo dónde donde quién mi mis tu su está están estoy este esta esto hoy ayer mañana noche noches semana mes año años fue fui ha hace tengo tiene puedo debo debería quiero más pero muy también gasté pagué compré ir ya le al nos y en de se última último vez voy anoche')],
  ['pt', words('o os um uma uns umas da dos nas nos pelo pela com para que quando quanto quanta quantos quantas onde quem meu minha meus minhas este esta isso hoje ontem amanhã noite noites semana mês mes ano anos foi fui tenho tem posso devo deveria quero mais mas muito também não nao paguei comprei gastei ir eu está estou já ao em de e última último vez vou')],
  ['fr', words('le la les un une des du de je tu il elle nous vous est suis quand combien où ou qui quoi comment pourquoi mon mes cette ce hier demain soir nuit nuits semaine mois année avec pour sur dans pas dois puis payé acheté dépensé et mais dernier dernière fois ai')],
  ['de', words('der ein eine einen ich du wir ist sind habe wann wie viel wieviel viele wer wo warum meine meinen dieser diese heute gestern morgen abend nacht nächte woche monat jahr mit für auf nicht kann soll sollte und oder aber bezahlt gekauft zum zur letzte letzten mal')],
  ['it', words('il lo gli un una di del della dei delle quando quanto quanta quanti quante dove chi mio mia questo questa oggi ieri domani sera notte notti settimana mese anno con per che sono posso devo dovrei più ma molto anche non pagato comprato speso ultima ultimo volta')],
  ['nl', words('de het een ik jij wij zijn heb heeft wanneer hoe veel hoeveel wie waar waarom mijn deze dit vandaag gisteren morgen avond nacht nachten maand jaar met voor niet moet maar betaald gekocht laatste keer')],
  ['id', words('saya aku kamu kapan berapa siapa apa kenapa hari ini kemarin besok malam minggu bulan tahun dengan untuk dari yang tidak bisa boleh haruskah sudah belum ibu beli bayar terakhir')],
  ['sw', words('mimi wewe lini ngapi nini nani wapi vipi leo kesho usiku wiki mwezi mwaka kwa wa ni nina nilinunua nililipa nimelipa hii huu pesa shule kulipa niende nilienda mara mwisho')],
  ['fil', words('ako ikaw siya kailan magkano ilan sino saan bakit paano ngayon kahapon bukas gabi linggo buwan taon ang ng mga hindi pwede puwede dapat noong huling')],
  ['tr', words('sen bir ne zaman kaç kim nerede neden bugün dün yarın akşam gece hafta yıl için ve değil mı miyim mıyım bu')],
  // Languages of India in Latin letters. The platform writes these only in their own script, so days and counts stay in plain digits.
  ['xx', words('enna eppo eppadi evlo evvalavu naalaikku naalai innikku netru nethu indha kaalaila saayangalam manikku naan en enakku pannanum vaanganum irukku eppudu entha nenu repu eevala ivala ninna yavaga eshtu naanu ivattu nale eppol ethra njan innu naale ami amar kobe koto aajke kadhi kiti mala maza ahe aahe kyare ketla ketlu chhe mane')],
];
const ENGLISH = words("the i i'm i've my is are was were did do does how much many what when where who which should can could have has had to of for and in on at it this that with from last a an be will not we you if about so go");
const HINDI = words('hai hain tha thi ka ki ke ko mein se kya kab kitna kitne kitni aaj kal nahi aur par pe hua hui gaya gayi liya diya karna karu kar mera meri mere maine raat subah shaam');
const SCRIPTS: [string, RegExp][] = [['ta', /[\u0b80-\u0bff]/], ['te', /[\u0c00-\u0c7f]/], ['kn', /[\u0c80-\u0cff]/], ['ml', /[\u0d00-\u0d7f]/], ['bn', /[\u0980-\u09ff]/], ['gu', /[\u0a80-\u0aff]/], ['pa', /[\u0a00-\u0a7f]/], ['ur', /[ٹڈڑےں]/], ['ar', /[\u0600-\u06ff]/], ['uk', /[іїєґ]/i], ['ru', /[\u0400-\u04ff]/], ['el', /[\u0370-\u03ff]/], ['he', /[\u0590-\u05ff]/], ['th', /[\u0e00-\u0e7f]/], ['ko', /[\uac00-\ud7af]/], ['ja', /[\u3040-\u30ff]/], ['zh', /[\u4e00-\u9fff]/], ['am', /[\u1200-\u137f]/]];

/** The code of the language, `xx` for one that code cannot write, or nothing for English and Hindi. When in doubt, nothing. */
export function foreign(text: string): string | undefined {
  if (/[\u0900-\u097f]/.test(text)) return undefined; for (const [code, re] of SCRIPTS) if (re.test(text)) return code;
  const w = text.toLowerCase().normalize('NFC').match(/[\p{L}\p{M}'’]+/gu) ?? [], found = (set: Set<string>) => [...new Set(w)].filter((x) => set.has(x)), hits = (set: Set<string>) => found(set).length;
  const own = /[¿¡ñ]/i.test(text) ? 'es' : /[ãõ]/i.test(text) ? 'pt' : '', best = MARKS.map(([code, set]) => ({ code, n: hits(set) + (code === own ? 1 : 0), sure: code === own || found(set).some((x) => x.length > 4) })).sort((a, b) => b.n - a.n)[0], home = Math.max(hits(ENGLISH), hits(HINDI));
  // One short word proves nothing: "le" is French, and it is Hindi for "take".
  if (best.n > home && (best.n > 1 || (best.sure && w.length < 5))) return best.code;
  return !home && w.length > 3 && w.some((x) => /[^\p{ASCII}'’]/u.test(x)) ? 'xx' : undefined;
}
/** What a model is told to answer in. */
export const named = (code: string): string => (code === 'xx' ? '' : new Intl.DisplayNames(['en'], { type: 'language' }).of(code) ?? '');

// ---- The platform's own formats

const place = (code: string, country = 'IN') => { const l = `${code === 'xx' ? 'en' : code}-${country}`; try { return Intl.getCanonicalLocales(l)[0]; } catch { return code === 'xx' ? 'en-GB' : code; } };
const at = (d: Day) => new Date(`${d}T00:00:00Z`), write = (code: string, country: string | undefined, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(place(code, country), { timeZone: 'UTC', ...o });
const DATED = (code: string, year: boolean): Intl.DateTimeFormatOptions => ({ day: 'numeric', month: code === 'xx' ? 'numeric' : 'long', ...(year ? { year: 'numeric' } : {}) });
/** "ayer", "sábado", "3 de diciembre", and in plain digits "3/12". The day is always there. */
export function dayAs(code: string, when: Day | Wall, today: Day, country?: string): string {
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
/** "this week", "last month", in that language. Not every platform knows every one. */
export const aroundNow = (code: string, by: number, unit: 'day' | 'week' | 'month' | 'year', country?: string): string | undefined => (code === 'xx' ? undefined : new Intl.RelativeTimeFormat(place(code, country), { numeric: 'auto' }).format(by, unit));
/** The seven weekdays, to notice one that a model wrote by itself. */
export const weekdays = (code: string): string[] => (code === 'xx' ? [] : Array.from({ length: 7 }, (_, i) => write(code, undefined, { weekday: 'long' }).format(at(addDays('2026-12-14', i)))));
