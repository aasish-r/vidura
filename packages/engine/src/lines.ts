// Every sentence the engine's views say by themselves, in one place, until packages/assistant/src/lines.ts holds them.
// Voice: docs/design/voice.md. `a` is the address with its comma (", madam") or nothing. It is left out on health, money trouble and mistakes.
import { inWords, upper } from './format.ts';

export const to = (address: string): string => address ? `, ${address}` : '';

export const L = {
  notWritten: 'I could not write that down. Nothing was changed.',
  tooOld: 'I can no longer undo that. What was there before is kept for thirty days.',
  leftAlone: (names: string[]) => `I put it back, except ${names.length > 2 ? `${names.length} things` : names.join(' and ')}, changed since then.`,
  forgotten: 'Forgotten. It leaves your other devices when they next open.',
  cardFull: (n: number) => `The card holds ${inWords(n)} lines, and it is full. Take one off first.`,
  // the day
  freeAfterOne: (thing: string, a: string) => `${upper(thing)} stands between you and a free evening${a}.`,
  freeAfterSome: (n: number, a: string) => `${upper(inWords(n))} things stand between you and a free evening${a}.`,
  freeAlready: (a: string) => `Nothing is waiting${a}. The evening is yours.`,
  lastDay: (thing: string) => `${thing} is on its last day. The rest of today can move.`,
  onlyThis: (thing: string, at: string, a: string) => `${thing} at ${at}${a}. Nothing else is waiting.`,
  movedHere: (thing: string, at: string, times: number, a: string) => `${thing} at ${at}${a}. It has moved ${times === 1 ? 'once' : `${inWords(times)} times`} already.`,
  shortNight: (slept: string) => `A short night, ${slept}.`,
  nothingFixed: (noDay: number) => noDay ? `Nothing is fixed today. ${upper(inWords(noDay))} ${noDay === 1 ? 'thing has' : 'things have'} no day.` : 'Nothing is fixed today.',
  nothingYet: 'Nothing yet. Tell me one thing that has to happen this week.',
  nothingThen: 'Nothing is fixed on this day.',
  nothingWritten: 'Nothing was written down on this day.',
  sleepNotSeen: 'Last night · not seen',
  noLock: 'There is no lock on this device yet, so I did not keep that number.',
  fileSize: 'A file can be 25 MB at most, and not empty.',
  allForgotten: 'Gone from this phone now. Locked copies in our host’s backups are gone within about 30 days.',
  // a future, and what it costs
  cost: {
    moved: (name: string, when: string) => `${name}, moved to ${when}`,
    skipped: (name: string) => `${name}, this time`,
    unplaced: (name: string) => `${name} has no day again`,
    shorter: (name: string, left: string) => `${name} is shorter, ${left}`,
    fund: (n: string, month: string | undefined, fund: string) => month ? `${n} out of ${month}'s ${fund} deposit` : `${n} from the ${fund}`,
    sleep: (n: string) => `${n} of sleep`,
    below: (account: string, n: string, when: string) => `${account} would be ${n} short on ${when}`,
    clash: (name: string) => `${name} is at the same hour`,
    late: (name: string, due: string) => `${name} would miss its last day, ${due}`,
  },
  renewsItself: 'Nothing to do. It renews itself.',
  cancelYourself: 'You cancel it yourself before then.',
  // the bell
  bellEmpty: 'Nothing needs you today.',
  nothingMore: 'Nothing else needs you today.',
  bell: (n: number, left: boolean) => left ? `${upper(inWords(n))} ${n === 1 ? 'thing' : 'things'} left.` : `${upper(inWords(n))} ${n === 1 ? 'thing' : 'things'}. Nothing else needs you today.`,
  decideToday: 'Decide today', decideBy: 'Decide by',
  guessSealed: 'Vidura’s guess is sealed until you choose.',
  guessNote: (right: number, of: number) => `Right ${right} of the last ${of}.`,
  stopAsking: (a: string) => `Should I stop asking about these${a}? I would still check one in twenty.`,
  stopped: (kind: string) => `I do not ask about ${kind}. I check one in twenty.`,
  kinds: { task: 'task', rhythm: 'repeats', line: 'line', goal: 'goal', project: 'project', note: 'note', known: 'something I know', question: 'question', card: 'card', file: 'file' } as Record<string, string>,
  // the week, the night, now
  weekShort: (nights: string[]) => `${nights.length > 1 ? `${nights.slice(0, -1).join(', ')} and ${nights.at(-1)} nights` : `${nights[0]} night`} ran short.`,
  notPlaced: (names: string[]) => `Not placed yet: ${names.slice(0, 2).join(', ')}${names.length > 2 ? ` and ${inWords(names.length - 2)} more` : ''}`,
  whatChanged: (fresh: string[], moved: string[]) => [fresh.length ? `${fresh.join(', ')}.` : '', moved.length ? `${upper(moved.length > 2 ? `${inWords(moved.length)} things` : moved.join(' and '))} moved.` : ''].filter(Boolean).join(' '),
  movedLine: (name: string, v: string, best: boolean) => `${name}, ${v}.${best ? ' Your best this month.' : ''}`,
  tomorrow: (name: string, at: string, moved: number) => `${name} at ${at}.${moved ? ` It has moved ${moved === 1 ? 'once' : `${inWords(moved)} times`} already.` : ''}`,
  isNew: 'new', movedOff: (day: string) => `Moved off ${day}`,
  newSince: (at: string) => at >= '17:00' ? 'new this evening' : at >= '12:00' ? 'new this afternoon' : 'new this morning',
  placed: (n: number, out: number, a: string) => !n && !out ? `There was nothing to place${a}.` : `${n ? `${upper(inWords(n))} placed${a}.` : `None would fit${a}.`}${out && n ? ` ${upper(inWords(out))} ${out === 1 ? 'does' : 'do'} not fit.` : ''}`,
  noGap: (minutes: number, length: string) => `${minutes % 60 ? length : minutes === 60 ? 'One hour' : `${upper(inWords(minutes / 60))} hours`}. No gap that size is free this week.`,
  doNow: (name: string, minutes: string, last: boolean, a: string) => `${name}${a}. ${upper(minutes)}${last ? ', and today is its last day' : ''}.`,
  doNothing: (a: string) => `Nothing small is waiting${a}. The time is yours.`,
  opens: (when: string) => `opens ${when}`, shut: 'not open in the next two weeks',
  stillLeaves: (left: string, next: string, at: string, some: boolean) => `That ${some ? 'still leaves' : 'is'} ${left} clear before ${next} at ${at}.`,
  nothingAhead: 'Nothing else is fixed today.',
  // what a sentence became
  became: {
    moved: (n: number) => `Changed your day: ${inWords(n)} ${n === 1 ? 'thing' : 'things'}`,
    some: (n: number) => `Became ${inWords(n)} records`,
    entry: (n: string, into: string) => `Became an entry: ${n}, ${into}`,
    planned: 'Became a part of a day',
    thing: (role: string) => `Became ${({ task: 'a task', note: 'a note', known: 'something I know', line: 'a line', goal: 'a goal', rhythm: 'something that repeats', project: 'a project', card: 'a card' } as Record<string, string>)[role] ?? 'a record'}`,
    answered: 'A question, answered',
    words: 'Your words, kept',
  },
  hint: { any: 'Tell Vidura, or ask', note: 'Write or say a note', first: 'Dentist on Tuesday at four', week: 'Move my run to evenings on Fridays' },
  waitingFor: (why: string) => why === 'limit' || why === 'resting' ? 'Kept. I will read it after midnight.' : 'waiting to be read',
  // tasks
  pile: (n: number, was: number | undefined, a: string) => `${upper(inWords(n))} of your own${a}.${was === undefined ? '' : n === was ? ' The same as a month ago.' : ` ${upper(inWords(Math.abs(n - was)))} ${n > was ? 'more' : 'fewer'} than a month ago.`}`,
  atWork: (n: number, today: string[], a: string) => `${upper(inWords(n))} at work${a}. ${!today.length ? 'None is for today.' : today.length === 1 ? `Only ${today[0]} is for today.` : `${upper(inWords(today.length))} are for today.`}`,
  sideEmpty: 'Nothing waiting on this side.',
  lastDayToday: 'Today is the last day.',
  noDayYet: 'It has no day yet.',
  waited: (weeks: number) => `This has waited ${inWords(weeks)} weeks. Give it a day, or let it go?`,
  // track
  onCourse: (n: number, tightest: string | undefined, a: string) => n === 1 ? `On course${a}.` : `${n === 2 ? 'Both' : `All ${inWords(n)}`} on course${a}.${tightest ? ` ${tightest} has the least room.` : ''}`,
  behind: (name: string, by: string) => `${name} is ${by} behind its path.`,
  overUsual: (month: string, by: string, over: boolean, why: string | undefined, a: string) => `${month} is ${by} ${over ? 'over' : 'under'} the usual by this day${a}.${why ? ` ${why} accounts for it.` : ''}`,
  firstMoney: (what: string) => `${what}. I will say where the month went once there is a month.`,
  bodyThen: (now: string, when: string, then: string, month: string) => `${now} on ${when}. ${then} in ${month}.`,
  countThisMonth: (n: number, one: string, many: string) => `${upper(inWords(n))} ${n === 1 ? one : many} this month.`,
  matched: (a: string, b: string, each: string, address: string) => `${a} matched ${b} last week${address}: ${each} each.`,
  tookMore: (a: string, x: string, b: string, y: string) => `${a} took ${x} last week, and ${b} ${y}.`,
  noLines: 'A line is one thing you want to see move. Name one, or only count something.',
  tooFew: (n: number) => `${n} so far. A line needs a few more.`,
  counted: 'Only what you say, or what a statement shows, is counted here.',
};
/** What may be sealed, and nothing else: never a full card number, a CVV, a PIN, a one-time code or a password for a bank. */
export const SEALS: Record<string, string> = { born: 'Date of birth', name: 'Name on statements', pan: 'PAN', card: 'Card ending', customer: 'Bank customer number', mobile: 'Mobile number', account: 'Account ending', code: 'Statement code' };
export const EXAMPLES = {
  day: ['What now?', 'Plan my week', 'Should I say yes to a film tonight?', 'Lunch with the team, 400', 'What do you know about me?', 'What can you do?'],
  evening: ['Plan tomorrow', 'Good day. Tired, but glad I went.', 'Lunch with the team, 400', 'What do you know about me?'],
  first: ['Dentist on Tuesday at four', 'Paid 600 for dinner', 'Call home every Sunday at nine', 'What can you do?'],
  week: ['Move my run to evenings on Fridays', 'Plan my week', 'What is free on Saturday?'], tasks: ['Remind me to pay the electricity bill', 'Move the review to Saturday morning', 'What has waited longest?'],
  notes: ['The long run felt easy today', 'What did I say about the budget?'], you: ['What do you know about me?', 'Call me by my name', 'I never want calls after ten'],
  goals: ['Save for a trip by March', 'Count my headaches', 'Weight 64.1'], money: ['Paid 600 for dinner', 'Rent is 22,000 on the 1st'], body: ['Count my headaches', 'Weight 64.1', 'Slept 11 to 6'], time: ['Two hours of deep work this morning'] };
