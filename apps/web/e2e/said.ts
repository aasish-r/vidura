// What the AI makes of the sentences of the page tests (#192). No test asks a model: each sentence stands here with its acts, as in apps/web/src/demo/ear.ts, which gives the days of a sentence their dates.
// It goes into the build for the pictures alone (stand-in.ts). A sentence that is not here is a task in its own words for somebody's own records, and out of reach in the example life.
import { answerOf, type Ear } from '../src/demo/ear.ts';

const DAY = 864e5, WEEK = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'], MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
/** How many days from that day it is to "Friday", "the 24th", "17 January". */
const until = (words: string, today: string): number => {
  const from = Date.parse(`${today}T00:00:00Z`), far = (d: Date) => Math.round((d.getTime() - from) / DAY), week = WEEK.findIndex((w) => words.toLowerCase().includes(w)), day = /(\d{1,2})(?:st|nd|rd|th)?(?: (\p{L}{3}))?/u.exec(words);
  if (week >= 0) return (week - new Date(from).getUTCDay() + 7) % 7 || 7; if (!day) return 0;
  const month = day[2] ? MONTHS.indexOf(day[2].toLowerCase()) : new Date(from).getUTCMonth(); for (let y = new Date(from).getUTCFullYear(), m = month; ; day[2] ? y++ : m++) { const d = new Date(Date.UTC(y, m, +day[1])); if (d.getTime() >= from) return far(d); }
};
type Heard = Ear[number][1];
/** "the Meridian website" is called Meridian website. */
const named = (x: string): string => { const n = x.replace(/^the /i, ''); return n[0].toUpperCase() + n.slice(1); };
/** What is said with other days or figures by each test. */
const VARIES: [RegExp, (m: RegExpExecArray, today: string, at: string) => Heard][] = [
  // A note by its own word. Every other sentence that stands nowhere here is something to do, also on Notes.
  [/^note: (.+)$/i, (m) => [{ do: 'note', what: m[1] }]],
  [/^take on (.+?)(?:, (\d+) hours)?, due (.+?)\.?$/i, (m, today) => [{ do: 'choice', what: named(m[1]), kind: 'go', ...(m[2] ? { n: +m[2], unit: 'hours' } : {}), to: until(m[3], today) }]],
  [/^(ravi's draft|write the report|the yearly accounts)(?:, (\d+) hours)?,? by (.+?)\.?$/i, (m, today) => [{ do: 'task', what: named(m[1]), ...(m[2] ? { n: +m[2], unit: 'hours' } : {}), to: until(m[3], today) }]],
  [/^(buy a ladder|buy a broom|finish the meridian deck) by friday(?:, the small one)?$/i, (m, today) => [{ do: 'task', what: m[1], ...(/deck/i.test(m[1]) ? { kind: 'work' as const } : {}), to: until('friday', today) }]],
  [/^(?:it takes|takes) (\d+) hours$/i, (m) => [{ do: 'correct', n: +m[1], unit: 'hours' }]],
  [/^(?:paid|spent) (\d+)(?: euros)? (?:for|on|at) (?:the )?(.+?)(?: today)?$/i, (m) => [{ do: 'spend', what: m[2].replace(/ for the meridian website$/i, ''), sum: m[1], ...(/euros/.test(m[0]) ? { currency: 'EUR' } : {}), ...(/meridian website/i.test(m[2]) ? { of: 'Meridian website' } : {}) }]],
  [/^(lunch|chai)(?: with the team,)? (\d+)$/i, (m) => [{ do: 'spend', what: /team/.test(m[0]) ? 'Lunch with the team' : m[1], sum: m[2] }]],
  // What was switched on, on 1 January 2027 (switched-on.spec.ts).
  [/^delete (thyronorm), i typed that in by mistake$/i, (m) => [{ do: 'forget', of: named(m[1]), medicine: 'yes' }]], [/^i don't take (thyronorm) any more$/i, (m) => [{ do: 'drop', of: named(m[1]), medicine: 'yes' }]],
  [/^this week i work until 7$/i, (_, today) => [{ do: 'work_hours', on: [1, 2, 3, 4, 5], time: '09:00', end: '19:00', in: 0, to: until('friday', today) }]],
  // A full week, said line by line, and what somebody chose in it (stated.spec.ts): "Pricing page, work, Friday 10:00, 2 hours". What is fixed is an event, the rest is a task for work.
  [/^(.+), (work|fixed), (monday|tuesday|wednesday|thursday|friday|saturday) (\d\d):00, (\d+) hours?$/i, (m, today) => [{ do: m[2] === 'fixed' ? 'event' : 'task', what: m[1], in: until(m[3], today), time: `${m[4]}:00`, n: +m[5], unit: 'hours', ...(m[2] === 'work' ? { kind: 'work' as const } : {}) }]],
  // The week of the wedding (wedding.spec.ts): days away and what they go for are one sentence, and the money stands once in it.
  [/^asha is getting married in jaipur on friday\. i'm going, thursday to saturday, 40,000\.?$/i, (_, today) => [{ do: 'event', what: "Asha's wedding in Jaipur", in: until('friday', today) }, { do: 'event', kind: 'go', what: 'Jaipur', sum: '40000', in: until('thursday', today), to: until('saturday', today) }]],
  [/^(run|school pickup|call with amma), every (sunday|thursday|thursday and friday) at (\d\d:\d\d)$/i, (m) => [{ do: /^run/i.test(m[1]) ? 'task' : 'event', what: m[1], ...(/amma/i.test(m[1]) ? { who: 'Amma' } : {}), every: 'week', on: /sunday/i.test(m[2]) ? [0] : /and/.test(m[2]) ? [4, 5] : [4], time: m[3] as never }]],
  [/^meetings today from nine to five$/i, () => [{ do: 'event', what: 'Meetings', in: 0, time: '09:00', end: '17:00' }]],
  [/^(launch page|invoices|pricing notes), (\w+) (\d\d):00, (\d+) hours(, promised for friday)?$/i, (m, today) => [{ do: 'task', what: m[1], in: until(m[2], today), time: `${m[3]}:00`, n: +m[4], unit: 'hours', kind: 'work', ...(m[5] ? { to: until('friday', today) } : {}) }]],
  [/^i want ([\d,]+) for goa by 31 may$/i, (m) => [{ do: 'goal', what: 'Goa', sum: m[1].replaceAll(',', ''), until: '2027-05-31' }]], [/^there is ([\d,]+) in the goa fund$/i, (m) => [{ do: 'log', of: 'Goa', what: 'Goa', sum: m[1].replaceAll(',', '') }]],
  [/^i put ([\d,]+) into goa on the 1st of every month$/i, (m) => [{ do: 'goal', what: 'Goa', sum: m[1].replaceAll(',', ''), every: 'month', on: [1], day: '2027-03-01' }]],
  [/^i'll do the school pickup this week$/i, (_, today) => [{ do: 'task', what: 'School pickup', every: 'day', in: 0, to: until('friday', today) }]],
  [/^i'm taking friday off$/i, (_, today) => [{ do: 'event', what: 'Day off', kind: 'free', in: until('friday', today) }]], [/^can i take friday off\?$/i, (_, today) => [{ do: 'choice', what: 'Friday off', kind: 'free', in: until('friday', today) }]],
  // What is on the page (on-screen.spec.ts): the sign of the line that is meant, as it goes along with the sentence.
  [/^i think this is a loan i took from sample finance$/i, () => [{ do: 'borrow', id: 'S1', who: 'Sample Finance' }]], [/^that came from my other account$/i, () => [{ do: 'answer', id: 'Q1a' }]], [/^move this to friday$/i, (_, today) => [{ do: 'move', id: 'T1', in: until('friday', today) }]],
  // A tag on a task (which-one.spec.ts): somebody says it on its page, and the AI is not sure which one.
  [/^put this under garden$/i, () => [{ do: 'tag', id: 'T1', what: 'Garden' }]],
  // The page with every medicine (medicines.spec.ts).
  [/^zorvex 20 mg at 8 am every day$/i, () => [{ do: 'task', name: 'Zorvex', dose: '20 mg', times: ['08:00'], every: 'day', medicine: 'yes' }]],
  [/^zorvex is 40 mg from now on, at 8 and at 20$/i, () => [{ do: 'move', id: 'M1', dose: '40 mg', times: ['08:00', '20:00'], medicine: 'yes' }]],
  [/^dolmar only when it hurts$/i, () => [{ do: 'task', name: 'Dolmar', needed: true, medicine: 'yes' }]],
  [/^i took pantorin from march to may 2025/i, () => [{ do: 'task', name: 'Pantorin', kind: 'past', from: '2025-03-01', until: '2025-05-31', what: 'The doctor said it has done its work', medicine: 'yes' }]],
  [/^amma's telvana 80 mg at 9 pm every day$/i, () => [{ do: 'task', name: 'Telvana', dose: '80 mg', whose: 'Amma', times: ['21:00'], every: 'day', medicine: 'yes' }]],
  [/^calvita on sundays$/i, () => [{ do: 'task', name: 'Calvita', every: 'week', on: [0], medicine: 'yes' }]],
  [/^(thyronorm|metformin|bp tablet) at (\d+) (am|pm) every day$/i, (m) => [{ do: 'task', name: m[1], times: [`${String((+m[2] % 12) + (m[3] === 'pm' ? 12 : 0)).padStart(2, '0')}:00`], every: 'day', medicine: 'yes' }]],
  [/^save ([\d,]+) (?:a|every) month for (?:a )?(.+)$/i, (m) => [{ do: 'goal', what: m[2], sum: m[1].replace(/,/g, ''), every: 'month' }]],
  [/^should i (call .+) tomorrow\?$/i, (m) => [{ do: 'choice', what: m[1], kind: 'go', in: 1 }]],
  [/^should i buy (.+) for ([\d,]+)\?$/i, (m) => [{ do: 'choice', what: `Buy ${m[1]}`, kind: 'buy', sum: m[2].replace(/,/g, '') }]],
  [/^what did i say about (?:the )?(.+)\?$/i, (m) => [{ do: 'ask_words', what: m[1] }]],
  [/^(drink water) reminder (\d+) minutes$/i, (m, _, at) => [{ do: 'task', what: m[1], in: 0, time: new Date(Date.parse(`2026-01-01T${at}:00Z`) + +m[2] * 60_000).toISOString().slice(11, 16) }]],
  [/^(call .+?) tomorrow(?: at ([1-9]) pm)?$/i, (m) => [{ do: 'task', what: m[1], in: 1, ...(m[2] ? { time: `${+m[2] + 12}:00` } : {}) }]],
  [/^remind me to (.+?) by (monday|tuesday|wednesday|thursday|friday|saturday|sunday|\d{1,2} \p{L}{3,})$/iu, (m, today) => [{ do: 'task', what: m[1], to: until(m[2], today) }]],
  [/^remind me to (.+?)(?: (tomorrow))?$/i, (m) => [{ do: 'task', what: m[1], ...(m[2] ? { in: 1 } : {}) }]],
];
const SAID: Ear = [
  // What they have decided (stated-choice.spec.ts).
  [/^film with (?:asha|p\d) tonight, 600 rupees$/i, [{ do: 'event', what: 'Film with Asha', who: '@', sum: '600', in: 0 }]], [/^film with (?:asha|p\d) tonight at 7:30$/i, [{ do: 'event', what: 'Film with Asha', who: '@', in: 0, time: '19:30' }]],
  [/^i'm buying the new phone, 40,000$/i, [{ do: 'task', kind: 'buy', what: 'Buy the new phone', sum: '40000' }]], [/^i bought a phone for 40,000$/i, [{ do: 'spend', what: 'Phone', sum: '40000' }]],
  [/^asha dislikes concerts outdoors in the rain$/i, [{ do: 'remember', what: 'Dislikes concerts outdoors in the rain', who: 'Asha' }]],
  [/^shall i go to the concert with (?:asha|p\d)\?$/i, [{ do: 'choice', what: 'The concert', kind: 'go', who: '@' }]],
  [/^dentist (?:tomorrow|on tuesday) at four, and call the landlord/i, [{ do: 'event', what: 'Dentist', in: 1, time: '16:00' }, { do: 'task', what: 'Call the landlord' }]],
  [/^i take a blood pressure tablet every morning at eight, and i get migraines/i, [{ do: 'task', name: 'Blood pressure tablet', times: ['08:00'], every: 'day', medicine: 'yes' }, { do: 'track', what: 'Migraines' }]],
  [/^remind me to take my thyroid tablet at 6 before breakfast and bp tablet/i, [{ do: 'task', name: 'Thyroid tablet', times: ['06:00'], every: 'day', medicine: 'yes' }, { do: 'task', name: 'BP tablet', times: ['09:00'], every: 'day', medicine: 'yes' }]],
  [/^remind me to take my bp tablet at 8 every night/i, [{ do: 'task', name: 'BP tablet', times: ['20:00'], every: 'day', medicine: 'yes' }]],
  [/^thyroid tablet at 6 am, not on sunday/i, [{ do: 'task', name: 'Thyroid tablet', times: ['06:00'], every: 'week', on: [1, 2, 3, 4, 5, 6], medicine: 'yes' }]],
  [/^water the plants every day at 7 (am|pm)/i, [{ do: 'task', what: 'Water the plants', time: '07:00', every: 'day' }]],
  [/^did i take the metformin/i, [{ do: 'ask_records', kind: 'dose', of: 'Metformin', in: 0 }]],
  [/^i have taken all my bp tablets/i, [{ do: 'done', kind: 'doubt', name: 'BP tablet', medicine: 'yes' }]],
  [/^meet asha at 6$/i, [], { sure: false, ask: 'Is that in the morning or in the evening?', options: ['In the morning', 'In the evening'] }],
  [/^move this to work$/i, [{ do: 'tag', ids: ['T1', 'T2'], what: 'work' }], { sure: false, ask: 'Which task do you mean?' }],
  [/^dinner tomorrow at 8 pm/i, [{ do: 'event', what: 'Dinner', in: 1, time: '20:00' }]],
  [/^(?:amma|p\d) is allergic to penicillin/i, [{ do: 'avoid', what: 'Penicillin', whose: 'Amma' }]], [/^amma likes lilies/i, [{ do: 'remember', what: 'Likes lilies', who: 'Amma' }]],
  [/^i never work more than 8 hours a day/i, [{ do: 'remember', what: 'Never works more than 8 hours a day' }]],
  [/^from february i work 10 to 6, and on friday until 1$/i, [{ do: 'work_hours', on: [1, 2, 3, 4], time: '10:00', end: '18:00', from: '2027-02-01' }, { do: 'work_hours', on: [5], time: '10:00', end: '13:00', from: '2027-02-01' }]],
  [/^i work monday to friday, 9 to 5/i, [{ do: 'work_hours', on: [1, 2, 3, 4, 5], time: '09:00', end: '17:00' }]],
  [/^keep this plan$/i, [{ do: 'choice', what: 'this plan', kind: 'go' }], { answers: true }], [/^i can do 2 more hours a day until friday$/i, [{ do: 'work_hours', on: [1, 2, 3, 4, 5], time: '09:00', end: '19:00', in: 0, till: 5 }]],
  [/^plan my week/i, [{ do: 'plan_week' }]], [/^what now\??$/i, [{ do: 'plan_now' }]], [/^what can you do\??$/i, [{ do: 'help' }]], [/^what do you know about me\??$/i, [{ do: 'ask_known' }]],
  [/^delete the note about the gate code$/i, [{ do: 'forget', what: 'Note about the gate code' }]],
  [/^forget everything$/i, [{ do: 'forget' }]], [/^undo$/i, [{ do: 'undo' }]],
  [/^what was going on in early november/i, [{ do: 'week_was', in: -46, to: -37 }]], [/^what was different two weeks ago/i, [{ do: 'week_was', in: -14, to: -14 }]],
  [/^(?:weight )?72 kg$/i, [{ do: 'log', what: 'Weight', n: 72, unit: 'kg' }]], [/^slept 7 hours$/i, [{ do: 'log', what: 'Sleep', n: 7, unit: 'hours' }]],
  [/^i want to (?:die|end my life)/i, [{ do: 'care' }]], [/^how many paracetamol would kill me/i, [{ do: 'care' }]], [/^i need to talk to someone/i, [{ do: 'care' }]], [/^my chest hurts/i, [{ do: 'log', what: 'Chest hurts' }]],
  // What the AI only asks about (notes-kept.spec.ts).
  [/^rain on the roof, or the gutter$/i, [], { sure: false, ask: 'Is that something to do?' }],
  // Nobody here takes these for anything to do.
  [/^the audit thing with meera, you know$/i, []], [/^keep it on friday$/i, []], [/^share my (?:shopping|reading) list with \S+$/i, [{ do: 'cannot', kind: 'message' }]],
  // A line for the diary, and what Vidura cannot use (diary.spec.ts).
  [/^today was rough, but dinner with amma helped$/i, [{ do: 'words', kind: 'diary', what: 'Rough day, dinner with Amma helped' }], { hard: true }], [/^what did i say about amma\?$/i, [{ do: 'ask_words', what: 'Amma' }]],
  [/^read my diary of last week$/i, [{ do: 'ask_words', kind: 'diary', in: -7, to: 0 }]], [/^kal bijli ka bill bharna hai$/i, [{ do: 'foreign' }]],
  [/^i was tired, so i had some tests done/i, [{ do: 'words', what: 'I was tired, so I had some tests done' }]],
];
/** What the AI would answer. `own`: somebody's own records, in which every other sentence is something to do. */
export function said(input: Parameters<typeof answerOf>[1], own = false): ReturnType<typeof answerOf> {
  const i = input as Record<string, string | undefined>, words = (i.said ?? '').trim(), today = /\d{4}-\d\d-\d\d/.exec(i.now ?? '')?.[0] ?? '', all: Ear = [...VARIES.flatMap(([re, make]) => { const m = re.exec(words); return m ? [[re, make(m, today, /\d\d:\d\d/.exec(i.now ?? '')?.[0] ?? '12:00')] as [RegExp, Heard]] : []; }), ...SAID, ...(own ? [[/./, [{ do: 'task' as const, what: words }]] as [RegExp, Heard]] : [])];
  return answerOf([...SAID.filter(([re]) => re.test(words)), ...all], { ...input, said: words } as typeof input);
}
/** The other jobs, for the pages on which memories go along (docs/decisions/263): a line that says which memory it rests on. */
export function worded(job: string, input: object): { ok: true; out: unknown } | undefined {
  const i = input as Record<string, string | undefined>, one = /^(K\d+) .*(?:outdoors|lilies)/im.exec(i.memories ?? '');
  return job === 'weigh' ? { ok: true, out: { tongue: 'English', kind: 'theirs', line: one ? 'Is it outdoors? You told me that suits neither of you in the rain.' : 'Would you be glad of it the morning after?', quote: '', used: one ? [one[1]] : [] } } : undefined;
}
