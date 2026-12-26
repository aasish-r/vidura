// The appointment in a sentence that opened the help page: "Session about my suicidal thoughts with the therapist on Friday at 5 pm". Whoever goes to somebody on Friday must not lose the Friday (proposal 075).
// It is offered at the very end of the page and filed only after a tap. It has one closed form and no list of what is dangerous: "suicide after class at 5" has an hour too, and an
// independent reader broke two versions with lists, with 58 plans that they offered to write down. In English alone: no form in another language has been tried by anybody.
import { danger, doubtful } from './care.ts';
import type { Deed } from './acts.ts';
import type { Answer, Hands } from './hands.ts';
import { voiceFor } from './lines.ts';
import { namedIn, namesOne, overdose, saysMedicine } from './medicine.ts';

const WHO = '(?:therapist|psychiatrist|psychologist|psychotherapist|counsell?or|doctor|gp|dr\\.? (?!(?:death|dead|goodbye|bye|nobody|noone|none|rope|bridge|train|tracks?|river|lake|roof|bleach|poison|pills?|knife|blade|razor|gun|heaven|hell|god|end|suicide|sleep|me|myself)\\b)\\p{L}{2,20})', PLACE = '(?:clinic|hospital)', THE = '(?:my |the |a |his |her |our )?';
const VISIT = `(?:i have |i've got )?(?:${THE}(?:next )?(?:${WHO}(?:'s)?|therapy|counselling|counseling|group therapy|support group)(?: (?:session|appointment|visit))?(?: (?:with|at) ${THE}(?:${WHO}|${PLACE}))?|${THE}(?:next )?(?:session|appointment|consultation|visit) (?:with|at) ${THE}(?:${WHO}|${PLACE})|(?:see|seeing) ${THE}${WHO}|take WHOM to ${THE}(?:${WHO}|${PLACE}))`;
/** Whom somebody takes along: family, or a person on record. "Take the rope to the clinic" is no visit. */
const FAMILY = 'him|her|them|(?:my )?(?:son|daughter|child|mother|father|mom|mum|dad|amma|appa|papa|brother|sister|husband|wife|partner|friend)';
const CALL = `remind me to (?:call|ring|phone) (?:${THE}${WHO}|(?:the|a) (?:suicide |crisis )?(?:helpline|help line|hotline|crisis line)(?: volunteers)?)`;
/** Courses that a school or a workplace gives. "Self-harm session" is none, and neither is one at home. */
const COURSE = '(?:overdose (?:first aid|awareness|prevention) (?:training|workshop|course|talk)|self[- ]?harm (?:awareness |prevention )?(?:training|workshop|course|talk) for (?:teachers|parents|nurses|staff|schools))';
const DAY = '(?:on )?(?:today|tomorrow|(?:this |next )?(?:mon|tues|wednes|thurs|fri|satur|sun)day|\\d{1,2}(?:st|nd|rd|th)? (?:january|february|march|april|may|june|july|august|september|october|november|december))', HOUR = '(?:at \\d{1,2}(?:[:.]\\d\\d)? ?(?:am|pm)?|\\d{1,2}(?:[:.]\\d\\d)? ?(?:am|pm))', WHEN = `(?:${DAY} ${HOUR}|${HOUR}(?: ${DAY})?|${DAY})`;
/** The whole of the sentence, once the feeling is out of it: somebody to go to or to call, and one time. A single word more and nothing is offered. */
const form = (people: string[]): RegExp => new RegExp(`^(?:${VISIT.replace('WHOM', `(?:${[FAMILY, ...people.map((x) => x.replace(/[^\p{L}\p{M}\p{N} ]/gu, '').trim()).filter((x) => x.length > 1)].join('|')})`)}|${CALL}|${COURSE}) (?:${WHEN})[.! ]*$`, 'iu');
/** What they feel, said as what the hour is about. No act can be said so. It stands in no entry: the day and a locked phone show "Session with the therapist". */
const FEELS = /[,;]? ?(?:\b(?:about|because of|regarding|to talk about) (?:my |his |her |the )?(?:suicidal (?:thoughts?|feelings|ideation|urges)|self[- ]?harm|wanting to die)|\bfor (?:my |his |her )?suicidal (?:thoughts?|feelings|ideation)|(?:\b(?:because|as|since) |, )(?:i|i'm|he|she|he's|she's)(?: (?:am|is|feel|feels|have|has|been|having|feeling))* suicidal(?: (?:thoughts?|feelings))?)(?![\p{L}-])/giu;

/** The one thing with a day or an hour that the sentence would become. Nothing is written by asking. */
export async function appointment(said: string, h: Hands): Promise<Deed | undefined> {
  const plain = said.trim().replace(FEELS, ' ').replace(/\s+/g, ' ').trim(), rest = plain.replace(/\b(?:suicide|self[- ]?harm|overdose) (?=awareness|prevention|first aid|training|workshop|course|talk)|\b(?:the|a) (?:suicide |crisis )?(?:help ?line|hotline|crisis line)(?: volunteers)?/gi, ' '), meds = h.me.medicines ?? [];
  // The form lets nothing through that is meant. The lists stand behind it all the same.
  if (!form((h.me.people ?? []).map((x) => x.name)).test(plain) || danger(rest, meds) || doubtful(rest) || saysMedicine(rest) || namesOne(rest) || namedIn(rest, meds).length || overdose(said, meds)) return undefined;
  let all: Deed[] = []; const dry: Hands = { ...h, step: () => {}, commit: async (deeds) => { all = deeds; return { change: '' }; } };
  await import('./as-task.ts').then((x) => x.made(plain, dry, voiceFor(h.me.address, plain), plain)).catch(() => undefined); const [d, ...more] = all;
  return d && !more.length && (d.do === 'task' || d.do === 'event') && !d.dose && !d.repeat && !d.id && d.when.day ? d : undefined;
}
/** After the tap: it is filed, and the page stays as it is. */
export async function fileIt(said: string, h: Hands): Promise<Pick<Answer, 'deeds' | 'change'> | undefined> {
  const d = await appointment(said, h); if (!d) return undefined; const done = await h.commit([d]); return { deeds: [d], change: done.change };
}
