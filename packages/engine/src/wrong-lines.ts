// What Vidura says when something went wrong. It names what happened and the hour, says plainly where it does not know, and never speaks of the person. Fetched when somebody asks.
import { inWords, upper } from './format.ts';

const changes = (n: number) => (n === 1 ? 'One change from here has' : `${upper(inWords(n))} changes from here have`);
/** The step at which a mail was not understood any more. */
const STEP: Record<string, string> = { sum: 'no clear sum', sums: 'more than one sum', way: 'in or out not clear', day: 'no clear day', back: 'taken back, on its way or told twice', other: 'another account', form: 'not noted why' };
export const R = {
  ask: 'What went wrong?', note: 'I look it up on this device. Nothing leaves it for this.', which: 'Which one?', other: 'Another one',
  kinds: { reminder: 'A reminder did not come, or came late', device: 'Something is missing on another device', mail: 'Mail stopped before the end', told: 'Something I told you is not where I expect it' },
  // a reminder
  noRing: 'Nothing I know of had its hour here in the last three days.', noRingMore: 'If you told me about it, look for the sentence itself: “Something I told you is not where I expect it”.',
  rang: (due: string, at: string) => (due === at ? `It rang here ${at}.` : `It was due ${due}, and rang here ${at}.`), again: (at: string) => `It rang once more ${at}.`, later: (at: string) => `“Later” was tapped on it ${at}.`,
  quieted: (at: string) => `It went quiet ${at}, because it was done or changed on another device of yours.`,
  sound: 'Whether it made a sound, or stood there silently, is decided by the settings of this device. I cannot see them.',
  late: (due: string, at: string) => `It was due ${due}, and came ${at}.`,
  wasOff: (at: string) => `This phone was switched on ${at}. What came due before that rang then.`, shutThen: 'Notifications were off at its hour, and it came when they were allowed again.',
  lateWhy: 'What held it up I do not know.', lateWeb: 'A browser gets a reminder only while it runs. Whether that held it up I cannot see.',
  doneBefore: (at: string, due: string) => `It was marked as done ${at}, before its hour, so nothing rang ${due}.`, takenBefore: (at: string, due: string) => `It was marked ${at}, so nothing rang ${due}.`,
  leftOut: (at: string) => `It was left out for that day, ${at}, so it did not ring.`,
  madeLate: (at: string, due: string) => `It was written down ${at}, and its hour, ${due}, was over by then.`, movedLate: (at: string, due: string) => `It was moved to ${due} ${at}, and that hour was over by then.`,
  calendar: 'It stands in your calendar. I show those and do not ring for them, because the calendar does that itself.',
  appointment: 'An appointment rings only when I am asked for it, such as “remind me an hour before”. That was not on record for this one.',
  mine: 'I found that hour for it myself. Only an hour that you gave rings.', openIt: 'Open it',
  elsewhere: 'The app on your phone rings for this, and this browser does not, so that one tablet never rings in two places.', elsewhereMore: 'What rang there, that phone knows. Ask there, in this same place.',
  shut: (due: string) => `Notifications were off for Vidura ${due}, so nothing could be shown.`, off: (due: string) => `${upper(due)} I had no leave to ring here, and I have none now.`, offNow: 'Notifications are off for Vidura now, so nothing can ring here.', offSince: 'Since when, I do not know.',
  wasShut: (due: string) => `${upper(due)} I had no leave to ring here. I have it now, so the next one can come.`, onNow: 'They are allowed now, so the next one can come.', browserSwitch: 'The switch is in the settings of your browser, beside the address of this page.',
  allow: 'Let it ring here', settings: 'Open the settings',
  pageAlone: 'This page cannot ring: a browser is woken by our server, and you are not signed in here.', signIn: 'Sign in', cannot: 'This browser cannot ring when the page is closed.', notReached: 'This browser may ring, but it has no place at our server yet, so nothing could wake it.',
  heardLate: (where: string, wrote: string, heard: string) => `It was written down on ${where} ${wrote}. This device heard of it ${heard}, after its hour.`,
  notLeft: (at: string) => `I could not leave the hour at our server, which wakes this browser. The last try was ${at}.`,
  notGiven: 'It was on record here, and it was not handed over to be rung. Why, I do not know.', noNotes: 'I do not know why it did not come. I have no notes from that time.', notesFrom: (at: string) => `They begin ${at}.`,
  unknown: 'I do not know why it did not come.', ruled: (at: string, web: boolean) => (web ? `Its hour waited at our server since ${at}, and this browser may ring.` : `This phone had it since ${at}, and notifications are allowed.`), unchanged: 'It was not marked, moved or left out before its hour.',
  // another device
  another: 'another device',
  alone: 'What is here stays on this device: nobody is signed in, so nothing goes to another one.', halted: (since: string) => `Nothing goes between your devices${since ? ` since ${since}` : ''}.`, look: 'Look there',
  unsent: (n: number, last: string) => `${changes(n)} not gone out yet.${last ? ` All was in step here ${last}.` : ''}`,
  why: { offline: 'There is no connection to our server.', resting: 'Our server asks for a rest until tomorrow.', waiting: 'It is on its way.', other: 'What keeps it I do not know.' } as Record<string, string>,
  tryNow: 'Try now', inStep: (at: string) => `This device is in step: ${at} it had sent everything, and taken in all that was there.`, behind: (at: string) => `This device was last in step ${at}. What came after that is not here yet.`, never: 'This device has not been in step yet.',
  gap: (from: string, to: string) => `Before that it had no connection from ${from} to ${to}.`, last: (name: string, at: string) => `The last I heard from ${name} was ${at}.`, notHeard: (name: string) => `From ${name} I have heard nothing yet.`,
  there: 'What is missing on the other device comes when Vidura is opened there with a connection. Ask there in this same place, and it tells its own side.',
  // mail
  noMail: 'I do not read your mail on this device.', mailNone: 'Your mail is not connected on this phone yet, so I read none here. Nothing has stopped.', mailNoneMore: 'Google asks you once on each phone. What another device of yours reads goes on.', openReads: 'Open “What Vidura reads”', readOn: 'Read on',
  ended: (at: string) => `Google no longer lets me read it since ${at}.`, endedMore: 'Google does not say why: a new password can be the reason, or a leave that was taken back there. It can be connected again.',
  all: (at: string) => `It did not stop early: the last reading came to the end ${at}.`, stopped: (at: string) => `The last reading stopped ${at}.`,
  far: (n: number, of?: number) => (of !== undefined && of >= n ? `It had looked at ${n} of ${of} mails.` : `It had looked at ${n} ${n === 1 ? 'mail' : 'mails'}.`), still: (at: string) => `I am still reading. It began ${at}.`,
  broke: (from: string, at: string) => `The reading that began ${from} was last heard of ${at}, and did not come to an end.`, brokeWhy: 'That is how it looks when the page or the app is closed meanwhile. Whether that was it, I do not know.', kept: 'What I read is kept, and the next reading goes on from there.',
  mailWhy: { limit: 'Google’s limit for one hour was used up.', line: 'The line to Google broke.', time: 'The time for one reading was over. One page may read for a quarter of an hour.', leave: 'Google’s leave ran out. It lasts an hour.', no: 'Google did not let me read this mailbox.', some: 'Google did not hand over a few of the mails. I ask for them once more.', search: 'Google refused a search for mail, so I could not look everywhere.', failed: 'The phone could not read it. Why, it did not say.', later: 'Why, I do not know.' } as Record<string, string>,
  /** Of each bank: how many mails were not understood, and at which step. */
  gaveUp: (all: [string, Record<string, number>][]) => `Mails I could not read: ${all.toSorted(([, a], [, b]) => Object.values(b).reduce((n, x) => n + x, 0) - Object.values(a).reduce((n, x) => n + x, 0)).map(([bank, by]) => `${bank || 'unknown sender'} ${Object.values(by).reduce((n, x) => n + x, 0)} (${Object.entries(by).sort((a, b) => b[1] - a[1]).map(([step, n]) => `${STEP[step] ?? STEP.form} ${n}`).join(', ')})`).join('; ')}.`,
  /** What Google said instead of an answer, as the log of this device has it: its number, its own word for it, and how often. */
  google: (all: { status: string; word?: string; n: number }[]) => `Google’s answer was ${all.map((x) => `${x.status === '0' ? 'none at all' : `number ${x.status}`}${x.word && x.word !== 'other' ? ` (${x.word})` : ''}${x.n > 1 ? `, ${x.n} times` : ''}`).join('; ')}.`,
  notToEnd: (at: string) => `The last reading, ${at}, did not come to the end. Why, I do not know: I have no notes from it.`, noReading: 'I know of no reading of mail on this device yet.', lastRead: (at: string) => `Your mail was last read to the end ${at}.`,
  // something they said
  noWords: 'You have told me nothing on this device in the last seven days.', other7: 'I have no other sentence from the last seven days here.', otherSync: (at: string) => `If it was said on another device: this one was last in step ${at}.`,
  waits: (at: string) => `I kept your words ${at}, and have not read them yet.`, waitsWhy: { ask: 'I ask first whether words may go to the AI, and that question is still open.', no: 'Words go to no AI, as you chose. You can make a task of them.', alone: 'There is no way to the AI from here.', late: 'I did not get through to the AI. I read them by myself when I do.' } as Record<string, string>,
  asks: 'I asked something back, and it waits for the answer. Until then nothing is filed.', openAnswer: 'Open the answer', readNow: 'Read it now',
  back: (at: string) => `It was taken back ${at}, so what I had made of it is not there any more.`, words: 'I kept it as your own words, and made nothing else of it.', openWords: 'Open them', answered: 'I answered it, and there was nothing to file.',
  became: (name: string, where: string) => `It became “${name}”${where ? `, ${where}` : ''}.`, more: (n: number) => `And ${inWords(n)} more.`, gone: 'What I had made of it is not there any more. It was removed.',
  moved: (from: string, at: string, who: string) => `It was moved from ${from}, ${at}, ${who}.`, byMe: 'when I planned', byHand: 'by hand', isDone: (at: string) => `It was marked as done ${at}, so it no longer stands among what is open.`, isDropped: 'It was taken off the list.',
};
