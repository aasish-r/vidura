// The words code puts into a sentence a model wrote: days, lengths of time and small counts, as people say them.
// "2026-12-19T10:00" is "Saturday morning" on the Thursday before. The exact date and hour stand on the card below the line.
import { addDays, type Day, dayNo, dow, nightOf, type Wall } from '@vidura/core';
import { count } from './lines.ts';
import { foreign, weekdays } from './tongues.ts';

/** `past`: it is about the last or the first time, so a date with no year is one gone by. */
export interface How { past?: boolean; when?: boolean; exact?: boolean; country?: string; part?: boolean; said?: string; months?: boolean }
/** `name` needs no "on": today, last Friday. `day` takes one: on Saturday morning. `month` takes "in", `start` takes "at", and `span` takes "from".
 *  `ranged`: it stands for several days. */
export interface Said { text: string; as: 'name' | 'day' | 'month' | 'start' | 'span' | 'plain'; ranged?: true }
export const plain = (text: string): Said => ({ text, as: 'plain' });

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const th = (n: number) => `${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;
const PART = ['morning', 'afternoon', 'evening', 'night'];
const part = (clock: string) => { const h = +clock.slice(0, 2); return PART[h < 4 ? 3 : h < 12 ? 0 : h < 17 ? 1 : h < 21 ? 2 : 3]; };

/** Days that have a name as well as a number. When a person used the name, the answer does too: "New Year's Day", not "last Friday". Diwali, Eid and Easter move about, and code has no calendar for them. */
const CALLED: Record<string, [RegExp, string]> = {
  '01-01': [/\bnew year['’]?s?\b(?!['’]?s? eve)/i, "New Year's Day"], '12-31': [/\bnew year['’]?s? eve\b/i, "New Year's Eve"], '12-25': [/\b(christmas|xmas)\b(?! eve)/i, 'Christmas Day'], '12-24': [/\b(christmas|xmas) eve\b/i, 'Christmas Eve'], '12-26': [/\bboxing day\b/i, 'Boxing Day'],
  '02-14': [/\bvalentine['’]?s?\b/i, "Valentine's Day"], '01-26': [/\brepublic day\b/i, 'Republic Day'], '08-15': [/\bindependence day\b/i, 'Independence Day'], '10-02': [/\bgandhi jayanti\b/i, 'Gandhi Jayanti'], '05-01': [/\b(may|labou?r) day\b/i, 'May Day'], '10-31': [/\bhallowe'?en\b/i, 'Halloween'],
};
/** `said`: their question, for the name they gave a day. `months`: other months stand in the same answer, so a day of this month names its month too: "6 April", and not "the 6th".
 *  `exact`: they asked when, so a day months ago keeps its number. `country`: where a month comes before its day. `part`: they asked about that evening, so a day gone by keeps it. */
/** Asked when, a day of another year names that year, unless it was only lately. */
const otherYear = (day: Day, today: Day, o: How): boolean => Boolean(o.when) && day.slice(0, 4) !== today.slice(0, 4) && Math.abs(dayNo(day) - dayNo(today)) > 120;
/** Twelve o'clock is no afternoon. Whoever has to be there by then is there too late. */
export const midday = (at: Day | Wall): boolean => /T12:[0-2]/.test(at);
export function moment(at: Day | Wall, today: Day, o: How = {}): Said {
  const day = at.slice(0, 10), noon = midday(at), p = at.length > 10 && !noon ? part(at.slice(11)) : '', away = dayNo(nightOf(at)) - dayNo(today), n = +day.slice(8), month = MONTHS[+day.slice(5, 7) - 1], week = DAYS[dow(Math.abs(away) < 7 ? nightOf(at) : day)], far = Math.abs(away) > 300 || otherYear(day, today, o) ? ` ${day.slice(0, 4)}` : '';
  const called = o.said && CALLED[day.slice(5)]; if (called && called[0].test(o.said!) && Math.abs(away) < 300) return { text: p && o.part ? `${called[1]} ${p}` : called[1], as: 'day' };
  const near = (text: string): Said => ({ text, as: 'name' });
  if (noon && away >= 0 && away < 7) return { text: `${['today', 'tomorrow'][away] ?? week} at noon`, as: away < 2 ? 'name' : 'day' };
  if (!away) return near(p === 'night' ? 'tonight' : p ? `this ${p}` : 'today');
  if (away === 1) return near(p ? `tomorrow ${p}` : 'tomorrow');
  if (away === -1) return near(p === 'night' ? 'last night' : p ? `yesterday ${p}` : 'yesterday');
  if (away > 1 && away < 7) return { text: [week, p].filter(Boolean).join(' '), as: 'day' };
  if (away < 0 && away > -7) return { text: ['last', week, o.part ? p : ''].filter(Boolean).join(' '), as: 'name' };
  if (o.part && p) { const d = moment(day, today, { ...o, exact: true }); return { text: `the ${p} of ${d.text}`, as: 'day' }; }
  const same = day.slice(0, 7) === today.slice(0, 7) && !o.months, dated = /^(US|PH)$/.test(o.country ?? '') ? `${month} ${n}` : `${n} ${month}`;
  if (Math.abs(away) < 14) return { text: same ? `${week} the ${th(n)}` : `${week} ${dated}`, as: 'day' };
  if (same) return { text: `the ${th(n)}`, as: 'day' };
  if (far && !o.exact) return { text: `${month}${far}`, as: 'month' };
  if (away > 0 || away > -60 || o.exact) return { text: `${dated}${far}`, as: 'day' };
  return n === 1 ? { text: `the start of ${month}`, as: 'start' } : { text: month, as: 'month' };
}

const MONTH = `(?:${MONTHS.map((m) => `${m.slice(0, 3)}(?:${m.slice(3)})?`).join('|').replace('Sep(?:tember)?', 'Sep(?:t(?:ember)?)?')})`;
/** A date as a program writes it: "21 December", "Fri 11 Dec", "February 5, 2027". Never "in May" or "the 3". */
export const DATE = `(?:(?:Sun|Mon|Tue|Wed|Thu|Fri|Sat)[a-z]*,? )?(?:\\d{1,2}(?:st|nd|rd|th)? ${MONTH}|${MONTH} \\d{1,2}(?!\\d))(?:,? \\d{4})?\\b`;
const WRITTEN = new RegExp(`^${DATE}$`, 'i'), SHORT = /^(sun|mon|tue|wed|thu|fri|sat)[a-z]*(?: (\d{1,2}))?$/i;
/** Back from words to a day, so that it can be said again in a shorter form. A date with no year is the nearest one. */
export function dayIn(words: string, today: Day): Day | undefined {
  const s = words.trim(), l = s.toLowerCase(), k = ['yesterday', 'today', 'tomorrow'].indexOf(l); if (k >= 0) return addDays(today, k - 1);
  const w = s.match(SHORT);
  if (w) { const want = DAYS.findIndex((d) => d.slice(0, 3).toLowerCase() === w[1].toLowerCase()); for (let i = 1; i <= 31; i++) for (const d of w[2] ? [addDays(today, -i), addDays(today, i)] : [addDays(today, i)]) if (dow(d) === want && (!w[2] || +d.slice(8) === +w[2])) return d; return undefined; }
  if (!WRITTEN.test(s)) return undefined;
  const year = s.match(/\b\d{4}$/)?.[0], n = s.replace(/\b\d{4}$/, '').match(/\d{1,2}/)![0].padStart(2, '0'), m = String(MONTHS.findIndex((x) => new RegExp(`\\b${x.slice(0, 3)}`, 'i').test(s.replace(/^(sun|mon|tue|wed|thu|fri|sat)[a-z]*,? /i, ''))) + 1).padStart(2, '0');
  const real = (d: string) => { const t = new Date(`${d}T00:00:00Z`); return !Number.isNaN(+t) && t.toISOString().slice(0, 10) === d; }, y = +today.slice(0, 4), all = (year ? [+year] : [y - 1, y, y + 1]).map((x) => `${x}-${m}-${n}`).filter(real);
  return all.sort((a, b) => Math.abs(dayNo(a) - dayNo(today)) - Math.abs(dayNo(b) - dayNo(today)))[0];
}

// ---- Several days, as one value

const SMALL_DAY = '(?<![\\d.,:/₹$€£])\\d{1,2}(?:st|nd|rd|th)?', WORD_DAY = 'today|yesterday|tomorrow', TO = ' ?(?:to|until|till|through|–|-|—) ?';
/** "1 to 29 January", "28 December to 3 January", "between 1 and 9 May", "1 May to today". One value, because its end alone means something else. */
export const SPAN = `(?:between (?:${DATE}|${SMALL_DAY}) and ${DATE}|\\b(?:${MONTH} \\d{1,2})${TO}\\d{1,2}(?![\\d:.,]\\d| ?${MONTH})\\b|(?:\\b${DATE}|\\byesterday|${SMALL_DAY})${TO}(?:${DATE}|(?:${WORD_DAY})\\b))`;
/** "the evening of 7 December", "yesterday evening". */
export const PARTED = `(?:(?:\\bthe )?\\b(?:morning|afternoon|evening|night) of (?:${DATE}|(?:${WORD_DAY})\\b)|\\b(?:${DATE}|(?:${WORD_DAY})) (?:morning|afternoon|evening|night)\\b)`;
const HOUR: Record<string, string> = { morning: '09:00', afternoon: '14:00', evening: '19:00', night: '22:00' }, monthEnd = (d: Day) => addDays(`${addDays(`${d.slice(0, 7)}-28`, 4).slice(0, 7)}-01`, -1);

/** The two ends, or nothing when these words are not a stretch of days. */
export function spanIn(words: string, today: Day): { from: Day; to: Day } | undefined {
  const s = words.trim(); if (!new RegExp(`^${SPAN}$`, 'i').test(s)) return undefined;
  const cut = s.replace(/^between /i, '').split(/ (?:to|until|till|through|and) | ?[–—] ?| ?-(?=\d| |[A-Z]) ?/i), [a, b] = [cut[0], cut.at(-1)!], lone = /^\d{1,2}(st|nd|rd|th)?$/i;
  if (lone.test(b)) { const from = dayIn(a, today), to = from && `${from.slice(0, 8)}${b.replace(/\D/g, '').padStart(2, '0')}`; return from && to && to >= from ? { from, to } : undefined; }
  const to = dayIn(b, today); if (!to) return undefined;
  let from = lone.test(a) ? `${to.slice(0, 8)}${a.replace(/\D/g, '').padStart(2, '0')}` : dayIn(a, /\b\d{4}$/.test(a) ? today : to);
  if (from && from > to && lone.test(a)) from = `${addDays(`${to.slice(0, 7)}-01`, -1).slice(0, 8)}${from.slice(8)}`; else if (from && from > to) from = `${+from.slice(0, 4) - 1}${from.slice(4)}`;
  return from && from <= to ? { from, to } : undefined;
}
/** "this month so far", "from 1 to 29 December", "in December". */
export function span(from: Day, to: Day, today: Day, o: How = {}): Said {
  const said = (text: string, as: Said['as']): Said => ({ text, as, ranged: true });
  if (from === to) return moment(from, today, o);
  const start = from.slice(8) === '01', now = from.slice(0, 7) === today.slice(0, 7), name = MONTHS[+from.slice(5, 7) - 1], year = dayNo(today) - dayNo(from) > 300 ? ` ${to.slice(0, 4)}` : '';
  if (to === today) {
    if (start && now) return said('this month so far', 'name'); if (from === `${today.slice(0, 4)}-01-01`) return said('this year so far', 'name');
    const f = moment(from, today, { ...o, exact: true }).text; return said(`since ${f}`, 'name');
  }
  if (start && to === monthEnd(from)) return now ? said('this month', 'name') : said(`${name}${year}`, 'month');
  const one = (d: Day) => (/^(US|PH)$/.test(o.country ?? '') ? `${MONTHS[+d.slice(5, 7) - 1]} ${+d.slice(8)}` : `${+d.slice(8)} ${MONTHS[+d.slice(5, 7) - 1]}`), same = from.slice(0, 7) === to.slice(0, 7), early = year && from.slice(0, 4) !== to.slice(0, 4) ? ` ${from.slice(0, 4)}` : '', us = /^(US|PH)$/.test(o.country ?? '');
  const a = same && !us ? String(+from.slice(8)) : `${one(from)}${early}`, b = same && us ? String(+to.slice(8)) : one(to); return said(`${a} to ${b}${year}`, 'span');
}

/** 45 minutes, an hour and a half. */
export function length(minutes: number): string {
  const h = Math.floor(minutes / 60), m = minutes % 60, n = (x: number) => count(x).toLowerCase();
  return !h ? `${m} minutes` : m === 30 ? (h === 1 ? 'an hour and a half' : `${n(h)} and a half hours`) : `${h === 1 ? 'an hour' : `${n(h)} hours`}${m ? ` and ${m} minutes` : ''}`;
}

const NUMBER = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
/** A few words the engine wrote, such as "two nights" or "nine days in October", and the days among them as people say them. */
export function filled(words: string, today: Day, o: How = {}): Said {
  const s = words.trim(), l = s.toLowerCase(), r = spanIn(s, today); if (r) return span(r.from, r.to, today, o);
  const p = new RegExp(`^${PARTED}$`, 'i').test(s) ? l.match(/\b(morning|afternoon|evening|night)\b/)![1] : '', near = dayIn(p ? s.replace(new RegExp(`^(the )?${p} of | ${p}$`, 'gi'), '') : s, today), d = near && o.past && near > today && !/\d{4}/.test(s) ? `${+near.slice(0, 4) - 1}${near.slice(4)}` : near;
  if (d) return moment(p ? `${d}T${HOUR[p]}` : d, today, p ? { ...o, part: true } : o);
  return plain(s);
}

const LEAD = { name: '', day: 'on ', month: 'in ', start: 'at ', span: 'from ', plain: '' }, TAIL = { name: '', day: ' ko', month: ' mein', start: ' mein', span: '', plain: '' };
/** A small word said twice, once by the model and once by code: "by the the 12th". */
const TWICE = /(?<![\p{L}\p{M}])(the|an?|on|in|at|to|by|of|from|since|for|last|and|ko|ka|ki|ke|mein|se|tak)\s+\1(?![\p{L}\p{M}])/giu;
/** Puts the values in, and puts right the small word beside a day: a model that writes "on {F1}" cannot know whether F1 is a Saturday, a July or a yesterday. */
export function putIn(line: string, values: Record<string, Said>): string {
  const filledIn = line.replace(/(\b(?:on|in|at|from|for|between|over|during|across|since) )?(\bthe )?\{([A-Z]\d+[a-z]?)\}( (?:ko|par|pe|mein|me|se|tak)\b)?/gi, (all, small: string | undefined, the: string | undefined, id: string, tail: string | undefined, at: number) => {
    const v = values[id]; if (!v) return all.replace(`{${id}}`, ''); if (v.as === 'plain') return all.replace(`{${id}}`, () => v.text);
    // "Before the {R1a} statement" holds a day where a word for the thing belongs: "before last Friday's statement".
    const noun = the && v.as === 'name' && !v.ranged && /^ (?!and |or |to |with |for |in |on |at |when |is |was |it |you |but |by |from )\p{Ll}/u.test(line.slice(at + all.length)) && !tail; if (noun) return `${small ?? ''}${v.text}'s`;
    // Only "on", "in" and "at" are put right beside one day. Beside several days every small word is, because "since 1 to 29 May" is nothing.
    const mine = !small || v.ranged || /^(on|in|at) $/i.test(small), before = mine ? small : undefined, kept = `${mine ? '' : small}${the && v.as === 'day' && !/^the /.test(v.text) ? the : ''}`, after = tail && (v.ranged || !/ (se|tak)$/.test(tail)) ? tail : undefined, rest = after ? '' : tail ?? '';
    // "the last on last Friday" is said "the last on Friday"
    const twice = v.as === 'name' && /^last \w+day( \w+)?$/.test(v.text) && /\b(last|latest|most recent)\b[^.]{0,16}$/i.test(line.slice(0, at)); if (twice && !kept) return `on ${v.text.slice(5)}${after ?? ''}`;
    return `${before ? LEAD[v.as] : ''}${kept}${v.text}${after ? TAIL[v.as] : ''}${rest}`;
  }).replace(TWICE, '$1');
  return filledIn.replace(/(^|[.?] +)(\p{Ll})/gu, (_, a, b) => a + b.toUpperCase());
}

