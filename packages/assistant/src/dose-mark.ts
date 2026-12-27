// What a sentence says was taken, by whom, and on which day (the LEAD's rule after the keeper's post 7988764732). It stands between a reader and the record: a reader takes a promise for a deed, and "dinner yesterday" for the day of a tablet.
// A tablet that is not marked rings once more, and one that is marked wrongly is silent. So what is in doubt marks nothing, and what can be two days is asked.
// The sentence is taken apart, and each medicine has the day, the doubt and the owner of its own part. No native speaker has read these words.
import { type Day, fold } from '@vidura/core';
import { likeness, ownerOf } from './alike.ts';
import { bare, partOf } from './daywords.ts';
import { askedOf, daysAsked, flat, rests, whoseIn } from './dose-asked.ts';
import type { Medicine } from './hands.ts';
import { leftOut, namedIn, saysMedicine, tookIt } from './medicine.ts';
import { usual } from './said-open.ts';
import { hoursIn, partSaid } from './which.ts';

/** `text`: its own part of the sentence. `day`: the one that is said beside it. `days`: it can be any of these, and is asked. `other`: it is somebody else's. `hours`: which of its hours, when one was said or a part of the day. */
/** `unsaid`: no word of the sentence says that anything was taken, only a reader does. It is asked. */
export interface Taking { is: 'taken' | 'left' | 'doubt'; day?: Day; days?: Day[]; other?: true; unsaid?: true; hours?: (at: string) => boolean; text?: string }
/** `named`: the medicine of this name, when the sentence names it too and it can be no other. */
export interface Takings { of(m: Medicine): Taking; taken: string[]; named(what: string): Medicine | undefined }

