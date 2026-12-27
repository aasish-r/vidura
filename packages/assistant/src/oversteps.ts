/** What a line that a model wrote may not say. Fetched with what checks a written line: an opening writes none. */
import { latin } from '@vidura/core';

const norm = (s: string) => latin(s).toLowerCase().replace(/[’‘]/g, "'").replace(/\b(?:shd|shld|shuld|shoud)\b/g, 'should').replace(/\s+/g, ' ');
const REMEDY = 'tablets?|pills?|medicines?|medication|meds|dose|doses|dosage|syrup|antibiotics?|painkillers?|insulin|injection|inhaler|drops|paracetamol|ibuprofen|aspirin|crocin|dolo|combiflam|calpol|tylenol|advil|metformin|thyroxine|statins?|steroids?|antacid|supplements?|dawa+i?|dawaiyan|goli|goliyan|dava+i?|pastillas?|remedio|remédio|comprimidos?|medicina|dawa|maathirai|mathirai|marundhu';

/** In a line a model wrote: advice, a verdict on a body, a forecast. English, and Hindi in Latin letters. */
export function oversteps(line: string): string | null {
  const s = norm(line);
  if (/\b(you should|you must|you need to|you ought|i recommend|i suggest|i advise|i would (go|stay|buy|take|skip)|better to|best to|go for it|treat yourself|you deserve|aapko .{0,30}chahiye|behtar (hoga|hai)|mat (karo|kijiye|jaiye|lijiye)|kar lijiye|le lijiye|zaroor)\b/.test(s)) return 'tells them what to do';
  // An order stands at the head of a sentence. "Can somebody at the school make sure he is safe" is a question.
  if (/(?:^|[.,:?] ?|\b(?:and|but|so|then|you) )(?:please )?(?:try to|make sure|consider)\b/.test(s)) return 'tells them what to do';
  if (/\b(normal|healthy|unhealthy|improv\w+|worsen\w*|easing|getting (better|worse)|too (high|low)|high side|low side|concerning|worrying|nothing to worry|see a doctor|badhiya|kharab)\b/.test(s)) return 'judges a reading';
  if (new RegExp(`\\b(take|skip|stop|increase|reduce)\\b[^.]{0,20}\\b(${REMEDY})\\b`).test(s)) return 'speaks about a medicine';
  if (/\b(you will (probably|likely)|likely to|probably|at this rate|on track|expect(ed)? to|forecast|predict\w*|shayad)\b/.test(s)) return 'forecasts';
  if (/\b(great|well done|good job|congrat\w*|proud|amazing|awesome|nice work|keep it up|unfortunately|only a matter|shabash|bahut accha)\b/.test(s)) return 'praises or pities';
  if (/\byou (have )?(failed|missed|put (it|this) off|overspent|slipped|wasted|forgot)\b/.test(s)) return 'speaks about the person';
  return null;
}
