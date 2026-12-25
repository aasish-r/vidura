// "What do I have today?", "Am I free on Friday?", "When is the dentist?" (#153). A question about their own days is understood and answered on the device, whole, and no model words the answer: one could leave out the dentist.
// The rows come from where the page of the day has them (engine/own-days.ts). What stands here reads the whole sentence or nothing: a question with a word too many goes its usual way.
// A file of its own, fetched when such a question comes. No native speaker has read the words of the other languages.
import { addDays, type Day, dow, type Wall } from '@vidura/core';
import { bare, type DayPart } from './daywords.ts';
import { dateAlone } from './days-said.ts';
import type { DaysAbout, DaysSeen, Hands, PlanRow } from './hands.ts';
import { plainVoice } from './confirm.ts';
import { count, onlyEnglish, type Voice } from './lines.ts';
import { namesOne, saysMedicine } from './medicine.ts';
import { length, moment } from './moments.ts';

// ---- the question

const WEEK = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
const NAMES: [RegExp, number][] = ([
  ['sun(?:day)?|ravi[vw]ar|it[vw]ar|adivara[mn]|aadivaara[mn]', 0], ['mon(?:day)?|som[vw]ar|somavara[mn]|somavaara[mn]', 1], ['tue(?:s|sday)?|mangal(?:[vw]ar)?|mangalavara[mn]|mangalavaara[mn]', 2], ['wed(?:s|nesday)?|budh(?:[vw]ar)?|budhavara[mn]|budhavaara[mn]', 3],
  ['thu(?:r|rs|rsday)?|guru[vw]ar|brihaspati[vw]ar|guruvara[mn]|guruvaara[mn]', 4], ['fri(?:day)?|shukr(?:a|a?[vw]ar)|shukravara[mn]|shukravaara[mn]', 5], ['sat(?:urday)?|shani[vw]ar|shanivara[mn]|shanivaara[mn]', 6],
] as const).map(([w, n]) => [new RegExp(`^(?:${w})$`), n]);
const ANY = NAMES.map(([re]) => re.source.slice(4, -2)).join('|');
const PARTS: [string, DayPart][] = [['morning|subah|subeh|udaya[mn]|poddunna?', 'morning'], ['afternoon|dopah?ar|madhyahna[mn]', 'afternoon'], ['evening|sha?am|saya[mn]tra[mn]|saayantra[mn]', 'evening'], ['night|ra+t|ra+tri', 'night']];
const PART = PARTS.map(([w]) => w).join('|');
const THIS = 'this|is|iss|i|ee', NEXT = 'next|agle|agla|vac+he|vach+e', WK = 'week|ha(?:ph|f)te|ha(?:ph|f)ta|va+ra[mn]';
const MONTH = '(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*', DATED = new RegExp(`(?<= )(?:(?:the )?\\d{1,2}(?:st|nd|rd|th)?(?: of)? ${MONTH}|${MONTH} (?:the )?\\d{1,2}(?:st|nd|rd|th)?|the \\d{1,2}(?:st|nd|rd|th))(?= )`);
interface Span { from: Day; to: Day; also?: Day; week?: true }
/** The days that are named in it. In their place stands "@", and "#" for a part of the day. */
function daysIn(s: string, today: Day): { s: string; on?: Span; part?: DayPart } | undefined {
  const on = (a: number, b = a): Span => ({ from: addDays(today, a), to: addDays(today, b) }), sunday = (7 - dow(today)) % 7, past = / (?:tha|thi|the|kiya|kiye|hua|chesanu|cheshanu|chesaanu|did) /.test(` ${s} `);
  const rules: [string, (m: RegExpExecArray) => Span][] = [
    ['(?:the )?day after tomorrow|parson?|ellundi', () => on(2)], ['tomorrow|tmrw|tomorow|tommorow|tommorrow|repu', () => on(1)], ['yesterday|ninna', () => on(-1)], ['kal', () => on(past ? -1 : 1)],
    ['later today|today|todays|aj|aaj|(?:i|ee) ?roju|i[vw]+a+la', () => on(0)], [`(?:the )?rest of (?:the|this|my) week`, () => ({ ...on(0, sunday), week: true })],
    [`(?:${THIS}) (?:${WK})`, () => ({ ...on(past ? sunday - 6 : 0, sunday), week: true })], [`(?:${NEXT}) (?:${WK})`, () => ({ ...on(sunday + 1, sunday + 7), week: true })],
    ['(?:this |the |on the )?weekend', () => { const sat = (6 - dow(today) + 7) % 7; return dow(today) === 0 ? on(0) : on(sat, sat + 1); }], ['next weekend', () => on(sunday + 6, sunday + 7)], ['(?:the )?next (\\d|two|three|four|five|six|seven) days', (m) => ({ ...on(0, (+m[1] || ['two', 'three', 'four', 'five', 'six', 'seven'].indexOf(m[1]) + 2) - 1), week: true })],
    [`(?:(this|coming|this coming|next|agle|is|iss) )?(${ANY})`, (m) => { const want = NAMES.find(([re]) => re.test(m[2]))![1], ahead = (want - dow(today) + 7) % 7; return /^(?:next|agle)$/.test(m[1] ?? '') ? on(sunday + (want || 7)) : ahead ? on(ahead) : { ...on(0), also: addDays(today, 7) }; }],
  ];
  let out = ` ${s} `, found: Span | undefined, part: DayPart | undefined;
  for (const [w, make] of rules.sort((a, b) => Number(b[0].includes('next weekend')) - Number(a[0].includes('next weekend')))) { const m = new RegExp(`(?<= )(?:${w})(?= )`).exec(out); if (!m) continue; if (found) return undefined; found = make(m); out = `${out.slice(0, m.index)}@${out.slice(m.index + m[0].length)}`; }
  if (!found && /(?<= )tonight(?= )/.test(out)) { found = on(0); part = 'night'; out = out.replace(/ tonight /, ' @ '); }
  if (!found) { const m = DATED.exec(out), d = m ? dateAlone(m[0].trim(), today) : undefined; if (m && d) { found = { from: d, to: d }; out = `${out.slice(0, m.index)}@${out.slice(m.index + m[0].length)}`; } }
  const p = new RegExp(`(?<= )(?:(?:in the|at|this|the) )?(${PART})(?= )`).exec(out); if (p) { part = PARTS.find(([w]) => new RegExp(`^(?:${w})$`).test(p[1]))![1]; out = `${out.slice(0, p.index)}${found ? '' : '@'}${out.slice(p.index + p[0].length)}`; found ??= on(0); }
  return { s: out.replace(/ +/g, ' ').trim(), ...(found ? { on: found } : {}), ...(part ? { part } : {}) };
}
const D = '(?: (?:(?:on|for|in|by|of) )?@)', MY = '(?:my|the)', PLAN = '(?:plan|plans|day|calendar|agenda|schedule|diary|plate|programme|program)', SET = '(?: (?:on|planned|going on|scheduled|coming up|left|to do|happening|fixed|lined up))?';
const re = (s: string) => new RegExp(`^(?:${s})$`);
/** The whole sentence, with its day taken out. Those that say no day at all are about today. */
const DAY = [
  re(`what(?: all| else)? (?:do i have|have i got|did i plan|have i planned|am i doing|am i up to)${SET}(?: (?:on|in|for) ${MY} ${PLAN})?${D}?`), re(`what(?: all| else)? is(?: there)? (?:on|planned|scheduled|fixed|lined up|going on|happening|coming up|coming)(?: (?:on|in|for) ${MY} ${PLAN}| ${MY} ${PLAN})?${D}`), re(`what is on(?: ${MY} ${PLAN})?`), re(`what is (?:on )?${MY} (?:${PLAN}|week)(?: looking)?(?: like)?${D}?`),
  re(`what (?:are|were) (?:my|the) (?:plans|meetings|appointments|events)${D}`), re(`what (?:meetings|appointments|events|plans) (?:do i have|are there|have i got)${D}`), re(`(?:what|how) (?:does|is|do|will) (?:${MY} )?(?:${PLAN}|week|@) (?:look|looks|looking)(?: like)?${D}?`), re('(?:what|how) about @'), re(`(?:do i have|have i got|is there|are there|did i plan)? ?(?:anything|something|any plans?|plans|any meetings?|meetings?|any appointments?)${SET}${D}`),
  re(`(?:show|tell|give|read)(?: me| us)?(?: ${MY})?(?: ${PLAN}| week)?(?: (?:look|looks) like)?${D}`), re(`(?:show|tell|give|read)(?: me| us)? my (?:${PLAN}|week)`), re(`my (?:${PLAN}|week)${D}?`), re(`(?:plans?|schedule|agenda)${D}`), re('@'),
];
const FREE = [re(`(?:am|will) i(?: be)? (?:still )?(?:free|busy|available|doing anything|open)${D}?`), re(`(?:do|will) i have (?:any |some |enough )?(?:free )?(?:time|space|room|slots?)(?: free| left)?${D}?`), re(`when am i (?:free|available)${D}?`), re(`(?:when|where) do i have (?:some |any |free )?(?:time|space)${D}?`), re(`how (?:free|busy|full) (?:am i|is ${MY} (?:${PLAN}|week)|is @)${D}?`), re(`how much (?:free )?time do i have(?: free| left)?${D}?`), re('is(?: my)? @ (?:free|busy|full|open)')];
const DUE = [re(`what(?: all| else)? (?:is|are) (?:still )?due${D}?`), re(`what (?:deadlines|last days) (?:do i have|are there)${D}?`), re(`what (?:do i have to|must i|should i) (?:finish|hand in|deliver|submit)${D}`), re(`(?:is )?anything due${D}`)];
const TASKS = [re('what(?: all| else)? (?:are|is) (?:all )?my (?:open )?(?:tasks?|todos?|to dos?|chores|things to do)'), re('what(?: all| else)? (?:do i|have i) (?:still )?(?:have|need|got) (?:left )?to (?:do|finish|get done)'), re('what(?: all| else)? is (?:still )?(?:open|left|pending|left to do|to be done)'), re('(?:show|list|give|tell)(?: me)?(?: all)? my (?:open )?(?:tasks|todos|to dos|to do list|todo list|list|chores)'), re('what is on my (?:to do |todo |task )?list')];
const DID = [re(`what(?: all| else)? did i (?:do|get done|finish|complete|manage)${D}`), re(`what(?: all)? have i done${D}`)];
const NEXT_UP = [re(`what (?:is|comes) (?:up )?next(?: (?:on|in|for) ${MY} ${PLAN})?`), re('what is (?:my|the) next (?:thing|appointment|meeting|event)'), re('when is my next (?:appointment|meeting|event)')];
const W = '(?:(?:the|my|our) )?(.{2,40}?)', NAMED: [RegExp, DaysAbout['ask']][] = [
  [re(`(?:when|what time|what day|which day|by when|at what time)(?: exactly)? (?:is|are|does) ${W}(?: (?:due|start|begin|end|expire|open|close|arrive|leave|happen|happening|finish|over|again|on))*${D}?`), 'when'], [re(`when (?:do|am|must|should) i (?:have|need|meet|see|meeting|seeing|call|finish|hand in|submit)(?: to| to finish)? ${W}`), 'when'], [re(`how long (?:will|does|is|would) ${W}(?: (?:take|last|be|need))?(?: me)?`), 'long'],
  [re(`(?:did|have) i (?:already )?(?:finish|finished|complete|completed|do|done) ${W}(?: already| yet)?`), 'finished'], [re(`is ${W} (?:done|finished|still open)(?: already| yet)?`), 'finished'], [re(`what (?:did i promise|have i promised|do i have with|did i plan with) ${W}(?: to do)?`), 'when'],
  // Hinglish, Hindi and Telugu, as they come out in Latin letters.
  [re('(?:mera |meri |mere )?(.{2,40}?) (?:kab|kitne baje|kis din)(?: (?:ka|ki|ko|tak))?(?: (?:dena|karna|deni|karni|jama karna))?(?: (?:hai|he|hain|h))?'), 'when'], [re('(?:na |naa )?(.{2,40}?) (?:eppudu|eppatiki|enni gantalaku|e time ki|ye time ki)(?: (?:undi|vundi|ivvali|cheyali))?'), 'when'],
];
/** Whole sentences of these words only, with a day in them. */
const HI = /^(?:mera|mere|meri|mujhe|muje|main|mai|mein|me|ko|ka|ke|ki|liye|pas|paas|kya|kuch|kuchh|koi|hai|hain|he|h|hoon|hun|hu|plan|kam|kaam|program|schedule|meeting|karna|hona|dikhao|dikha|batao|bata|do|to|aur|sab|khali|khaali|free|phursat|fursat|time|samay|tha|thi|the|kiya|kiye|din|mai?nn?e|bhi|@)$/, HI_KEY = /^(?:kya|kuch|kuchh|koi|dikhao|dikha|batao|bata|khali|khaali|free|phursat|fursat|plan)$/;
const TE = /^(?:na|naa|naku|naaku|nenu|emi|emiti|enti|em|emaina|emanna|emundi|undi|vundi|unnayi|unnai|unnana|unnaanaa|unnaana|plan|plans|panulu|pani|cheyali|cheyyali|chupinchu|cheppu|ki|ku|lo|na|kosam|khali|khaaliga|khaliga|khaleega|free|ga|gaa|aa|che?sanu|cheshanu|chesaanu|en|e|@)$/, TE_KEY = /^(?:emi|en|e|emiti|enti|em|emaina|emanna|emundi|chupinchu|cheppu|khali|khaliga|khaaliga|khaleega|free|unnana|unnaanaa|unnaana|plan)$/;
const OWNFREE = /(?:^| )(?:khali|khaali|khaliga|khaaliga|khaleega|free|phursat|fursat|time|samay)(?: |$)/;

