// Does a sentence say a day or how often, in a way that the short patterns of the reader would lose? It costs nothing, so every sentence may ask it; the reading itself is fetched (when-said.ts).
const WHEN = /(?<!\p{L})(?:every|each|weekly|monthly|yearly|annually|fortnightly|quarterly|weekdays?|weekends?|alternate|except|unless|until|till|once an?|twice an?|day after tomorrow|from now|(?:in|after) (?:\d+|an?|half an|one|two|three|four|five|six|seven|eight|nine|ten) (?:minutes?|mins?|hours?|hrs?|days?|weeks?)|(?:mon|tues?|wed(?:nes)?|thu(?:rs)?|fri|sat(?:ur)?|sun)(?:days?)?(?:,| and| or| &| to| evening| morning| afternoon| night)|\d{1,2}\/\d{1,2})(?!\p{L})|^(?:please )?remind me (?!to |about |of |that )/iu;
/** May a way to say a day stand in it that no single word says: "a week on Friday", "3/4", "after the festival"? The reading is a file of its own (day-phrases.ts), fetched only then. */
const PHRASE = /(?<!\p{L})(?:weeks?|fortnights?|month|year|first|1st|second|2nd|third|3rd|fourth|4th|last|following|coming|next|mid|early|late|end|middle|beginning|start|after|before|during|over|when|once|as soon as|days|(?:mon|tues|wednes|thurs|fri|satur|sun)days|some ?day|sometime|any day|within)(?!\p{L})|\d ?[/.-] ?\d|20\d\d|(?:\d(?:st|nd|rd|th)?|day|mon|tues?|wed|thurs?|fri) ?(?:,|and|or|&) ?(?:the |on )?(?:\d|mon|tue|wed|thu|fri|sat|sun)/iu;
export const saysPhrase = (said: string): boolean => PHRASE.test(said);
/** May the sentence say on which day something was paid (paid-day.ts)? */
export const saysPaidDay = (said: string): boolean => /\d ?[/.-] ?\d|(?<!to)day(?!\p{L})|(?<!\p{L})(?:ago(?!\p{L})|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)|\d(?:st|nd|rd|th)(?!\p{L})/iu.test(said);
/** May somebody be meant to use Vidura beside them (together.ts)? */
export const maybeTogether = (said: string): boolean => /(?<!\p{L})(?:app|appli|aplica|vidura)|^(?:(?:can|could|how|may|i|to|do|please|you|want|like|would|let['’]s) )*(?:add|invite) |(?:with me|together|too|also|as well|comigo|conmigo|avec moi|con me|insieme|del[ae]|su (?:propio )?[mct]\S+|son (?:propre )?\S+|suo \S+|a m[ei])\s*[.?!]*$|mit mir|auf (?:ihrem|seinem)|mere saa?th|मेरे साथ|ऐप|एप/iu.test(said);
/** May it be a question about Vidura itself, or for who has not paid (asked-of-me.ts)? */
export const maybeOfMe = (said: string): boolean => said.length < 121 && /[?？]\s*$|^(?:who|how|where|is|can|do|will|wer|qu[ie]|chi|c[oó]m|kis|kin|kya|ye|jo|tum|aap|mujhe k)/i.test(said);
export const saysWhen = (said: string): boolean => WHEN.test(said);

/** Days that have a name of their own. One list, for what asks which day and for what promises a ring (ringing.ts). */
export const NAMED_DAYS = 'christmas|xmas|easter|eid|diwali|deepavali|holi|pongal|onam|ugadi|navratri|dussehra|ramadan|ramzan|navroz|nowruz|baisakhi|lohri|rakhi|hanukkah|passover|thanksgiving|halloween|raksha bandhan|ganesh chaturthi|makar sankranti|birthday|anniversary';
const PART = '(?:morning|afternoon|evening|night|noon|midnight)', SPAN = "(?:week|weekend|month|year)s?(?!['’])", BEHIND = String.raw`(?=$| (?:about|with|for|to|and|or|at)(?!\p{L}))`, MONTHS = 'jan(?:uary)?|feb(?:ruary)?|march|april?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?';
const A_DAY = String.raw`(?:${NAMED_DAYS}|new year(?:['’]?s)?|(?:boxing|republic|independence|valentine['’]?s) day|pay ?day|weekends?|\d{1,2}(?:st|nd|rd|th)|(?:${MONTHS})\.?|(?:mon|tues|wednes|thurs|fri|satur|sun)days?|mon|tues?|wed|thu(?:rs?)?|fri|sat)`;
/** A word of time that is still in the name of what was read with an hour: "call Asha on Christmas", "next week". Then the hour alone does not make it today's (#79).
 *  It must say when: "about the Sunday lunch", "cake for her birthday", "this month's rent" and "buy the Christmas tree" are what is to be done. */
const LEFT = new RegExp([
  String.raw`(?<!\p{L})(?:on|in|at|by|before|after|around|over|during|until|till|next|this|coming|the day (?:before|after))(?: (?:the|my|our|his|her|their|your|next|this|coming|\p{L}+['’]s))*? ${A_DAY}(?: (?:day|eve|${PART}|\d{1,2}(?:st|nd|rd|th)?|20\d\d))*${BEHIND}`,
  String.raw`(?<!(?:^|(?<!\p{L})(?:for|about|of|to) )(?:the )?)(?<!(?<!\p{L})(?:plan|prepare|review|discuss|sort|organi[sz]e) )(?<!\p{L})(?:next|this|coming) ${SPAN}(?!\p{L})`,
  String.raw`(?<!\p{L})(?:in|on|at|by) the (?:first|second|third|fourth|last|middle|end|beginning|start)(?: (?:week|weekend|day))?(?: of (?:the |next |this )?(?:week|month|year|${MONTHS}))$`,
  String.raw`(?<!\p{L})(?:in|after) (?:an?|\d+|some|a few|a couple of) ${SPAN}$`, String.raw` on the (?:first|second|third|\p{L}+th)$`, String.raw` (?:the week after next|in a (?:few days|fortnight))$`, String.raw`(?<!(?:^|(?<!\p{L})(?:about|for|the|an?|happy|merry|of|to|celebrate|plan)) )(?<= )(?:christmas|xmas)(?: day| eve)?$`, String.raw` (?:day after|(?<!for )later|some ?day)$`, String.raw` on (?:the )?\d{1,2}(?:st|nd|rd|th)?(?: (?:of )?(?:${MONTHS}))?(?: 20\d\d)?$`,
  String.raw` on \p{L}[\p{L}'’]*(?: \p{L}[\p{L}'’]*)? (?:day|eve|jayanti|puja|pooja|purnima)$`,
].join('|'), 'iu');
/** One of two dates was read, and the other hangs in the name: "on 5 and". Or a day was read and is another one: "on Good Friday". */
const HANGS = / on (?:(?:the )?(?:\p{L}+ )?\d{1,2}(?:st|nd|rd|th)?(?: \p{L}+)? (?:and|or|to)|good|easter|holy|palm|ash|black)$| (?:\d{1,2}(?:st|nd|rd|th)?|tomorrow|(?:mon|tues|wednes|thurs|fri|satur|sun)day) (?:and|or|to)$/iu;
/** More than one hour, and one was read: "at five or six pm", "morning and evening at 7". */
const HOURS_LEFT = new RegExp(String.raw` (?:(?:at|by) \S+|${PART}) (?:and|or)(?: ${PART})?$`, 'iu');
/** Nothing where every word of when was read. Where a day or how often is known already, a word of time in the name is part of what is to be done: "buy gifts before Christmas", tomorrow. */
export const whenLeft = (x: { what: string; day?: string; repeat?: string }): 'day' | 'hour' | undefined => (HOURS_LEFT.test(x.what) ? 'hour' : HANGS.test(x.what) || (!x.day && !x.repeat && LEFT.test(x.what)) ? 'day' : undefined);
/** A week or a month beside the day in it: "next week on Friday", "next month on the 5th". */
export const FRAMED = /(?<!\p{L})next (?:week,?|month,?) (?:on )?(?:the )?(?:(?:mon|tues|wednes|thurs|fri|satur|sun)day|\d{1,2}(?:st|nd|rd|th))(?!\p{L})|(?<!\p{L})(?:mon|tues|wednes|thurs|fri|satur|sun)day (?:of )?next week(?!\p{L})|the \d{1,2}(?:st|nd|rd|th) of next month(?!\p{L})/iu;
