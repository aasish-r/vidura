// A medicine goes off at once only when the sentence is nothing but the stop, its name and words that change nothing (the LEAD's rule of 23 December, issue 1).
// It is turned round on purpose: no list of vague words can be whole, so a word that is not known here leads to a question, in every language, whoever read the sentence. It rings until there is an answer.
// It comes with the gate for medicines and stands behind the question which hour is meant. No native speaker has read these words.
import { addDays, type Day, fold } from '@vidura/core';
import { CLAIMED } from './abroad.ts';
import type { Deed } from './acts.ts';
import { likeness } from './alike.ts';
import { dayOf, isTomorrow, monthOf } from './day-names.ts';
import { bare, daySaid, partOf } from './daywords.ts';
import { resolveDay } from './days.ts';
import type { Asks, Hands, Medicine } from './hands.ts';
import { say, type Voice } from './lines.ts';

const all = (list: string): RegExp => new RegExp(`(?<![\\p{L}\\p{M}])(?:${list.normalize('NFC')})(?![\\p{L}\\p{M}])`, 'giu');
/** It ends. Exactly one of these stands in the sentence: "stop skipping it" is the opposite. "Stopped" only with "I": a reminder that stopped is a complaint. "Para" is also "for", so it is not here. */
const ENDS = all("i(?: have|'ve)? stopped|stop|end|quit|cancel|remove|delete|discontinue|no more|(?:band|bandh)(?: kar(?:o| do| dena| dijiye| dein))|rok do|roko|hata do|hatao|बंद (?:करो|कर दो|करें|कर दीजिए)|रोको|रोक दो|हटा दो|ఆపు|ఆపండి|ఆపెయ్యి|aapu|aapandi|aapeyi|நிறுத்து|நிறுத்துங்கள்|niruthu|niruthunga|deja|pare|arr[eê]te|arr[eê]tez|stoppe|stoppen|smetti");
/** It is left out this once. */
const LEAVES = all("(?:i will |i'll |i am going to |i'm going to )?(?:skip|leave out)|i(?: have|'ve)? (?:skipped|missed|left out)|skipping|no|(?:i will|i am|i'm) not (?:take|taking)|i won't take|(?:chh?od) (?:do|dena|dunga|dungi)|chh?odo|skip kar(?:o| do| dena)|छोड़ (?:दो|देना)|छोड़ो");
/** They change nothing: courtesy, "my", the noun, now and today. "For" is not here ("for now"), nor "just" ("just today"), nor the "of" in "the one of today". */
const SMALL = new Set(`please pls plz kindly now today i it my the a taking reminding tablet tablets pill pills capsule capsules medicine medicines medication med meds syrup drops injection reminder reminders alarm sir madam thanks
 abhi aaj ko mera meri mere meri kripya dawai dawa davai goli tablet ji अभी आज को मेरा मेरी मेरे कृपया दवा दवाई गोली टैबलेट जी ippudu eeroju naa na mandu ఇప్పుడు ఈరోజు నా మందు టాబ్లెట్ ippo inniku en marundhu maathirai இப்போது இன்று என் மருந்து மாத்திரை
 la el mi las el ahora hoy pastilla pastillas medicina o os as meu minha agora hoje remedio comprimido le ma mon les maintenant medicament comprime die das den meine mein meinen jetzt heute bitte tablette tabletten medikament il lo mia mio adesso oggi pastiglia compressa medicinale`.split(/\s+/).map(bare));
const PHRASES = all("(?:the |my )?reminders? (?:for|of)|reminding me (?:of|about|to take)|por favor|per favore|s'il (?:te|vous) pla[iî]t|deja de tomar|pare de tomar|arr[eê]tez? de prendre|smetti di prendere|aujourd'hui|thank you");
/** For one dose of today these say only which one. */
const TODAYS = new Set("tonight this just only dose doses one evening morning afternoon night noon raat subah shaam dopahar ki ka ke wali of for s at take".split(' ').map(bare));
const words = (s: string): string[] => s.normalize('NFC').match(/[\p{L}\p{M}]+|\d+/gu) ?? [];

