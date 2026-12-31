// What the page of Time says (docs/decisions/236). It is fetched with that page. No figure of sleep stands here: it is counted on Body.
import { inWords, upper } from './format.ts';

export const P = {
  today: {
    title: 'Today', now: 'now', midnight: 'until midnight', until: (at: string) => `until ${at}`, bar: 'The day as a bar from midnight to midnight, filled until now. What is still to come stays empty.',
    deep: 'Deep work', told: 'Told to me', others: 'Other things', took: 'took your time', useful: 'useful', minutes: (n: number) => (n === 1 ? 'one minute' : `${n} minutes`),
    deepSoFar: (name: string, n: string, a: string) => `${name} has had ${n} so far${a}.`, had: (app: string, n: string) => `${app} had ${n}.`, hadSoFar: (app: string, n: string, a: string) => `${app} has had ${n} so far${a}.`,
    little: (a: string) => `I know a little of today${a}. The rest comes as I see it, or as you tell me.`, none: (a: string) => `I know nothing of today yet${a}. It comes as I see it, or as you tell me.`,
    later: { phone: 'What your apps had today comes in once the day is over. The phone that counts them shows it now.', computer: 'What your websites had today comes in once the day is over.' },
  },
  weeks: {
    title: 'The last six weeks', note: 'Hours and minutes a day, over the days I saw. A week comes in once it is over.', aim: (n: string) => `goal: ${n}`, days: (n: number) => (n === 1 ? '1 day' : `${n} days`),
    first: (day: string) => `Your first whole week stands here on ${day}.`, empty: 'Nothing stands here yet. It fills with whole weeks of deep work, and of the apps that take your time.',
    none: 'Nothing on record in these weeks.', few: 'Too few days on record for a week yet.', one: (week: string, n: string, days: number) => `One week so far, that of ${week}: ${n} a day, over ${inWords(days)} days.`,
    said: (week: string, n: string | undefined, days: number) => `Week of ${week}: ${n ? `${n} a day${days < 7 ? `, over ${inWords(days)} days` : ''}` : days ? `only ${days === 1 ? 'one day' : 'two days'} on record` : 'no data'}.`,
  },
  ways: { week: 'Your week, hour by hour', about: 'The seven days up to yesterday', guess: 'I made a first guess. One tap changes it.', words: (takes: number, useful: number) => { const n = (k: number, one: string, more: string) => (k ? `${inWords(k)} ${k === 1 ? one : more}` : ''); const all = [n(takes, 'takes your time', 'take your time'), n(useful, 'is useful', 'are useful')].filter(Boolean).join(', '); return all ? upper(all) : 'None is counted'; } },
  apps: {
    on: { phone: 'on your phone', computer: 'at your computer', both: 'on your phone and at your computer' },
    holds: 'A change holds for the days before too.', right: 'That is right',
    took: (names: string, time: string) => `${names} took ${time}.`, inWork: (time: string) => `${time} of it fell into your working hours.`, none: (on: string) => `Nothing took your time ${on} in these days.`,
    title: 'Took your time', when: 'When it happened', useful: { phone: 'Useful on the phone', computer: 'Useful at the computer', both: 'Useful' }, notAbove: 'Not counted above.', noData: 'no data', days: (n: number) => n === 1 ? 'one day' : `${inWords(n)} days`, parts: { work: 'During work', late: 'After lights out', free: 'Free time' },
    ask: 'On your phone I can see which apps take your time, and when.', onPhone: 'Which apps take your time can only be seen by the phone app.', wait: 'I have not seen a whole day of your phone yet.',
    sites: { ask: 'In this browser I can count which sites take your time, and when.', on: 'I count the sites in this browser now. A day stands here once I have seen the whole of it.' },
  },
  span: 'The seven days up to yesterday. A day comes in once it is over.',
  workHours: 'Work hours, the last seven days',
};
