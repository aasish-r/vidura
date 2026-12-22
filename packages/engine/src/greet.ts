// What somebody says when they are asked how they want to be addressed.
import { addressAsked, danger } from '@vidura/assistant';
import { upper } from './format.ts';

/** "Meera", "madam please", "my name is Meera", "nothing at all". Undefined: not an answer to how they want to be addressed, so it is a sentence like any other. */
export function addressIn(text: string): string | undefined {
  if (text.length > 200) return undefined;                                                          // nobody is called that
  const t = text.trim().replace(/\s+/g, ' ').replace(/[.!।]+$/, ''); if (!t || danger(t)) return undefined;
  const asked = addressAsked(t); if (asked !== undefined) return asked;
  const s = t.toLowerCase().replace(/,? (please|pls|ji)$/, '').replace(/[’‘]/g, "'");
  if (/^(no|none|nothing|neither|neither of them|nothing at all|no thanks|no thank you|not at all|skip|skip it|whatever|anything|any|you choose|up to you|as you like|it does(n't| not) matter|i don't (mind|care)|kuch nahi|kuchh nahi|kuch bhi nahi|rehne do)$/.test(s)) return '';
  const title = s.match(/^(?:as |just |by )?(sir|madam|ma'?am)$/); if (title) return title[1] === 'maam' ? "ma'am" : title[1];
  const name = t.match(/^(?:(?:my name is|my name's|i am|i'm|it is|it's|this is|mera naam|by my name|just|as|by) )?([\p{L}\p{M}][\p{L}\p{M}.'’-]*(?: [\p{L}\p{M}][\p{L}\p{M}.'’-]*){0,2})(?: hai)?$/iu)?.[1];
  // Up to three words that are nothing but a name. Anything with a verb, a day or a greeting in it is a sentence.
  return name && name.length <= 30 && !/\b(hi|hello|hey|namaste|what|who|how|why|when|where|which|can|could|should|will|do|does|is|are|the|a|an|and|or|to|for|my|me|you|i|it|at|on|in|of|with|by|from|today|tonight|tomorrow|yesterday|now|call|buy|pay|paid|remind|plan|count|save|slept|undo|help|note|lunch|dinner|breakfast|dentist|doctor|meeting|test|ok|okay|yes|please|\p{L}+day)\b/iu.test(name) ? upper(name) : undefined;
}