/** What nobody accounts for. `once`: one dose of today, so its hour and "tonight" are no riddle. */
function over(said: string, name: string, once: boolean): { how: 'ends' | 'leaves' | 'neither'; left: string[] } {
  let s = ` ${said.normalize('NFC').replace(/[’‘]/g, "'")} `; const odd = s.match(/[^\p{L}\p{M}\p{N}\s.,!'’()-]/gu) ?? [];
  // Its name goes first, each word of it once: "the evening tablet" may be what it is called, and "Tablet no more" too.
  for (const w of words(name)) { const has = [...s.matchAll(/[\p{L}\p{M}]+|\d+/gu)].find((x) => bare(x[0]) === bare(w) || fold(x[0]) === fold(w) || (/[^\p{Script=Latin}\p{N}]/u.test(x[0]) && likeness(x[0], name) === 'same')); if (has) s = `${s.slice(0, has.index)} \u0001 ${s.slice(has.index + has[0].length)}`; }
  // "Deja de tomar": the stop is in it, and is counted before the rest of it goes.
  const ends = s.match(ENDS)?.length ?? 0, bareOf = s.replace(PHRASES, ' ').replace(ENDS, ' '), leaves = bareOf.match(LEAVES)?.length ?? 0, rest = words(bareOf.replace(LEAVES, ' '));
  const wide = once && !ends, left = [...odd, ...rest.filter((w, i) => { const b = bare(w); return !(SMALL.has(b) || (once && b === 'tonight') || (wide && (TODAYS.has(b) || partOf(w) || /^(?:am|pm|baje)$/.test(b) || (/^\d{1,2}$/.test(w) && (/^(?:am|pm|baje)$/.test(bare(rest[i + 1] ?? '')) || bare(rest[i - 1] ?? '') === 'at'))))); })];
  return { how: ends === 1 && !leaves ? 'ends' : !ends && leaves === 1 ? 'leaves' : 'neither', left };
}

/** "I did not take it" is told in as many words as there are people, and it marks the dose that it is about. But "I will not take it tomorrow", read as a dose left out, would silence tonight's: another day, a stretch of days or something still to come is asked about. */
const LATER = all("will|won't|wont|shall|going to|gonna|next|until|few|days|weeks?|months?|later|temporarily|a while|now on|kuch din|din tak|dino|hafte|hafta|mahine|agle|agla|lunga|lungi|loonga|loongi|lenge|कुछ दिन|दिनों|हफ्ते|हफ़्ते|महीने|अगले|लूंगा|लूंगी|लूँगा|लूँगी|días|dias|semanas?|meses|mês|jours|semaines?|mois|tagen?|wochen?|monate?n?|giorn[oi]|settiman[ae]|mes[ei]|próxim[ao]|prochaine?|nächste[nr]?|prossim[ao]");
const TODAY = all("today|tonight|aaj|आज|hoy|hoje|aujourd'hui|heute|oggi|this (?:morning|evening|afternoon)|for (?:today|tonight)");
const speaksOfLater = (said: string, name: string): boolean => { const mine = new Set(words(name).map(bare)), s = said.normalize('NFC').replace(/[’‘]/g, "'").replace(TODAY, ' '), rest = s.split(/\s+/).filter((w) => !words(w).length || !words(w).every((x) => mine.has(bare(x)))).join(' '); return (rest.match(LATER)?.length ?? 0) > 0 || dayIn(rest); };
const dayIn = (s: string): boolean => daySaid(s) || words(s).some((w) => isTomorrow(w) || /^(?:kal|parso|कल|परसों)$/.test(w) || !!dayOf(w) || (w.length > 3 && !!monthOf(w)));   // "out" is also short for October

const LINE = {
  good: ['{thing} still rings. Shall I stop it for good?', '{thing} abhi bhi bajegi. Hamesha ke liye band karun?', '{thing} sigue sonando. ¿Lo termino para siempre?', '{thing} continua tocando. Encerro de vez?', "{thing} sonne toujours. Je l'arrête pour de bon ?", '{thing} klingelt weiter. Soll ich es ganz beenden?', '{thing} suona ancora. Lo chiudo per sempre?'],
  stop: ['Stop it for good', 'Hamesha ke liye band karein', 'Terminarlo para siempre', 'Encerrar de vez', 'Arrêter pour de bon', 'Ganz beenden', 'Chiudere per sempre'],
  out: ['{thing} still rings. Shall I leave out {day}?', '{thing} abhi bhi bajegi. {day} chhod dun?', '{thing} sigue sonando. ¿Omito {day}?', '{thing} continua tocando. Pulo {day}?', '{thing} sonne toujours. Je saute {day} ?', '{thing} klingelt weiter. Soll ich {day} auslassen?', '{thing} suona ancora. Salto {day}?'],
  leave: ['Leave out {day}', '{day} chhod dein', 'Omitir {day}', 'Pular {day}', 'Sauter {day}', '{day} auslassen', 'Saltare {day}'],
};
const line = (key: keyof typeof LINE, v: Voice, slots: Record<string, string>): string => LINE[key][v.other && (CLAIMED as readonly string[]).includes(v.other) ? (CLAIMED as readonly string[]).indexOf(v.other) + 2 : v.lang === 'hi' ? 1 : 0].replace(/\{(\w+)\}/g, (_, k: string) => slots[k] ?? '').replace(/^./u, (c) => c.toUpperCase());

const of = (d: Deed, meds: Medicine[]): Medicine | undefined => (d.do === 'drop' || (d.do === 'log' && d.left) ? meds.find((m) => m.at && (m.id === (d.replaces ?? d.id) || (!!d.dose && fold(m.name) === fold(d.dose)))) : undefined);
/** The deeds that may be filed at once, and a question for each medicine that would fall silent on words nobody understood. */
export function stopSure(deeds: Deed[], said: string, h: Hands, v: Voice): { deeds: Deed[] } | { question: Asks; rest: Deed[] } {
  const today: Day = h.me.today, meds = h.me.medicines ?? [], open = deeds.filter((d) => {
    const m = of(d, meds); if (!m) return false; const day = d.when.day, once = !!day && day === today; if (d.do === 'log') return once && speaksOfLater(said, m.name); if (day && !once) return true;
    const { how, left } = over(said, m.name, once); return left.length > 0 || (once ? how === 'neither' : how !== 'ends');
  }); if (!open.length) return { deeds };
  const asks = open.map((d): Asks => {
    const m = of(d, meds)!, at = d.replaces ? d.when.at ?? m.at : undefined, thing = at ? `${m.name}, ${h.f.clock(`${today}T${at}`)}` : m.name, { how, left } = over(said, m.name, false), leave = { key: 'leave', label: say('leaveIt', {}, v) };
    const { day: _, week: __, month: ___, ...when } = d.when, { left: ____, turn, ...bareDeed } = d, base: Deed = { ...bareDeed, do: 'drop', id: m.id, what: m.name, dose: m.name };
    // "Skip it tomorrow": the one day is offered only where every other word is accounted for and the words say that same day.
    const own = left.filter((w) => !/^(?:on|ko|am)$/i.test(w)), read = own.length === 1 ? (isTomorrow(own[0]) || /^(?:kal|कल)$/.test(own[0]) ? addDays(today, 1) : resolveDay(own[0], today)?.day) : undefined, day = d.when.day === today && !left.length ? undefined : how === 'leaves' && d.when.day === read ? read : d.when.day === today && how !== 'ends' && !speaksOfLater(said, m.name) ? today : undefined;
    if (day) { const on = h.f.day(day, { from: today }); return { text: line('out', v, { thing, day: on }), options: [{ key: 'end', label: line('leave', v, { day: on }), deeds: [{ ...base, ...(turn && day === today ? { turn } : {}), when: { ...when, day } }] }, leave] }; }
    return { text: line('good', v, { thing }), options: [{ key: 'end', label: line('stop', v, {}), deeds: [{ ...base, when }] }, leave] };
  });
  return { rest: deeds.filter((d) => !open.includes(d)), question: { ...asks[0], ...(asks.length > 1 ? { next: asks.slice(1) } : {}) } };
}