const NEXT = /(?<!\p{L})(?:tomorrow|mañana|amanhã|demain|morgen|domani)(?!\p{L})/giu, TODAY = /(?<!\p{L})(?:today|tonight|hoy|hoje|aujourd'hui|heute|oggi)(?!\p{L})/giu;
/** "le 8", "el 8", "the 8th": a day of the month with no month beside it. */
const NTH = new RegExp(`(?<!\\p{L})(?:(?:on |by |before |until |till )?the \\d{1,2}(?:st|nd|rd|th)|(?:le|el|il|am|den|al|dia|día) \\d{1,2}\\.?)(?! ?(?:€|%|\\d|[:.,/]\\d|of |de |du |${MONTH}|jan|feb|mar|apr|mai|may|jun|jul|ago|sep|oct|okt|nov|dic|dez|déc|giu|lug|set|ott|gen|floor|time|one|h(?!\\p{L})|uhr|heures))(?![\\p{L}\\d])`, 'giu');
/** Days that somebody named with no date, and which days they were, counted from the day it was said. Always the next one, because what is noted that way is still to come. After "last" it has a date of its own, and is left alone. */
export function bareDays(text: string, said: Day): { words: string; day: Day }[] {
  const out: { words: string; day: Day }[] = [], add = (words: string, day: Day) => { if (!out.some((x) => x.words === words)) out.push({ words, day }); };
  DAYS.forEach((n, i) => { for (const m of text.matchAll(new RegExp(`(?<!\\p{L})(?<!(?:last|every|pasado|passado|dernier|letzten|scorso|jeden|cada|chaque|ogni) )${n}(?!\\p{L}|\\s*,?\\s*\\d|s\\b| (?:pasado|passad[ao]|dernier|scorso|was|night))`, 'giu'))) for (let k = 1; k <= 7; k++) if (dow(addDays(said, k)) === i) add(m[0], addDays(said, k)); });
  for (const m of text.matchAll(NEXT)) if (!/(?:la|por la|de|di|am|guten|every|jeden|heute|in the) $/i.test(text.slice(0, m.index))) add(m[0], addDays(said, 1)); for (const m of text.matchAll(TODAY)) add(m[0], said);
  for (const m of text.matchAll(NTH)) { const n = +m[0].match(/\d+/)![0]; if (n < 1 || n > 31) continue; for (let k = 0; k < 62; k++) if (+addDays(said, k).slice(8) === n) { add(m[0], addDays(said, k)); break; } }
  return out;
}

/** The days of the week in the languages of India, typed in Latin letters, Sunday first. */
const LATIN_DAYS = /(?<!\p{L})(?:(n[jy]aya\p{L}*|g?nayir\p{L}*|adivaar\p{L}*|adivar\p{L}*|bhanuva\p{L}*|raviv\p{L}*|itwaar|itvaar|itwar|aitva\p{L}*|r[ao]biba\p{L}*)|(thin?[gk]a[lz]\p{L}*|somv\p{L}*|somav\p{L}*|sombar\p{L}*)|(chovva\p{L}*|sevva\p{L}*|mangal[av]*r\p{L}*|mangalav\p{L}*|mongolba\p{L}*)|(budhan\p{L}*|budha?v\p{L}*|budhba\p{L}*)|(v[iy]yaazha\p{L}*|v[iy]?yazha\p{L}*|guruv\p{L}*|brihos\p{L}*)|(velliya\p{L}*|vellikizh\p{L}*|shukrav\p{L}*|sukrav\p{L}*|shukroba\p{L}*)|(shaniv\p{L}*|saniv\p{L}*|saniya\p{L}*|shaniyaz\p{L}*|sanikizh\p{L}*|shoniba\p{L}*))(?!\p{L})/giu;
/** The days somebody named, by their English names, when they typed them in a hurry or in another language: "tmrw", "på söndag". The answer may say what they said. */
export function daysNamed(said: string, code?: string): string {
  // Joiners inside a word are typed or left out as anybody likes. "रविवार" is Hindi, which has no code of its own here.
  const flat = (s: string) => s.replace(/[\u200c\u200d]/g, '').toLowerCase(), low = flat(said), codes = [code ?? foreign(said) ?? 'xx', ...(/[\u0900-\u097f]/.test(said) ? ['hi'] : [])];
  const out = codes.flatMap((c) => weekdays(c).flatMap((n, i) => (low.includes(flat(n).replace(/-feira$/, '')) ? [DAYS[(i + 1) % 7]] : [])));
  // 土曜 is 土曜日 said short.
  weekdays('ja').forEach((n, i) => { if (/[\u3040-\u30ff\u4e00-\u9fff]/.test(said) && said.includes(n.slice(0, 2))) out.push(DAYS[(i + 1) % 7]); });
  for (const m of low.matchAll(LATIN_DAYS)) out.push(DAYS[m.slice(1).findIndex(Boolean)]);
  if (/(?<!\p{L})(?:tmrw|tmrow|tmr|tmw|tomo|tomoz|2moro|2mrw|mañana|amanhã|demain|morgen|domani|imorgon|i ?morgen|jutro|yarın|besok|kesho|завтра|holnap|kal|udya|naalai|naalaiku|repu|naale)(?!\p{L})/iu.test(low) || /(?<![\p{L}\p{M}])(?:कल|उद्या|কাল|কালকে|আগামীকাল|કાલે|ਕੱਲ੍ਹ|ਭਲਕੇ|کل|நாளை|நாளைக்கு|రేపు|ನಾಳೆ|നാളെ|କାଲି)(?![\p{L}\p{M}])/u.test(low)) out.push('tomorrow');
  if (/(?<!\p{L})(?:tonite|2nite|2night|esta noche|ce soir|heute abend|stasera|vanavond|ikväll|bu akşam)(?!\p{L})/iu.test(low)) out.push('tonight');
  if (/(?<!\p{L})(?:hoy|hoje|aujourd'hui|heute|oggi|vandaag|idag|bugün|dziś|aaj)(?!\p{L})/iu.test(low)) out.push('today'); return out.join(' ').toLowerCase();
}

const WITHIN = /(?<!\p{L})(?:in|within|after|en|dentro de|em|dans|tra|fra|entro) (?:the next )?(\d{1,3}|two|three|four|five|six|seven|ten|a) (day|week|d[ií]a|semana|dia|jour|semaine|tag|woche|giorn|settiman)\p{L}*(?!\p{L})(?! ago)|(?<!\p{L})(\d{1,3}) (din|hafte|hafton|dino|dinon) (?:mein|me|baad|ke andar)(?!\p{L})/iu;
/** "Within 30 days of leaving" is counted from the leaving, and nobody has told when that is. So it has no day. */
const FROM_THEN = /^\s*(?:of|after|from|since|following|once|when|de(?:sde|spu[eé]s)?|tras|al|ap[oó]s|depois|a partir|apr[eè]s|suivant|d[eè]s|nach|ab|seit|dopo|dal(?:la|l['’])?)(?!\p{L})(?! (?:now|today|tomorrow|hoy|ahora|hoje|agora|aujourd|maintenant|heute|jetzt|oggi|adesso|ora)(?!\p{L}))/iu;
const ONCE_THEN = /(?<!\p{L})(?:(?:once|after|when) (?:you|i|we|they|he|she|the)|(?:ne|jaane|nikalne|chhodne) ke baad|cuando|quando|quand|une fois|sobald|wenn)(?!\p{L})[^.!?]*$/iu;
/** The day on which "in 15 days" ends, counted from the day it was said. */
export function ends(text: string, said: Day): Day | undefined {
  const m = text.match(WITHIN); if (!m || FROM_THEN.test(text.slice(m.index! + m[0].length)) || ONCE_THEN.test(text.slice(0, m.index))) return undefined; const w = (m[1] ?? m[3]).toLowerCase(), n = w === 'a' ? 1 : /^\d/.test(w) ? +w : NUMBER.indexOf(w); return n > 0 ? addDays(said, /^(?:week|sem|woch|sett|haft)/i.test(m[2] ?? m[4]) ? n * 7 : n) : undefined;
}
