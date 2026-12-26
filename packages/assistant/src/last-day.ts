// "Finish the report by Thursday": something to do and its day, or its last day, without a model (#157). It is the plainest sentence there is about a plan.
// It has to begin with what is to be done, or say "I have to". What is told ("Finished the report on Thursday", "Asha will send it by Friday"), asked or denied stays a note.
// In Hindi written in Latin letters the thing to do stands at the end: "Report Thursday tak khatam karna hai". What goes away, is paid or is booked is still theirs to do: Vidura only keeps the day.
// No native speaker has read the Hindi.
import { addDays, type Day, dow } from '@vidura/core';
import { act, type Act } from './acts.ts';
import { dayOf, monthOf } from './day-names.ts';
import { isRequest } from './door.ts';
import { strange } from './medicine.ts';
import { remedyIn } from './remedy.ts';

type When = { by: Day } | { on: Day } | { week: true };
/** The next such date there is. The 31st of a month without one is none. */
function date(n: number, month: number | undefined, today: Day): Day | undefined {
  for (let i = 0; i < 13; i++) { const at = new Date(Date.UTC(+today.slice(0, 4) + (month ? i : 0), month ? month - 1 : +today.slice(5, 7) - 1 + i, n)), d = at.toISOString().slice(0, 10); if (at.getUTCDate() === n && d >= today) return d; } return undefined;
}
const N: Record<string, number> = { a: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, ten: 10, ek: 1, do: 2, teen: 3, char: 4, paanch: 5, das: 10 };
/** One day, by its name. `week`: only the week was said. */
function named(words: string, today: Day): { day: Day; week?: true } | undefined {
  const w = words.toLowerCase().replace(/^(?:the|this|coming|is|iss) (?!week(?!end))/, '').trim(), toSunday = (7 - dow(today)) % 7, monday = addDays(today, toSunday + 1); let m: RegExpMatchArray | null;
  if (/^(?:today|tonight|aaj|eod|end of (?:the )?day)$/.test(w)) return { day: today }; if (/^(?:tomorrow|tmrw|tmw|kal)$/.test(w)) return { day: addDays(today, 1) }; if (/^(?:the )?day after tomorrow$|^parso+n?$/.test(w)) return { day: addDays(today, 2) };
  if (/^(?:the )?(?:end of (?:the |this )?week|this week|is hafte|iss hafte)$/.test(w)) return { day: addDays(today, toSunday), week: true }; if (/^(?:next week|(?:the )?end of next week|agle hafte|agle hafta)$/.test(w)) return { day: addDays(monday, 6), week: true };
  if (w === 'weekend') return { day: addDays(today, (5 - dow(today) + 7) % 7) };
  if (/^(?:end of (?:the |this )?month|month[ -]?end|is mahine|mahine ke (?:end|ant|aakhir))$/.test(w)) { const y = +today.slice(0, 4), mo = +today.slice(5, 7); return { day: addDays(`${mo === 12 ? y + 1 : y}-${String((mo % 12) + 1).padStart(2, '0')}-01`, -1) }; }
  if ((m = w.match(/^(?:(next|agle) )?([\p{L}\p{M}]+)$/u))) { const d = dayOf(m[2]); if (d && !d.many) return { day: m[1] ? addDays(monday, (d.i + 6) % 7) : addDays(today, ((d.i - dow(today) + 7) % 7) || 7) }; return undefined; }
  if ((m = w.match(/^([\p{L}]+),? (.+)$/u)) && dayOf(m[1]) && /\d/.test(m[2])) return named(m[2], today);                // "Thursday 31 December"
  const at = (n: string, month?: string) => { const mo = month === undefined ? undefined : monthOf(month); if (month !== undefined && !mo) return undefined; const day = date(+n, mo, today); return day ? { day } : undefined; };
  if ((m = w.match(/^(\d{1,2})(?:st|nd|rd|th)?(?: of)? (\p{L}{3,})$/u))) return /^(?:tarikh|tareekh|taareekh)$/.test(m[2]) ? at(m[1]) : at(m[1], m[2]); if ((m = w.match(/^(\p{L}{3,}) (?:the )?(\d{1,2})(?:st|nd|rd|th)?$/u))) return at(m[2], m[1]);
  if ((m = w.match(/^(\d{1,2})(?:st|nd|rd|th)$/))) return at(m[1]); return undefined;
}
const after = (words: string, today: Day): Day | undefined => { const m = words.toLowerCase().match(/^(\d{1,2}|\p{L}+) (days?|weeks?|din|dino|hafte|hafton)$/u), n = m && (+m[1] || N[m[1]]); return n ? addDays(today, n * (/^(?:w|h)/.test(m[2]) ? 7 : 1)) : undefined; };
const BY = String.raw`(?:by|before|until|till|til|latest by|no later than|not later than|due|due by|due on|for|within|in|on)`;
/** The words behind it are taken from the end, the longest that say a day. */
function ending(t: string, today: Day): { what: string; when: When } | undefined {
  const w = t.split(' '); for (let k = Math.min(7, w.length - 1); k > 0; k--) {
    const tail = w.slice(-k).join(' '), m = tail.match(new RegExp(`^(?:(${BY}) )?(.+)$`, 'i'))!, how = m[1]?.toLowerCase(), what = w.slice(0, -k).join(' ').replace(/,$/, '');
    if (how === 'in' || how === 'within') { const day = after(m[2], today); if (day) return { what, when: how === 'in' ? { on: day } : { by: day } }; continue; }
    const d = named(m[2], today); if (!d) continue; if (/(?<!\p{L})(?:by|before|until|till|til|for|within|in|on|the|a|an|this|next|of|at|from|since|after|to|with)$/iu.test(what)) return undefined; if (d.week && (!how || how === 'on')) return { what, when: /next/i.test(m[2]) ? { week: true } : { by: d.day } };
    // Before Friday: Thursday is its last day. Before today there is none.
    if (how === 'before') { const day = d.week ? addDays(d.day, -7) : addDays(d.day, -1); return day >= today ? { what, when: { by: day } } : undefined; }
    if (how === 'for' && /^(?:book|order|reserve|schedule|arrange|plan|buy)\b/i.test(what)) return undefined;                 // "Book a table for Friday": then it is, and not then it is to be done
    return { what, when: !how || how === 'on' ? { on: d.day } : { by: d.day } };
  } return undefined;
}
/** What somebody has to do, as it stands when it is still to be done. */
const DO = 'finish|complete|send|call|write|prepare|book|pay|review|submit|draft|edit|email|message|text|order|buy|design|build|make|upload|update|sign|print|reply to|respond to|answer|confirm|arrange|organi[sz]e|register|apply for|renew|translate|correct|proofread|record|publish|deliver|collect|return|fill in|fill out|fill|hand in|turn in|pick up|drop off|sort out|set up|clear|close|clean|fix|repair|replace|pack|study|revise|learn|memori[sz]e|practi[sc]e|research|choose|test|check|file|share|invite|post|ship|install|paint|wrap|knit|sew|bake|cook|assemble|read';
const LEAD = /^(?:please |pls |plz )?(?:(?:i|we) (?:really |still |also )?(?:need to|have to|must|has to|got to|want to|should|ought to)|(?:i|we)['’]ve got to|need to|have to|must|got to|gotta|remember to|don['’]?t forget to|make sure (?:to|i)) /i;
const FIRST = new RegExp(`^(?:${DO}) `, 'i');
/** The same word names a thing: "Book club on Thursday", "Order arrives by Friday", "Email from the bank". Then nothing is to be done. */
const THING = /^(?:book|review|report|order|call|text|email|message|test|design|draft|check|post|paint|record|file|study|answer|update|sign|research|practi[sc]e|build|print|cook|pack|share|return|collect|close|clear|fill|record|delivery?|invite|register|ship) (?:is|was|are|were|has|had|will|from|with|at|about|by|on|due|comes?|coming|arriv\w*|ends?|starts?|opens?|closes?|lands?|ships?|clubs?|fair|shop|launch|meetings?|results?|scores?|dates?|days?|week|times?|cards?|numbers?|reviews?|sessions?|class(?:es)?|centre|center|room|night|party|mode|ready|done|in|out|off|back|over|delayed|late|cancell?ed|expected)\b/i;
/** Another subject, a question, a denial, a doubt, something that was, or a second thing said. */
const NOT = /[?;:"“”‘]|(?<!\p{L})(?:if|when|unless|because|but|or|not|never|no longer|can|could|would|will|shall|should|may|might|did|does|is|are|was|were|has|had|been|already|maybe|perhaps|instead|it|that|this|them|him|he|she|they|you|i|we|us|me|every|daily|each|before|until|till|after|by|midnight|noon|and (?:then|call|send|pay|finish|write|remind))(?!\p{L})/iu;
/** A figure is a sum, a number of somebody or an hour, unless it counts pages. */
const COUNTS = /(?<!\p{L})(?:chapters?|units?|pages?|parts?|versions?|sections?|questions?|assignments?|lessons?|modules?|volumes?|levels?|grade|class|form|q|v) ?\d{1,3}(?!\d)/giu;
const HEALS = /(?<!\p{L})(?:anti\p{L}+|vitamins?|supplements?|course of|dose|doses|dosage|dava|davai|dawa|dawai|dawaiyan|goli\p{L}*|khurak|syrup|drops|insulin|inhaler|injections?|steroids?|chemo)(?!\p{L})/iu;
const WORK = /^(?:reports?|homework|coursework|essays?|drafts?|slides|deck|thesis|dissertation|proposals?|budget|papers?|paperwork|projects?|website|code|songs?|paintings?|presentation|applications?|forms?|invoices?|speech|blog|newsletter|chapters?|novel|book|manuscript|poster|puzzle|scarf|sweater|taxes|assignments?|syllabus|worksheets?|spreadsheet|portfolio|logo|designs?|cv|resume|videos?|plan|contract|translation|kaam)$/i;
/** "Finish the Xyzol by Friday": what is finished is as often a course of tablets as a book, and a word that nobody knows is not put down as one or the other. */
const unnamed = (what: string): boolean => { const m = /^(?:finish|complete) (?:the |my |this )?(\S+)$/i.exec(what) ?? /^(\S+) (?:khatam|khatm|poora|pura|complete|finish) karna$/i.exec(what); return !!m && !WORK.test(m[1]) && strange(m[1], []); };
const fine = (what: string): boolean => what.length <= 90 && !/\d/.test(what.replace(COUNTS, '')) && !NOT.test(what) && !HEALS.test(what) && !remedyIn(what) && !unnamed(what);

/** The Hindi way: what is to be done stands at the end, and "tak" behind its last day. As it is said, and as its name has it. */
const HINDI: [RegExp, string][] = [
  [/^(khatam|khatm|poora|pura|complete|finish|taiyar|taiyaar|tayyar|ready|submit|review|book|call|phone|pay|email|mail|send|print|sign|update|upload|renew|jama|saaf|theek|thik|confirm|order|draft|edit|check|clean|pack|prepare|bharti) (?:karna|karni|karne|karo|kar do|kar dena|kar deni|kar lena|kar leni|kar lo|kardo|kar|krna|krni|kro)$/, 'karna'],
  [/^(?:bhejna|bhejni|bhejne|bhejo|bhej do|bhej dena|bhej deni)$/, 'bhejna'], [/^(?:likhna|likhni|likhne|likho|likh do|likh lena|likh leni)$/, 'likhna'], [/^(?:bharna|bharni|bharne|bharo|bhar do|bhar dena)$/, 'bharna'], [/^(?:banana|banani|banane|banao|bana do|bana lena)$/, 'banana'],
  [/^(?:padhna|padhni|padhne|padho|padh lena|padh leni)$/, 'padhna'], [/^(?:kharidna|kharidni|kharidne|kharid lena|kharid lo)$/, 'kharidna'], [/^(?:chukana|chukani|chukane|chuka dena)$/, 'chukana'], [/^(?:lautana|lautani|lautane|lauta dena|lauta do)$/, 'lautana'],
];
const HINDI_NOT = /(?<!\p{L})(?:nahi+n?|na|mat|kya|agar|ne|kab|kaun|shayad|chuka|chuki|tha|thi|the|gaya|gayi|gaye|diya|di|liya|li|wo|woh|usko|use|unko|tum|aap|kiya|ki thi)(?!\p{L})/iu;
function hindi(t: string, today: Day): { what: string; when: When } | undefined {
  const s = t.replace(/^(?:mujhe|mujhko|hame|hamein|humein|humko) /i, '').replace(/(?: hai| hain| h)?(?: yaar| please)?$/i, ''), w = s.split(' '); if (HINDI_NOT.test(s)) return undefined;
  for (const k of [3, 2, 1]) {
    const end = w.slice(-k).join(' ').toLowerCase(), v = HINDI.find(([re]) => re.test(end)); if (!v || w.length <= k) continue; const does = v[1] === 'karna' ? `${v[0].exec(end)![1]} karna` : v[1], rest = w.slice(0, -k);
    for (let i = 0; i < rest.length; i++) if (/^(?:tak|ko|ke pehle|se pehle)$/i.test(rest[i])) for (let n = Math.min(4, i); n > 0; n--) {
      const d = named(rest.slice(i - n, i).join(' '), today); if (!d) continue; const thing = [...rest.slice(0, i - n), ...rest.slice(i + 1)].join(' ').trim(); if (!thing || /(?<!\p{L})(?:tak|se|baad)(?!\p{L})/iu.test(thing)) return undefined;
      return { what: `${thing} ${does}`, when: /^tak$/i.test(rest[i]) ? { by: d.day } : { on: d.day } };
    }
  } return undefined;
}
/** Somebody wants to be reminded: a last day is enough for that, because it rings on it. */
const REMIND = /^(?:please )?remind me to |,? (?:mujhe )?yaad (?:dilana|dila dena|karwana|kara dena)$/i;
const FRONT = new RegExp(`^(${BY} (?:the )?[\\p{L}\\d]+(?: [\\p{L}\\d]+){0,3}?),? ((?:please )?(?:${DO}) .+)$`, 'iu');

/** Something to do, and until when, or on which day. Null: it is not surely one, and stays as it is. */
export function byDay(raw: string, today?: Day): Act | null {
  if (!today || !isRequest(raw) || raw.length > 140) return null; const all = raw.normalize('NFC').trim().replace(/\s+/g, ' ').replace(/[.!]+$/, '').replace(/,? (?:please|pls|plz)$/i, ''), asks = REMIND.test(all), t = all.replace(REMIND, ''), said = t.replace(LEAD, '').replace(/^(?:please|pls|plz) /i, '');
  const front = FRONT.exec(said), e = FIRST.test(said) ? ending(said, today) : front ? ending(`${front[2].replace(/^please /i, '')} ${front[1]}`, today) : undefined, h = e ? undefined : hindi(t, today), x = e ?? h; if (!x || !fine(x.what) || HEALS.test(t)) return null;
  // "Read the contract on Thursday" is as often what was done. A last day can only be ahead.
  if (e && (THING.test(e.what) || !/^\S+(?: (?:to|in|out|up|off|for))? \S/.test(e.what) || (/^read /i.test(e.what) && 'on' in e.when))) return null;
  if (asks && !('by' in x.when)) return null;                      // "Remind me on Thursday" wants an hour, and is asked for it
  const first = e && all !== said ? 1 : 0, what = first || front || h ? x.what[0].toUpperCase() + x.what.slice(1) : x.what;
  return act('task', { what, ...('by' in x.when ? { until: x.when.by } : { day: 'on' in x.when ? x.when.on : 'next-week' }) });
}
