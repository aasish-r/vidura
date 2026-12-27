// A few plain sentences that needed a model until now, though everything in them stands on the device: an appointment that is moved or called off (#162), a thing for the list, and what was spent
// in a week or a month. Each is read by its whole sentence or not at all. The file is fetched only when one of them may have been said (`PLAIN`, `SPENT` in turn.ts).
// What stands on somebody's days is found by the engine's strict rule for names (`h.days`), so no name of an appointment stands in `Me`, and none goes to a model.
import { addDays, type Clock, type Day, dow, fold, type Wall } from '@vidura/core';
import type { Deed } from './acts.ts';
import type { Answer, Hands, PlanRow } from './hands.ts';
import { cap, whenText } from './confirm.ts';
import { plainVoice } from './confirm.ts';
import { dateAlone, oneDay, placesIn } from './days-said.ts';
import { say, type Voice } from './lines.ts';
import { seven } from './seven.ts';
import { dayTyped } from './day-typed.ts';
import { nothing } from './shared.ts';
import { ask, commit, daysFor, turn } from './turn.ts';
import { hoursIn } from './which.ts';

// en, hi, es, pt, fr, de, it
const MET = ['{x} stands on {d} already, so that one stays. {t} is left out.', '{x} {d} ko pehle se hai, wahi rahega. {t} wala chhod diya.', '{x} ya está el {d}, y ese se queda. Se omite el de {t}.', '{x} já está em {d}, e esse fica. O de {t} fica de fora.', '{x} est déjà prévu {d}, et cela reste. Celui de {t} est sauté.', '{x} steht am {d} schon, und das bleibt. Der Termin von {t} entfällt.', '{x} c’è già {d}, e quello resta. Quello di {t} si salta.'];
const OFF = ['{x}, {d}, is off.', '{x}, {d}: hata diya.', '{x}, {d}: cancelado.', '{x}, {d}: cancelado.', '{x}, {d} : annulé.', '{x}, {d}: abgesagt.', '{x}, {d}: annullato.'];
const NONE = ['Nothing called “{x}” is planned, so I changed nothing. I wrote your words down under Notes.', '“{x}” naam ka kuch plan mein nahi hai, isliye kuch nahi badla. Aapki baat Notes mein likh li.', 'No hay nada planeado con el nombre “{x}”, así que no cambié nada. Anoté tus palabras en Notas.', 'Não há nada planejado com o nome “{x}”, então nada mudou. Anotei suas palavras em Notas.', 'Rien n’est prévu sous le nom « {x} », je n’ai donc rien changé. J’ai noté vos mots dans Notes.', 'Unter „{x}“ ist nichts geplant, also habe ich nichts geändert. Deine Worte stehen unter Notizen.', 'Non c’è niente in programma con il nome “{x}”, quindi non ho cambiato nulla. Ho scritto le tue parole in Note.'];
const AGAIN = ['{x} comes again and again. Only {d}, or for good?', '{x} baar baar aata hai. Sirf {d}, ya hamesha ke liye?', '{x} se repite. ¿Solo {d}, o para siempre?', '{x} se repete. Só {d}, ou para sempre?', '{x} revient régulièrement. Seulement {d}, ou pour de bon ?', '{x} kommt immer wieder. Nur {d}, oder für immer?', '{x} si ripete. Solo {d}, o per sempre?'];
const ONLY = ['Only {d}', 'Sirf {d}', 'Solo {d}', 'Só {d}', 'Seulement {d}', 'Nur {d}', 'Solo {d}'], GOOD = ['For good', 'Hamesha ke liye', 'Para siempre', 'Para sempre', 'Pour de bon', 'Für immer', 'Per sempre'];
const STAYS = ['It stays as it is. Nothing was changed.', 'Jaisa hai waisa hi rahega. Kuch nahi badla.', 'Se queda como está. No cambié nada.', 'Fica como está. Nada mudou.', 'Cela reste comme c’est. Rien n’a changé.', 'Es bleibt, wie es ist. Nichts wurde geändert.', 'Resta com’è. Non è cambiato nulla.'];
const WHICH = ['Which one?', 'Kaun sa?', '¿Cuál?', 'Qual?', 'Lequel ?', 'Welcher?', 'Quale?'];
export const SPAN = { today: ['today', 'aaj', 'hoy', 'hoje', 'aujourd’hui', 'heute', 'oggi'], yesterday: ['yesterday', 'beeta kal', 'ayer', 'ontem', 'hier', 'gestern', 'ieri'], week: ['this week', 'is hafte', 'esta semana', 'esta semana', 'cette semaine', 'diese Woche', 'questa settimana'], lastWeek: ['last week', 'pichhle hafte', 'la semana pasada', 'a semana passada', 'la semaine dernière', 'letzte Woche', 'la settimana scorsa'], month: ['this month', 'is mahine', 'este mes', 'este mês', 'ce mois-ci', 'diesen Monat', 'questo mese'], lastMonth: ['last month', 'pichhle mahine', 'el mes pasado', 'o mês passado', 'le mois dernier', 'letzten Monat', 'il mese scorso'] };
const SUM = ['{s}: {n}, as far as I know.', '{s}: {n}, jitna mujhe pata hai.', '{s}: {n}, hasta donde sé.', '{s}: {n}, até onde sei.', '{s} : {n}, à ma connaissance.', '{s}: {n}, soweit ich weiß.', '{s}: {n}, per quanto ne so.'];
const NO_SUM = ['{s}: I know of nothing that was spent.', '{s}: kisi kharch ka mujhe pata nahi.', '{s}: no sé de ningún gasto.', '{s}: não sei de nenhum gasto.', '{s} : je ne connais aucune dépense.', '{s}: Ich weiß von keiner Ausgabe.', '{s}: non so di nessuna spesa.'];
const OF_IT = ['{s}, on {x}', '{s}, {x}', '{s}, en {x}', '{s}, em {x}', '{s}, pour {x}', '{s}, für {x}', '{s}, per {x}'];

