// Every sentence the engine's views say by themselves, in one place, until packages/assistant/src/lines.ts holds them.
// Voice: docs/design/voice.md. `a` is the address with its comma (", madam") or nothing. It is left out on health, money trouble and mistakes.
import { COMMON_PLACE } from '@vidura/assistant/remind';
import { firstWord, inWords, upper } from './format.ts';

export const to = (address: string): string => address ? `, ${address}` : '';

const things = (n: number) => (n === 1 ? '1 thing' : `${n} things`);
/** What is for today is named, the first two of them, and the rest is counted. */
const forToday = (today: string[]): string => { const [a, b] = today, more = today.length - 2; return !a ? 'None is for today.' : !b ? `Only ${a} is for today.` : more > 0 ? `${upper(a)}, ${b} and ${inWords(more)} more are for today.` : `${upper(a)} and ${b} are for today.`; };
export const L = {
  notWritten: 'I could not write that down. Nothing was changed.',
  /** An early version is not ready for medicines (opens.ts). `silent`: for whoever has one on record. */
  medicines: { still: 'I am not ready for medicines yet, so nothing was changed. Please keep the alarm you have for them.', silent: 'Your medicines do not ring here any more: I am not ready for them yet. Please use another reminder. What you told me about them is all still there.',
    /** Said before anything ends, and until it has been read. `day`: from when. */
    ends: (day: string) => `I am not ready for medicines yet, so from ${day} I will not ring for yours. Please set another reminder for them first. I go on ringing until you tap here.`, read: 'I have read it',
    ended: (day: string) => `Read. From ${day} I will not ring for your medicines. Please have another reminder by then.`,
    here: 'It does not ring here. Please keep the alarm you have for it.', noRing: 'It does not ring here.', open: 'Medicines are open for you now.' },
  tooLong: 'That is more than I can take in at once, so nothing was changed. A statement for half the time will do.',
  inCalendar: 'That stands in your calendar, and I change nothing there. Change it there, and I follow.',
  tooOld: 'I can no longer undo that. What was there before is kept for thirty days, and what was deleted for one.',
  andMore: (name: string, n: number) => `${name.replace(/\.$/, '')} and ${n} more`,
  leftAlone: (names: string[]) => `I put it back, except ${names.length > 2 ? `${names.length} things` : names.join(' and ')}, changed since then.`,
  forgetAgain: (kind: 'phone' | 'web', joined: boolean, guest = false) => guest ? `Everything goes from this ${kind === 'phone' ? 'phone' : 'device'}. The key you came in with was never confirmed, so the locked copy and the other devices keep theirs. Shall I?` : joined ? 'Everything goes, from every device of yours and from the locked copy. Nobody can bring it back. Shall I?' : `Everything goes from this ${kind === 'phone' ? 'phone' : 'device'}, and nobody can bring it back. Shall I?`,
  notReached: 'I could not reach the locked copy, so nothing is forgotten yet. Try again when you are online.',
  /** What stands in the place of a sentence that asked for something to be forgotten. */
  askedToForget: 'You asked me to forget something.',
  stillSaid: (n: number, day: string, made: string[]) => {
    const some = made.slice(0, 3).map((x) => `“${x}”`), list = made.length > 3 ? `${some.join(', ')} and ${made.length - 3} more` : some.join(' and '), stay = made.length === 1 ? 'which stays' : 'which stay';
    return n === 1 ? { text: made.length ? `What you said ${day} also made ${list}, ${stay}. The sentence itself still stands among your words.` : `What you said ${day} still stands among your words.`, label: 'Forget that too' }
      : { text: `${made.length ? `What you said about it also made ${list}, ${stay}. ` : ''}${n} things you said about it still stand among your words.`, label: 'Forget them too' };
  },
  forgotten: (joined: boolean, deposits = false) => `Forgotten${deposits ? ', and what was to be put in each time with it' : ''}.${joined ? ' It leaves your other devices when they next open.' : ''}`,
  // Deleted by a tap (docs/decisions/243). The name first, so that whoever slipped sees what went.
  del: 'Delete', pillDel: 'Stop it, or was it written down by mistake?', stopKeep: 'Stop it and keep its history', delHistory: 'Delete it and its history', historyToo: 'Its history went too.', allOfThem: 'All of them', onlyOne: (day: string) => (/^(?:today|tomorrow|yesterday|tonight)$/.test(day) ? `Only ${day}’s` : `Only the one on ${day}`), whichDel: 'It repeats. Which shall go?', delToo: (n: number) => (n === 1 ? 'Delete that too' : 'Delete those too'),
  deleted: (name: string) => (name.trim() ? `Deleted: ${name.trim().replace(/[.…]+$/, '')}.` : 'Deleted.'), deletedToo: (n: number) => (n === 1 ? 'That is deleted too.' : 'Those are deleted too.'),
  deletedOne: (name: string, day: string) => `Deleted: ${name}, ${/^(?:today|tomorrow|yesterday|tonight)$/.test(day) ? `only ${day}’s` : `only the one on ${day}`}. The others stay.`,
  deletedAll: (name: string, times: number) => `Deleted: ${name}, all of them${times ? `, also the ${times === 1 ? 'one' : inWords(times)} that ${times === 1 ? 'was' : 'were'} done` : ''}.`,
  hoursGo: (time: string) => `The ${time} spent on it went too.`, paidStays: 'What was paid stays among your entries.',
  planLeft: (plan: string, n: number) => (n ? `“${plan}” has ${inWords(n)} ${n === 1 ? 'task' : 'tasks'} left.` : `“${plan}” has no task left.`),
  /** Said aloud: nobody knows whether the word was "delete" or "forget", so the line says when it is gone for good. */
  whenPlace: 'When?', anotherTime: 'Another time', aPayment: 'A payment',
  forGood: 'After a day it is gone for good.', forGoodPill: 'After thirty days it is gone for good.',
  madeStays: (made: string[]) => `${made.slice(0, 3).map((x) => `“${x}”`).join(made.length > 3 ? ', ' : ' and ')}${made.length > 3 ? ` and ${made.length - 3} more` : ''} came from it and ${made.length === 1 ? 'stays' : 'stay'}.`,
  cardFull: (n: number) => `The card holds ${inWords(n)} lines, and it is full. Take one off first.`,
  // the day
  freeAfterOne: (thing: string, a: string) => `${upper(thing)} stands between you and a free evening${a}.`,
  freeAfterSome: (n: number, a: string) => `${upper(inWords(n))} things stand between you and a free evening${a}.`,
  /** #140. `theirs`: the name an event has in the calendar, as it stands there. The earlier one runs into the later one, whichever that is. */
  runsInto: (mine: string, theirs: string, at: string, order: number) => order === 0 ? `${upper(mine)} and “${theirs}” both begin at ${at}.` : order < 0 ? `${upper(mine)} runs into “${theirs}” at ${at}.` : `“${theirs}” runs into ${mine} at ${at}.`,
  /** What an invitation is called until it is answered. Its title is whatever a stranger wrote, and stands behind a tap. */
  invitation: 'An invitation, not answered yet',
  moveIt: (mine: string) => (mine.startsWith('the ') ? `Move ${mine}` : 'Move it'),
  /** `clock`: "12:16". At noon there is more left than the evening, and late at night there is nothing left to give. */
  freeAlready: (a: string, clock: string) => `Nothing is waiting${a}.${clock < '04:00' || clock >= '22:00' ? '' : clock >= '12:00' && clock < '17:00' ? ' The rest of the day is yours.' : ' The evening is yours.'}`,
  lastDay: (thing: string, alone = true) => `${thing} is on its last day.${alone ? ' The rest of today can move.' : ''}`,
  onlyThis: (thing: string, at: string, a: string) => `${thing} at ${at}${a}. Nothing else is waiting.`,
  isAt: (thing: string, at: string) => `${thing} is at ${at}.`,
  movedHere: (thing: string, at: string, times: number, a: string) => `${thing} at ${at}${a}. It has moved ${times === 1 ? 'once' : `${inWords(times)} times`} already.`,
  shortNight: (slept: string) => `A short night, ${slept}.`,
  nothingFixed: (noDay: number) => noDay ? `Nothing is fixed today. ${upper(inWords(noDay))} ${noDay === 1 ? 'thing has' : 'things have'} no day.` : 'Nothing is fixed today.',
  nothingYet: 'Nothing yet. Tell me one thing that has to happen this week.',
  firstPage: (count: string, n: number, next: string | undefined) => `A first page. ${count} ${n === 1 ? 'thing' : 'things'} kept${next ? `, and ${next}` : ''}.`,
  nextIs: (next: string) => `${next}. Nothing is fixed today.`,
  nothingThen: 'Nothing is fixed yet.',
  /** How far a day is from today, behind its name. */
  away: (n: number) => n === 1 ? 'tomorrow' : n === -1 ? 'yesterday' : n > 0 ? `in ${n} days` : `${-n} days ago`,
  /** What could be said for a day ahead. No name in it: whom somebody would like to meet is not for us to guess. */
  forDay: (day: string) => `Lunch on ${day} at one`,
  nothingWritten: 'Nothing was written down on this day.',
  sleepNotSeen: 'Sleep last night · no data', nightNotSeen: 'Sleep the night before · no data',
  finger: 'This file is locked. Shall I open it with what is sealed here?', openIt: 'Open it', leaveIt: 'Leave it locked',
  noLock: 'There is no lock on this device yet, so I did not keep that number.',
  sharedSize: 'This was longer than I can keep. Here is its beginning. All of it is still where you shared it from.', fileSize: 'A file can be 25 MB at most, and not empty.',
  // a paper that was handed over
  paper: {
    to: 'to', and: 'and', noReader: 'I cannot read papers here.',
    /** Kept, and its reader did not come. */
    keptUnread: (name: string) => `I have kept ${name}. I could not read what is in it.`,
  },
  /** Sentences under the question about a secret are on one device and in no copy. Said wherever that device is emptied, given up or taken along. */
  waitsToo: (n: number, how: 'goes' | 'shut') => { const it = n === 1 ? 'One sentence still waits' : `${upper(inWords(n))} sentences still wait`, one = n === 1; return `${it} here for your answer. ${how === 'goes' ? `${one ? 'It is' : 'They are'} on this device only, and ${one ? 'goes' : 'go'} too.` : `${one ? 'It is' : 'They are'} on this device only, so answer first if you want to keep ${one ? 'it' : 'them'}.`}`; },
  /** What was read in a bank's mail: the one sentence it stands in. */
  mailWhy: (when: string, words: string) => `Read on your device in a mail${when ? ` of ${when}` : ''}: “${words}”`, mailNote: 'Bank mail only. This device gets it from Google itself, and our server does not see it', mailElsewhere: 'Read on another of your devices',
  noBytes: 'That file lies on another device of yours, and not here.',
  /** To whoever asks for everything as a file. */
  noFile: 'I cannot give you everything as a file yet. Your records stay where they are, and “Forget everything” takes them away.',
  forgetAll: (kind: 'phone' | 'web', joined: boolean, sent: boolean) => [
    joined ? `This ${kind === 'phone' ? 'phone' : 'device'} and the locked copy will both be empty, and so will your other devices when they next open. The server’s locked backups go within about 30 days.` : `This ${kind === 'phone' ? 'phone' : 'device'} will be empty. There is no other copy, so nobody can bring it back.`,
    sent ? 'The AI’s provider deletes what it read within 30 days, unless its safety systems flagged it. Then it may keep it for up to two years.' : ''].filter(Boolean).join(' '),
  allForgotten: (kind: 'phone' | 'web', joined: boolean) => `Gone from this ${kind === 'phone' ? 'phone' : 'device'} now.${joined ? ' Locked copies in our host’s backups are gone within about 30 days.' : ''}`,
  /** In the phone's app there is no page to load again. */
  copyNeedsApp: 'A newer Vidura is needed before anything is copied. Update the app on this phone.',
  notEmptied: 'This browser would not let go of the records, so they are still here. Clear this site’s data in its settings, and they are gone.',
  whichOne: (name: string) => `Which ${name} do you mean?`, warnDel: 'This warns of something somebody must not have. Delete it all the same?', mayWarnDel: 'This may be a warning about somebody’s health. Delete it all the same?', warnStays: 'This warns of something, so it stays where I can say it. If it is not so, delete it or write what is right.', rightNow: 'Noted. It stays.', quietNow: 'I will not bring it up, and it goes along with no answer.', loudNow: 'It may come up again.',
  usedThings: (many: string) => `Used ${many}`, leftAsAsked: (n: number) => `${n} left out, as you asked.`, restedOn: 'What I said here rested on something that I no longer use. I have taken it back. Ask me once more.',
  notUsedAgain: 'Noted. I will not use it again.', notForSuch: 'Noted. I will leave it out when you ask this again.',
  // a future, and what it costs
  cost: {
    moved: (name: string, when: string) => `${name}, moved to ${when}`,
    skipped: (name: string) => `${name}, this time`,
    unplaced: (name: string) => `${name} has no day again`,
    shorter: (name: string, left: string) => `${name} is shorter, ${left}`,
    fund: (n: string, month: string | undefined, fund: string) => month ? `${n} out of ${month}'s ${fund} deposit` : `${n} from the ${fund}`,
    less: (n: string, fund: string) => `${n} less for the ${fund}`,
    sleep: (n: string) => `${n} of sleep`,
    below: (account: string, n: string, when: string) => `${account} would be ${n} short on ${when}`,
    clash: (name: string) => `${name} is at the same hour`,
    late: (name: string, due: string) => `${name} would miss its last day, ${due}`,
  },
  /** What the button of a choice does beside the thing itself. The card above it names every one of them. */
  andMove: (yes: string, names: string[]) => names.length === 1 ? `${yes}, and move ${names[0]}` : `${yes}, and move ${inWords(names.length)} things`, andMoveOne: (yes: string) => `${yes}, and move one thing`,
  renewsItself: 'Nothing to do. It renews itself.',
  cancelYourself: 'You cancel it yourself before then.',
  letGo: (name: string) => `You let ${name} go.`,
  lapses: (name: string, day: string) => `${name} lapses ${/^(today|tomorrow|yesterday)$/.test(day) ? day : `on ${day}`}.`,
  cancelIt: (name: string, by: string, day: string) => `You let ${name} go. Cancel it there ${by === 'today' ? 'today' : by === 'tomorrow' ? 'by tomorrow' : `by ${by}`}, or it renews ${/^(today|tomorrow)$/.test(day) ? day : `on ${day}`}.`,
  // the bell
  bellEmpty: 'Nothing needs you today.',
  bellNew: (n: number) => `${upper(inWords(n))} ${n === 1 ? 'thing is' : 'things are'} new. Please look at ${n === 1 ? 'it' : 'them'} below.`,
  nothingMore: 'Nothing else needs you today.',
  bell: (n: number, left: boolean) => left ? `${upper(inWords(n))} ${n === 1 ? 'thing' : 'things'} left.` : `${upper(inWords(n))} ${n === 1 ? 'thing' : 'things'}. Nothing else needs you today.`,
  decideToday: 'Decide today', decideBy: 'Decide by',
  guessSealed: 'Vidura’s guess is sealed until you choose.',
  guessNote: (right: number, of: number) => `Right ${right} of the last ${of}.`,
  stopAsking: (a: string) => `Should I stop asking about these${a}? I would still check one in twenty.`,
  stopped: (kind: string) => `I do not ask about ${kind}. I check one in twenty.`,
  once: 'once', someDays: 'for some days', kinds: { task: 'task', rhythm: 'repeats', line: 'line', goal: 'goal', project: 'project', note: 'note', known: 'something I know', question: 'question', card: 'card', file: 'file' } as Record<string, string>, leftForNow: 'It has no day for now. The plan for the week after takes it up again.',
  nothingAhead: 'Nothing else is fixed today.',
  // what a sentence became
  became: {
    moved: (n: number) => `Changed your day: ${inWords(n)} ${n === 1 ? 'thing' : 'things'}`,
    some: (n: number) => `Became ${inWords(n)} records`,
    entry: (n: string, into?: string) => `Became an entry: ${[n, into].filter(Boolean).join(', ')}`,
    planned: 'Became a part of a day',
    thing: (role: string) => `Became ${({ task: 'a task', note: 'a note', known: 'something I know', line: 'a line', goal: 'a goal', rhythm: 'a repeating plan', project: 'a project', card: 'a card' } as Record<string, string>)[role] ?? 'a record'}`,
    answered: 'A question, answered',
    words: 'Your words, kept',
  },
  whatIFound: 'What I found', theFigures: 'The figures',
  // a choice, and a number that was caught
  alreadyChosen: 'You have chosen already. Ask again to see both ways.',
  partNow: (to: string, n: number, from: string, stays: (readonly [string, number])[]) => { const h = (x: number) => (x === 60 ? 'one hour' : x < 60 ? `${x} minutes` : `${Math.round(x / 15) / 4} hours`); return `${upper(to)} now holds the ${h(n)} of ${from}. ${upper(stays.map(([d, x], i) => `${h(x)} ${i ? '' : x === 60 ? 'stays ' : 'stay '}on ${d}`).join(', '))}.`; },
  dayHas24: 'A day has 24 hours. Nothing was changed.', usualIsLonger: (n: number) => `Your usual day is ${Math.round(n / 15) / 4} hours long, so a longest day cannot be shorter. Say your hours anew if they are shorter now, like “I work Monday to Friday, 10 to 4”.`,
  limits: { hoursOf: 'Hours', onlyOn: 'Only', fromTo: (a: string, b: string) => (a === b ? a : `${a} to ${b}`), button: 'Change the limits', day: 'At most a day', extra: 'At most extra', set: 'Use these limits', hours: (n: number) => (n === 60 ? 'one hour' : `${Math.round(n / 15) / 4} hours`) },
  nothingChanges: 'Nothing changes.', untold: (who: string) => `${who || 'Nobody'} has${who ? ' not' : ''} been told; that part is yours.`,
  hourPassed: 'That hour has passed. Ask me again, and I will look at what is left.',
  changedSince: 'Your day has changed since. Here it is as it stands now.',
  /** The page with every medicine, now and earlier. */
  medicinePage: { title: 'Medicines', took: 'I took it', theirs: (who: string) => `${who}'s medicines`, needed: 'only when needed', since: (d: string) => `since ${d}`, sinceUnknown: 'since when: unknown', until: (d: string) => `Until ${d}.`, lastMarked: (d: string) => `last marked ${d}`, noAmount: 'amount unknown', none: 'You have told me no medicine yet.', noneTheirs: (who: string) => `You have told me no medicine for ${who} yet.`,
    count: (now: number, old: number) => [now ? `${now} now` : '', old ? `${old} earlier` : ''].filter(Boolean).join(', '), foot: 'As you told Vidura. A dose that was not marked is unknown, and a date that nobody said stays unknown.' },
  /** What rings of a medicine after something was said about it. */
  onceOnly: 'once', whenNeeded: 'when needed', notedPast: (n: string, dates: string) => `Noted for your history: ${n}, ${dates}. It does not ring.`, sinceOn: (day: string) => `on record since ${day}`, takenOn: (dates: string) => `earlier, ${dates}`, datesUnknown: 'dates unknown', untilOnly: (d: string) => `until ${d}, since when is unknown`, fromOnly: (d: string) => `from ${d}, until when is unknown`,
  rings: { off: (n: string) => `${n} is off. It does not ring any more.`, needed: (n: string) => `${n}, only when it is needed. It does not ring.`, next: (day: string, at: string) => `Next: ${day} at ${at}.`, out: (n: string, days: string, at?: string) => `${n}${at ? ` at ${at}` : ''} is left out ${days}.`, last: (n: string, day: string) => `${n} rings until ${day}.`, none: 'After that nothing more is due.', once: 'This once.', until: (day: string) => `until ${day}`, after: (often: string) => `Afterwards ${often}, as before.`, later: (day: string, at: string) => `From ${day} on ${at}.` },
  nothingChanged: 'I changed nothing. What rang before rings on.', standsAlready: 'That is how it stands already, so I changed nothing.',
  lastLikeThis: 'After the last one like this, you said',
  aside: (words: string) => `One record cannot be shown${words ? `: "${words}"` : ''}.`, asideMany: (n: string, names: string[]) => `${n} records cannot be shown${names.length ? `: ${names.map((x) => `"${x}"`).join(', ')}` : ''}.`, asideNewer: (many = false) => many ? 'A newer Vidura wrote them. Update this one, and they are shown.' : 'A newer Vidura wrote it. Update this one, and it is shown.',
  bothSaid: (name: string, more: string) => `${name}${more ? `, ${more}` : ''}, was said on two devices.`, countOnce: 'I count it once.', isOne: 'Right', areTwo: 'They are two',
  asideAsk: 'It is in no page and no sum. If it matters, forget it and say it once more.', notShown: 'Cannot be shown',
  apart: 'Two of your devices have this differently.', against: 'You told me both.', apartAsk: 'Which one is right?', apartWhose: 'Who is it about?', apartBoth: 'Both are right', someoneGone: 'Somebody you asked me to forget', yourself: 'You',
  sealIt: 'Seal it', forgetNumber: 'Forget it',
  isSealed: 'Sealed. No AI sees it.', sealOffer: 'I would use it to open what it locks, and for nothing else. No AI would see it.', sealedAlready: (name: string) => `${name}: one is sealed already, and for now there is room for one of each kind. This would take its place.`, takePlace: 'Put it in its place', numberGone: 'Gone. I kept nothing of it.', sayAgain: 'I no longer hold that number. Type it on the Sealed page.',
  careFoot: 'I have told nobody. I will not bring this up again unless you do.',
  laneEmpty: 'Nothing on it yet.', takenOut: 'Taken out, and not read any more. What you said or changed yourself is still here.',
  hint: { track: 'Or say it in your own words', promised: 'Ravi’s draft, 4 hours, by Thursday', moreTold: 'Anything else you have promised?', look: 'Or say what should stay where it is', any: 'Tell Vidura, or ask', note: 'Write or say a note', notes: 'Write it, or say it', addNote: 'Add to this note', putRight: 'Or say what is right', about: (name: string) => (name ? `Tell me something about ${name}` : 'Tell Vidura, or ask'), begin: 'Say it in your own words', week: 'Move my run to evenings on Fridays' },
  // the first minute and the first days
  first: {
    madam: 'Madam', sir: 'Sir', byName: 'By my name',
    about: 'I am software that uses AI, and I am for adults, 18 and over. Your records are kept locked on this device. No sentence goes to the AI before you say yes.',
    title: 'People say things like', beginWith: 'To begin with', foot: 'Tap one to change it, or say your own.',
    now: 'Now in your Vidura', thisOnce: 'this once', allSetup: 'That is all the setup there is.', noRing: 'This page cannot ring. What has an hour waits in your day.', fridayOff: 'Can I take Friday off?', unless: ', unless you say otherwise', except: (days: string) => `, except ${days}`,
    will: {
      say: (a: string, what: string) => `Noted${a}. I will ${what}.`,
      ask: (what: string, time: string) => `ask about ${what} ${time}`, repeat: (what: string, time: string) => `put ${what} in your day ${time}`,
      hold: (when: string, what: string) => `keep ${when} for ${what}`, remind: (what: string, when: string) => `remind you ${what} ${when}`, until: (what: string, day: string) => `keep ${what} in sight until ${day}`, noDay: (what: string) => `keep ${what} on your list`,
      count: (sum: string, kind: string | undefined) => `count ${sum}${kind ? ` under ${kind}` : ' in this month'}`, tally: (what: string) => `count the ${what} as you mention them`, line: (what: string) => `draw your ${what} from today on`,
      goal: (what: string) => `keep a line for ${what} on Track`, note: 'keep your words in Notes',
    },
  },
  where: { today: 'in your day', week: 'in your week', later: 'on its day', from: (day: string) => `from ${day}`, none: 'no day yet', track: 'on Track', notes: 'in Notes', known: 'I will remember' },
  at: 'at', by: 'by', countedWhenSaid: 'counted when you tell me',
  offer: { allow: 'Allow', how: 'Show me how', homeSteps: 'Press Share, then Add to Home Screen. Open Vidura from the icon from then on.', makeKey: 'Make a key', lock: 'Lock it', connect: 'Connect', giveOne: 'Give me one', place: 'Place them', add: 'Add it', showWords: 'Show me the words', noThanks: 'No', answerIn: (language: string) => `Answer in ${language}.` },
  notRead: 'Kept as you said it, and not read.',
  waitingFor: (why: string) => why === 'limit' || why === 'resting' ? 'Kept. I will read it later.' : why === 'unasked' || why === 'held' ? 'kept, and not read' : 'waiting to be read',
  // tasks
  pile: (n: number, was: number | undefined, a: string) => `${firstWord(n)} of your own${a}.${was === undefined ? '' : n === was ? ' The same as a month ago.' : ` ${upper(inWords(Math.abs(n - was)))} ${n > was ? 'more' : 'fewer'} than a month ago.`}`,
  /** All of them, where something is for today: that is named, and how the pile grows waits for a day without (the owner, 1 January 2027). */
  pileToday: (n: number, today: string[], a: string) => `${firstWord(n)} of your own${a}. ${forToday(today)}`,
  atWork: (n: number, today: string[], a: string) => `${firstWord(n)} at work${a}. ${forToday(today)}`,
  underTag: (n: number, tag: string, today: string[], a: string) => `${firstWord(n)} under ${tag}${a}. ${forToday(today)}`,
  noneHere: 'Nothing waiting here.',
  comesAgain: 'Comes again', onlyAgain: (n: number, a: string) => `Only what comes again${a}, ${inWords(n)} in all.`,
  notInPlan: 'not in your plan yet', todayLast: 'today, last day', wasDue: (d: string) => `was due ${d}`, byDay: (d: string) => `by ${d}`, lastDayToday: 'Today is the last day.', putOff: 'put off', itsLastDay: 'last day',
  // what rings. A locked phone shows these to anyone: never a name, an illness or an amount
  anotherTablet: (at: string, tablet: boolean) => `Another ${tablet ? 'tablet' : 'medicine'}, ${at}`,
  othersTablet: (at: string, tablet: boolean) => `A ${tablet ? 'tablet' : 'medicine'} for somebody else, ${at}`, yours: 'Yours', somebody: 'Somebody else', tookIt: (which?: string) => `Taken${which ? `: ${which}` : ''}`,
  tablets: (n: number, at: string, all: boolean) => `${n === 1 ? (all ? 'Tablet' : 'Medicine') : `${upper(inWords(n))} ${all ? 'tablets' : 'medicines'}`}, ${at}`,
  /** A ring by a place claims nothing about where somebody is: a notice can be read by whoever stands beside them. */
  place: { early: { come: 'For when you are back.', go: 'For when you leave.', there: 'For when you are there.' }, byHour: (at: string, on: 'come' | 'go' | 'there') => `It is ${at}. I have not noticed you ${on === 'come' ? 'coming back' : on === 'go' ? 'leaving' : 'there'}.`, or: { come: 'or when you are back', go: 'or when you leave', there: 'or when you are there' }, still: { come: 'Still when I am back', go: 'Still when I leave', there: 'Still when I am there' } },
  /** Before Android's own question. What leaves, to whom, and what is not kept. No promise about what Google does with it: nobody says. */
  whyPlace: 'To notice this while Vidura is closed, your phone has to allow your location all the time. Google\'s location service on it is given a circle around the place. I keep where the place is, never where you have been.',
  placeKnown: (name: string) => `Noted. I know ${!COMMON_PLACE.test(name) ? name : /^home$/i.test(name) ? 'home' : `${/^(?:room|hostel|flat)$/i.test(name) ? 'your' : 'the'} ${name.toLowerCase()}`} now.`,
  /** Under a notice, and where a thing stands in the app. */
  snooze: { hour: 'In 1 hour', evening: 'This evening', tomorrow: 'Tomorrow', start: 'When it starts', another: 'Another day' }, snoozed: (name: string, when: string) => `${name.replace(/[.!?]+$/, '')}: snoozed until ${when}.`, snoozedRing: (name: string, when: string) => `${name.replace(/[.!?]+$/, '')}: I remind you again ${/^\d/.test(when) ? `at ${when}` : when}. Its own hour stays.`,
  aReminder: 'A reminder', reminder: (at: string) => `A reminder, ${at}`, oneAnswer: 'One thing needs an answer', oneEnds: 'One thing has its last day today', paid: 'I have paid it',
  hour: { what: (at?: string) => `You asked me to remind you${at ? ` at ${at}` : ''}. I have a question about it.` },
  ringStopped: 'This browser has stopped ringing. Once it may show notifications again, I ring as before.', ringsLikeThis: 'This is how I ring.', lateTablet: 'This comes late. Look here first whether you have taken it.', openAgain: 'Open Vidura once, so that I can go on reminding you.',
  noDayYet: 'It has no day yet.',
  recoveryKey: 'Recovery key',
  waited: (weeks: number) => `This has waited ${inWords(weeks)} weeks. Give it a day, or let it go?`,
  // a drawn line, for someone who does not see it
  noData: 'no data', noDataFor: (days: string, one: boolean) => `No data ${one ? `on ${days}` : `from ${days}`}.`, wentFrom: (a: string, then: string, b: string, now: string) => `From ${a} on ${then} to ${b} ${now === 'today' ? now : `on ${now}`}.`, standsAt: (v: string, at: string) => `${v} ${at === 'today' ? at : `on ${at}`}.`, wentTo: (a: string, then: string, b: string) => `From ${a} on ${then} to ${b}.`,
  left: (n: string) => `${n} left`,
  asOf: (day: string) => `as of ${day}`, countedFrom: (day: string) => `counted from the balance of ${day}`, readOn: (day: string) => `read ${/^(today|yesterday)$/.test(day) ? day : `on ${day}`}`, latelyIs: 'on average lately', bestIs: 'the best so far', monthIs: 'this month so far',
  aiming: (aim: string, day: string) => `Aiming for ${aim} by ${day}.`,
  takenAt: (hour: string, before: boolean) => `Taken: ${before ? 'yesterday ' : ''}${hour}`, nextAt: (day: string, hour: string) => `Next ${day === 'today' ? '' : `${day} `}at ${hour}`, stopThis: 'Stop this', already: 'I took it already', tookEarly: (due: string, at: string) => `The one of ${due}, taken at ${at}.`,
  /** `name`: a medicine, whose name stands in the line. `rests`: its other hours, which go on. `pays`: it never rang. */
  stoppedNow: (name: string, hour: string, rests: string[], pays: boolean) => rests.length ? `${name} at ${hour} is stopped. ${rests.length > 1 ? `The ones at ${rests.join(' and ')} ring` : `The one at ${rests[0]} rings`} on.` : `${name ? `${name} is stopped` : 'Stopped'}. It will not ${pays ? 'come' : 'ring'} again.`, stepStops: 'Stopped. The line goes on without it.', stepStays: 'It stays as it is.',
  noStatement: (name: string, days: string) => `No statement of ${name} covers ${days}, so a payment may be missing.`, cameFrom: (who: string) => (who ? `came in from ${who}` : 'came in'), whatOwesMe: (who: string) => `what ${who} owes you`, whatIOwe: (who: string) => `what you owe ${who}`, owesMe: (who: string) => `${who} owes you`, iOwe: (who: string) => `You owe ${who}`,
  nowGives: (name: string) => `${name} gives way from now on.`, balanceOld: (day: string) => `The last balance I have is of ${day}, so I do not know whether the money is there.`, balanceNone: 'I know no balance, so I do not know whether the money is there.',
  // notes and search
  health: 'Health', onTasks: 'On tasks', onTask: (name: string) => `on the task ${name}`, all: 'All', yourWordsTab: 'Your words', yourWords: 'Your words, on the day', aNote: 'A note',
  otherVersion: 'Another version, from another of your devices', useThis: 'Use this one', keepBoth: 'Keep both as one note',
  searchAll: 'Search what you said, your notes and what I know.', searchKnown: 'Search what I know.',
  foundIn: (n: number) => `${inWords(n)} ${n === 1 ? 'place' : 'places'}.`,
  foundMost: (n: number) => `The ${n} that fit best are here.`,
  foundNone: (words: string) => `I found nothing about ${words} in what you said, your notes or what I know.`, foundNoneKnown: (words: string) => `I know nothing about ${words}.`,
  youSaid: 'You said', sharedWithYou: 'Shared with you', fromWhom: (who: string) => `From ${who}`, aNoteGroup: 'A note', notesGroup: 'Notes', iKnow: 'What I know', inRecords: 'In your records',
  searchedHere: (kind: 'phone' | 'web', sent: number) => `Searched on this ${kind === 'phone' ? 'phone' : 'device'}, by word and by date.${sent ? ` ${upper(inWords(sent))} ${sent === 1 ? 'line' : 'lines'} went to the AI to word this.` : ''}`,
  hangsOn: (role: string) => `Hangs on the ${role}`, fromThisNote: 'What I know from it', keptWithNote: 'Kept with this note.', keptAsNote: 'Kept as a note.', aPicture: 'A picture', beforeThat: (was: string) => `Before that: ${was}`, thisDevice: 'This device',
  whatLeaves: (kind: 'phone' | 'web') => `What leaves this ${kind === 'phone' ? 'phone' : 'device'}, and when`, quote: (words: string) => `“${words}”`,
  answerGone: 'This answer used something you have since forgotten.',
  // keys, devices and the copy on the server
  copy: {
    none: 'These records are on this device only.', closed: 'I could not open your account just now, so nothing new is copied yet. I try again when you come back to this page.', soon: 'The first locked copy is on its way.', last: (when: string) => `Last locked copy: ${when}.`, waiting: (n: number) => `Waiting to be copied: ${things(n)}.`, notYet: 'There is no locked copy yet.', orWithout: 'I can also go on without it, if you say so.',
    refused: (copied: boolean) => `For an hour the server has not taken what is here, so ${copied ? 'the locked copy is an older one' : 'there is no locked copy yet'}. Your records are safe on this device. I try again every quarter of an hour.`,
    rests: (at: string) => `The server rests until ${at}.`, offline: 'It goes when there is a connection.',
    /** A passkey or a key on paper that was used here and is of no use on a new device any more. */
    hollow: (paper: boolean) => paper ? 'Your key on paper does not open your records any more. Somebody changed the key to them and left yours out. Make a new one now, while this device opens them.' : 'The lock of this device does not open your records any more. Somebody changed the key to them and left yours out. Make a key on paper now, while this device opens them.',
    /** `who`: the device or the key whose change it was. */
    strange: (who: string) => `The key to your records was changed from ${who}, and the new one does not open here. So I have stopped copying. Your records are safe on this device, and new words are kept here. If you did not do that, look at who can open your records.`,
    stopped: {
      copy: 'This is a copy of another device of yours, so I have stopped copying. Open your lock here, and it goes on as a device of its own.',
      full: 'The locked copy is full. New words are kept on this device only.', lone: 'This is a copy of your only device. Make a key on paper, and it can join.', update: 'A newer Vidura is needed before anything is copied. Load the page again.',
      removed: 'This device was shut out from another one. What is here stays here, and nothing new is copied.', forgotten: 'Everything was forgotten from another device. The locked copy is gone, and these are the only records left.',
      fault: 'The server’s copy does not fit what is here, so I have stopped copying. Your records are safe on this device, and new words are kept here. I look again every quarter of an hour.',
      broken: 'One piece of the locked copy does not open here, so I have stopped copying. Your records are safe on this device. I can go on without that piece, if you say so.',
    } as Record<string, string>,
    differs: 'Two of your devices do not hold quite the same. Nothing was deleted for it, and whoever gave you your invite would like to know.',
  },
  noCopySince: (when: string) => `This device’s records have no copy since ${when}. A connection is all it needs.`,
  keys: {
    offline: 'That needs a connection. Nothing was changed.', failed: 'That did not work, and nothing was changed.', staysHere: 'On one device only', onlyHere: 'Only this device opens your records.',
    leftHere: 'Closed here. Your records are on your other devices and in the locked copy. This device stands in their list until you take it out there.', leaveLone: 'Nothing but this device opens your records, so I cannot close them here. Lock them with {lock} or make a key on paper first.', closedOn: (when: string) => `Says that it was closed, ${when}`, leaveOn: (names: string[]) => `Your records stay on ${names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)!}` : names[0]}. Do you still have ${names.length > 1 ? 'one of them' : 'it'}? Nothing is closed yet.`, leaveFiles: 'There are files here that lie on no other device, and they would go with this one. Nothing is closed yet.', leaveSealed: 'Only this device opens what you sealed, so I did not close it. Lock it with {lock} or make a key on paper first.', leaveWaits: 'Something here has not reached the locked copy yet, so I did not close it. Try again when there is a connection.', coming: 'You are in. Your records are still on their way, and need a connection.',
    sealedNone: 'Nothing is sealed yet.', sealedNotHere: 'Nothing sealed has reached this device yet.', wayGone: 'That way in is closed.', same: 'Both were the same, so one is kept.',
    gone: 'Nothing opens what you sealed before, on any device. It is not erased. You can begin afresh, and tell me again what you need.',
    twoSealed: (name: string) => `${name}: two were sealed`, twoWhich: 'On two devices that had not heard of each other. Which one is right?', twoFirst: (name: string) => `${name}: two are sealed already, on two devices. Say under Sealed which one is right, and then there is room for this.`, sealedOn: (where: string, when: string) => `On ${where}, ${when}`,
    /** About a device that came in with a key nobody has confirmed. */
    keyToo: 'It came in with your key on paper before you confirmed it, so whoever has it knows the key. Shall the key go too?', cameWith: (name: string) => `${name} came in with this key. Is it yours?`, eightAsk: 'Is it at hand? Then it counts.',
    sealAnew: 'What you sealed before no longer opens, on any device. Shall I start again with this one?',
    asked: (where: string | undefined, from: string) => `A new key on paper was asked for on ${where ?? 'this device'}. It can be made ${where ? 'there' : 'here'} from ${from}. If that was not you, stop it.`,
    askedReady: (where: string | undefined) => `A new key on paper was asked for on ${where ?? 'this device'}, and can be made ${where ? 'there' : 'here'} now. If that was not you, stop it.`,
    guest: 'This key was never confirmed, so you can read and write everything here now, and change nothing about who else can. If another device of yours is at hand, say there, under Your devices, that this one is yours.',
    /** `until`: when it ends by itself if nobody confirms it. */
    unsure: (since: string, until: string | undefined) => `Not confirmed yet. ${since}${until ? `. It ends ${until} by itself` : ''}`,
    /** Who came and who went. One row each, and the day beside it. */
    told: {
      odd: (name: string) => `${name} sent something that I cannot read`, oddMore: 'I left it out, on every device. The rest is here. If it goes on, that app wants an update',
      askedOften: (times: string) => `A new key on paper was asked for and stopped again, ${times}`,
      made: 'A key on paper was made', added: 'Your device’s lock was added as a way in', came: (name: string) => `${name} came in`, cameMany: (n: number) => `${n} new devices came in`, cameNote: 'Tap to see which', out: (name: string) => `${name} was shut out`, closed: 'The way in by your device’s lock was closed', ended: 'A key on paper was ended', asked: 'A new key on paper was asked for', stopped: 'The new key on paper was stopped',
      on: (name: string) => `On ${name}`, waited: (name: string) => `On ${name}, after the days it had to wait`, from: (name: string) => `From ${name}`, letIn: (name: string) => `Let in from ${name}`, withPaper: 'With a key on paper', withPasskey: 'With your device’s lock', lapsed: 'Nobody confirmed it within a day', foot: 'Was one of these not you? Tap it, and close it.',
    },
    yourDevices: 'Your devices', aDevice: 'A device', passkey: 'Your device’s lock', google: 'Google account', paper: 'Key on paper', thisOne: 'This one', since: (when: string) => `Since ${when}`,
    lost: ['Once it is shut out, it can open nothing new. What is already on it may still be there, behind its own lock.', 'If that device’s lock opened Vidura, sign it out of your Google or Apple account as well.'],
    /** Where Google is the one way in (issue 171), no line speaks of a lock, a fingerprint or a key on paper. */
    byGoogle: { added: 'Your Google account can open your records', closed: 'An older key was ended', with: 'With your Google account' },
    alone: 'This is the only device that can open your records. Keep a key on paper, and it is not.', privateWindow: 'This window keeps nothing after you close it, so your records cannot be opened or locked here. Use a usual window. Your invite is not used up.', noVault: 'You need an invite before there is anything to lock.',
    sealedNote: { here: 'Locked on this phone. No AI sees these. {Lock} shows one.', passkey: 'Locked. No AI sees these. {Lock} shows one.', paper: 'Locked. No AI sees these. Your key on paper shows one.', none: 'This browser has no lock for these yet. {Lock} or a key on paper gives it one.' },
    notThisKind: { card: 'Only the last four digits. I keep no full card number.', pan: 'A PAN is five letters, four digits and a letter.', born: 'I need the whole date.', mobile: 'A mobile number has ten digits or more.' } as Record<string, string>,
  },
  /** One answer a week, and a line to the makers. The words are O2's, in docs/measuring/asking.md. */
  counts: {
    about: ['The people who make Vidura choose the questions, and you can read all of them. One is: “Was a task ticked that was given on an earlier day?” The device answers yes or no by itself. No words, amounts or names go.', 'A few questions touch your life, such as money or the body. There the device gives the wrong answer one time in four, by chance, so that one answer proves little.', 'Our server sees an internet address, as with every request, and does not keep it.'],
    yes: 'Yes, it may', no: 'No, it may not', said: 'You can see each answer a day before it goes, under “What leaves”, and stop it there.', saidNo: 'Then nothing goes.', held: 'It stays here.', hold: 'Hold it back',
    product: 'About Vidura', productNote: 'The plain answer, once in three months at most.', life: 'About your life', lifeNote: 'Turned round one time in four, by chance. Once a year at most.', stay: 'That you are still here', stayNote: 'Plain, with the month you began. Each once.',
    stays: ['That you said yes', 'That you are here after 28, 90, 180 and 365 days, and whether something given to Vidura earlier was of use in three of the last four weeks'],
    saidYes: 'Somebody said yes to answering.', here: (days: number, relies: boolean) => `Somebody is still here after ${days} days, and ${relies ? 'relies on Vidura' : 'does not rely on Vidura'}.`,
    answer: (yes: boolean) => yes ? 'Yes' : 'No', turned: 'turned round by chance', goes: (day: string) => `It goes on ${day} or later, unless you hold it back.`, with: (month: string, on: 'android' | 'iphone' | 'web') => [month && `began in ${month}`, { android: 'on the Android app', iphone: 'on an iPhone', web: 'in a browser' }[on]].filter(Boolean).join(', '),
  },
  tell: {
    title: 'Tell the people who make Vidura', note: 'You see everything before it goes.', sent: 'Sent. I cannot tell you if or when something comes of it.',
    many: 'Five this month have gone. This one is kept here.', full: 'Nothing more can go today. Your words are still in the box.', offline: 'I could not reach the server. Your words are still in the box.', empty: 'There is nothing to send yet.',
    sealed: 'There is a number or a password in it that I do not pass on. Take it out, and the rest can go.',
    medicine: 'It has to do with a medicine, and I pass nothing like that on. Take that part out, and the rest can go.',
  },
  notReadYet: 'I could not read that yet, because a part of the app did not load. Try once more.',
 fromShared: (name: string) => `From “${name}”, shared with you`,
  saidOn: (day: string) => `You said so ${/^(today|yesterday)$/.test(day) ? day : `on ${day}`}.`, noAddress: 'Vidura uses no form of address.', iCallYou: (as: string) => `I call you ${as}.`,
  said: (day: string) => `You said, ${day}`, wrote: (day: string) => `You wrote, ${day}`, concluded: (n: number) => `I concluded this from ${n === 1 ? 'one thing' : `${n} things`} you said`,
  workedOut: 'Worked out from your days', fromNote: (name: string) => `From your note “${name}”`, youToldMe: 'You told me', goneSince: 'Something you have since forgotten',
  reads: { calendar: { name: 'Calendar', note: 'Meetings and appointments' }, health: { name: 'Health Connect', note: 'Sleep, steps, weight, cycle' }, mail: { name: 'Mail', note: 'Bills and receipts only' }, screen: { name: 'Screen time', note: 'Which apps, and for how long' }, files: { name: 'Statements', note: 'Files you hand over' } },
  readAt: (day: string, at: string) => `Read ${day} at ${at}`, calendarRead: (day: string, at: string) => `Calendar read${day === 'today' ? '' : ` ${day}`} at ${at}`,
  onlyOnPhone: 'Android gives this to the phone app alone', notHere: 'This page cannot reach a calendar. The phone app can', byPhone: (when?: string) => when ? `Read by your phone. The newest came ${when}` : 'Read by your phone', on: 'On', notYet: 'Not yet', readsFoot: 'Without any of these, Vidura works from what you say.',
/** In a browser the calendar is never among what only the phone can do: Google's is read here, or the phone has brought it already. */
  sitesHere: 'The site in front, and for how long',
  readsLine: (kind: 'phone' | 'web', n: number, a: string, brings = false, sites = false, mail = false) => kind === 'phone' ? `${upper(inWords(n))} things${a}. Each is read on this phone, and none is required.` : `Here, your calendar${brings ? ', which your phone reads,' : ' at Google,'}${mail ? ' your bank mail if you say yes,' : ''}${sites ? ' time on websites' : ''} and what you hand over${a}. Only the phone app can read ${sites ? 'sleep and steps' : 'sleep, steps and screen time'}. None of it is required.`,
};
/** What may be sealed, and nothing else: never a full card number, a CVV, a PIN, a one-time code or a password for a bank. The code of a door, a locker or a bike may be. */
export const SEALS: Record<string, string> = { born: 'Date of birth', name: 'Name on statements', pan: 'PAN', card: 'Card ending', customer: 'Bank customer number', mobile: 'Mobile number', account: 'Account number', code: 'Statement code', lock: 'Code of a lock' };
export const EXAMPLES = {
  can: [{ title: 'To keep', say: ['Dentist on Tuesday at four', 'Paid 600 for dinner', 'Count my coffees', 'Note: the blue tiles, not the green'] }, { title: 'To decide', say: ['What now?', 'Plan my week', 'Should I say yes to a film tonight?'] }, { title: 'To find', say: ['What did I say about the budget?', 'How much did I spend on food this month?', 'What do you know about me?'] }],
  day: ['What now?', 'Plan my week', 'Should I say yes to a film tonight?', 'Lunch with the team, 400', 'What do you know about me?', 'What can you do?'],
  evening: ['Plan tomorrow', 'Good day. Tired, but glad I went.', 'Lunch with the team, 400', 'What do you know about me?'],
  first: ['Dentist on Tuesday at four, and call the landlord', 'Remind me to take my tablet every morning at eight', 'Paid 600 for dinner', 'I want to save for a trip by March', 'Count my headaches', 'What can you do?'],
  week: ['Move my run to evenings on Fridays', 'Plan my week', 'What is free on Saturday?'], tasks: ['Remind me to pay the electricity bill', 'Move the review to Saturday morning', 'What has waited longest?'],
  notes: ['The long run felt easy today', 'What did I say about the budget?'], you: ['What do you know about me?', 'Call me by my name', 'I never want calls after ten'],
  // On Track they stand where records will stand, so none carries a figure that could be this person's own: two of six people took "Weight 64.1" for theirs (#182).
  goals: ['I want to save for a trip by March', 'Count my headaches', 'Track my weight'], money: ['Paid 600 for dinner', 'Rent is 22,000 on the 1st'], body: ['Count my headaches', 'Track my weight', 'Track my sleep'], time: ['Two hours of deep work this morning'],
  note: 'Note: the blue tiles, not the green',
  /** Not shown to somebody for whom medicines are not open. */ dose: 'Remind me to take my tablet every morning at eight',
};
