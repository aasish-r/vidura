// A medicine goes off at once only when the sentence is nothing but the stop and its name, and one dose of today only when it is nothing but the name, the leaving out and "today" (the LEAD's rules of 23 December, issue 1).
// It is turned round on purpose: no list of vague words can be whole, so a word that is not known here leads to a question, in every language, whoever read the sentence. It rings until there is an answer.
// It comes with the gate for medicines and stands around the question which hour is meant. No native speaker has read these words.
import { placesIn } from './days-said.ts';
import { addDays, type Day, fold } from '@vidura/core';
import { CLAIMED } from './abroad.ts';
import type { Deed } from './acts.ts';
import { likeness } from './alike.ts';
import { ringsSay, whenText } from './confirm.ts';
import { bare, partOf } from './daywords.ts';
import type { Asks, Dose, Hands, Medicine, Option } from './hands.ts';
import { say, type Voice } from './lines.ts';
import { apostrophes, firstNames } from './whose.ts';
import { beginAgain, clockOf, lineOf, offTill, ringsOn, same, silentTill } from './silent.ts';
import { hoursIn, partSaid } from './which.ts';

const all = (list: string): RegExp => new RegExp(`(?<![\\p{L}\\p{M}])(?:${list.normalize('NFC')})(?![\\p{L}\\p{M}])`, 'giu');
/** It ends. Exactly one of these stands in the sentence: "stop skipping it" is the opposite. "Stopped" only with "I": a reminder that stopped is a complaint. "Para" is also "for", so it is not here. */
const ENDS = all("i(?: have|'ve)? stopped|stop|end|quit|cancel|remove|delete|discontinue|no more|(?:band|bandh)(?: kar(?:o| do| dena| dijiye| dein))|rok do|roko|hata do|hatao|बंद (?:करो|कर दो|करें|कर दीजिए)|रोको|रोक दो|हटा दो|ఆపు|ఆపండి|ఆపెయ్యి|aapu|aapandi|aapeyi|நிறுத்து|நிறுத்துங்கள்|niruthu|niruthunga|deja|pare|arr[eê]te|arr[eê]tez|stoppe|stoppen|smetti");
/** It is left out this once. */
const LEAVES = all("(?:i will |i'll |i am going to |i'm going to )?(?:skip|leave out)|i am skipping|i'm skipping|skipping|(?:i am |i'm )?leaving (?:out|it out)|skip kar(?:o| do| dena)");
/** These leave it out only with "today" beside them: "no Metformin" may be an empty box ("no" counts only right before the name: "No, Metformin tonight" is the opposite), and "I am not taking it" may be for good. */
const WITH_TODAY = all("no(?= (?:my |the )?□)|(?:i will|i am|i'm) not (?:take|taking)|i won't take|not taking|(?:chh?od) (?:do|dena|dunga|dungi)|chh?odo|nahi+n? (?:lunga|lungi|loonga|loongi|lena|leni)|छोड़ (?:दो|देना)|छोड़ो|नहीं (?:लूंगा|लूंगी|लूँगा|लूँगी|लेना|लेनी)");
/** Told: it was not taken. It is about a dose whose hour has come, or about yesterday's. */
const TOLD = all("(?:i(?: have|'ve)? )?(?:skipped|missed|left out|forgot(?:ten)?(?: to take)?)|(?:i )?(?:did not|didn't|didnt|have not|haven't) (?:take|taken)|nahi+n? (?:li|liya|khayi|khaya|kha paya|kha payi|le paya|le payi)|(?:lena |lene |khana )?bhool (?:gaya|gayi)|chhoot ga(?:yi|ya)|नहीं (?:ली|लिया|खाई|खाया)|भूल (?:गया|गयी|गई)|vesukoledu|veskoledu|teesukoledu|marchipoyanu|వేసుకోలేదు|తీసుకోలేదు|మర్చిపోయాను|saapid(?:ala|avillai)|sapid(?:ala|avillai)|edukkala|edukkavillai|marandhutten|சாப்பிடல|சாப்பிடவில்லை|எடுக்கல|எடுக்கவில்லை|போடல|மறந்துட்டேன்|ತಗೊಂಡಿಲ್ಲ|ತೆಗೆದುಕೊಂಡಿಲ್ಲ|കഴിച്ചില്ല|খাইনি|घेतली नाही|no (?:tom[eé]|he tomado)|(?:me )?(?:olvid[eé]|salt[eé])(?: de)?(?: tomar)?|n[aã]o tomei|esqueci(?: de tomar)?|pulei|(?:je )?n'ai pas pris|(?:j'ai )?(?:oubli[eé]|saut[eé])(?: de prendre)?|nicht genommen|vergessen|ausgelassen|non ho preso|ho (?:dimenticato|saltato)(?: di prendere)?");
/** "Do not stop it", "I never skip it", "band mat karo", "vergiss es nicht": nothing goes, whatever else is said. "No, stop it" has a comma and is none of these. */
const OFF = "stop|stopping|skip|skipping|end|cancel|quit|miss|leave out|forget|band|bandh|chh?od\\w*|बंद|छोड़\\p{L}*\\p{M}*|dej\\w+|par(?:e|es|ar)|arr[eê]t\\w*|saut\\w+|pul\\w+|smett\\w+|salt\\w+|omit\\w+";
const NOT_OFF = [all(`(?:do not|don't|dont|did not|didn't|never|not|cannot|can't|mat|nahi+n?|मत|नहीं|n[aã]o|non|ne|nicht)(?: (?:to|want to|ever))? (?:${OFF})`), all("no (?:dej\\w+|par(?:es|ar)|omit\\w+|salt\\w+)"), /(?<!\p{L})n'(?:arr[eê]t|oubli|om[eè])/giu, all(`(?:${OFF}|stoppe|vergiss|setze?)(?:\\s+\\S+){0,4}?\\s+(?:nicht|mat|nahi+n?|मत|नहीं)(?: (?:karo|karna|kar|करो|करना|hai|है))?`), all('aapaku|ఆపకు|ఆపవద్దు|niruthaadhe|niruthathe|நிறுத்தாதே|நிறுத்தாதீர்கள்')];
/** Which dose it is, and never a word that says nothing: beside a stop it is today's, and not all of them. */
export const TODAY = all("(?:(?:just|only) )?(?:for )?(?:today|tonight)(?:'s)?(?: only)?|this evening|(?:sirf )?aaj(?: raat| shaam)?(?: ki| ka| ke| ke liye)?|(?:सिर्फ )?आज(?: रात| शाम)?(?: की| का| के लिए)?|eeroju|ee roju|ivala|ఈరోజు|ఈ రోజు|ఇవాళ|inniku|innikku|indru|இன்று|இன்னைக்கு|hoy|esta noche|hoje(?: [aà] noite)?|aujourd'hui|ce soir|heute(?: abend)?|oggi|stasera");
const FOR_TODAY = all('(?:just|only|for|sirf|सिर्फ) (?:for )?(?:today|tonight|aaj|आज)|(?:today|tonight) only');
const YESTERDAY = all("yesterday(?:'s)?|last night(?:'s)?|kal(?: raat)?(?: ki)?|कल(?: रात)?(?: की)?|ninna|నిన్న|nettu|nethu|நேற்று|ayer|anoche|ontem(?: [aà] noite)?|hier(?: soir)?|gestern(?: abend)?|ieri(?: sera)?");
/** They change nothing: courtesy, "my", the noun, now. "For" is not here ("for now"), nor "just", nor "alarm": while it rings, that may be the noise alone. */
export const SMALL = new Set(`please pls plz kindly now i it my the a taking reminding tablet pill capsule medicine medication med syrup drops injection reminder reminders sir madam thanks
 abhi ko mera meri mere maine main mein ne kripya dawai dawa davai goli ji अभी को मेरा मेरी मेरे मैंने मैं ने कृपया दवा दवाई गोली टैबलेट जी ippudu naa na nenu mandu ఇప్పుడు నా నేను మందు టాబ్లెట్ ippo en naan marundhu maathirai இப்போது என் நான் மருந்து மாத்திரை ನಾನು ಮಾತ್ರೆ ഞാൻ ഗുളിക আমি ওষুধ
 la el mi las ahora pastilla medicina o os as meu minha agora remedio comprimido le ma mon maintenant medicament comprime je ich die das den meine meinen jetzt bitte tablette medikament il lo mia mio adesso pastiglia compressa medicinale`.split(/\s+/).map(bare));
const APART = new Set('please pls plz kindly sir madam thanks bitte kripya ji'.split(' '));
const PHRASES = all("(?:ki|ka) (?:goli|dawai|dawa|davai|tablet)|(?:the |my )?reminders? (?:for|of)|reminding me (?:of|about|to take)|por favor|per favore|s'il (?:te|vous) pla[iî]t|deja de tomar|pare de tomar|arr[eê]tez? de prendre|smetti di prendere|thank you");
const GOOD = all('for good|for ever|forever|for always|hamesha(?: ke liye)?|हमेशा|para siempre|de vez|para sempre|pour de bon|pour toujours|f[uü]r immer|ganz|per sempre');
const ALARM = all('alarms?|अलार्म|alarma|alarme|wecker|sveglia'), BOX = all('no more □ (?:tablets?|pills?|capsules?|strips?|medicines?)|no more (?:tablets?|pills?|capsules?|strips?) (?:of )?□');
/** For a dose whose hour has come these say only which one. */
const WHICH = new Set('dose one evening morning afternoon night noon raat subah shaam dopahar at wali'.split(' ').map(bare));
/** A number is a word whatever it is written with: 8, ८, ½, ② and Ⅱ. What is not seen here cannot lead to a question. */
const words = (s: string): string[] => s.normalize('NFC').match(/[\p{L}\p{M}]+|\p{N}+/gu) ?? [], has = (s: string, r: RegExp): boolean => s.search(r) >= 0;

export interface Heard { how: 'ends' | 'leaves' | 'told' | 'neither'; today: boolean; yesterday: boolean; sure: boolean; alarm: boolean; not: boolean; left: string[]; bar: (due: boolean) => string[] }
/** The sentence taken apart. `left`: what nobody accounts for. `sure`: it leaves this one out without the word "today" as well. */
export function hear(said: string, name: string): Heard {
  let s = ` ${apostrophes(said).normalize('NFC').replace(/[’‘]/g, "'")} `; const odd: string[] = s.match(/[^\p{L}\p{M}\p{N}\s.,!'()-]|\.\.+/gu) ?? [];
  // Its name goes first, each word of it once: "the evening tablet" may be what it is called.
  for (const w of words(name)) { const at = [...s.matchAll(/[\p{L}\p{M}]+|\p{N}+/gu)].find((x) => bare(x[0]) === bare(w) || fold(x[0]) === fold(w) || (/[^\p{Script=Latin}\p{N}]/u.test(x[0]) && likeness(x[0], name) === 'same')); if (at) { s = `${s.slice(0, at.index)}□${s.slice(at.index + at[0].length)}`; } }
  s = s.replace(/□(?:[ .'-]*□)+/g, '□').replace(/[ \t\n]+/g, ' ');
  const not = NOT_OFF.some((r) => has(s, r)), today = has(s, TODAY), box = has(s, BOX), alarm = has(s, ALARM), yes = s.replace(TODAY, ' ').replace(/ +/g, ' '), yesterday = has(yes, YESTERDAY); let rest = yes; const take = (r: RegExp): number => { const n = rest.match(r)?.length ?? 0; rest = rest.replace(r, ' '); return n; };
  const told = take(TOLD), ends = take(ENDS), leaves = take(LEAVES), loose = take(WITH_TODAY); rest = rest.replace(PHRASES, ' '); if (ends) rest = rest.replace(/(?<!\p{L})(?:de tomar|de prendre|di prendere)(?!\p{L})/giu, ' ');
  // "Metformin stop" may be a dictated full stop, and "stop it for tonight only" is not said as plainly as "stop it tonight".
  if (ends && (/□ stop(?!\p{L})/u.test(s.toLowerCase()) || has(s, FOR_TODAY))) odd.push('stop');
  // A mark between two parts of it says something as well: "Skip it, I have Metformin", "Stop. Metformin tonight". Only a please may stand apart.
  if (yes.replace(PHRASES, ' ').split(/[,.!()]+/).filter((x) => words(x.replace(/□/g, 'x')).some((w) => !APART.has(bare(w)))).length > 1) odd.push(',');
  // "Have" is small only in "I have not taken it": "I have no Metformin tonight" is an empty box.
  const t = words(rest).filter((w) => !(told && /^(?:have|habe)$/i.test(w))), over = t.filter((w) => !SMALL.has(bare(w))), left = [...odd, ...over, ...(box ? ['tablets'] : [])], one = told + ends + leaves + loose === 1;
  const hour = (w: string, i: number): boolean => WHICH.has(bare(w)) || !!partOf(w) || /^(?:am|pm|baje)$/.test(bare(w)) || (/^\d{1,2}$/.test(w) && (/^(?:am|pm|baje)$/.test(bare(t[i + 1] ?? '')) || bare(t[i - 1] ?? '') === 'at'));
  return { how: !one ? 'neither' : told ? 'told' : ends ? 'ends' : 'leaves', today, yesterday, sure: leaves === 1, alarm, not, left, bar: (due) => (due ? [...odd, ...t.filter((w, i) => !SMALL.has(bare(w)) && !hour(w, i))] : left) };
}

const LINE = {
  good: ['{thing} still rings. Only this once, or for good?', '{thing} abhi bhi bajegi. Sirf is baar, ya hamesha ke liye?', '{thing} sigue sonando. ¿Solo esta vez o para siempre?', '{thing} continua tocando. Só desta vez ou de vez?', '{thing} sonne toujours. Juste cette fois, ou pour de bon ?', '{thing} klingelt weiter. Nur dieses Mal oder ganz?', '{thing} suona ancora. Solo questa volta o per sempre?'],
  stop: ['Stop it for good', 'Hamesha ke liye band karein', 'Terminarlo para siempre', 'Encerrar de vez', 'Arrêter pour de bon', 'Ganz beenden', 'Chiudere per sempre'],
  out: ['{thing} still rings. Shall I leave out {day}?', '{thing} abhi bhi bajegi. {day} chhod dun?', '{thing} sigue sonando. ¿Omito {day}?', '{thing} continua tocando. Pulo {day}?', '{thing} sonne toujours. Je saute {day} ?', '{thing} klingelt weiter. Soll ich {day} auslassen?', '{thing} suona ancora. Salto {day}?'],
  leave: ['Leave out {day}', '{day} chhod dein', 'Omitir {day}', 'Pular {day}', 'Sauter {day}', '{day} auslassen', 'Saltare {day}'],
  ahead: ["{thing}: the one of {time} is still to come. Do you mean yesterday's?", '{thing}: {time} wali abhi baaki hai. Kya kal wali ki baat hai?', '{thing}: la de las {time} todavía no toca. ¿Hablas de la de ayer?', '{thing}: a das {time} ainda não é agora. Você fala da de ontem?', "{thing} : celui de {time} est encore à venir. Vous parlez de celui d'hier ?", '{thing}: Die von {time} kommt erst noch. Meinst du die von gestern?', '{thing}: quella delle {time} deve ancora venire. Parli di quella di ieri?'],
  before: ["{thing}: do you mean yesterday's?", '{thing}: kya kal wali ki baat hai?', '{thing}: ¿hablas de la de ayer?', '{thing}: você fala da de ontem?', "{thing} : vous parlez de celui d'hier ?", '{thing}: Meinst du die von gestern?', '{thing}: parli di quella di ieri?'],
  yes: ["Yes, yesterday's", 'Haan, kal wali', 'Sí, la de ayer', 'Sim, a de ontem', "Oui, celui d'hier", 'Ja, die von gestern', 'Sì, quella di ieri'],
  quiet: ['Quiet for now', 'Abhi ke liye chup', 'Silencio por ahora', 'Silêncio por agora', "Silence pour l'instant", 'Jetzt nur still', 'Silenzio per ora'],
};
export const line = (key: keyof typeof LINE, v: Voice, slots: Record<string, string>): string => lineOf(LINE[key], v, slots);

/** The day stands in the words themselves, and not only in what a reader wrote. */
export const daySaid = (said: string, day: Day, today: Day): boolean => ((p) => p.length === 1 && p[0].from === day && p[0].to === day)(placesIn(said, today).places);
const of = (d: Deed, meds: Medicine[]): Medicine | undefined => (d.do === 'drop' || (d.do === 'log' && d.left) ? meds.find((m) => m.at && (m.id === (d.replaces ?? d.id) || (!!d.dose && fold(m.name) === fold(d.dose)))) : undefined);
/** Before the question which hour is meant. "Stop it today", and the reader lost the day: it is today's, and never all of them. "Do not stop it": nothing goes, and `kept` says that it rings on. */
export function firstHeard(given: Deed[], raw: string, h: Hands, v: Voice): { deeds: Deed[]; kept?: string; question?: Asks } {
  const said = apostrophes(raw, firstNames(h.me));
  let question: Asks | undefined; const meds = h.me.medicines ?? [], kept: string[] = [], deeds = given.flatMap((d0) => {
    let d = d0; const own = d.do === 'drop' && !d.dose && d.id?.includes('@') ? meds.find((x) => x.at && x.id === d.id!.split('@')[0]) : undefined;
    // "Took it", and then "Forget it": what was taken never becomes left out by that, only by "I did not take it" (#86). "Skip it" is then about another one, and is asked.
    if (own) {
      const how = hear(said, own.name).how, all = { ...d, id: own.id, dose: own.name, what: own.name, when: {} }, mark = own.doses?.find((x) => x.id === d.id);
      if (mark?.took) { if (how !== 'told') d = how === 'leaves' ? all : { ...all, when: { day: h.me.today } }; }
      // What is left out is not left out again. "For good" is another wish, and is asked with its days.
      else if (!mark && has(said, GOOD)) d = all;
      else if (!mark && (how === 'ends' || how === 'neither')) { const next = silentTill(own, h); if (next) { question ??= beginAgain(own, next, h, v); kept.push(offTill(own, next, h, v)); return []; } }
    }
    const m = of(d, meds); if (!m) return [d]; const x = hear(said, m.name);
    if (x.not) { const next = silentTill(m, h); if (next) question ??= beginAgain(m, next, h, v); kept.push(next ? offTill(m, next, h, v) : ringsOn(m, h, v)); return []; }
    return [d.do === 'drop' && !d.when.day && x.today ? { ...d, when: { ...d.when, day: h.me.today } } : d];
  }); return { deeds, ...(kept.length ? { kept: [...new Set(kept)].join(' ') } : {}), ...(question ? { question } : {}) };
}
/** The deeds that may be filed at once, and a question for each medicine that would fall silent on words nobody understood. */
export function stopSure(deeds: Deed[], raw: string, h: Hands, v: Voice): { deeds: Deed[] } | { question: Asks; rest: Deed[] } {
  const said = apostrophes(raw, firstNames(h.me));
  const today: Day = h.me.today, meds = h.me.medicines ?? [], now = h.me.now, quiet = { ...v, address: '' }, clock = (at: string): string => clockOf(h, at);
  const openOf = (m: Medicine): Dose[] => [...new Map(same(m, meds).flatMap((x) => x.doses ?? []).map((x) => [x.id, x])).values()].filter((x) => !x.took).sort((a, b) => (a.at < b.at ? -1 : 1));
  const open = deeds.filter((d) => {
    const m = of(d, meds); if (!m || d.pause) return false; const day = d.when.day, x = hear(said, m.name); if (day && day !== today) return d.do === 'drop';
    if (!day) return !(x.how === 'ends' && !x.today && !x.left.length);
    const doses = openOf(m), due = d.turn ? d.turn.at <= now : doses.some((y) => y.at <= now); if (!doses.length && d.do === 'drop') return true;
    // "Did not take it, was sick": the rules for marks heard the part that speaks of this one. Before its hour the whole sentence counts.
    if (due && d.clause && ((y) => y.how === 'told' && !y.bar(true).length && !y.not)(hear(d.clause, m.name))) return false;
    if (x.how === 'told') return (!due && doses.length > 0) || x.bar(true).length > 0; if (x.left.length) return true; return x.how === 'leaves' ? !(x.sure || x.today) : !(x.how === 'ends' && x.today);
  }); if (!open.length) return { deeds };
  const one = [...new Map(open.map((d) => [fold(of(d, meds)!.name) + (d.replaces ?? ''), d])).values()], asks = one.map((d0): Asks => {
    // One of two hours was tapped, or said by its hour or its part of the day: "for good" ends that one, and the other rings on (#167, B).
    const hours = same(of(d0, meds)!, meds).filter((y) => y.at), mineAt = d0.turn && !d0.replaces && hours.length > 1 && (d0.picked || hoursIn(said).length || partSaid(said)) ? hours.find((y) => d0.turn!.id.startsWith(`${y.id}@`)) : undefined;
    const d: Deed = mineAt ? { ...d0, replaces: mineAt.id, when: { ...d0.when, at: mineAt.at! }, rests: hours.filter((y) => y !== mineAt).map((y) => y.at!) } : d0;
    const m = of(d, meds)!, at = d.replaces ? d.when.at ?? m.at : undefined, thing = at ? `${m.name}, ${clock(at)}` : m.name, x = hear(said, m.name), doses = openOf(m), named = (day: Day): string => whenText({ day }, h, quiet), leave: Option = { key: 'leave', label: say('leaveIt', {}, v) };
    const { day: _, week: __, month: ___, ...when } = d.when, { left: ____, turn, rests, ...bareDeed } = d, base: Deed = { ...bareDeed, do: 'drop', id: m.id, what: m.name, dose: m.name };
    const { replaces: _____, ...dose } = base, on = (day: Day, more: Partial<Deed> = {}): Deed => ({ ...dose, ...more, when: { day } }), mine = d.replaces ? doses.filter((y) => y.id.startsWith(d.replaces!)) : turn ? doses.filter((y) => y.id === turn.id) : doses, some = mine.length ? mine.slice(0, 2) : [];
    // Today's by their hours. Is none of today's left, it is the next one.
    // Another day was said, and by the person: that day is offered, by its hours, and never today's in its place. One that only a reader wrote is on no button.
    const then = d.when.day && d.when.day > today && !d.replaces && !turn && daySaid(said, d.when.day, today) ? d.when.day : undefined, there = then ? same(m, meds).filter((y) => y.at && (h.stands ? h.stands(y.id, then)?.turns.some((t) => t.day === then) : y.daily)) : [];
    const next = addDays(today, 1), once: Option[] = then ? there.slice(0, 3).map((y, i) => ({ key: `once${i ? i + 1 : ''}`, sure: true, label: line('leave', v, { day: there.length > 1 ? `${named(then)}, ${clock(y.at!)}` : named(then) }), deeds: [{ ...dose, id: y.id, when: { day: then, at: y.at! } }] })) : some.length ? some.map((y, i) => ({ key: `once${i ? i + 1 : ''}`, sure: true, label: line('leave', v, { day: `${named(today)}, ${clock(y.at)}` }), deeds: [on(today, { turn: { id: y.id, at: y.at }, ...((z) => (z.length ? { rests: z } : {}))(doses.filter((z) => z !== y && z.at > now).map((z) => z.at.slice(-5) as NonNullable<Medicine['at']>)) })] })) : m.daily ? [{ key: 'once', sure: true, label: line('leave', v, { day: named(next) }), deeds: [on(next)] }] : [];
    const good: Option = { key: 'good', sure: true, label: line('stop', v, {}), deeds: [{ ...base, ...(d.replaces && rests ? { rests } : {}), when }] };
    // "I forgot it", before its hour or with "yesterday": it is an older one.
    const past = x.left.length > 0 && hear(said.replace(YESTERDAY, ' '), m.name).left.length === 0;
    if (x.how === 'told' && ((!x.left.length && !x.today && !(turn ? turn.at <= now : doses.some((y) => y.at <= now))) || (x.yesterday && past))) {
      const ahead = some.find((y) => y.at > now); return { text: line(ahead ? 'ahead' : 'before', v, { thing, time: ahead ? clock(ahead.at) : '' }), options: [{ key: 'yes', sure: true, label: line('yes', v, {}), deeds: [{ do: 'log', what: m.name, dose: m.name, id: m.id, left: true, when: { day: addDays(today, -1) } }] }, ...once.slice(0, 1), leave] };
    }
    if (x.how === 'told') return { text: line('out', v, { thing, day: named(then ?? (some.length ? today : next)) }), options: [...once, leave] };
    // While it rings, "stop the alarm" may be the noise alone.
    if (x.alarm && doses.some((y) => y.at <= now)) return { text: line('good', v, { thing }), options: [{ key: 'leave', label: line('quiet', v, {}), stands: true }, ...once, good] };
    return { text: line('good', v, { thing }), options: [...once, good, leave] };
  });
  return { rest: deeds.filter((d) => !open.includes(d)), question: { ...asks[0], ...(asks.length > 1 ? { next: asks.slice(1) } : {}) } };
}