/** Something that comes again was moved to a day that has its own turn: that one stands, and the other is left out. */
export const metLine = (d: Deed, met: { day: Day; start?: Wall }, h: Hands, v: Voice): string => seven(MET, v, { x: cap(d.what), d: whenText({ day: met.day, ...(met.start ? { at: met.start.slice(11) as Clock } : {}) }, h, v), t: cap(whenText({ day: h.me.today }, h, v)) });

// ---- moved, and called off

const VERB = '(?:move|shift|push|reschedule|postpone)', PLEASE = '(?:(?:please|pls|ok|okay|can you|could you) )*', THE = '(?:(?:the|my|our) )?';
const MOVE = [new RegExp(`^${PLEASE}${VERB} ${THE}(.{2,60}?) (?:to|till|until|for) (.{1,40})$`, 'iu'), new RegExp(`^${THE}(.{2,60}?) (?:is |was |has been |got )?(?:moved|shifted|pushed|rescheduled|postponed) to (.{1,40})$`, 'iu')];
const DROP = [new RegExp(`^${PLEASE}(?:cancel|call off|scrap) ${THE}(.{2,60})$`, 'iu'), new RegExp(`^${THE}(.{2,60}?) (?:is |was |has been |got )(?:cancell?ed|called off|off)$`, 'iu'), /^(.{2,60}?) (?:cancel|radd) (?:kar (?:do|dena|dijiye)|karo|ho gay[aei](?: hai)?)$/iu];
const LIST = [new RegExp(`^${PLEASE}(?:add|put) (.{2,120}?) (?:to|on|onto|in) (?:(?:the|my|our) )?(?:(?:to-?do|task|shopping|grocery|groceries) )?list$`, 'iu'), /^(?:add|put) (?:to|on) (?:(?:the|my|our) )?(?:(?:to-?do|task|shopping|grocery) )?list:? (.{2,120})$/iu, /^(.{2,120}?) (?:(?:meri|apni) )?list (?:mein|me|main) (?:add kar(?:o| do)|daal? (?:do|dena)|likh (?:do|lo)|jod do)$/iu];
/** The day that stands with the name: "lunch on Wednesday", "tomorrow's lunch", "wednesdays lunch". */
function dayWith(name: string, today: Day): { what: string; day?: Day } {
  const of = (s: string): Day | undefined => dateAlone(s, today) ?? (/^(?:today|tomorrow|tonight|(?:mon|tues|wednes|thurs|fri|satur|sun)day)$/iu.test(s) ? oneDay(s, today)?.day : undefined), first = /^(\p{L}+?)['’]?s (.+)$/u.exec(name), front = first && of(first[1]); if (front) return { what: first![2], day: front };
  const m = /^(.+?) (?:on |of |from |for )?((?:the )?(?:today|tomorrow|tonight|(?:mon|tues|wednes|thurs|fri|satur|sun)day|\d{1,2}(?:st|nd|rd|th)?(?: of)? \p{L}{3,}|\p{L}{3,} \d{1,2}(?:st|nd|rd|th)?))$/iu.exec(name), day = m && of(m[2].replace(/^the /i, '')); return day ? { what: m![1], day } : { what: name };
}
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

const NO = new RegExp(`^${PLEASE}(?:do not|don['’]?t|never) (?:${VERB}|cancel|call off)(?!\\p{L})`, 'iu');
/** Undefined: it is none of these, and goes its usual way. */
export async function plainAsk(text: string, h: Hands, v: Voice, keep: string, sent: Answer['sent']): Promise<Answer | undefined> {
  const kept = (line?: string): Answer => ({ ...nothing(keep), sent, ...(line ? { line } : {}) }), file = (d: Deed) => commit([d], h, v, keep, sent), whichDay = (deed: Deed): Answer => { const q = ask({ deed, need: 'day' }, v, kept()); return { ...q, question: { ...q.question!, options: daysFor(deed, h, v) } }; };
  const s = text.trim().replace(/\s+/g, ' ').replace(/[.!]+$/, '').replace(/,? (?:please|pls|thanks)$/i, ''); if (/[?？\n]/.test(s)) return undefined;
  if (NO.test(s)) return kept(seven(STAYS, plainVoice(v), {}));   // "Don't move the dentist to Friday" was made a task
  const list = LIST.map((r) => r.exec(s)).find(Boolean)?.[1]; if (list && /^(?:it|this|that|these|those)$/i.test(list)) return undefined;
  // With a day or an hour in it, it is read as if it were said alone.
  if (list && (placesIn(list, h.me.today).places.length || hoursIn(list).length)) { const a = { ...await turn(list, h), keep }; return a.change || a.question ? a : undefined; }
  if (list) return file({ do: 'task', what: list.replace(/^(?:some|a|an|the) (?=\p{L})/iu, ''), when: {} });
  const m = MOVE.map((r) => r.exec(s)).find(Boolean), name = m?.[1] ?? DROP.map((r) => r.exec(s)).find(Boolean)?.[1]; if (!name || !h.days || /^(?:(?:it|this|that|them|all|everything)(?!\p{L})|reminders?(?!\p{L}))/iu.test(name) || !/^[\p{L}\p{M}\p{N}'’ .&-]+$/u.test(name) || name.split(' ').length > 7) return undefined;   // half a sentence is no name
  if (m && /(?<!\p{L})(?:and|then|but|or|aur|not|nahi)(?!\p{L})/iu.test(m[2])) return undefined;   // two things in one breath
  const { what, day } = dayWith(name, h.me.today), seen = await h.days({ ask: 'when', what, from: day ?? h.me.today, to: day ?? addDays(h.me.today, 366), ...(day ? { named: true as const } : {}) }), all = (seen.things ?? []).filter((r) => !r.done && !r.over && (!day || r.day === day)), same = all.filter((r) => fold(r.name) === fold(what)), some = same.length ? same : all, rows = some.filter((r) => !r.theirs);
  // What stands in the calendar is changed there. Beside something of the person's own by that name, that one is meant.
  if (!rows.length && some.length) return kept(say('inCalendar', { thing: cap(some[0].name) }, plainVoice(v)));
  // "Asha moved to flat 2207", "move the chest to the left side": no day and no hour, so it speaks of something else. An hour in the name is not looked for here.
  if (!rows.length && (/\d|(?<!\p{L})(?:and|aur|then|but)(?!\p{L})/iu.test(name) || name.split(' ').length > 5 || (m && !placesIn(m[2], h.me.today).places.length && !hoursIn(/^at /i.test(m[2]) ? m[2] : `at ${m[2]}`).length))) return undefined;
  if (!rows.length && !m && h.me.reminds?.some((r) => r.rings && r.at > h.me.now)) return undefined;   // the usual answer says what still rings
  if (!rows.length) return kept(seven(NONE, plainVoice(v), { x: name }));
  const when = (r: PlanRow) => (r.day ? whenText({ day: r.day, ...(r.at ? { at: r.at.slice(11) as Clock } : {}) }, h, v) : '');
  // Something that comes again: one of its days when a day was said, and else the next one. For good is another wish.
  const deed = async (r: PlanRow): Promise<Deed | 'day' | undefined> => {
    const base: Deed = { do: m ? 'move' : 'drop', what: r.name, id: r.id, when: {}, picked: true }; if (!m) return r.each && !day ? undefined : base;
    const on = r.day ?? h.me.today, sameDay = hoursIn(/^(?:at |\d)/i.test(m[2]) ? m[2].replace(/^(?!at )/i, 'at ') : m[2]).length > 0 && !placesIn(m[2], h.me.today).places.length, to = await dayTyped(sameDay ? `${+on.slice(8)} ${MONTHS[+on.slice(5, 7) - 1]} at ${m[2].replace(/^at /i, '')}` : m[2], base, h); return !to || to === 'over' ? 'day' : { ...base, when: to };
  };
  // "Cancel yoga": the next one, or all of them. Nobody can know, so it is asked.
  if (!m && !day && rows.length === 1 && rows[0].each && rows[0].day) {
    const r = rows[0], on = whenText({ day: r.day! }, h, v), turn = (await h.days({ ask: 'when', what, from: r.day!, to: r.day!, named: true })).things?.find((x) => x.day === r.day && x.id !== r.id), all: Deed = { do: 'drop', what: r.name, id: r.id, when: {}, picked: true };
    return { ...kept(), state: 'asking', question: { text: seven(AGAIN, v, { x: cap(r.name), d: on }), options: [...(turn ? [{ key: 'one', label: seven(ONLY, v, { d: on }), deeds: [{ ...all, id: turn.id }] }] : []), { key: 'good', label: seven(GOOD, v, {}), deeds: [all] }, { key: 'leave', label: say('leaveIt', {}, v) }] } };
  }
  if (rows.length === 1) { const r = rows[0], d = await deed(r); if (d === 'day') return whichDay({ do: 'move', what: r.name, id: r.id, when: {}, picked: true }); if (!d) return undefined; const a = await file(d); return !m && a.change && !a.question ? { ...a, line: [seven(OFF, v, { x: r.name, d: when(r) }).replace(', ,', ','), ...(a.line?.split(/(?<=\.) /).slice(1) ?? [])].join(' ') } : a; }
  const each = await Promise.all(rows.slice(0, 5).map(async (r) => ({ r, d: await deed(r) }))); if (each.some((x) => !x.d)) return undefined;
  return { ...kept(), state: 'asking', question: { text: seven(WHICH, v, {}), options: [...each.map(({ r, d }, i) => ({ key: `o${i + 1}`, label: [cap(r.name), when(r)].filter(Boolean).join(', '), ...(d === 'day' ? { pending: { deed: { do: 'move' as const, what: r.name, id: r.id, when: {}, picked: true as const }, need: 'day' as const } } : { deeds: [d as Deed] }) })), { key: 'leave', label: say('leaveIt', {}, v) }] } };
}

// ---- what was spent

const EN = /^(?:(?:so|and|ok|please|can you tell me|tell me|show me) )*(?:what|how much)(?: money| all| in all| in total)*(?: (?:did|have) (?:i|we)|(?: i| we))(?: (?:actually|already|just))? (?:spend|spent|pay|paid)(?: in all| in total| altogether)?(?: (?:on|for) (?:the |my )?(.{2,40}?))?$|^(?:(?:show me|what (?:is|was)|what's|how much (?:is|was)) )?(?:my |our |the )?(?:total )?(?:spending|expenses|spends)(?: (?:on|for) (.{2,40}?))?$/iu;
const HI = /^(?:(?:maine|mera|humne|hamara|total|kul) )*kitn[aei] (?:paise |paisa |rupaye )?(?:ka )?(?:kharch|kharcha|spend)(?: (?:hua|hue|kiya|kiye|ho gaya|ho gaye|kar diya))?(?: hai| hain)?$/iu;
type Span = { from: Day; to: Day; k: keyof typeof SPAN };
const SPANS: [RegExp, Span['k']][] = [[/(?:so far )?(?:this week|the week|is ha?fte|iss hafte)(?: so far)?/iu, 'week'], [/last week|pich+h?le hafte/iu, 'lastWeek'], [/(?:so far )?(?:this month|the month|is mahine|iss mahine)(?: so far)?/iu, 'month'], [/last month|pich+h?le mahine/iu, 'lastMonth'], [/today|aaj(?: ka)?/iu, 'today'], [/yesterday|kal/iu, 'yesterday']];
function spanOf(k: Span['k'], today: Day): Span {
  const mon = addDays(today, -((dow(today) + 6) % 7)), first = `${today.slice(0, 8)}01` as Day, before = addDays(first, -1);
  return { k, ...(k === 'week' ? { from: mon, to: today } : k === 'lastWeek' ? { from: addDays(mon, -7), to: addDays(mon, -1) } : k === 'month' ? { from: first, to: today } : k === 'lastMonth' ? { from: `${before.slice(0, 8)}01` as Day, to: before } : k === 'today' ? { from: today, to: today } : { from: addDays(today, -1), to: addDays(today, -1) }) };
}
/** A stretch of time in a question, and the question without it. */
export function spanIn(text: string, today: Day): { span?: Span; rest: string } {
  for (const [r, key] of SPANS) { const m = new RegExp(`(?<!\\p{L})(?:in |for |over |during )?(?:${r.source})(?!\\p{L})`, 'iu').exec(text); if (m) return { span: spanOf(key, today), rest: `${text.slice(0, m.index)} ${text.slice(m.index + m[0].length)}`.replace(/\s+/g, ' ').replace(/^[ ,]+|[ ,]+$/g, '') }; }
  return { rest: text };
}
/** Undefined where it is no such question. "This month" where no time was said, and the answer says so. `withOn`: only "on groceries", which a plan's own sum or a model answers first (turn.ts). */
export async function spentAsk(text: string, h: Hands, v: Voice, withOn = false): Promise<{ line: string; show: string[] } | undefined> {
  const { span: at, rest: s } = spanIn(text.trim().replace(/\s+/g, ' ').replace(/[?？.! ]+$/, ''), h.me.today);
  const m = EN.exec(s), on = m?.[1] ?? m?.[2]; if ((!m && !HI.test(s)) || !!on !== withOn) return undefined; if (on && (placesIn(on, h.me.today).places.length || /^(?:it|this|that)$/i.test(on) || !/^[\p{L}\p{M}\p{N}'’ .&-]+$/u.test(on) || on.split(' ').length > 4)) return undefined;
  const span = at ?? spanOf('month', h.me.today), l = await h.look({ do: 'ask_records', what: on ?? 'spent', when: { day: span.from, ...(span.to > span.from ? { untilDay: span.to } : {}) }, said: on ? `spent on ${on}` : 'spent' }), sums = l.sums.filter((x) => x.kind === 'an amount'), said = SPAN[span.k], i = +seven(['0', '1', '2', '3', '4', '5', '6'], v, {}), about = cap(on ? OF_IT[i].replace('{s}', said[i]).replace('{x}', on) : said[i]);
  if (!sums.length && on) return undefined;   // "eating out" may stand under food, and the trip may have been last spring
  if (!sums.length) return { line: NO_SUM[i].replace('{s}', about), show: [] };
  // In all, and what it is made of. A sum in another money stands beside it and is not added.
  const [first, ...rest] = sums, parts = rest.filter((x) => /^of that, /.test(x.covers)), other = rest.filter((x) => !/^of that, /.test(x.covers)), n = [first.value, ...other.map((x) => x.value)].join(' + ');
  return { line: SUM[i].replace('{s}', about).replace('{n}', n + (parts.length > 1 ? ` (${parts.map((x) => `${x.covers.replace(/^of that, /, '')} ${x.value}`).join(', ')})` : '')), show: l.found.map((f) => f.id) };
}
