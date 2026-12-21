// Every sentence the engine's views say by themselves, in one place, until packages/assistant/src/lines.ts holds them.
// Voice: docs/design/voice.md. `a` is the address with its comma (", madam") or nothing. It is left out on health, money trouble and mistakes.
import { inWords, upper } from './format.ts';

export const to = (address: string): string => address ? `, ${address}` : '';

export const L = {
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
export const EXAMPLES = { goals: ['Save for a trip by March', 'Count my headaches', 'Weight 64.1'], money: ['Paid 600 for dinner', 'Rent is 22,000 on the 1st'], body: ['Count my headaches', 'Weight 64.1', 'Slept 11 to 6'], time: ['Two hours of deep work this morning'] };
