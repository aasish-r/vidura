// What the hours of a week are called (#185), on Time and for a week that is over. What the page of Time says beside them is in time-page-lines.ts. The usual is always named as usual, and nothing here says whether hours were well spent.

export const T = {
  week: {
    none: 'I know nothing of these seven days yet.', nothing: 'nothing known', unknown: 'Not known', asleep: 'Asleep', kinds: { sleep: 'Sleep, seen', exercise: 'Exercise, seen', takes: 'Apps that take your time, seen', useful: 'Useful apps, seen', told: 'Told to me, or in your calendar', usual: 'Work, as you usually do' },
    line: (seen: number, usual: number, more: boolean, slept: boolean) => [seen ? `${slept ? 'Beside your nights, I' : 'I'} saw or was told ${seen}h of your week.` : slept ? 'Beside your nights, I saw and was told nothing of your week.' : 'I saw and was told nothing of your week.', usual ? `${usual}h are your usual work.` : '', more ? 'I do not guess the rest.' : ''].filter(Boolean).join(' '),
    asUsual: (day: string, a: string, b: string) => `${day}, ${a} to ${b}. Work, as usual?`, whatWas: (day: string, a: string, b: string) => `${day}, ${a} to ${b}. What was it?`, start: (day: string, a: string, b: string) => `On ${day} from ${a} to ${b} I was `, worked: 'Work', wrote: (day: string, a: string, b: string) => `Work on ${day}, ${a} to ${b}.`,
  },
  parts: { work: 'Work', other: 'Other', meetings: 'Meetings' },
};
