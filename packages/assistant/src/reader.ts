// The on-device reader: no model, no network. It returns the shape the model returns, or null when it is not sure.
//   command: the whole sentence is one of a closed list. Safe to act on at once, online or not.
//   pattern: a shape such as "lunch 400". Used only when the model cannot be reached, marked "as heard", and read again later,
//            because shapes are fooled by sentences nobody thought of (evals/assistant/traps.txt).
import { fold } from '@vidura/core';
import { act, type Act, type Reading } from './acts.ts';
import { parseAmount } from './amounts.ts';

/** Things only the app can open or start. The engine turns each into a page or a command. */
export type Opens = 'could' | 'leaves' | 'known' | 'export' | 'forgetEverything' | 'person';
export interface Read extends Reading { tier: 'command' | 'pattern'; opens?: Opens; address?: string }

const command = (a: Act | null, more: Partial<Read> = {}): Read => ({ acts: a ? [a] : [], unsure: 'none', tier: 'command', ...more });

// ---- Commands

const COMMANDS: [RegExp, () => Read][] = [
  [/^(undo|undo (that|it|this|all|all of it|the last one)|put it back|take (that|it) back|wapas kar(o| do)|pehle jaisa kar do)$/, () => command(act('undo'))],
  [/^(what now|what next|what should i do( now)?|now what|ab kya|ab kya karu+n?|abhi kya karu+n?|kya karu+n? ab)$/, () => command(act('plan_now'))],
  [/^(plan|re-?plan|place) (my |the |this )?week$|^place them$|^(mera )?hafta plan kar(o| do)$/, () => command(act('plan_week', { day: 'this-week' }))],
  [/^(plan|re-?plan) (my )?next week$/, () => command(act('plan_week', { day: 'next-week' }))],
  [/^(plan|re-?plan) (my |the |rest of |the rest of )*(today|evening|day)$|^aaj ka (din |baaki din )?plan kar(o| do)$/, () => command(act('plan_day', { day: 'today' }))],
  [/^(plan|re-?plan) tomorrow$|^kal ka (din )?plan kar(o| do)$/, () => command(act('plan_day', { day: 'tomorrow' }))],
  [/^(what can (you|i) do|help|help me|what can i (say|ask)|kya kar sakte ho|tum kya karte ho)$/, () => command(act('help'), { opens: 'could' })],
  [/^what do you know about me$|^mere baare? mein kya jaante ho$/, () => command(act('ask_known'), { opens: 'known' })],
  [/^(what leaves (this|my) phone( and when)?|what do you send|who can read (this|my (words|records)))$/, () => command(act('help', { what: 'leaves' }), { opens: 'leaves' })],
  [/^(give me everything|export (everything|my (data|records))|download (everything|my (data|records)))$/, () => command(act('help', { what: 'export' }), { opens: 'export' })],
  [/^(forget everything|delete everything|delete my (account|data|records)|erase everything)$/, () => command(act('help', { what: 'forget' }), { opens: 'forgetEverything' })],
  [/^(are you|is this) (an? )?(ai|human|bot|robot|real( person)?|person|machine|program)$/, () => command(act('help', { what: 'ai' }))],
];

