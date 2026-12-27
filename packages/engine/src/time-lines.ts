// What the page of Time says (#185). It is fetched with that page. The usual is always named as usual, and nothing here says whether hours were well spent.
import { inWords } from './format.ts';

export const T = {
  week: {
    none: 'I know nothing of these seven days yet.', nothing: 'nothing known', unknown: 'Not known', kinds: { sleep: 'Sleep, seen', exercise: 'Exercise, seen', takes: 'Apps that take your time, seen', useful: 'Useful apps, seen', told: 'Told to me, or in your calendar', usual: 'Work, as you usually do' },
    line: (seen: number, usual: number, more: boolean) => [seen ? `I saw or was told ${seen}h of your week.` : 'I saw and was told nothing of your week.', usual ? `${usual}h are your usual work.` : '', more ? 'I do not guess the rest.' : ''].filter(Boolean).join(' '),
    asUsual: (day: string, a: string, b: string) => `${day}, ${a} to ${b}. Work, as usual?`, whatWas: (day: string, a: string, b: string) => `${day}, ${a} to ${b}. What was it?`, start: (day: string, a: string, b: string) => `On ${day} from ${a} to ${b} I was `, worked: 'Work', wrote: (day: string, a: string, b: string) => `Work on ${day}, ${a} to ${b}.`,
  },
  apps: {
    on: { phone: 'on your phone', computer: 'at your computer', both: 'on your phone and at your computer' },
    first: (on: string) => `These took the most time ${on} in the last few days. Which take time you would rather keep?`, guess: 'I made a first guess. One tap changes it.', holds: 'A change holds for the days before too.', right: 'That is right',
    took: (names: string, time: string) => `${names} took ${time}.`, inWork: (time: string) => `${time} of it fell into your working hours.`, none: (on: string) => `Nothing took your time ${on} in these days.`,
    title: 'Took your time', when: 'When it happened', useful: { phone: 'Useful on the phone', computer: 'Useful at the computer', both: 'Useful' }, notAbove: 'Not counted above.', noData: 'no data', days: (n: number) => n === 1 ? 'one day' : `${inWords(n)} days`, parts: { work: 'During work', late: 'After lights out', free: 'Free time' },
    ask: 'On your phone I can see which apps take your time, and when.', onPhone: 'Which apps take your time can only be seen by the phone app.', wait: 'I have not seen a whole day of your phone yet.',
    sites: { ask: 'In this browser I can count which sites take your time, and when.', on: 'I count the sites in this browser now. A day stands here once I have seen the whole of it.' },
  },
  parts: { work: 'Work', people: 'People', screens: 'Screens', exercise: 'Exercise', other: 'Other', deep: 'Deep work', meetings: 'Meetings' },
  past: (from: string, to: string) => from === to ? `From your phone, ${from}` : `From your phone, ${from} to ${to}`, out: 'Take out',
  workHours: 'Work hours, the last seven days',
};
