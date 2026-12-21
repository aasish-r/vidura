// The on-device reader: no model, no network. Returns the same shape the model returns, or null ("not sure").
// tier "command": the whole sentence is one of a closed list. Safe to act on at once, online or not.
// tier "pattern": a shape such as "lunch 400". Used only when the relay cannot be reached, and read again by the
//   model when it can, because shapes are fooled by sentences nobody thought of (see traps.txt and traps-2.txt).
import { parseAmount } from './amounts.mjs';
import { sealed } from './mask.mjs';
const act = (d, o = {}) => ({ do: d, what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...o });
const ok = (...acts) => ({ acts, unsure: 'none', ask: '' });
const AMT = String.raw`(?:₹|rs\.? ?)?\d[\d,]*(?:\.\d+)?(?: ?(?:k|lakh|lac|crore|hazaar|hazar|thousand))?(?: ?[x×*] ?\d+)?(?: ?(?:rupees?|rs))?`;
const DAY = [[/^(?:today|tonight|aaj)$/, 'today'], [/^(?:tomorrow|tmrw|tmw)$/, 'tomorrow'], [/^(?:on |this )?((?:mon|tues|wednes|thurs|fri|satur|sun)day)$/, m => m[1].slice(0, 3)], [/^next ((?:mon|tues|wednes|thurs|fri|satur|sun)day)$/, m => 'next-' + m[1].slice(0, 3)]];
const day = s => { for (const [re, v] of DAY) { const m = s.trim().match(re); if (m) return typeof v === 'string' ? v : v(m); } return null; };
const clock = s => { const m = s.trim().match(/^(\d{1,2})(?::(\d{2}))? ?(am|pm)$/); if (!m) return null; let h = +m[1] % 12; if (m[3] === 'pm') h += 12; return `${String(h).padStart(2, '0')}:${m[2] || '00'}`; };
// A sentence that asks, doubts, joins or refuses is not for a pattern.
const HARD = /\?|\b(should|can i|could|would|worth|ok(?:ay)? if|and|aur|but|lekin|not|no|nahi|nahin|if|half|split|owes?|owe|udhaar|back|refund|except|instead|maybe|shayad|kal|parso|for me|gift)\b|[;'"“‘]/i;
const MONEY_WORD = /\b(paid|spent|spend|bought|cost|diye|diya|kharch|kharcha|lagaye|lage)\b/i;

// Words that mean the sentence is about when, how many or whom. A pattern that meets one steps aside.
const LOOSE = /\b(at|in|by|on|to|from|with \d|last|yesterday|ago|night|morning|week|month|year|hours?|minutes?|mins|us|people|share|returned?|each|per|number|litres?|kg|am|pm|or|when|until|unless|after|before|then|him|her|it|this|that|them|everything|all)\b/i;
// `open` is the list of open things on this phone. "Done with ..." and "Move ..." count only if exactly one matches.
const only = (what, open) => { const w = what.split(/\W+/).filter(x => x.length > 2); return open.filter(o => w.length && w.every(x => o.toLowerCase().split(/\W+/).includes(x))).length === 1; };

export function read(raw, { open = [] } = {}) {
  const whole = one(raw, open);
  if (whole) return { ...whole, tier: whole.local || whole.acts.every(a => COMMAND.test(a.do)) ? 'command' : 'pattern' };
  // "Lunch 240, auto 80, and remind me to call the plumber": several sentences, each of which must be sure on its own.
  const parts = raw.split(/,\s*(?:and |aur )?(?!\d)|;\s*/i).filter(x => x.trim());
  if (parts.length < 2 || parts.length > 6) return null;
  const all = parts.map(x => one(x, open));
  if (all.some(x => !x || x.local || x.acts.some(a => /^(undo|care|plan_|ask_|help)/.test(a.do)))) return null;
  return { ...ok(...all.flatMap(x => x.acts)), tier: 'pattern' };
}
const COMMAND = /^(undo|care|plan_now|plan_day|plan_week|help|ask_known|ask_words)$/;
function one(raw, open) {
  if (sealed(raw).length) return { local: 'seal', acts: [], unsure: 'none', ask: '' };
  const t = raw.trim().replace(/\s+/g, ' ').replace(/[.!]+$/, ''), s = t.toLowerCase();
  if (/\b(no point in (?:going on|living)|kill myself|end my life|want to die|don'?t want to live|suicid\w*|jeene ka mann nahi|mar jaana|marna chahta|marna chahti)\b/.test(s)) return ok(act('care'));
  if (/^(undo|undo (that|it|all|all of it|all six)|put it back|wapas karo)$/.test(s)) return ok(act('undo'));
  if (/^(what now|what next|what should i do now|ab kya|ab kya karu[n]?|abhi kya karu[n]?)\??$/.test(s)) return ok(act('plan_now'));
  if (/^(plan|re-?plan|place) (my |the |this |next )?week\??$/.test(s)) return ok(act('plan_week', { day: /next/.test(s) ? 'next-week' : 'this-week' }));
  let m = s.match(/^(?:plan|re-?plan) (?:my |the |rest of )?(today|tomorrow|evening|day)$/);
  if (m) return ok(act('plan_day', { day: m[1] === 'tomorrow' ? 'tomorrow' : 'today' }));
  if (/^(what can you do|help|kya kar sakte ho)\??$/.test(s)) return ok(act('help'));
  if (/^what do you know about me\??$/.test(s)) return ok(act('ask_known'));
  m = s.match(/^what did i say about (?:the |my )?(.{2,40}?)\??$/);
  if (m) return LOOSE.test(m[1]) ? null : ok(act('ask_words', { what: m[1] }));
  if (HARD.test(t)) return null;

  // Money. "Paid 600 for dinner", "Lunch, 400", "auto ke 120 diye"
  m = s.match(new RegExp(`^(?:paid|spent) (${AMT}) (?:for|on|at) (?:the |a |my )?(.{2,40})$`));
  if (m) return spend(m[1], m[2]);
  m = s.match(new RegExp(`^(?:paid|spent) (${AMT})$`)); if (m) return spend(m[1], '');
  m = s.match(new RegExp(`^(?:paid|spent) (?:for )?(?:the |a |my )?([a-z][a-z ]{1,30}?) (${AMT})(?: in cash| cash)?$`)); if (m) return spend(m[2], m[1]);
  m = s.match(new RegExp(`^([\\p{L}][\\p{L} ]{1,40}?),? (?:ke |ka |ki |was |pe |par )?(${AMT})(?: diye| diya| kharch(?: kiye| hue| ho gaye)?| lage| rupaye diye)?$`, 'u'));
  if (m && (MONEY_WORD.test(s) || /,/.test(t) || SPENDS.test(m[1])) && !NOT_MONEY.test(m[1])) return spend(m[2], m[1].replace(/^aaj /, ''));

  // Tasks and moves
  m = s.match(/^(?:remind me to|yaad dilana) (?!never|not)(.{3,60})$/); if (m) return withDay('task', m[1]);
  m = s.match(/^(?:move|shift|push) (?:the |my )?(.{2,40}?) to (.{3,30})$/);
  if (m && only(m[1], open)) { const w = dayTime(m[2]); return w ? ok(act('move', { what: m[1], ...w })) : null; }
  m = s.match(/^(?:done with|finished|completed) (?:the |my )?(.{2,40})$/); if (m) return only(m[1], open) ? ok(act('done', { what: m[1] })) : null;
  m = s.match(/^(?:weight|weighed) (\d{2,3}(?:\.\d)?)(?: ?kg)?(?: this morning| today)?$/); if (m) return ok(act('log', { what: 'weight', amount: m[1], day: 'today' }));
  m = s.match(/^(?:ran|walked) (\d{1,3}(?:\.\d{1,2})?) ?km$/); if (m) return ok(act('log', { what: s.startsWith('ran') ? 'run' : 'walk', amount: m[1], day: 'today' }));
  if (/^(?:took (?:the|my) (?:tablet|medicine|pill)|dawai (?:le li|kha li))$/.test(s)) return ok(act('log', { what: 'tablet', day: 'today' }));
  return null;
}
const SPENDS = /\b(breakfast|lunch|dinner|chai|tea|coffee|auto|cab|taxi|uber|ola|petrol|diesel|groceries|sabzi|vegetables|doodh|milk|snacks|parking|metro|bus|medicines|haircut|swiggy|zomato)\b/;
const NOT_MONEY = /\b(weight|bp|slept|sleep|ran|walked|run|gym|flat|room|meeting|call|dentist|train|bus no|pnr|salary|refund|received|got|got paid|came)\b/;
function spend(a, what) { return parseAmount(a) && !LOOSE.test(what) ? ok(act('spend', { what: what.trim(), amount: a.trim(), day: 'today' })) : null; }
function dayTime(s) { const d = day(s); if (d) return { day: d }; const m = s.match(/^(.+?)(?: at|,)? (\d{1,2}(?::\d{2})? ?(?:am|pm))$/); if (m) { const a = day(m[1]), c = clock(m[2]); if (a && c) return { day: a, time: c }; } return null; }
function withDay(d, rest) {
  const m = rest.match(/^(.+?) ((?:on |next |this )?\w+(?:(?: at|,)? \d{1,2}(?::\d{2})? ?(?:am|pm))?)$/), w = m && dayTime(m[2]);
  if (w) return ok(act(d, { what: m[1], ...w }));
  if (/\b(morning|evening|night|week|month|year|every|daily|before|after|by|when|if|unless|until|at \d|the \d|\d+(?:st|nd|rd|th)|mon|tue|wed|thu|fri|sat|sun\w*day)\b/.test(rest)) return null; // time words it cannot place
  return ok(act(d, { what: rest }));
}