/** "Call me Kaku", "stop calling me madam". Empty: no address at all. undefined: the sentence is not about that. */
export function addressAsked(text: string, name = ''): string | undefined {
  const t = text.trim().replace(/[.!]+$/, ''), s = t.toLowerCase();
  if (/^(please )?(don'?t|dont|stop|do not|never) call(ing)? me (sir|madam|ma'?am|anything|that)( please)?$|^(mujhe )?(sir|madam) mat (bolo|kaho|bulao)$/.test(s)) return '';
  if (/^(please )?(call|address) me by (my )?(first )?name(,? (not|instead of) (sir|madam))?( please)?$/.test(s)) return name;
  const m = t.match(/^(?:please )?(?:just )?call me ([\p{L}\p{M}][\p{L}\p{M}.' -]{0,24}?)(?:,? (?:please|from now on|instead))?$/iu); if (!m) return undefined;
  if (/^(an?|the|at|back|when|later|if|on|in|after|before|tomorrow|today|tonight|once|again|crazy|old|stupid|by|to|about|for|and|or|every|mon|tue|wed|thu|fri|sat|sun)\b/i.test(m[1]) || m[1].split(' ').length > 3) return undefined;
  return /^(nothing|nothing at all)$/i.test(m[1]) ? '' : m[1].trim();
}

// ---- Patterns

const AMOUNT = String.raw`(?:₹|rs\.? ?|€|£|\$|ksh ?)?\d[\d,]*(?:\.\d+)?(?: ?(?:k|lakh|lac|crore|hazaar|hazar|thousand))?(?: ?[x×*] ?\d+)?(?: ?(?:rupees?|rs|euros?|pounds?))?`;
const WEEKDAY = '(?:mon|tues|wednes|thurs|fri|satur|sun)day';
const day = (s: string): string | null => {
  const t = s.trim(); if (/^(today|tonight|aaj)$/.test(t)) return 'today'; if (/^(tomorrow|tmrw|tmw)$/.test(t)) return 'tomorrow';
  const m = t.match(new RegExp(`^(?:on |this )?(next )?(${WEEKDAY})$`)); return m ? (m[1] ? 'next-' : '') + m[2].slice(0, 3) : null;
};
const clock = (s: string): string | null => { const m = s.trim().match(/^(\d{1,2})(?::(\d{2}))? ?(am|pm)$/); return m && +m[1] <= 12 ? `${String((+m[1] % 12) + (m[3] === 'pm' ? 12 : 0)).padStart(2, '0')}:${m[2] ?? '00'}` : null; };
/** A sentence that asks, doubts, joins, refuses or shares is not for a pattern. */
const HARD = /\?|\b(should|can i|could|would|worth|ok(?:ay)? if|and|aur|but|lekin|not|no|nahi|nahin|if|half|split|owes?|owe|udhaar|back|refund\w*|except|instead|maybe|shayad|kal|parso|for me|gift)\b|[;'"“‘]/i;
/** Words that make a figure about when, how many or whom. */
const LOOSE = /\b(at|in|by|on|to|from|with \d|last|yesterday|ago|night|morning|week|month|year|hours?|minutes?|mins|us|people|share|returned?|each|per|number|litres?|kg|am|pm|or|when|until|unless|after|before|then|him|her|it|this|that|them|everything|all|i|we|he|she|they|will|bill was)\b/i;
const SPENDS = /\b(breakfast|lunch|dinner|chai|tea|coffee|auto|cab|taxi|uber|ola|petrol|diesel|groceries|sabzi|vegetables|doodh|milk|snacks|parking|metro|bus|medicines|haircut|swiggy|zomato)\b/;
/** "Chai 2", "Haircut 7", "Bus 15": a small bare number is as likely a count, an hour or a route. */
const SMALL = 2000;
const NOT_MONEY = /\b(weight|bp|slept|sleep|ran|walked|run|gym|flat|room|meeting|call|dentist|train|bus no|pnr|salary|refund|received|got|got paid|came)\b/;
const PAID = /\b(paid|spent|spend|bought|cost|diye|diya|kharch|kharcha|lagaye|lage)\b/i;

const spend = (amount: string, what: string) => (parseAmount(amount) && !LOOSE.test(what) ? act('spend', { what: what.trim(), amount: amount.trim(), day: 'today' }) : null);
const dayTime = (s: string): Partial<Act> | null => {
  const d = day(s); if (d) return { day: d };
  const m = s.match(/^(.+?)(?: at|,)? (\d{1,2}(?::\d{2})? ?(?:am|pm))$/), a = m && day(m[1]), c = m && clock(m[2]); return a && c ? { day: a, time: c } : null;
};
function task(rest: string): Act | null {
  const m = rest.match(/^(.+?) ((?:on |next |this )?\w+(?:(?: at|,)? \d{1,2}(?::\d{2})? ?(?:am|pm))?)$/), w = m && dayTime(m[2]);
  if (m && w) return act('task', { what: m[1], ...w });
  return /\b(morning|evening|night|week|month|year|every|daily|before|after|by|when|if|unless|until|at \d|the \d|\d+(?:st|nd|rd|th)|(?:mon|tue|wed|thu|fri|sat|sun)\w*day)\b/.test(rest) ? null : act('task', { what: rest });
}
/** "Done with ..." and "Move ..." count only when exactly one open thing holds all the words. */
const only = (what: string, open: string[]): boolean => {
  const w = what.split(/\W+/).filter((x) => x.length > 2).map(fold); return w.length > 0 && open.filter((o) => { const all = o.split(/\W+/).map(fold); return w.every((x) => all.includes(x)); }).length === 1;
};
function pattern(raw: string, open: string[]): Act | null {
  const t = raw.trim().replace(/\s+/g, ' ').replace(/[.!]+$/, ''), s = t.toLowerCase(); let m: RegExpMatchArray | null; const is = (re: string | RegExp) => (m = s.match(re instanceof RegExp ? re : new RegExp(re, 'u')));
  if (HARD.test(t)) return null;
  if (is(`^(?:paid|spent) (${AMOUNT}) (?:for|on|at) (?:the |a |my )?(.{2,40})$`)) return spend(m![1], m![2]);
  if (is(`^(?:paid|spent) (${AMOUNT})$`)) return spend(m![1], '');
  if (is(`^(?:paid|spent) (?:for )?(?:the |a |my )?([a-z][a-z ]{1,30}?) (${AMOUNT})(?: in cash| cash)?$`)) return spend(m![2], m![1]);
  if (is(`^([\\p{L}][\\p{L} ]{1,40}?),? (?:ke |ka |ki |was |pe |par )?(${AMOUNT})(?: diye| diya| kharch(?: kiye| hue| ho gaye)?| lage| rupaye diye)?$`) && (PAID.test(s) || /,/.test(t) || SPENDS.test(m![1])) && !NOT_MONEY.test(m![1]) && (PAID.test(s) || (parseAmount(m![2])?.minor ?? 0) >= SMALL)) return spend(m![2], m![1].replace(/^aaj /, ''));
  if (is(/^(?:remind me to|yaad dilana) (?!never|not)(.{3,60})$/)) return task(m![1]);
  if (is(/^(?:move|shift|push) (?:the |my )?(.{2,40}?) to (.{3,30})$/)) { const w = only(m![1], open) && dayTime(m![2]); return w ? act('move', { what: m![1], ...w }) : null; }
  if (is(/^(?:done with|finished|completed) (?:the |my )?(.{2,40})$/)) return only(m![1], open) ? act('done', { what: m![1] }) : null;
  if (is(/^(?:weight|weighed) (\d{2,3}(?:\.\d)?)(?: ?kg)?(?: this morning| today)?$/)) return act('log', { what: 'weight', amount: m![1], day: 'today' });
  if (is(/^(ran|walked) (\d{1,3}(?:\.\d{1,2})? ?km)$/)) return act('log', { what: m![1] === 'ran' ? 'run' : 'walk', amount: m![2], day: 'today' });
  if (is(/^(?:took (?:the|my) (?:tablet|medicine|pill)|dawai (?:le li|kha li))$/)) return act('log', { what: 'tablet', day: 'today' });
  return null;
}

/** `open`: titles of open things on this phone. Danger, sealed numbers and advice are looked for before this is called. */
export function read(raw: string, o: { open?: string[]; name?: string } = {}): Read | null {
  const open = o.open ?? [], s = raw.trim().toLowerCase().replace(/\s+/g, ' ').replace(/[.!?]+$/, '').replace(/^(hey |ok |okay )?vidura,? /, '');
  for (const [re, make] of COMMANDS) if (re.test(s)) return make();
  const address = addressAsked(raw, o.name); if (address !== undefined) return command(null, { address });
  const about = s.match(/^what did i say about (?:the |my )?(.{2,40}?)$/); if (about && !LOOSE.test(about[1])) return command(act('ask_words', { what: about[1] }));
  if (/^(add|invite|share (this |it )?with) (my )?(wife|husband|partner|mother|father|mom|mum|dad|brother|sister|family|[\p{Lu}][\p{Ll}]+)$/u.test(raw.trim().replace(/[.!]+$/, '').replace(/^Add/, 'add').replace(/^Invite/, 'invite').replace(/^Share/, 'share'))) return command(act('cannot', { what: 'share' }));
  const whole = pattern(raw, open); if (whole) return { acts: [whole], unsure: 'none', tier: 'pattern' };
  // "Lunch 240, auto 80, remind me to call the plumber": several sentences, each of which must be sure on its own.
  const parts = raw.split(/,\s*(?:and |aur )?(?!\d)|;\s*/i).filter((x) => x.trim()); if (parts.length < 2 || parts.length > 6) return null;
  const all = parts.map((x) => pattern(x, open)); return all.every((x) => x !== null) ? { acts: all as Act[], unsure: 'none', tier: 'pattern' } : null;
}
