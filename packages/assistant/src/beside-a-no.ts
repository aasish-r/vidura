// "Stop Telma, start Ecosprin at 9 pm", "Telma at 9 am until 5 January, then stop": a no stands in it, and beside the no a tablet that somebody waits for (#164).
// Asked only where the answer would be "Nothing rings for this", so it can end a silence and never make one. It files nothing: the medicine that is wanted is asked about by its name.
// Closed forms, each held against the WHOLE sentence. What fits none ends as if this file were not here. English and Hinglish; no native speaker has read the Hinglish.
import { KIN } from './alike.ts';
import type { Me } from './hands.ts';
import { namedIn, namesOne, saysMedicine, strange } from './medicine.ts';
import { namesOf } from './turn.ts';

/** § is the medicine that is wanted, ¤ the one that is not. An hour is said as one, or it could be how much. */
const HOUR = String.raw`(?:(?:at|by) )?(?:(?:subah|dopahar|shaam|raat)(?: ko)? )?(?:\d{1,2}(?::\d\d)? ?(?:[ap]\.?m\.?|baje|o'clock)|\d{1,2}:\d\d|(?<=(?:at|by) )\d{1,2})(?: ko)?`;
const DAILY = String.raw`(?:every day|everyday|daily|each day|roz|every (?:morning|evening|night))`;
const HOURS = String.raw`(?:,? ${DAILY})?,? ${HOUR}(?: and ${HOUR})?(?:,? ${DAILY})?`, ANY = String.raw`(?:${HOURS}|,? ${DAILY})?`;
const TAKE = String.raw`(?:(?:i )?(?:take|taking|start|started|starting|begin|began)(?: taking)? (?:my )?)`, WHO = String.raw`(?:(?:please|pls|i|i'm|i am|i have|(?:the |my )?doctor|dr)(?: has)? )?`;
const STOP = String.raw`(?:${WHO}(?:stop|stopped|stopping|quit|quitting|discontinue|discontinued|discontinuing)(?: taking)?|no more) (?:my )?¤(?: now)?`, SO = String.raw`(?: ?[,.;])?(?: (?:and then|and|then|but))? `;
const GIVEN = String.raw`(?:di hai|diya hai|de di|de diya|di|diya|leni hai|lena hai|lo)`, TONIGHT = '(?:tonight|today|this evening)';
/** Each with what is wanted of it, said by itself. */
const FORMS: [string, (g: Record<string, string>) => string][] = [
  [`${STOP}${SO}${TAKE}(?<it>§${ANY})`, (g) => g.it],
  [`${TAKE}?(?<it>§${HOURS})${SO}${STOP}`, (g) => g.it],
  [`${TAKE}(?<it>§)${SO}${STOP}`, (g) => g.it],
  [`${TAKE}?(?<it>§${HOURS}) without (?:my |the )?¤`, (g) => g.it],
  // "Without fail" is no no at all.
  [`${TAKE}?(?<it>§${HOURS}),? without fail`, (g) => g.it],
  // How it is taken is no refusal of it. It is named as not understood, as "never without food" is (gate.ts).
  [`${TAKE}?(?<it>§${HOURS}) (?<aside>without (?:any |my |a )?(?:food|meals?|eating|breakfast|lunch|dinner|milk|water|sugar|alcohol|tea|coffee|juice))`, (g) => g.it],
  [`¤ ki jagah(?: par)?(?: (?:doctor|dr)(?: sahab| saab)?(?: ne)?)? (?<it>§)(?<a>${ANY})(?: ${GIVEN})?(?<b>${ANY})`, (g) => `${g.it}${g.a}${g.b}`],
  // Of one medicine: until a day and then no more, or not tonight and from then on.
  [`${TAKE}?(?<it>§${HOURS} (?:(?:until|till) [^.,;]{1,24}?|for (?:\\d{1,3}|an?|one|two|three|four|five|six|seven|ten) (?:days?|nights?|weeks?)))(?:,| and|, and)? then stop(?: it| taking it)?`, (g) => g.it],
  [`${TAKE}?(?<it>§),? (?:but )?not ${TONIGHT}(?:,| but|, but)? (?<from>from )?tomorrow(?<at>,? ${HOUR})`, (g) => `${g.it} ${g.from ?? ''}tomorrow${g.at}`],
  [`${TAKE}?(?<it>§${HOURS})(?:,|;)?(?: but| and)? (?:skip(?: it)?|not|leave(?: it)? out|don't take it) ${TONIGHT}`, (g) => `${g.it} from tomorrow`],
];
/** "Stop Zorvex": nobody knows the name, so it has to stand where one stands and be written as one. A reader found "without reminder", "without weekends" and "without fever" offered as if they were medicines. */
const REFUSED = /(?<!\p{L})(?:[Ss]top|[Ss]topped|[Ss]topping|[Qq]uit|[Qq]uitting|[Dd]iscontinue|[Dd]iscontinued|[Dd]iscontinuing|[Nn]o more|without)(?: taking)?(?: my| the)? (\p{Lu}\p{Ll}{3,})/gu, NO_DRUG = /^(?:reminders?|alarms?|alerts?|notifications?|sounds?|bells?|buzzers?|vibrations?|weekends?|fever|pain|need|fail|food|meals?)$/i;
const NIGHT = /(?<!\p{L})(?:not|skip|leave|don't)(?!\p{L}).* (?:tonight|today|this evening)(?!\p{L})/iu, TWELVE = /(?<!\d)(?:12|0?0:\d\d)(?!\d)/;
const RULES = FORMS.map(([x, of]) => [new RegExp(`^(?:please |pls )?${x}(?: please)?$`, 'iu'), of] as const), quoted = (x: string): string => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** The medicine that is wanted, and what was said of it. `heard`: names that only the reader took for a medicine. Nothing where somebody else is named, or where the one that is wanted rings already: the answer says how it rings, and a second one beside it could be a dose too many. */
export function wantedIn(said: string, me: Me, heard: string[] = []): { name: string; words: string; aside?: string; ends?: true } | undefined {
  const text = said.normalize('NFC').replace(/’/g, "'").trim().replace(/[.!\s]+$/, '').replace(/\s+/g, ' '), meds = me.medicines ?? [];
  if (new RegExp(String.raw`(?<!\p{L})(?:${[KIN, ...namesOf(me).filter((x) => x.trim()).map(quoted)].join('|')})(?!\p{L})`, 'iu').test(text)) return undefined;
  const drug = (x: string): boolean => namesOne(x) || saysMedicine(x) || namedIn(x, meds).length > 0;
  // Every name that stands there, the longest first: from the records, from the reader, and each word that names one.
  const all = [...new Map([...meds.map((m) => m.name), ...heard, ...(text.match(/[\p{L}\p{M}][\p{L}\p{M}'-]+/gu) ?? []).filter((w) => namesOne(w)), ...[...text.matchAll(REFUSED)].map((m) => m[1]).filter((w) => !NO_DRUG.test(w) && strange(w.toLowerCase(), namesOf(me)))].filter((x) => x.trim().length > 1).map((x) => [x.trim().toLowerCase(), x.trim()])).values()].sort((a, b) => b.length - a.length); if (!all.length) return undefined;
  const its: string[] = [], signs = text.replace(new RegExp(String.raw`(?<![\p{L}\p{N}])(?:${all.map(quoted).join('|')})(?![\p{L}\p{N}'])(?: \d+(?:\.\d+)? ?(?:mg|mcg|ml|iu)(?!\p{L}))?`, 'giu'), (x) => { its.push(x); return `⟦${its.length - 1}⟧`; });
  if (!its.length || its.length > 2 || new Set(its.map((x) => x.toLowerCase())).size !== its.length || (!heard.length && !its.some(drug))) return undefined;
  for (const [i, name] of its.entries()) {
    const as = signs.replace(/⟦(\d)⟧/g, (_, k: string) => (+k === i ? '§' : '¤'));
    for (const [re, of] of RULES) { const m = re.exec(as); if (m) { const g = m.groups as Record<string, string>, other = its[1 - i];
      // Twelve is midnight as well, and that is still tonight. And a name that nobody knows behind "without" may be a day or a person, so it is said with the question.
      if (NIGHT.test(as) && TWELVE.test(as)) return undefined; const aside = g.aside ?? (/ without /i.test(as) && other && !drug(other) ? `without ${other}` : undefined); return namedIn(name, meds).some((x) => x.at) ? undefined : { name, words: of(g).replace('§', name), ...(aside ? { aside } : {}), ...(/then stop/i.test(as) ? { ends: true as const } : {}) }; } }
  }
  return undefined;
}
