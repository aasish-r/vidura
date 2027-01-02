// A record's name inside a sentence of ours. It stands apart from the rules that read a sentence, because the first day needs it and nothing else of them (docs/decisions/134-the-rules-come-after-the-first-day.md).

export const DOING = /^(call|phone|ring|buy|renew|fix|clean|wash|water|return|collect|pick|print|submit|repair|replace|prepare|pack|reply|apply|get|pay|book|text|send|order|finish|write|read|visit|meet|plan|move|take|order|book|check|file|post|make|cook|sort|learn|update|drink|eat|feed|lock|bring|carry|ask|tell) (?=\S)/i;
const NOUNS = /^(dentist|doctor|physio|haircut|gym|meeting|interview|exam|class|lesson|appointment|flight|train|review|passport|laundry|rent|run|walk|jog|swim|workout|standup|launch(?! (?:the|my|our|an?) ))\b/i;
/** Words that are as often a name: a book club, a call centre, the water tax, a check-up. They are something to do only where what follows is plainly what it is done to. */
const EITHER = /^(call|phone|ring|water|return|print|repair|book|text|order|plan|check|file|post|review|update)$/;
const DONE_TO = /^(?:the|an?|my|our|his|her|their|your|this|that|these|those|some|all|more|one|two|three|four|five|\d+|it|him|them|back|in|out|up|about|for|at|with|off|on|mum|mom|dad|papa|amma|mummy|grandma|grandpa|home|food|tea|coffee|dinner|lunch|milk|(?!\p{L}*ss\b)\p{Ll}{3,}s)(?!\p{L})/u, SOMEBODY = /^(call|phone|ring|text)$/;
/** A thing's name inside a sentence. A title is a label, not a word: "Review: Q4 plan" is "the review", "Call Amma" is "calling Amma", "Dentist" is "the dentist". */
export function inSentence(name: string, article: 'the' | 'one' = 'the'): string {
  const n = name.trim(), kind = /^(\p{L}+): /u.exec(n); if (kind) return `${article} ${kind[1].toLowerCase()}`;
  if (/^do not /i.test(n)) return `“${n}”`;
  if (/^review (?:the|an?|my|our|his|her|their|this|that|these|those) /i.test(n)) return `reviewing${n.slice(6)}`;   // else it was "the review the plan"
  const first = DOING.exec(n)?.[1].toLowerCase(), next = first ? n.slice(first.length).trimStart() : '', verb = first && EITHER.test(first) && !DONE_TO.test(next) && !(SOMEBODY.test(first) && /^\p{Lu}/u.test(next)) ? undefined : first; if (first && !verb) return n; if (verb) return `${/^(get|submit|plan)$/.test(verb) ? verb + verb.at(-1) : verb.replace(/e$/, '')}ing${n.slice(verb.length)}`;
  return NOUNS.test(n) ? `the ${n.charAt(0).toLowerCase()}${n.slice(1)}` : n;
}
