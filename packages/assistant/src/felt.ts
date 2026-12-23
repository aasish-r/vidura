// What somebody tells about their own body beside a report: that they were tired, that tests were done, that they want to follow their health. None of it is a thing to do, and none of it is an appointment of today.
// Read here, without a model, and only when every part of the sentence is understood. Danger was looked for before this, and wins.
import { act, isWrite, type Reading } from './acts.ts';

/** `felt`: how they say it counts, as the name of a line. `tested`: tests were done. `health`: they want to follow it. */
export interface Told { felt?: string; tested?: true; health?: true; report?: true }
const SO = '(?:(?:so|very|really|always|a bit|a little|quite|too|pretty|just|constantly|often|kind of|all|bahut|bohot|kaafi|thod[ai]|zyada|chala|baaga) )*', WHEN = '(?: (?:all the time|all day|lately|recently|these days|those days|for (?:some |a few |\\w+ )?(?:days|weeks|months)|for a while|since \\w+|today|yesterday|this week|last week|last month|again|sometimes|every day|now|aajkal|aaj ?kal|kuch din(?:on)? se|roz))*';
/** In English, Hindi in Latin letters and in its own, Telugu in both. No native speaker has read the rows that are not English. */
const FEELINGS: [name: string, en: string, other: RegExp][] = [
  ['Tired days', 'tired|exhausted|worn out|fatigued|drained|sleepy|low on energy|without energy|fatigue|tiredness', /\b(?:thak(?:a|i|e|aa|an|aan|aavat|avat)?|thakan|thakaan|alasat[ae]|alasipo\w*|neerasam\w*)\b|थक|थकान|थकावट|అలస|నీరస/iu],
  ['Weak days', 'weak|weakness|feeble', /\b(?:kamzor[i]?|kamjor[i]?|weakness|balaheen\w*)\b|कमज़ोर|कमजोर|బలహీన/iu],
  ['Dizzy days', 'dizzy|light-?headed|giddy|dizziness|giddiness', /\b(?:chakkar|kallu tirug\w*|kallu thirug\w*)\b|चक्कर|కళ్ళు తిరు|కళ్లు తిరు|తల తిరు/iu],
  ['Breathless days', 'breathless|short of breath|out of breath', /\bsaans (?:phool|ful)\w*|सांस फूल|साँस फूल|ఆయాసం/iu],
];
const FELT = FEELINGS.map(([name, en, other]) => [name, new RegExp(`^(?:because |as |since )?(?:i(?:'m| am| was|'ve been| have been| had been| feel| felt| keep feeling| kept feeling| get| got|'ve felt| have felt)|been|feeling|felt|was|always)(?: feeling)? ${SO}(?:${en})${WHEN}$`, 'i'), other] as const);
/** The other languages say it with an ending: "thak gaya tha", "thakan rehti hai". Anything longer than this is about something else too. */
const SHORT = 9;
const TESTED = [/^(?:i |we |i've |i have |they |the doctor )?(?:had|got|did|have|took|went (?:for|to get)|gave|done|ordered) ?(?:had |got |done |taken )?(?:(?:some|a|an|my|the|few|these|all|full|routine|blood|lab|health|medical|body|other|more) )*(?:tests?|check-?ups?|blood ?work|labs|tests done|samples?)(?: (?:done|made|taken|today|yesterday|last week|this week|this morning|for it|as well|too))*$/i, /^(?:maine |humne |mera |meri |mere |to |toh |phir |kuch |sab )*(?:blood |lab |health )*(?:tests?|jaanch|janch|check-?up|khoon ki jaanch)(?: (?:bhi|sab))? (?:kara\w*|karwa\w*|kiy[ae]|hu[aei]|liy[ae]|ho ga\w+|di\w*)(?: (?:the|tha|thi|hai|hain|liye|liya))*$/i, /(?:टेस्ट|जांच|जाँच|चेकअप).{0,14}(?:कर|हु|हो ग|दि)/u, /(?:టెస్ట్|పరీక్ష|చెకప్).{0,16}(?:చేయించ|చేసు|జరిగ|ఇచ్చ)/u, /^(?:nenu |konni |blood )*(?:tests?|pareeksha\w*) (?:cheyinch\w*|chesuk\w*)$/i];
const HEALTH = [/^(?:let'?s|let us|please|can (?:you|we)|could you|i(?:'d| would)? (?:want|like|wish) to|i wanna|help me(?: to)?|start(?: to)?|and|now|we should|time to|going to|i'll|i will)?(?: (?:please|start|begin|now|also|to))* ?(?:track|tracking|follow|following|keep (?:track of|an eye on)|watch|monitor|monitoring|look after|record) (?:of )?(?:my |our )?(?:own )?health(?: (?:now|better|from now on|please|here|with you|from today))*$/i, /^(?:chalo |ab |please )*(?:meri |apni |mera )?(?:sehat|health|tabiyat)(?: (?:ko|ka|ki|par|pe))? ?(?:track|nazar|dhyan|hisaab|follow|record)?\w* ?(?:kar\w*|rakh\w*)(?: (?:hai|hain|chahta|chahti|hoon|do|lo))*$/i, /(?:सेहत|स्वास्थ्य|हेल्थ).{0,20}(?:ट्रैक|नज़र|नजर|ध्यान|हिसाब)/u, /ఆరోగ్య.{0,20}(?:ట్రాక్|గమని|చూసు)/u, /^(?:naa |na )(?:arogyam|aarogyam|health)\w* (?:track|gamanin|choosu|chusu)\w*(?: \w+)?$/i];
const REPORT = [/^(?:and )?(?:here(?:'s| is| are)|this is|these are|see|attached is|i(?:'ve| have) attached|take|look at|check|please see|please read|read)(?: (?:the|my|a))? (?:(?:lab|blood|test|medical) )*(?:reports?|results?|tests?|pdf|papers?|file)(?: (?:please|for you|of it|from the lab))*$/i, /^(?:the |my )?(?:(?:lab|blood|test) )*(?:report|results?)(?: is| are)? (?:here|attached|in|came|with this)(?: today)?$/i, /^(?:yeh?|ye|yah) (?:rahi |raha |hai |meri |mera )*(?:report|result)\w*(?: hai)?$/i, /^(?:यह|ये).{0,12}रिपोर्ट/u, /^ఇది.{0,14}రిపోర్ట్/u];
const PARTS = /\s*[.,;!?।]+\s+|\s*[.,;!?।]+$|\s+(?:and so|so|and then|and|then|because|therefore|aur|isliye|is liye|toh|to phir|kyunki|इसलिए|और|तो|కాబట్టి|అందుకే|andukani|anduke|kabatti)\s+/iu;

/** What a part may begin with and that says nothing. */
const LEAD = /^(?:(?:so|and so|and|then|because|aur|to|toh|phir|isliye|is liye|kyunki|andukani|anduke|kabatti|ok|okay|hi|hello|vidura)[, ]+|(?:इसलिए|और|तो|क्योंकि|కాబట్టి|అందుకే|మరియు)[, ]*)+/iu;
const partsOf = (said: string): string[] => said.trim().replace(/[’‘]/g, "'").replace(/\s+/g, ' ').split(PARTS).map((p) => p.replace(LEAD, '').trim()).filter(Boolean);
/** Undefined: something in it is not of this kind, and the sentence goes its usual way. */
export function bodyTold(said: string): Told | undefined {
  const text = said.trim().replace(/[’‘]/g, "'").replace(/\s+/g, ' '); if (!text || text.length > 240) return undefined;
  const parts = partsOf(text).filter((p) => !/^(?:so|and|please|ok|okay|thanks|thank you|hi|hello|vidura)$/i.test(p)); if (!parts.length || parts.length > 6) return undefined;
  const out: Told = {};
  for (const p of parts) {
    const felt = feeling(p); if (HEALTH.some((re) => re.test(p))) out.health = true; else if (REPORT.some((re) => re.test(p))) out.report = true; else if (TESTED.some((re) => re.test(p))) out.tested = true; else if (felt) out.felt ??= felt; else return undefined;
  }
  return out.report && !out.felt && !out.tested && !out.health ? undefined : out;
}
/** A feeling, told. "I am tired of waiting" is none: something is meant by it. */
export function feeling(part: string): string | undefined {
  for (const [name, en, other] of FELT) if (en.test(part) || (other.test(part) && part.split(' ').length <= SHORT && !/\b(?:se thak|of|from)\b/i.test(part) && !/[?？]/.test(part))) return name; return undefined;
}

const BARE = new RegExp(`^(?:(?:i )?(?:feeling|felt|feel|being|was|am) )?${SO}(?:${FEELINGS.map((f) => f[1]).join('|')})(?: days?)?$`, 'i'), TESTS = /^(?:(?:some|a|the|had|did|get|got|do|my) )*(?:(?:medical|blood|lab|health) )*(?:tests?|check-?ups?|blood ?work|tests done)(?: done)?$/i, ALL = /^(?:(?:track|follow|my|own|the|overall|general|monitor) )*(?:health|sehat|wellbeing|well-being)(?: tracking)?$/i;
/** What a reader made of it. A feeling that was told is no thing to do and no event, tests that were done are none of today, and "health" is no line: nothing could ever stand on it. Where the words are about something else as well, only those acts go. */
export function bodily(r: Reading, said: string): Reading {
  const parts = partsOf(said), felt = parts.some((p) => feeling(p)), tested = parts.some((p) => TESTED.some((re) => re.test(p))), health = parts.some((p) => HEALTH.some((re) => re.test(p))); if (!felt && !tested && !health) return r;
  const odd = (x: Reading['acts'][number]): boolean => { const w = [x.what, x.gloss].map((s) => s.trim()).filter(Boolean), is = (re: RegExp) => w.some((s) => re.test(s)); return isWrite(x.do) && x.do !== 'words' && !x.time && !x.amount && ((felt && is(BARE)) || (tested && ['event', 'task', 'done', 'log', 'track'].includes(x.do) && is(TESTS)) || (health && ['track', 'goal', 'task', 'log'].includes(x.do) && is(ALL))); };
  const acts = r.acts.filter((x) => !odd(x)); return acts.length === r.acts.length ? r : { ...r, acts: acts.length ? acts : [act('words', { what: said.slice(0, 200) })], unsure: acts.length ? r.unsure : 'none' };
}
