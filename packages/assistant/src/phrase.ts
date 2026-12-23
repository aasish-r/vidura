// A record's name inside a sentence of ours. It stands apart from the rules that read a sentence, because the first day needs it and nothing else of them (docs/decisions/134-the-rules-come-after-the-first-day.md).

const DOING = /^(call|phone|ring|buy|renew|fix|clean|wash|water|return|collect|pick|print|submit|repair|replace|prepare|pack|reply|apply|get|pay|book|text|send|order|finish|write|read|visit|meet|plan|move|take|order|book|check|file|post|make|cook|sort|learn|update) (?=\S)/i;
const NOUNS = /^(dentist|doctor|physio|haircut|gym|meeting|interview|exam|class|lesson|appointment|flight|train|review|passport|laundry|rent|run|walk|jog|swim|workout|standup)\b/i;
/** A thing's name inside a sentence. A title is a label, not a word: "Review: Q4 plan" is "the review", "Call Amma" is "calling Amma", "Dentist" is "the dentist". */
export function inSentence(name: string, article: 'the' | 'one' = 'the'): string {
  const n = name.trim(), kind = /^(\p{L}+): /u.exec(n); if (kind) return `${article} ${kind[1].toLowerCase()}`;
  if (/^do not /i.test(n)) return `“${n}”`;
  const verb = DOING.exec(n)?.[1].toLowerCase(); if (verb) return `${/^(get|submit|plan)$/.test(verb) ? verb + verb.at(-1) : verb.replace(/e$/, '')}ing${n.slice(verb.length)}`;
  return NOUNS.test(n) ? `the ${n.charAt(0).toLowerCase()}${n.slice(1)}` : n;
}
