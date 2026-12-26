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
  ['sun(?:day)?|ravi[vw]ar|it[vw]ar|adivara[mn]|aadivaara[mn]', 0], ['mon(?:day)?|soma?[vw]ar|somavara[mn]|somavaara[mn]', 1], ['tue(?:s|sday)?|mangal(?:a?[vw]ar)?|mangalavara[mn]|mangalavaara[mn]', 2], ['wed(?:s|nesday)?|budh(?:a?[vw]ar)?|budhavara[mn]|budhavaara[mn]', 3],
  ['thu(?:r|rs|rsday)?|guru[vw]ar|brihaspati[vw]ar|guruvara[mn]|guruvaara[mn]', 4], ['fri(?:day)?|shukr(?:a|a?[vw]ar)|shukravara[mn]|shukravaara[mn]', 5], ['sat(?:urday)?|shani[vw]ar|shanivara[mn]|shanivaara[mn]', 6],
] as const).map(([w, n]) => [new RegExp(`^(?:${w})$`), n]);
const ANY = NAMES.map(([re]) => re.source.slice(4, -2)).join('|');
const PARTS: [string, DayPart][] = [['morning|subah|subeh|udaya[mn]|poddunna?', 'morning'], ['afternoon|dopah?ar|madhyahna[mn]', 'afternoon'], ['evening|sha?am|saya[mn]tra[mn]|saayantra[mn]', 'evening'], ['night|ra+t|ra+tri', 'night']];
const PART = PARTS.map(([w]) => w).join('|');
const THIS = 'this|is|iss|i|ee', NEXT = 'next|agle|agla|vac+he|vach+e', WK = 'week|ha(?:ph|f)te|ha(?:ph|f)ta|va+ra[mn]';
const MONTH_NAME = '(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*', DATED = new RegExp(`(?<= )(?:(?:the )?\\d{1,2}(?:st|nd|rd|th)?(?: of)? ${MONTH_NAME}|${MONTH_NAME} (?:the )?\\d{1,2}(?:st|nd|rd|th)?|the \\d{1,2}(?:st|nd|rd|th))(?= )`);
const MONTHS = 'january february march april may june july august september october november december'.split(' ');
interface Span { from: Day; to: Day; also?: Day; week?: true }
const HOUR = '(\\d{1,2})(?: (\\d{2}))?(?: ?(am|pm|a m|p m|o clock|baje|gantalaku))?', NOON = 12;
/** An hour as people say it: "5" is in the afternoon, and "at 9" in the morning. `bare`: they said no half of the day, so it may be the other one. */
function clockOf(h: string, m: string | undefined, half: string | undefined, part: DayPart | undefined): { at: string; bare: boolean } | undefined {
  let n = +h; const min = +(m ?? 0); if (n > 24 || min > 59) return undefined; const says = /^[ap]/.test(half ?? ''), pm = /^p/.test(half ?? '') || (!says && n < NOON && (part ? part !== 'morning' && !(part === 'night' && n < 5) : n < 8)); if (pm && n < NOON) n += NOON; if (/^a/.test(half ?? '') && n === NOON) n = 0;
  return { at: `${String(n).padStart(2, '0')}:${String(min).padStart(2, '0')}`, bare: !says && !part && +h > 0 && +h <= NOON };
}
const shift = (c: string, by: number): string => { const n = +c.slice(0, 2) + by; return n >= 24 ? '24:00' : `${String(n).padStart(2, '0')}:${c.slice(3)}`; }, otherHalf = (c: string): string => shift(c, +c.slice(0, 2) >= NOON ? -NOON : NOON);
interface Hours { s: string; hours?: [string, string]; half?: [string, string]; now?: true }
/** The hours that are named in it, taken out of the sentence. */
function hoursIn(s: string, now: Wall): Hours | undefined {
  const x = ` ${s} `.replace(/ (at|before|after|by|until|till) (?:noon|midday) /, ' $1 12 pm ').replace(/ before lunch /, ' before 12 pm ').replace(/ after lunch /, ' after 1 pm ').replace(/ after work /, ' after 6 pm ').replace(/ half past (\d{1,2}) /, ' $1 30 ').replace(/ from (\d{1,2}(?: \d{2})?(?: ?[ap]m)?) on(?:wards?)? /, ' after $1 ').replace(/ by (?=\d)/, ' before ');
  const part = / tonight /.test(x) ? 'night' : PARTS.find(([w]) => new RegExp(` (?:${w}) `).test(x))?.[1], cut = (m: RegExpExecArray) => `${x.slice(0, m.index)} ${x.slice(m.index + m[0].length)}`.replace(/ +/g, ' ').trim(), says = (re: string) => new RegExp(re).exec(x);
  const hour = (c: string): [string, string] => [c, shift(c, 1)], from = (c: string): [string, string] => [c, '24:00'], till = (c: string): [string, string] => ['00:00', c], one = (a: { at: string; bare: boolean }, span: (c: string) => [string, string]): Omit<Hours, 's'> => ({ hours: span(a.at), ...(a.bare && span === hour ? { half: span(otherHalf(a.at)) } : {}) });
  const now0 = says(' (?:right now|now|abhi|ippudu)(?= )'); if (now0 && / (?:free|busy|available|khali|khaali|have|on|doing) /.test(x)) { const n = now.slice(11, 16); return { s: cut(now0), hours: [n, n], now: true }; }
  let m = says(` (?:between|from) ${HOUR} (?:and|to|till|until) ${HOUR}(?= )`); if (m) { const b = clockOf(m[4], m[5], m[6], part), a = clockOf(m[1], m[2], m[3] ?? (m[6] && +m[1] <= +m[4] ? m[6] : undefined), part); if (!a || !b) return undefined; const end = b.at <= a.at && b.bare ? shift(b.at, NOON) : b.at; return a.at < end ? { s: cut(m), hours: [a.at, end] } : undefined; }
  m = says(` (after|before|until|till) ${HOUR}(?= )`); if (m) { const a = clockOf(m[2], m[3], m[4], part); return a ? { s: cut(m), ...one(a, m[1] === 'after' ? from : till) } : undefined; }
  m = says(` ${HOUR.replace('(?: ?(am|pm|a m|p m|o clock|baje|gantalaku))?', ' (baje|gantalaku)')}(?: (ke baad|ke bad|se pehle|se pahale))?(?= )`); if (m) { const a = clockOf(m[1], m[2], undefined, part); return a ? { s: cut(m), ...one(a, /^ke/.test(m[4] ?? '') ? from : m[4] ? till : hour) } : undefined; }
  m = says(` (?:at|around|about) ${HOUR}(?= )`); if (m) { const a = clockOf(m[1], m[2], m[3], part); return a ? { s: cut(m), ...one(a, hour) } : undefined; }
  return { s };
}
/** The first day that is named in it. In its place stands "@". */
function dayAt(s: string, today: Day, now: Wall): { s: string; on?: Span } {
  const on = (a: number, b = a): Span => ({ from: addDays(today, a), to: addDays(today, b) }), sunday = (7 - dow(today)) % 7, past = / (?:tha|thi|the kya|kiya|kiye|hua|chesanu|cheshanu|chesaanu|did|was|were|had) /.test(` ${s} `), span = (from: Day, to: Day): Span => ({ from, to, week: true });
  const month = (n: number): Span => { const y = +today.slice(0, 4) + (n < +today.slice(5, 7) ? 1 : 0), first = `${y}-${String(n).padStart(2, '0')}-01` as Day, end = addDays(`${n === 12 ? y + 1 : y}-${String(n === 12 ? 1 : n + 1).padStart(2, '0')}-01` as Day, -1); return span(first < today ? today : first, end); }, NTH = ['two', 'three', 'four', 'five', 'six', 'seven'];
  const rules: [string, (m: RegExpExecArray) => Span][] = [
    ['next weekend', () => on(sunday + 6, sunday + 7)], ['(?:the )?(?:day after tomorrow|day after tomorow)|parson?|parason|ellundi', () => on(past && !/ after /.test(` ${s} `) ? -2 : 2)], ['tomorrow|tmrw|tmr|tomorow|tommorow|tommorrow|repu', () => on(1)], ['yesterday|ninna', () => on(-1)], ['kal', () => on(past ? -1 : 1)],
    ['later today|today|todays|aj|aaj|(?:i|ee) ?roju|i[vw]+a+la', () => { const d = now.slice(0, 10) as Day; return { from: d, to: d }; }],   // after midnight, the day that has begun
    ['(?:the )?rest of (?:the|this|my) week', () => ({ ...on(0, sunday), week: true })],
    [`(?:${THIS}) (?:${WK})`, () => ({ ...on(past ? sunday - 6 : 0, past ? 0 : sunday), week: true })], [`(?:${NEXT}) (?:${WK})`, () => ({ ...on(sunday + 1, sunday + 7), week: true })],
    [`(?:(?:${THIS}|the|on the) )?weekend`, () => { const sat = (6 - dow(today) + 7) % 7; return dow(today) === 0 ? on(0) : on(sat, sat + 1); }], ['(?:the )?next (\\d|two|three|four|five|six|seven) days', (m) => ({ ...on(0, (+m[1] || NTH.indexOf(m[1]) + 2) - 1), week: true })],
    ['this month', () => month(+today.slice(5, 7))], ['next month|agle mahine', () => month(+today.slice(5, 7) % 12 + 1)], [`in (${MONTHS.join('|')})`, (m) => month(MONTHS.indexOf(m[1]) + 1)],
    [`(?:(this|coming|this coming|next|agle|last|is|iss) )?(${ANY})`, (m) => { const want = NAMES.find(([re]) => re.test(m[2]))![1], ahead = (want - dow(today) + 7) % 7; return past || m[1] === 'last' ? on(ahead ? ahead - 7 : -7) : /^(?:next|agle)$/.test(m[1] ?? '') ? on(sunday + (want || 7)) : ahead ? on(ahead) : { ...on(0), also: addDays(today, 7) }; }],
  ];
  const x = ` ${s} `, put = (m: RegExpExecArray, on: Span) => ({ s: `${x.slice(0, m.index)}@${x.slice(m.index + m[0].length)}`.trim(), on });
  const dated = DATED.exec(x), day = dated ? dateAlone(dated[0].trim(), today) : undefined; if (dated && day) return put(dated, { from: day, to: day });
  let first: { m: RegExpExecArray; make: (m: RegExpExecArray) => Span } | undefined; for (const [w, make] of rules) { const m = new RegExp(`(?<= )(?:${w})(?= )`).exec(x); if (m && (!first || m.index < first.m.index || (m.index === first.m.index && m[0].length > first.m[0].length))) first = { m, make }; }
  if (first) return put(first.m, first.make(first.m)); const t = /(?<= )tonight(?= )/.exec(x); return t ? put(t, on(0)) : { s };
}
/** The days that are named in it: one, a stretch, or two of them, "today and tomorrow". */
function daysIn(s: string, today: Day, now: Wall): { s: string; on?: Span; part?: DayPart } | undefined {
  const one = dayAt(s, today, now), two = one.on ? dayAt(one.s, today, now) : one; let on = one.on, out = one.s, part: DayPart | undefined = / tonight /.test(` ${s} `) ? 'night' : undefined;
  if (on && two.on) { const m = /@ (?:and|or|aur|ya|and on|or on) (?:on )?@/.exec(two.s); if (!m || on.from !== on.to || two.on.from !== two.on.to || dayAt(two.s, today, now).on) return undefined; out = two.s.replace(m[0], '@'); on = { from: on.from, to: on.to, also: two.on.from }; }
  const x = ` ${out} `, p = new RegExp(`(?<= )(?:(?:in the|in|at|this|the|ko) )?(${PART})(?= )`).exec(x); if (p) { part = PARTS.find(([w]) => new RegExp(`^(?:${w})$`).test(p[1]))![1]; out = `${x.slice(0, p.index)}${on ? '' : '@'}${x.slice(p.index + p[0].length)}`; const d = (part === 'morning' || part === 'afternoon' ? now.slice(0, 10) : today) as Day; on ??= { from: d, to: d }; }
  return { s: out.replace(/ +/g, ' ').trim(), ...(on ? { on } : {}), ...(part ? { part } : {}) };
}
const D = '(?: (?:(?:on|for|in|by|of) )?@)', MY = '(?:my|the)', PLAN = '(?:plan|plans|day|calendar|agenda|schedule|diary|plate|programme|program)', SET = '(?: (?:on|planned|going on|scheduled|coming up|left|to do|happening|fixed|lined up))?';
const re = (s: string) => new RegExp(`^(?:${s})$`);
/** The whole sentence, with its day taken out. Those that say no day at all are about today. */
const DAY = [
  re(`what(?: all| else)? (?:do i have|i have|did i have|have i got|did i plan|have i planned|am i doing|am i up to|do i need to do|should i do|must i do|do i have to do|do i need to finish|do i need to get done|was i doing)${SET}(?: (?:on|in|for) ${MY} ${PLAN})?${D}?`), re(`what(?: all| else)? is(?: there)? (?:(?:left|there|on|planned|scheduled|fixed|lined up|going on|happening|coming up|coming)(?: (?:on|in|for) ${MY} ${PLAN}| ${MY} ${PLAN})?)${D}`), re(`what is on(?: ${MY} ${PLAN})?`), re(`what is (?:on )?${MY} (?:${PLAN}|week)(?: looking)?(?: like)?${D}?`),
  re(`what (?:are|were) (?:my|the) (?:plans|meetings|appointments|events)${D}`), re(`(?:what|when) is my first (?:meeting|appointment|event|thing)${D}`), re(`what (?:meetings|appointments|events|plans) (?:do i have|are there|have i got)${D}`), re(`(?:what|how) (?:does|is|do|will) (?:${MY} )?(?:${PLAN}|week|@) (?:look|looks|looking)(?: like)?${D}?`), re('(?:what|how) about @'), re(`(?:do i have|have i got|have i|is there|are there|did i plan)? ?(?:anything|something|any plans?|plans|(?:a |any )?meetings?|(?:an |any )?appointments?)${SET}${D}`),
  re(`(?:show|tell|give|read)(?: me| us)?(?: ${MY})?(?: ${PLAN}| week)?(?: (?:look|looks) like)?${D}`), re(`(?:show|tell|give|read)(?: me| us)? what (?:i have|is on)${D}`), re(`(?:show|tell|give|read)(?: me| us)? my (?:${PLAN}|week)`), re(`my (?:${PLAN}|week)${D}?`), re(`(?:plans|schedule|agenda|calendar)${D}`), re('@'),
];
const FREE = [re(`(?:am|will) i(?: be)? (?:still )?(?:free|busy|available|doing anything|open)${D}?`), re(`(?:do|will) i have (?:any |some |enough )?(?:free )?(?:time|space|room|slots?)(?: free| left)?${D}?`), re(`when am i (?:free|available)${D}?`), re(`(?:when|where) do i have (?:some |any |free )?(?:time|space)${D}?`), re(`how (?:free|busy|full) (?:am i|is ${MY} (?:${PLAN}|week)|is @)${D}?`), re(`how much (?:free )?time do i have(?: free| left)?${D}?`), re('is(?: my)? @ (?:free|busy|full|open)'), re(`when (?:do|will) i (?:have|get)(?: a| any| some)? free (?:hour|time|slot)${D}?`)]; const SHORT = re(`(?:free|busy)${D}`);
const DUE = [re(`what(?: all| else)? (?:is|are) (?:still )?due${D}?`), re(`what (?:deadlines|last days) (?:do i have|are there)${D}?`), re(`what (?:do i have to|must i|should i) (?:finish|hand in|deliver|submit)${D}`), re(`(?:is )?anything due${D}`)];
const TASKS = [re('what(?: all| else)? (?:are|is) (?:all )?my (?:open )?(?:tasks?|todos?|to dos?|chores|things to do)'), re('what(?: all| else)? (?:do i|have i) (?:still )?(?:have|need|got) (?:left )?to (?:do|finish|get done)'), re('what(?: all| else)? is (?:still )?(?:open|left|pending|left to do|to be done)'), re('(?:show|list|give|tell)(?: me)?(?: all)? my (?:open )?(?:tasks|todos|to dos|to do list|todo list|list|chores)'), re('what is on my (?:to do |todo |task )?list')];
const DID = [re(`what(?: all| else)? did i (?:do|get done|finish|complete|manage)${D}`), re(`what(?: all)? have i done${D}`)];
const NEXT_UP = [re(`what (?:is|comes) (?:up )?next(?: (?:on|in|for) ${MY} ${PLAN})?`), re('(?:what|when) is (?:my|the) next (?:thing|appointment|meeting|event)')];
const W = '(?:(?:the|my|our|a|an) )?(.{2,40}?)', OPEN_SAID = '(?: (?:due|start|begin|starting|beginning|again|happening))*', NAMED: [RegExp, DaysAbout['ask']][] = [
  [re(`(?:when|what time|what day|which day|by when|at what time)(?: exactly)? (?:is|are) ${W}${OPEN_SAID}${D}?`), 'when'], [re(`(?:when|what time|at what time) (?:does|do) ${W} (?:start|begin)${D}?`), 'when'], [re(`when (?:do|am|must|should) i (?:have|need|meet|see|meeting|seeing|call|finish|hand in|submit)(?: to| to finish)? ${W}${D}?`), 'when'], [re(`how long (?:will|is) ${W}(?: (?:take|last|be|need))?(?: me)?`), 'long'],
  [re(`(?:did|have) i (?:already )?(?:finish|finished|complete|completed|do|done) ${W}(?: already| yet)?`), 'finished'], [re(`is ${W} (?:done|finished)(?: already| yet)?`), 'finished'], [re(`what (?:did i promise|have i promised|do i have with|did i plan with) ${W}(?: to do)?`), 'when'], [re(`(?:do i have|have i got|is there) ${W}${D}`), 'when'],
  // Hinglish, Hindi and Telugu, as they come out in Latin letters.
  [re('(?:mera |meri |mere )?(.{2,40}?) (?:kab|kitne baje|kis din)(?: (?:ka|ki|ko|tak))?(?: (?:dena|karna|deni|karni|karana|jama karna))?(?: (?:hai|he|hain|h))?'), 'when'], [re('(?:na |naa )?(.{2,40}?) (?:eppudu|eppatiki|enni gantalaku|e time ki|ye time ki)(?: (?:undi|vundi|ivvali|cheyali))?'), 'when'],
];
/** Whole sentences of these words only, with a day in them. */
const HI = /^(?:mera|mere|meri|mujhe|muje|main|mai|mein|me|ko|ka|ke|ki|liye|pas|paas|kya|kuch|kuchh|koi|karyakram|karana|karani|pe|par|phri|wala|wali|hai|hain|he|h|hoon|hun|hu|plan|kam|kaam|program|schedule|meeting|karna|hona|dikhao|dikha|batao|bata|do|to|aur|sab|khali|khaali|free|phursat|fursat|time|samay|tha|thi|the|kiya|kiye|din|mai?nn?e|bhi|@)$/, HI_KEY = /^(?:kya|kuch|kuchh|koi|dikhao|dikha|batao|bata|khali|khaali|free|phri|phursat|fursat|plan|karyakram)$/;
const TE = /^(?:shedyul|schedule|unda|undaa|unnaya|panulu|naa|naku|naaku|nenu|emi|emiti|enti|em|emaina|emanna|emundi|undi|vundi|unnayi|unnai|unnana|unnaanaa|unnaana|plan|plans|panulu|pani|cheyali|cheyyali|chupinchu|cheppu|ki|ku|lo|na|kosam|khali|khaaliga|khaliga|khaleega|free|ga|gaa|aa|che?sanu|cheshanu|chesaanu|en|e|@)$/, TE_KEY = /^(?:shedyul|schedule|emi|en|e|emiti|enti|em|emaina|emanna|emundi|chupinchu|cheppu|khali|khaliga|khaaliga|khaleega|free|unnana|unnaanaa|unnaana|plan)$/;
const OWNFREE = /(?:^| )(?:khali|khaali|khaliga|khaaliga|khaleega|free|phri|phursat|fursat|samay)(?: |$)/;