/** What of their own days somebody asks about, or nothing. A medicine has rules of its own, and whatever is asked in a longer sentence goes its usual way. */
export function askedDays(raw: string, today: Day): DaysAbout | undefined {
  if (raw.length > 120 || /[.!?;:]\s+\S/.test(raw.trim()) || saysMedicine(raw) || namesOne(raw)) return undefined;
  const flat = bare(raw.normalize('NFC').replace(/[’‘]/g, "'")).replace(/\bwhat'?s\b/g, 'what is').replace(/\b(when|how|who)'s\b/g, '$1 is').replace(/\bwhat'?re\b/g, 'what are').replace(/\bi've\b/g, 'i have').replace(/'s\b/g, 's').replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
    .replace(/^(?:(?:hey|hi|ok|okay|so|and|vidura|please|also|now) )+/, '').replace(/^(?:(?:can|could|will|would) you (?:please )?)(?=tell|show|give|read)/, '').replace(/^(?:tell me|do you know|let me know)(?= (?:what|when|if|how|am) )/, '').replace(/(?: (?:please|vidura|then|again|pls|ji))+$/, '').trim();
  const x = daysIn(flat, today); if (!x) return undefined; const { s } = x, one: Span = { from: today, to: today };
  const week = /(?:^| )my week(?: |$)|(?:^| )mera ha(?:ph|f)ta(?: |$)/.test(s) && !x.on ? { from: today, to: addDays(today, (7 - dow(today)) % 7), week: true as const } : undefined, on: Span = x.on ?? week ?? one, of = { ...on, ...(x.part ? { part: x.part } : {}) }, any = (all: RegExp[]) => all.some((r) => r.test(s));
  // "What is today?" asks for the date, and "today" alone is no question.
  if (x.on && on.from === on.to && !x.part && (/^(?:what|which)(?: is the)?(?: day| date)?(?: is)?(?: it)? @$/.test(s) || /^@ (?:kya|kaun ?sa|kon ?sa) (?:din|tarikh|tareekh|date)(?: hai| he)?$/.test(s) || /^@ (?:kya )?(?:date|tarikh|tareekh) kya (?:hai|he)$/.test(s))) return { ask: 'date', ...on }; if (s === '@' && !/[?？]/.test(raw)) return undefined;
  if (any(NEXT_UP)) return { ask: 'next', ...one }; if (any(DUE)) return { ask: 'due', ...(x.on ? of : { from: today, to: addDays(today, 366) }) }; if (any(TASKS)) return { ask: 'tasks', ...one }; if (any(DID)) return on.from <= today ? { ask: 'did', ...of, to: on.to > today ? today : on.to } : undefined;
  if (any(FREE)) return on.to < today ? undefined : { ask: 'free', ...of }; if (any(DAY)) return on.to < today ? { ask: 'did', ...of } : { ask: 'day', ...of };
  const words = s.replace(/\bha(?:ph|f)ta\b/, week ? '@' : 'hafta').split(' '), here = words.includes('@');
  for (const [all, key] of [[HI, HI_KEY], [TE, TE_KEY]] as const) if (words.every((w) => all.test(w)) && words.some((w) => key.test(w))) {
    if (here) return on.to < today ? { ask: 'did', ...of } : { ask: OWNFREE.test(s) ? 'free' : 'day', ...of }; if (/(?:^| )(?:kam|kaam|panulu)(?: |$)/.test(s) || /^(?:kya )?kya karna hai$/.test(s)) return { ask: 'tasks', ...one }; if (/^(?:kya )?(?:main?|mai|nenu) (?:khali|khaali|free|khaliga|khaaliga)/.test(s)) return { ask: 'free', ...one };
  }
  for (const [r, ask] of NAMED) { const what = r.exec(s)?.[1]?.replace(/ ?@ ?/g, ' ').trim(); if (what && what.split(' ').length < 6 && !/^(?:it|that|this|these|those|he|she|they|we|you|there|i|now|the|a|kya|what|who|time|day)(?: |$)/.test(what)) return { ask, what: new RegExp(what.split(' ').map((w) => [...w].join("['’]?")).join('[^\\p{L}\\p{N}]+'), 'iu').exec(raw)?.[0] ?? what, ...one }; }
  return undefined;
}

// ---- the answer

const TONGUES = ['en', 'hi', 'es', 'pt', 'fr', 'de', 'it'];
const T = {
  last: ['{x}, last day', '{x}, aakhri din', '{x}, último día', '{x}, último dia', '{x}, dernier jour', '{x}, letzter Tag', '{x}, ultimo giorno'],
  none: ['{d}: nothing is fixed.', '{d}: kuch tay nahi hai.', '{d}: no hay nada fijo.', '{d}: nada está marcado.', '{d} : rien n’est fixé.', '{d}: nichts steht fest.', '{d}: non c’è niente di fisso.'],
  noneIn: ['{d}: nothing is planned.', '{d}: kuch plan nahi hai.', '{d}: no hay nada planeado.', '{d}: nada está planejado.', '{d} : rien n’est prévu.', '{d}: nichts ist geplant.', '{d}: non c’è niente in programma.'],
  after: ['Nothing is planned after {t}.', '{t} ke baad kuch plan nahi hai.', 'No hay nada planeado después de las {t}.', 'Nada está planejado depois das {t}.', 'Rien n’est prévu après {t}.', 'Nach {t} ist nichts geplant.', 'Non c’è niente in programma dopo le {t}.'],
  others: ['Nothing is fixed on the other days.', 'Baaki dino mein kuch tay nahi hai.', 'Los demás días no hay nada fijo.', 'Nos outros dias nada está marcado.', 'Les autres jours, rien n’est fixé.', 'An den anderen Tagen steht nichts fest.', 'Negli altri giorni non c’è niente di fisso.'],
  every: ['Every day', 'Har din', 'Todos los días', 'Todos os dias', 'Chaque jour', 'Jeden Tag', 'Ogni giorno'], more: ['And {n} more.', 'Aur {n} aur.', 'Y {n} más.', 'E mais {n}.', 'Et {n} de plus.', 'Und {n} weitere.', 'E altri {n}.'],
  works: ['Work is {t}.', 'Kaam ka samay {t} hai.', 'El trabajo es de {t}.', 'O trabalho é {t}.', 'Le travail : {t}.', 'Arbeit ist {t}.', 'Il lavoro è {t}.'],
  awake: ['{n} free, outside sleep, work and what is planned.', 'Neend, kaam aur plan ke bahar {n} khaali.', '{n} libres, fuera del sueño, el trabajo y lo planeado.', '{n} livres, fora do sono, do trabalho e do que está planejado.', '{n} libres, hors sommeil, travail et ce qui est prévu.', '{n} frei, außerhalb von Schlaf, Arbeit und Geplantem.', '{n} liberi, fuori da sonno, lavoro e impegni.'],
  atWork: ['Free in your hours of work: {n}.', 'Kaam ke samay mein khaali: {n}.', 'Libre en tu horario de trabajo: {n}.', 'Livre no seu horário de trabalho: {n}.', 'Libre dans vos heures de travail : {n}.', 'Frei in deiner Arbeitszeit: {n}.', 'Libero nel tuo orario di lavoro: {n}.'],
  done: ['Done: {x}.', 'Ho gaya: {x}.', 'Hecho: {x}.', 'Feito: {x}.', 'Fait : {x}.', 'Erledigt: {x}.', 'Fatto: {x}.'], undone: ['{d}: nothing is written down as done.', '{d}: kuch hua likha nahi hai.', '{d}: no hay nada anotado como hecho.', '{d}: nada está anotado como feito.', '{d} : rien n’est noté comme fait.', '{d}: nichts steht als erledigt da.', '{d}: niente è segnato come fatto.'],
  by: ['{x}: last day {d}', '{x}: aakhri din {d}', '{x}: último día {d}', '{x}: último dia {d}', '{x} : dernier jour {d}', '{x}: letzter Tag {d}', '{x}: ultimo giorno {d}'], loose: ['{x}: no day yet', '{x}: abhi koi din nahi', '{x}: aún sin día', '{x}: ainda sem dia', '{x} : pas encore de jour', '{x}: noch kein Tag', '{x}: ancora senza giorno'],
  isDone: ['{x}: done', '{x}: ho gaya', '{x}: hecho', '{x}: feito', '{x} : fait', '{x}: erledigt', '{x}: fatto'], open: ['{x}: still open', '{x}: abhi baaki hai', '{x}: aún pendiente', '{x}: ainda em aberto', '{x} : encore à faire', '{x}: noch offen', '{x}: ancora da fare'],
  unlong: ['{x}: you have not said how long it takes', '{x}: kitna samay lagega, yeh bataya nahi', '{x}: no has dicho cuánto lleva', '{x}: você não disse quanto leva', '{x} : vous n’avez pas dit combien de temps', '{x}: du hast nicht gesagt, wie lange', '{x}: non hai detto quanto dura'],
  noDue: ['{d}: nothing has its last day.', '{d}: kisi ka aakhri din nahi hai.', '{d}: nada tiene su último día.', '{d}: nada tem o último dia.', '{d} : rien n’a son dernier jour.', '{d}: nichts hat seinen letzten Tag.', '{d}: niente ha l’ultimo giorno.'], noDueAny: ['Nothing has a last day.', 'Kisi ka aakhri din nahi hai.', 'Nada tiene un último día.', 'Nada tem um último dia.', 'Rien n’a de dernier jour.', 'Nichts hat einen letzten Tag.', 'Niente ha un ultimo giorno.'],
  noTasks: ['Nothing is open.', 'Kuch baaki nahi hai.', 'No hay nada pendiente.', 'Nada está em aberto.', 'Rien n’est à faire.', 'Nichts ist offen.', 'Non c’è niente da fare.'], next: ['Next: {x}.', 'Aage: {x}.', 'Lo siguiente: {x}.', 'A seguir: {x}.', 'Ensuite : {x}.', 'Als Nächstes: {x}.', 'Prossimo: {x}.'], noNext: ['Nothing is planned yet.', 'Abhi kuch plan nahi hai.', 'Aún no hay nada planeado.', 'Ainda não há nada planejado.', 'Rien n’est encore prévu.', 'Noch ist nichts geplant.', 'Non c’è ancora niente in programma.'],
  thisWeek: ['{a} to {d}', '{a} se {d} tak', 'De {a} a {d}', 'De {a} a {d}', 'De {a} à {d}', '{a} bis {d}', 'Da {a} a {d}'],
} satisfies Record<string, string[]>;
const IN: Record<DayPart, string[]> = { morning: ['morning', 'subah', 'por la mañana', 'de manhã', 'matin', 'Vormittag', 'mattina'], afternoon: ['afternoon', 'dopahar', 'por la tarde', 'à tarde', 'après-midi', 'Nachmittag', 'pomeriggio'], evening: ['evening', 'shaam', 'por la tarde', 'à noite', 'soir', 'Abend', 'sera'], night: ['night', 'raat', 'por la noche', 'à noite', 'nuit', 'Nacht', 'notte'] };
/** So many are said. The rest is counted, and never left out without a word. */
const MOST = 12;

/** The answer, and what it names. Nothing where a thing was asked about that is not on record: then the question goes its usual way. */
export function daysLine(q: DaysAbout, seen: DaysSeen, h: Pick<Hands, 'me' | 'f'>, voice: Voice): { line: string; show: string[] } | undefined {
  const v = plainVoice(voice), code = v.other ?? (v.lang === 'hi' ? 'hi' : 'en'), i = Math.max(0, TONGUES.indexOf(code)), lang = code === 'en' ? undefined : code, { today, country } = h.me;
  const put = (k: keyof typeof T, x: Record<string, string> = {}) => T[k][i].replace(/\{(\w)\}/g, (_, w: string) => x[w] ?? ''), cap = (s: string) => s.replace(/^\p{Ll}/u, (c) => c.toUpperCase());
  const day = (d: Day): string => { const t = moment(d, today, { exact: true, lang: lang as never, country }).text; return code === 'hi' && d === addDays(today, -1) ? 'Beeta kal' : t; };
  const clock = (w: Wall) => h.f.clock(w), name = (r: PlanRow) => r.name.replace(/\s+/g, ' ').trim().replace(/[.;]+$/, '').slice(0, 120), text = (r: PlanRow) => { const n = r.last ? put('last', { x: name(r) }) : name(r); return r.at ? `${clock(r.at)}, ${n}` : n; };
  const said: string[] = [], show: string[] = [], end = (n: number) => { if (n > 0) said.push(put('more', { n: count(n, code).toLowerCase() })); return { line: [...said, onlyEnglish(voice)].filter(Boolean).join(' '), show }; }, label = (d: Day) => cap(`${day(d)}${q.part && !(q.part === 'night' && d === today && code === 'en') ? ` ${IN[q.part][i]}` : q.part ? ', tonight' : ''}`.replace(/^today, tonight$/, 'tonight'));
  if (q.ask === 'date') return { line: [`${label(q.from)}: ${h.f.day(q.from, { long: true })}.`, onlyEnglish(voice)].filter(Boolean).join(' '), show };
  if (seen.things) {
    const all = seen.things, some = all.slice(0, q.ask === 'tasks' || q.ask === 'due' ? MOST : 4); if (!all.length) return q.ask === 'tasks' ? { line: [put('noTasks'), onlyEnglish(voice)].filter(Boolean).join(' '), show } : q.ask === 'next' ? { line: [put('noNext'), onlyEnglish(voice)].filter(Boolean).join(' '), show } : undefined;
    const at = (r: PlanRow) => (r.day && !r.last ? `${name(r)}: ${day(r.day)}${r.at ? `, ${clock(r.at)}` : ''}${r.due ? `, ${put('by', { x: '', d: day(r.due) }).replace(/^ ?: /, '')}` : ''}` : r.day ? put('by', { x: name(r), d: day(r.day) }) : put('loose', { x: name(r) })); show.push(...some.map((r) => r.id));
    const one = (r: PlanRow): string => (q.ask === 'long' ? (r.minutes ? `${name(r)}: ${length(r.minutes, lang as never, country)}` : put('unlong', { x: name(r) })) : r.done ? `${put('isDone', { x: name(r) })}${r.day ? `, ${day(r.day)}` : ''}` : q.ask === 'finished' ? `${put('open', { x: name(r) })}${r.day ? `, ${at(r).slice(name(r).length).replace(/^ ?: /, '')}` : ''}` : at(r));
    said.push(q.ask === 'next' ? put('next', { x: at(some[0]).replace(/ ?: /, ', ') }) : `${some.map((r) => cap(one(r))).join('; ')}.`); return end(q.ask === 'next' ? 0 : all.length - some.length);
  }
  const days = seen.days, many = days.length > 1, rows = days.flatMap((d) => d.rows.map((r) => ({ ...r, day: d.day }))), open = rows.filter((r) => !r.done || q.ask === 'did'), done = q.ask === 'day' ? rows.filter((r) => r.done) : [];
  const whole = q.week && many ? cap(put('thisWeek', { a: day(q.from), d: day(q.to) })) : '';
  if (q.ask === 'due') { if (!open.length) return { line: [days.length > 60 ? put('noDueAny') : put('noDue', { d: whole || label(days[0].day) }), onlyEnglish(voice)].filter(Boolean).join(' '), show }; }
  // What has its last day is never among those that are only counted.
  // What comes on every one of these days is said once.
  const same = new Map<string, number>(); if (days.length > 2) for (const d of days) for (const k of new Set(d.rows.filter((r) => !r.done && r.at).map((r) => `${r.at!.slice(11)} ${r.name}`))) same.set(k, (same.get(k) ?? 0) + 1);
  const daily = (r: PlanRow) => !!r.at && same.get(`${r.at.slice(11)} ${r.name}`) === days.length, once = open.filter(daily).filter((r) => r.day === days[0].day), rest = open.filter((r) => !daily(r)), room = MOST - Math.min(once.length, 6), keep = new Set([...rest].sort((a, b) => Number(!!b.last) - Number(!!a.last)).slice(0, room)), told = rest.filter((r) => keep.has(r)), left = rest.length - told.length;
  for (const d of days) { const mine = told.filter((r) => r.day === d.day); if (mine.length) said.push(`${label(d.day)}: ${mine.map(text).join('; ')}.`); else if (!many) said.push(once.length ? '' : done.length ? '' : put(q.ask === 'did' ? 'undone' : q.part ? 'noneIn' : 'none', { d: label(d.day) })); }
  if (once.length) said.push(`${put('every')}: ${once.map(text).join('; ')}.`);
  if (many && !rest.length && !once.length) said.push(put(q.ask === 'did' ? 'undone' : 'none', { d: whole || `${label(days[0].day)}, ${day(days.at(-1)!.day)}` })); else if (many && !once.length && q.ask !== 'did' && q.ask !== 'due' && !left && days.some((d) => !rest.some((r) => r.day === d.day))) said.push(put('others'));
  if (done.length) said.push(put('done', { x: done.slice(0, 6).map(name).join(', ') + (done.length > 6 ? ` +${done.length - 6}` : '') })); show.push(...once.map((r) => r.id), ...told.map((r) => r.id));
  if (left > 0) end(left);
  // Hours are called free only where it is on record when they sleep or work. Else the night would be counted.
  if (q.ask === 'free' && many) for (const kind of ['sleep', 'work'] as const) { const some = days.filter((d) => d.free?.of === kind); if (some.length && !q.part) said.push(put(kind === 'sleep' ? 'awake' : 'atWork', { n: some.map((d) => `${day(d.day)} ${length(d.free!.minutes, lang as never, country)}`).join(', ') })); }
  if (q.ask === 'free' && !many) for (const d of days) { const timed = d.rows.filter((r) => r.at && !r.done), till = timed.map((r) => r.to ?? r.at!).sort().at(-1);
    if (!q.part && till && !d.free) said.push(put('after', { t: clock(till) })); if (d.work?.length) said.push(put('works', { t: d.work.map(([a, b]) => `${clock(a)}–${clock(b)}`).join(', ') })); if (d.free && !q.part) said.push(put(d.free.of === 'sleep' ? 'awake' : 'atWork', { n: length(d.free.minutes, lang as never, country) })); }
  return { line: [...said, onlyEnglish(voice)].filter(Boolean).join(' '), show };
}