const w = (s: string) => new RegExp(`(?<=^| )(?:${s})(?= |$)`, 'u');
/** Not said to have happened, wherever it stands in the sentence. */
const UNSURE = w("wonder|wondering|not sure|unsure|maybe|perhaps|possibly|probably|think|guess|suppose|believe|hopefully|whether|if i|did i|have i|can t remember|cannot remember|don t remember|do not remember|don t know|do not know|no idea|forget if|forgot if|forgot whether|please check|check if|spat|spit|shayad|lagta|lagti|pata nahi+n?|yaad nahi+n?|thook\\w*|anukunta\\w*|emo|gurthu ledu|gurtu ledu|teliyadu|kakkesa\\w*|nenaikk?i\\w*|nenachen|theriyala|theriyale|gnabagam illa|creo|quizas?|tal vez|no se si|no estoy segur\\w*|no recuerdo|escupi|acho|talvez|nao sei|nao lembro|cuspi|crois|peut etre|sais pas|sais plus|recrache|glaube|vielleicht|weiss nicht|nicht sicher|ausgespuckt|credo|forse|non so|non ricordo|non sono sicur\\w*|sputato|penso");
/** Still to come, or it nearly came: in its own part of the sentence. */
const TO_COME = w("will|ll|won t|going to|gonna|shall|should|would|could|must|have to|has to|need to|needs to|want to|plan to|planning to|about to|supposed to|meant to|tried to|trying to|promise to|let me|remind me|due|tomorrow|later today|nearly|almost|if|unless|when i|before i|might|may|instead of|\\p{L}*(?:unga|ungi|oonga|oongi|unnga|enge|engi)|lunga|lungi|loonga|loongi|leni|lena|lene|agar|yadi|bas lene|le raha|le rahi|vesukunta\\w*|tisukunta\\w*|teesukunta\\w*|vesukovali|vesukuntanu|poduven|pottukuren|poda poren|podanum|sapiduven|sapida\\w*|edukkanum|edupen|nehme (?:\\S+ ){0,3}doch|voy a|tomare|casi|debo|deberia|tengo que|si no|vou|quase|tomarei|devo|deveria|tenho que|vais|vas|prendrai|presque|dois|devrais|werde|fast|beinahe|sollte|muss|will ich|wenn|ob|prendero|sto per|quasi|dovrei|devo prendere");
/** Taken, or left out: a verb that has its own part. */
const VERB = w("took|taken|take|had|have|swallowed|popped|gulped|gave|given|got|went|gone|done|finished|li|liya|le|khayi|khai|khaya|kha|khali|leli|de di|de diya|di hai|ve{0,2}su?kun\\w*|vesesuk\\w*|te+su?kun\\w*|tisukun\\w*|minga\\w*|chapp\\w*|sap+\\w*|pott?en\\w*|potta\\w*|edut\\w*|tome|tomo|tomado|tomada|tomei|pris|prise|prends|avale|genommen|geschluckt|nehme|preso|presa|skipped|skip|missed|miss|forgot|left|bhool\\w*|bhul\\w*|chho\\w*|chhu\\w*|maranth\\w*|marandh\\w*|marchi\\w*|marichi\\w*|olvide|esqueci|oublie|vergessen|dimenticat\\w*"), IT = w('it|that|them|usko|isko|use|ise|adi|adhu|lo|la|le|es|sie|ihn');
/** Words that may stand between a tablet and its day and say nothing else. */
const BETWEEN = w('finally|at|last|down|up|late|early|earlier|just|only|itself|again|too|also|even|right|away|quickly|slowly|somehow|properly|nicely|ok|okay|fine|full|whole|one|half|aakhir|aakhirkar|der|jaldi|poori|puri|tarde|temprano|cedo|tard|tot|spat|fruh|tardi|presto|por|fin|enfin|endlich|finalmente');
/** "I haven't taken it yet" is still to come: it goes on ringing. "Did not take it today" is another thing, and is left out. */
const NOT_YET = w('haven t|have not|hasn t|not yet|yet to|still not|abhi tak|ab tak|ippati varaku|abhi nahi+n?|inka|innum|innu|inkaa|aun no|todavia no|ainda nao|pas encore|noch nicht|non ancora|no (?:me )?(?:l[ao]s? )?he|no hemos|non ho|non abbiamo|(?<!(?:aujourd|hier|matin|soir|midi).*)n ai pas(?!.*(?:aujourd|hier|matin|soir|midi))|(?<!(?:heute|gestern|morgens|abend|mittag).*)habe (?:\\S+ ){0,4}nicht(?!.*(?:heute|gestern|morgens|abend|mittag))');
/** Half of a tablet, or a bit of it: whether that was the dose, nobody but they can tell, and a mark would end the ring for the other half (#164). "Half an hour ago" and "half past nine" are times. */
const SHARE = w('(?:half|quarter)(?! (?:an? )?(?:hour|past|day|\\d))|part of|a bit of|some of|a(?:a)?dh[aie]|thoda|thodi|sagam|pathi|medi[ao](?! hora)|mitad|metade|mei[ao](?! hora)|moitie|demi(?:e)?(?! heure)|halbe?n?(?! (?:stunde|\\d|zehn|neun|acht|sieben|elf))|halfte|mezz[ao](?! ora)|meta');
/** "Took Thyronorm, Metformin later" (#86, row 12): no word of taking stands beside it, so it is still to come. "Metformin an hour later" tells of what was. "Bad men" is "बाद में" as `flat` spells it. */
const LATER = w("(?<!(?:^| )(?:hour|hours|hrs?|minutes?|mins?|little|bit|much|ghant\\w*|der|horas?|minutos?|heures?|stunden?|minuten|or[ae]|minuti|poco|pouco|peu|etwas) )(?:later(?! than)|baad me(?:in)?|bad men|mas tarde|mais tarde|plus tard|spater|piu tardi)|(?<!the )pending|ba+k[ia] hain?");
/** Bought, carried somewhere, taken out of its box, or a habit: nothing was swallowed today. */
const ELSE = w('i take|we take|(?:once|twice|\\S+ times) (?:a|per|every|each) (?:day|week|month)|bought|buy|ordered|collected|picked up|refilled|usually|normally|generally|always|used to|to work|to school|to the \\S+|to my \\S+|to a \\S+|out of|out from|from the (?:shop|chemist|pharmacy|box|strip|fridge|drawer)|with me|with us|along|khareeda|khareedi|kharida|kharidi|konnanu|konna|vaanginen|vangina|compre|compré|comprei|achete|gekauft|comprato|aksar|hamesha|siempre|sempre|toujours|immer|normalmente');
/** Two of them, and there are two: each is marked. With another number nobody can tell. */
const BOTH = w('both|dono|donon|rendu|irandu|dos|ambas|ambos|dois|duas|deux|beide|zwei|due|entramb[ei]');
/** "Forgot to tell you" is about the telling. */
const SAYING = w('tell|say|mention|write|note|log|batana|bolna|cheppa\\w*|solla|soll\\w*|decir\\w*|dizer|dire|dirlo|dirti|sagen|erwahnen');
const LEAVING = w('leaving out|leave out|leaving it out|skipping|not taking|leaving the \\S+(?: tablet)? out');
const LEFT_NOW = w('skipped|missed|forgot|left|did not|didn t|leaving');
const SPLIT = /([,;:.!?।()\n–—]+)|\s+(and|but|so|because|since|as|while|then|though|although|&|\+|aur|lekin|magar|par|kyunki|phir|mariyu|kaani|kani|matrum|aana|aanal|y|pero|porque|e|mai?s(?! tarde)|et|car|und|aber|weil|ma|perche|perché)(?=\s)/giu, AND = /^(?:and|&|\+|aur|mariyu|matrum|y|e|et|und)$/i;
interface Part { text: string; s: string; and: boolean; meds: Medicine[]; verb: boolean; about: boolean; days: Day[]; vague: boolean; gap: boolean; pure: boolean }
/** Which of these words of a part say the day, and is there anything between them and the tablet that may own the day itself? "The tablet the doctor gave me on Monday." */
function between(s: string, today: Day, now: string, medsOf: (x: string) => boolean): boolean {
  const t = s.trim().split(' '), has = (a: number, b: number) => { const d = daysAsked(t.slice(a, b).join(' '), today, now); return d.days.length > 0 || !!d.again; }; let from = 0, to = t.length; if (!has(from, to)) return false; while (from < to - 1 && has(from + 1, to)) from++; while (to > from + 1 && has(from, to - 1)) to--;
  const core = t.flatMap((x, i) => (i >= from && i < to ? [] : VERB.test(x) || saysMedicine(x) || medsOf(x) ? [i] : [])); if (!core.length) return true;
  const near = core.reduce((a, b) => (Math.min(Math.abs(a - from), Math.abs(a - to + 1)) <= Math.min(Math.abs(b - from), Math.abs(b - to + 1)) ? a : b)), gap = near < from ? t.slice(near + 1, from) : t.slice(to, near), twice = near < from ? t.slice(0, from) : []; 
  return gap.some((x) => !rests(x) && !BETWEEN.test(x) && !partOf(x)) || twice.filter((x) => /^(?:gave|comes|came|said|bought|told|asked|gives)$/.test(x)).length > 0;
}
export function takings(said: string, meds: Medicine[], today: Day, now: string): Takings {
  const plain = usual(said, meds), parts: Part[] = [], add = (text: string, and: boolean, more = false) => {
    if (!/[\p{L}\p{N}]/u.test(text)) return; const s = flat(text), named = askedOf(text, meds), bareName = !named.length && (and || more) ? askedOf(`${text} tablet`, meds) : [], alone = bareName.length > 0 && flat(text).trim().split(' ').every((x) => rests(x) || BETWEEN.test(x) || VERB.test(x) || partOf(x) || hoursIn(`at ${x}`).length > 0 || daysAsked(x, today, now).days.length > 0 || bareName.some((m) => askedOf(`${x} tablet`, [m]).length > 0)), one = named.length ? named : alone ? bareName : namedIn(text, meds), two = !one.length && BOTH.test(s) && (saysMedicine(text) || s.trim().split(' ').every((x) => rests(x) || VERB.test(x) || BOTH.test(x) || BETWEEN.test(x))) ? [...new Map(meds.filter((m) => m.doses?.length && ownerOf(m.name) === undefined).map((m) => [fold(m.name), m])).values()] : [], known = two.length === 2 ? two : one, d = daysAsked(text, today, now), words = s.trim().split(' '), medsOf = (x: string) => known.some((m) => askedOf(`${x} tablet`, [m]).length > 0), verb = VERB.test(s), about = known.length > 0 || saysMedicine(text) || (verb && IT.test(s));
    parts.push({ text, s, and, meds: known, verb, about, days: d.again ? [d.again, today].sort() as Day[] : / (?:now|abhi|just now|ippudu|ippo|ahora|agora|maintenant|jetzt|adesso) /.test(s) && !d.days.length ? [today] : d.days, vague: !!d.odd && !d.days.length && !d.again && VAGUE.test(s), gap: about && between(s, today, now, medsOf), pure: !about && words.every((x) => rests(x) || BETWEEN.test(x) || partOf(x) || (d.days.length > 0 && !d.rest.split(' ').includes(x))) && d.days.length > 0 });
  };
  let at = 0, and = false; for (const m of plain.matchAll(SPLIT)) { add(plain.slice(at, m.index), and, !!m[2] && AND.test(m[2])); at = m.index + m[0].length; and = !!m[2] && AND.test(m[2]); } add(plain.slice(at), and);
  // "Yesterday, I took it", "took it, yesterday": a day by itself belongs to what stands beside it.
  parts.forEach((p, i) => { if (!p.pure) return; const to = [parts[i + 1], parts[i - 1]].find((x) => x?.about && !x.days.length); if (to) { to.days = p.days; to.gap = false; } });
  // "The BP and thyroid tablets went down yesterday": one verb and one day for a list. A day that stands before the end of it may be only that one's.
  const own = parts.filter((p) => p.about); for (let i = 0; i < own.length; i++) {
    const p = own[i], next = own[i + 1], prev = own[i - 1]; if (next?.and && !p.days.length && (!p.verb || !next.verb) && next.days.length) { p.days = next.days; p.gap ||= next.gap; }
    if (p.and && !p.verb && !p.days.length && prev?.days.length && prev.days.some((d) => d !== today)) { p.days = [...new Set([...prev.days, today])].sort() as Day[]; }
  }
  const all = flat(plain), unsure = UNSURE.test(all) || (/[?？]/.test(said)), state = (p: Part): Taking['is'] | undefined => (!p.meds.length && SAYING.test(p.s) ? undefined : TO_COME.test(p.s) || NOT_YET.test(p.s) || (ELSE.test(p.s) && !LEFT_NOW.test(p.s)) ? 'doubt' : SHARE.test(p.s) && !p.meds.some((m) => SHARE.test(flat(m.name))) && !leftOut(p.text) ? 'doubt' : !p.verb && p.meds.length && LATER.test(p.s) ? 'doubt' : !p.verb && /(?:^| )(?:not|nahi+n?|no) /.test(p.s) ? 'doubt' : leftOut(p.text) || LEAVING.test(p.s) ? 'left' : p.verb || tookIt(p.text.replace(/(?:khatt?a?m|band|खत्म|बंद) ho ga\S*/giu, ' ')) ? 'taken' : undefined);
  // "Metformin and Atorva later": the word stands behind the last of them and is said of both.
  const states = own.map(state); for (let i = own.length - 2, put = false; i >= 0; i--) { put = own[i + 1].and && !own[i + 1].verb && own[i + 1].meds.length > 0 && (put || LATER.test(own[i + 1].s)); if (put && !states[i] && own[i].meds.length) states[i] = 'doubt'; }
  const of = (i: number): Taking => {
    let is = states[i], j = i; const unsaid = states.every((x) => !x); if (!is) { const near = [...own.keys()].filter((k) => states[k] && k < i).at(-1) ?? [...own.keys()].find((k) => states[k]); is = near === undefined ? 'taken' : states[near]; }
    // "Forgot it yesterday but took it now": what comes last about the same tablet is how it stands.
    for (let k = i + 1; k < own.length && !own[k].meds.length && states[k]; k++) { if (own[k].days.length || states[k] !== is) { is = states[k]; j = k; } }
    const p = own[j], who = whoseIn(own[i].text), mine = own[i].meds.some((m) => whoseIn(m.name) === who), hours = hoursIn(p.text), part = partSaid(p.text);
    return { text: p.text, is: unsure || p.vague ? 'doubt' : is!, ...(unsaid ? { unsaid } : {}), ...(p.days.length > 1 ? { days: p.days } : p.days.length ? p.gap && p.days[0] !== today ? { days: [p.days[0], today].sort() as Day[] } : { day: p.days[0] } : {}), ...(who !== undefined && !mine ? { other: true as const } : {}), ...(hours.length ? { hours: (x: string) => hours.some((y) => y.includes(x)) } : part ? { hours: (x: string) => { const n = +x.slice(0, 2); return part === 'morning' ? n >= 4 && n < 12 : part === 'afternoon' ? n >= 11 && n < 18 : n >= 16 || n < 4; } } : {}) };
  };
  const nobody = (): Taking => { const i = own.findIndex((p) => !p.meds.length); return i >= 0 ? of(i) : own.length ? of(0) : { is: unsure ? 'doubt' : 'taken', ...(VERB.test(all) || tookIt(plain) ? {} : { unsaid: true as const }) }; }, named = own.flatMap((p, i) => p.meds.map((m) => ({ m, i })));
  return { named: (what) => { const hit = [...new Map(askedOf(`${what} tablet`, meds).filter((m) => named.some((x) => fold(x.m.name) === fold(m.name))).map((m) => [fold(m.name), m])).values()]; return hit.length === 1 && !likeOnly(what, hit[0]) ? hit[0] : undefined; }, of: (m) => { const x = named.find((y) => fold(y.m.name) === fold(m.name)); return x ? of(x.i) : nobody(); }, taken: unsure ? [] : [...new Set(named.filter((x) => { const t = of(x.i); return t.is === 'taken' && !t.other && !t.unsaid; }).map((x) => x.m.name))] };
}
/** A time that is over and that nobody can put a day to. */
const VAGUE = / (?:(?:last|past|previous|pichhl[aei]|pichl[aei]|gata|pona|letzte[nr]?) )(?:week|month|hafte|mahine|varam|vaaram|woche|monat)|(?:semana|mes|semaine|mois|settimana|mese) (?:pasad[ao]|passad[ao]|derniere|dernier|scors[ao])| the other day | (?:days|weeks|months|din|dino|hafte|rojula|naal|dias|semanas|jours|semaines|tagen|wochen|giorni|settimane) (?:ago|back|pehle|pahle|kritam|munnadi|atras|fa) | (?:hace|vor|il y a) \S+ (?:dias|semanas|tagen|wochen|jours|semaines) /;
/** Close, and not the same: that is asked, as before. */
const likeOnly = (what: string, m: Medicine): boolean => ['near', 'other'].includes(likeness(what, m.name, true));