/** An hour that was said without its half of the day: of today the one that is still to come, and of another day the usual one, with the other beside it. */
function hoursOn(h: Hours, on: Span, now: Wall): Pick<DaysAbout, 'hours' | 'half' | 'now'> {
  const n = now.slice(11, 16), { hours, half } = h; if (h.now) return { hours: hours!, now: true }; if (!half || on.from !== on.to || on.from !== now.slice(0, 10)) return { hours: hours!, ...(half ? { half } : {}) };
  const left = [hours!, half].filter(([a, b]) => b > n && b !== '24:00' || (b === '24:00' && a > n)).sort((x, y) => (x[0] < y[0] ? -1 : 1)); return { hours: left[0] ?? hours! };
}
/** What of their own days somebody asks about, or nothing. A medicine has rules of its own, and whatever is asked in a longer sentence goes its usual way. */
export function askedDays(raw: string, today: Day, now: Wall): DaysAbout | undefined {
  if (raw.length > 120 || /[.!?;]\s+\S/.test(raw.trim()) || saysMedicine(raw) || namesOne(raw)) return undefined;
  const flat = bare(raw.normalize('NFC').replace(/[’‘]/g, "'").replace(/\b(\d{1,2}(?::\d{2})?) ?[-–] ?(\d{1,2}(?::\d{2})?)(?= ?[ap]m\b)/gi, 'between $1 and $2')).replace(/\bwhat'?s\b/g, 'what is').replace(/\b(when|how|who)'s\b/g, '$1 is').replace(/\bwhat'?re\b/g, 'what are').replace(/\bi'(?:ve| have)\b/g, 'i have').replace(/'s\b/g, 's').replace(/[^\p{L}\p{N}]+/gu, ' ').trim().replace(/\bhav\b/g, 'have')
    .replace(/^(?:(?:hey|hi|ok|okay|so|and|vidura|please|also) )+/, '').replace(/^(?:(?:can|could|will|would) you (?:please )?)(?=tell|show|give|read|remind)/, '').replace(/^(?:tell me|remind me|do you know|let me know)(?= (?:what|when|if|how|am) )/, '').replace(/(?: (?:please|vidura|then|again|pls|ji))+$/, '').trim();
  const h = hoursIn(flat, now), x = h && daysIn(h.s, today, now); if (!x) return undefined; const { s } = x, begun = now.slice(0, 10) as Day, one: Span = { from: begun, to: begun };
  const week = /(?:^| )my week(?: |$)|(?:^| )mera ha(?:ph|f)ta(?: |$)/.test(s) && !x.on ? { from: today, to: addDays(today, (7 - dow(today)) % 7), week: true as const } : undefined, on: Span = x.on ?? week ?? one, last = on.also && on.also > on.to ? on.also : on.to, of = { ...on, ...(h.hours ? hoursOn(h, on, now) : x.part ? { part: x.part } : {}) }, any = (all: RegExp[]) => all.some((r) => r.test(s)) || (!!h.hours && !x.on && all.some((r) => r.test(`${s} @`)));
  // "What is today?" asks for the date, and "today" alone is no question.
  if (((x.on && on.from === on.to && !on.week && !x.part && !h.hours) || /^(?:what|which) (?:day|date) is it$/.test(s)) && (/^(?:what|which) (?:day|date) is it$/.test(s) || /^(?:what|which)(?: is the)?(?: day| date)?(?: is)?(?: it)? @$/.test(s) || /^@ (?:kya|kaun ?sa|kon ?sa) (?:din|tarikh|tareekh|date)(?: hai| he)?$/.test(s) || /^@ (?:kya )?(?:date|tarikh|tareekh) kya (?:hai|he)$/.test(s))) return { ask: 'date', ...on }; if (s === '@' && !/[?？]/.test(raw)) return undefined;
  if (any(NEXT_UP)) return { ask: 'next', ...one, ...(/(?:appointment|meeting|event)$/.test(s) ? { meets: true as const } : {}) }; if (any(DUE)) return { ask: 'due', ...(x.on ? of : { from: today, to: addDays(today, 366) }) }; if (any(TASKS)) return { ask: 'tasks', ...one }; if (any(DID)) return on.from <= today ? { ask: 'did', ...of, to: on.to > today ? today : on.to } : undefined;
  if (any(FREE) || (SHORT.test(s) && /[?？]/.test(raw))) return last < today ? undefined : { ask: 'free', ...of }; if (any(DAY)) return { ask: 'day', ...of };
  const words = s.replace(/\bha(?:ph|f)ta\b/, week ? '@' : 'hafta').split(' '), here = words.includes('@') || !!h.hours;
  for (const [all, key] of [[HI, HI_KEY], [TE, TE_KEY]] as const) if (words.length > (words.includes('plan') ? 2 : 0) && words.every((w) => all.test(w)) && words.some((w) => key.test(w))) {   // "Plan tomorrow" is to be done, and "kal ka plan" is asked
    if (here) return / (?:kiya|kiye|chesanu|cheshanu|chesaanu) /.test(` ${s} `) && on.from <= today ? { ask: 'did', ...of } : { ask: OWNFREE.test(s) && last >= today ? 'free' : 'day', ...of }; if (/(?:^| )(?:kam|kaam|panulu)(?: |$)/.test(s) || /^(?:mujhe )?(?:kya )?kya kar(?:a)?na hai$/.test(s)) return { ask: 'tasks', ...one }; if (/^(?:kya )?(?:main?|mai|nenu) (?:khali|khaali|free|phri|khaliga|khaaliga)/.test(s)) return { ask: 'free', ...one };
  }
  if (h.hours || raw.includes(',')) return undefined;
  for (const [r, ask] of NAMED) { const what = r.exec(s)?.[1]?.replace(/ ?@ ?/g, ' ').trim(); if (what && what.split(' ').length < 6 && !/^(?:it|that|this|these|those|he|she|they|we|you|there|i|now|the|a|an|any|anything|something|kya|what|who|time|day|enough|well|to)(?: |$)/.test(what)) return { ask, what: new RegExp(what.split(' ').map((w) => [...w].join("['’]?")).join('[^\\p{L}\\p{N}]+'), 'iu').exec(raw)?.[0] ?? what, ...(x.on ? { ...on, named: true as const } : one), ...(/^(?:do i have|have i got|is there) /.test(s) ? { only: true as const } : {}) }; }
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
  awake: ['Free, outside sleep, work and what is planned: {n}.', 'Neend, kaam aur plan ke bahar khaali: {n}.', 'Libre, fuera del sueño, el trabajo y lo planeado: {n}.', 'Livre, fora do sono, do trabalho e do que está planejado: {n}.', 'Libre, hors sommeil, travail et ce qui est prévu : {n}.', 'Frei, außerhalb von Schlaf, Arbeit und Geplantem: {n}.', 'Libero, fuori da sonno, lavoro e impegni: {n}.'],
  atWork: ['Free in your hours of work: {n}.', 'Kaam ke samay mein khaali: {n}.', 'Libre en tu horario de trabajo: {n}.', 'Livre no seu horário de trabalho: {n}.', 'Libre dans vos heures de travail : {n}.', 'Frei in deiner Arbeitszeit: {n}.', 'Libero nel tuo orario di lavoro: {n}.'],
  now: ['Now', 'Abhi', 'Ahora', 'Agora', 'Maintenant', 'Jetzt', 'Adesso'], running: ['until {t}, {x}', '{t} tak, {x}', 'hasta las {t}, {x}', 'até as {t}, {x}', 'jusqu’à {t}, {x}', 'bis {t}, {x}', 'fino alle {t}, {x}'],
  full: ['no time', 'kuch nahi', 'nada', 'nada', 'rien', 'nichts', 'niente'],
  more1: ['{d}: nothing more is planned.', '{d}: aage kuch plan nahi hai.', '{d}: no hay nada más planeado.', '{d}: nada mais está planejado.', '{d} : plus rien n’est prévu.', '{d}: nichts weiter ist geplant.', '{d}: non c’è altro in programma.'], earlier: ['Earlier: {x}.', 'Pehle: {x}.', 'Antes: {x}.', 'Antes: {x}.', 'Plus tôt : {x}.', 'Früher: {x}.', 'Prima: {x}.'],
  night: ['{x}, after midnight', '{x}, aadhi raat ke baad', '{x}, pasada la medianoche', '{x}, depois da meia-noite', '{x}, après minuit', '{x}, nach Mitternacht', '{x}, dopo mezzanotte'], often: ['On several days', 'Kai din', 'Varios días', 'Em vários dias', 'Plusieurs jours', 'An mehreren Tagen', 'In più giorni'],
  since: ['{d} after {t}', '{d}, {t} ke baad', '{d} después de las {t}', '{d} depois das {t}', '{d} après {t}', '{d} nach {t}', '{d} dopo le {t}'], until: ['{d} before {t}', '{d}, {t} se pehle', '{d} antes de las {t}', '{d} antes das {t}', '{d} avant {t}', '{d} vor {t}', '{d} prima delle {t}'],
  was: ['{x}: was {d}', '{x}: {d} tha', '{x}: fue {d}', '{x}: foi {d}', '{x} : c’était {d}', '{x}: war {d}', '{x}: era {d}'], late: ['Still open from before: {x}.', 'Pehle se baaki: {x}.', 'Pendiente de antes: {x}.', 'Em aberto de antes: {x}.', 'Encore à faire d’avant : {x}.', 'Von vorher noch offen: {x}.', 'Ancora da fare da prima: {x}.'],
  not: ['{d}: no {x}.', '{d}: {x} nahi.', '{d}: {x}, no.', '{d}: {x}, não.', '{d} : {x}, non.', '{d}: {x}, nein.', '{d}: {x}, no.'], unknown: ['Nothing with a day is on record for {x}.', '{x} ke liye koi din likha nahi hai.', 'No hay ningún día anotado para {x}.', 'Não há nenhum dia anotado para {x}.', 'Aucun jour n’est noté pour {x}.', 'Für {x} ist kein Tag aufgeschrieben.', 'Non c’è nessun giorno segnato per {x}.'], youSaid: ['You said {d}: “{x}”', 'Aapne {d} kaha: “{x}”', 'Dijiste {d}: “{x}”', 'Você disse {d}: “{x}”', 'Vous avez dit {d} : « {x} »', 'Du hast {d} gesagt: „{x}“', 'Hai detto {d}: “{x}”'],
  noMeet: ['I see no appointment.', 'Koi appointment nahi dikhi.', 'No veo ninguna cita.', 'Não vejo nenhum compromisso.', 'Je ne vois aucun rendez-vous.', 'Ich sehe keinen Termin.', 'Non vedo nessun appuntamento.'],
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
const MOST = 12, LONG = 120;

/** The answer, and what it names. Nothing where a thing was asked about that is not on record: then the question goes its usual way. */
export function daysLine(q: DaysAbout, seen: DaysSeen, h: Pick<Hands, 'me' | 'f'>, voice: Voice): { line: string; show: string[] } | undefined {
  const { i, code, lang, put, raw, cap } = wordsIn(voice), { today, country, now } = h.me, clock = (w: string) => h.f.clock(w as Wall), show: string[] = [], said: string[] = [];
  // By the calendar it may be tomorrow already, while the day of whoever is still up is not over.
  const day = (d: Day): string => (d === now.slice(0, 10) || d === today ? moment(today, today, { exact: true, lang: lang as never, country }).text : code === 'hi' && d === addDays(today, -1) ? 'beeta kal' : moment(d, today, { exact: true, lang: lang as never, country }).text);
  const name = (r: PlanRow) => { const n = r.name.replace(/\s+/g, ' ').trim().replace(/[.;]+$/, ''); return n.length > LONG ? `${n.slice(0, LONG - 1).trimEnd()}…` : n; }, text = (r: PlanRow) => { const n = r.last ? put('last', { x: name(r) }) : name(r), t = r.runs ? raw('running', { t: clock(r.to!), x: n }) : r.at ? `${clock(r.at)}, ${n}` : n; return r.night ? put('night', { x: t }) : t; };
  const done = (more = '') => ({ line: [...said, more, onlyEnglish(voice)].filter(Boolean).join(' '), show: seen.partly ? [] : show }), counted = (n: number) => { if (n > 0) said.push(put('more', { n: count(n, code).toLowerCase() })); };
  // Asked at half past midnight, "tomorrow" is the day that has begun. Its name says which, and "today" would be the evening before.
  const label = (d: Day): string => {
    if (q.now) return put('now'); const t = d > today && d === now.slice(0, 10) ? `${h.f.day(d, { long: true })}${q.part ? ` ${IN[q.part][i]}` : ''}` : d === today && q.part && code === 'en' ? (q.part === 'night' ? 'tonight' : `this ${q.part}`) : `${day(d)}${q.part ? ` ${IN[q.part][i]}` : ''}`; if (!q.hours) return cap(t); const [a, b] = q.hours;
    return cap(b === '24:00' ? put('since', { d: t, t: clock(a) }) : a === '00:00' ? put('until', { d: t, t: clock(b) }) : +b.slice(0, 2) - +a.slice(0, 2) === 1 && a.slice(3) === b.slice(3) ? `${t}, ${clock(a)}` : `${t}, ${clock(a)}–${clock(b)}`);
  };
  if (q.ask === 'date') { const d = q.from; said.push(`${cap(day(q.from))}: ${h.f.day(d, { long: true })}.`); return done(); }
  if (seen.things) {
    const all = seen.things, some = all.slice(0, q.ask === 'tasks' || q.ask === 'due' ? MOST : 4), when = (r: PlanRow) => `${r.end ? raw('thisWeek', { a: day(r.day!), d: day(r.end) }) : day(r.day!)}${r.at ? `, ${clock(r.at)}` : ''}`, last = (r: PlanRow) => put('by', { x: '', d: day(r.due ?? r.day!) }).replace(/^ ?: /, '');
    if (!all.length) { if (q.ask !== 'tasks' && q.ask !== 'next' && q.ask !== 'due') return undefined; said.push(put(q.ask === 'tasks' ? 'noTasks' : q.ask === 'due' ? 'noDueAny' : q.meets ? 'noMeet' : 'noNext')); return done(); }
    const at = (r: PlanRow): string => (!r.day ? put('loose', { x: name(r) }) : r.last ? put('by', { x: name(r), d: day(r.day) }) : `${r.over ? put('was', { x: name(r), d: when(r) }) : `${name(r)}: ${when(r)}`}${r.due ? `, ${last(r)}` : ''}`);
    const one = (r: PlanRow): string => (q.ask === 'long' ? (r.minutes ? `${name(r)}: ${length(r.minutes, lang as never, country)}` : put('unlong', { x: name(r) })) : r.done ? `${put('isDone', { x: name(r) })}${r.day ? `, ${day(r.day)}` : ''}` : q.ask === 'finished' ? `${put('open', { x: name(r) })}${r.due || r.last ? `, ${last(r)}` : r.day && !r.over ? `, ${when(r)}` : ''}` : at(r));
    // "When is the physio on Saturday?" Where that day has none, this is said before the day that has.
    if (q.named) { const on = all.filter((r) => r.day && ((r.day >= q.from && r.day <= q.to) || r.day === q.also)); const first = q.from === q.to ? label(q.from) : cap(put('thisWeek', { a: day(q.from), d: day(q.to) })); if (on.length) { some.splice(0, some.length, ...on.slice(0, 7)); all.splice(0, all.length, ...on); } else said.push(put('not', { d: first, x: q.what! })); }
    show.push(...some.map((r) => r.id)); if (q.meets && seen.gone) said.push(put('noMeet')); said.push(q.ask === 'next' ? put('next', { x: some.map((r) => at(r).replace(/ ?: /, ', ')).join('; ') }) : `${some.map((r) => cap(one(r))).join('; ')}.`); counted(all.length - some.length); return done();
  }
  const days = seen.days, many = days.length > 1, rows = days.flatMap((d) => d.rows.map((r) => ({ ...r, day: d.day }))), did = q.ask === 'did', apart = q.ask === 'day' && !many && days[0].day >= today, over = apart ? rows.filter((r) => r.over && !r.done) : [], ticked = apart ? rows.filter((r) => r.done) : [], open = rows.filter((r) => !over.includes(r) && !ticked.includes(r) && (did || !(many && days[0].day >= today && (r.over || r.done))));
  const past = days.every((d) => d.day < today), whole = many && !q.also ? cap(put('thisWeek', { a: day(q.from), d: day(q.to) })) : days.map((d) => label(d.day)).join(', ');
  if (q.ask === 'due') { if (!open.length) said.push(put('noDue', { d: whole })); else for (const d of days) { const mine = open.filter((r) => r.day === d.day); if (mine.length) said.push(`${label(d.day)}: ${mine.map(text).join('; ')}.`); } show.push(...open.map((r) => r.id)); if (seen.late?.length) { said.push(put('late', { x: seen.late.slice(0, 6).map((r) => `${name(r)}, ${day(r.day!)}`).join('; ') })); show.push(...seen.late.slice(0, 6).map((r) => r.id)); counted(seen.late.length - 6); } return done(); }
  // What comes again on most of these days is said once, behind what is on one of them. So a week of tablets does not hide the one appointment in it.
  const key = (r: PlanRow) => (r.each && r.at && !r.night ? `${r.each} ${r.at.slice(11)}` : ''), on = new Map<string, Set<Day>>(); if (days.length > 2 && !did) for (const r of open) if (key(r)) on.set(key(r), (on.get(key(r)) ?? new Set()).add(r.day)); const again = (r: PlanRow): number => on.get(key(r))?.size ?? 0, ahead = days.filter((d) => d.day !== today || rows.every((r) => r.day !== today || !r.over)).length;
  const routine = [...new Map(open.filter((r) => again(r) > 2).map((r) => [key(r), r])).values()].sort((a, b) => (a.at!.slice(11) < b.at!.slice(11) ? -1 : 1)), rest = open.filter((r) => again(r) < 3), room = MOST - Math.min(routine.length, 6), nth = new Map(days.flatMap((d) => rest.filter((r) => r.day === d.day).map((r, n) => [r, n] as const))), keep = new Set([...rest].sort((a, b) => Number(!!b.last) - Number(!!a.last) || (many ? nth.get(a)! - nth.get(b)! : 0)).slice(0, room)), told = rest.filter((r) => keep.has(r)), left = rest.length - told.length + Math.max(0, routine.length - 6);
  for (const d of days) { const mine = told.filter((r) => r.day === d.day); if (mine.length) said.push(`${label(d.day)}: ${mine.map(text).join('; ')}.`); else if (!many) said.push(put(did || past ? 'undone' : over.length || ticked.length || (seen.gone && !q.part && !q.hours) ? 'more1' : q.part || q.hours ? 'noneIn' : 'none', { d: label(d.day) })); }
  if (many && !rest.length && !routine.length) said.push(put(did ? 'undone' : 'none', { d: whole })); else if (many && !did && !routine.length && !left && days.some((d) => !rest.some((r) => r.day === d.day))) said.push(put('others'));
  const spell = (ds: Day[]): string => cap(ds.length > 2 && addDays(ds[0], ds.length - 1) === ds.at(-1) ? raw('thisWeek', { a: day(ds[0]), d: day(ds.at(-1)!) }) : ds.map(day).join(', '));
  const every = routine.slice(0, 6).filter((r) => again(r) >= ahead), some = routine.slice(0, 6).filter((r) => again(r) < ahead); if (every.length) said.push(`${put('every')}: ${every.map(text).join('; ')}.`);
  // Not every day: then on which. In a month that would be a list of numbers.
  for (const [k, rs] of Map.groupBy(some, (r) => (days.length > 7 ? put('often') : spell([...on.get(key(r))!].sort())))) said.push(`${k}: ${rs.map(text).join('; ')}.`);
  show.push(...told.map((r) => r.id), ...routine.map((r) => r.id)); if (left > 0) { const off = many ? [...new Set(rest.filter((r) => !keep.has(r)).map((r) => day(r.day)))] : [], n = put('more', { n: count(left, code).toLowerCase() }); said.push(off.length ? `${n.replace(/[.]$/, '')}: ${off.join(', ')}.` : n); }
  if (seen.other?.length) said.push(`${cap(day(days[0].day))}, ${clock(q.half![0])}: ${seen.other.map(text).join('; ')}.`); if (seen.soon?.length && !open.length) said.push(put('next', { x: seen.soon.map((r) => `${name(r)}, ${day(r.day!)}, ${clock(r.at!)}`).join('; ') }));
  if (over.length) said.push(put('earlier', { x: over.slice(0, 6).map(text).join('; ') + (over.length > 6 ? ` +${over.length - 6}` : '') })); if (ticked.length) said.push(put('done', { x: ticked.slice(0, 6).map(name).join(', ') + (ticked.length > 6 ? ` +${ticked.length - 6}` : '') })); show.push(...over.map((r) => r.id));
  // Hours are called free only where it is on record when they sleep or work. Else the night would be counted.
  if (q.ask === 'free' && !q.part && !q.hours && days.length < 8) {
    const spans = (x: [Wall, Wall][]) => (x.length ? x.slice(0, 5).map(([a, b]) => `${clock(a)}–${clock(b)}`).join(', ') + (x.length > 5 ? ` +${x.length - 5}` : '') : raw('full'));
    if (many) for (const of_ of ['sleep', 'work'] as const) { const some = days.filter((d) => d.free?.of === of_); if (some.length) said.push(put(of_ === 'sleep' ? 'awake' : 'atWork', { n: some.map((d) => `${day(d.day)} ${spans(d.free!.spans)}`).join('; ') })); }
    else { const [d] = days, till = d.rows.filter((r) => r.at && !r.done && !r.night).map((r) => (r.sure && r.to ? r.to : r.at!)).sort().at(-1), blank = d.rows.some((r) => !r.at && !r.last); if (till && till.slice(0, 10) === d.day && !d.free && !blank) said.push(put('after', { t: clock(till) })); if (d.work?.length) said.push(put('works', { t: d.work.map(([a, b]) => `${clock(a)}–${clock(b)}`).join(', ') })); if (d.free) said.push(put(d.free.of === 'sleep' ? 'awake' : 'atWork', { n: spans(d.free.spans) })); }
  }
  return done();
}
/** They asked for a thing by its name, and no day stands on record for it. What they said about it themselves is shown as their words, with the day on which they said it. */
export function notOnRecord(q: DaysAbout, seen: DaysSeen, h: Pick<Hands, 'me'>, voice: Voice): { line: string; show: string[] } | undefined {
  if (q.ask !== 'when' || q.only) return undefined; const { put, lang, code } = wordsIn(voice), x = seen.said, what = q.what!;
  // "I know of no Amma's birthday" would be no sentence.
  return { line: [code === 'en' && !/['’]s /.test(what) && !/^\p{Lu}/u.test(what) ? `I know of no ${what}.` : put('unknown', { x: what }), x ? put('youSaid', { d: moment(x.day, h.me.today, { exact: true, lang: lang as never, country: h.me.country }).text, x: x.text.replace(/\s+/g, ' ').slice(0, 160) }) : '', onlyEnglish(voice)].filter(Boolean).join(' '), show: [] };
}
function wordsIn(voice: Voice) {
  const v = plainVoice(voice), code = v.other ?? (v.lang === 'hi' ? 'hi' : 'en'), i = Math.max(0, TONGUES.indexOf(code)), cap = (s: string) => s.replace(/^\p{Ll}/u, (c) => c.toUpperCase());
  /** In the middle of a sentence it stays as it is. */
  const raw = (k: keyof typeof T, x: Record<string, string> = {}): string => T[k][i].replace(/\{(\w)\}/g, (_, w: string) => x[w] ?? '');
  return { v, code, i, cap, lang: code === 'en' ? undefined : code, raw, put: (k: keyof typeof T, x: Record<string, string> = {}) => cap(raw(k, x)) };
}
