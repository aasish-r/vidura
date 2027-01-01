// What only the pages say that are fetched after the first day (further.ts): week, Track, a line and You. Whatever another page or an answer says too stands in lines.ts, and comes with every opening.
import { along } from '@vidura/assistant/jobs';
import { MOST } from '@vidura/assistant/memories';
import { inWords, upper } from './format.ts';

export const P = {
  // the way out
  exits: { none: 'Forget everything', noneNote: 'Says what goes and what stays, and asks once' },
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
  leaveNow: 'Leave it for now',
  stillNoDay: (left?: number) => `Still no day${left === undefined ? '' : `, and ${inWords(left)} ${left === 1 ? 'day' : 'days'} left after this week`}`,
  doNow: (name: string, minutes: string, last: boolean, a: string) => `${name}${a}. ${upper(minutes)}${last ? ', and today is its last day' : ''}.`,
  doUnknown: (n: number, a: string) => `Nothing that I know to be small is waiting${a}. ${n === 1 ? 'One thing has' : `${upper(inWords(n))} things have`} no length yet.`,
  doNothing: (a: string) => `Nothing small is waiting${a}. The time is yours.`,
  opens: (when: string) => `opens ${when}`, shut: 'not open in the next two weeks',
  stillLeaves: (left: string, next: string, at: string, some: boolean) => `That ${some ? 'still leaves' : 'is'} ${left} clear before ${next} at ${at}.`,
  // track
  onCourse: (n: number, tightest: string | undefined, a: string) => n === 1 ? `On course${a}.` : `${n === 2 ? 'Both' : `All ${inWords(n)}`} on course${a}.${tightest ? ` ${tightest} has the least room.` : ''}`,
  planShort: (name: string, by: string, day: string) => `What is planned for ${name} is ${by} short for ${day}.`,
  behind: (name: string, by: string) => `${name} is ${by} behind its path.`,
  /** What changed, and nothing about whether that is good. */
  bodyMoved: (all: { name: string; by: string; how: 'lower' | 'higher' | 'shorter' | 'longer' }[], month: string) => all.map((x, i) => (i ? `${x.name} is ${x.by} ${x.how}.` : `${x.name} is ${x.by} ${x.how} than in ${month}.`)).join(' '),
  countThisMonth: (n: number, one: string, many: string) => `${upper(inWords(n))} ${n === 1 ? one : many} this month.`,
  matched: (a: string, b: string, each: string, address: string) => `${a} matched ${b} last week${address}: ${each} each.`,
  tookMore: (a: string, x: string, b: string, y: string) => `${a} took ${x} last week, and ${b} ${y}.`, whereWent: (month: string) => `Where ${month} went`, goalIs: (name: string) => `Goal: ${name}`, screenTime: 'Screen time', notSeen: 'Not seen',
  weekIs: (from: string, state: string) => `Week of ${from}: ${state}`, noted: 'noted', noneThen: 'none noted', notCounting: 'not counted yet', lastOne: (day: string, about: string) => `Last one: ${day}${about ? `, about ${about}` : ''}.`,
  noDayFor: 'no day yet', whenNeeded: 'when needed', papersKept: 'Papers', healthRecord: 'Health record', eachWeek: (n: string) => `${n} in the seven days before.`, usualDay: (day: string) => `near ${day}`, dayOneOn: (day: string) => `Day one on ${day}`, usualOn: (day: string) => `Your usual: near ${day}`,
  // What a lab measured, written down by a later version. Only the lab's own range, named as the lab's.
  lab: {
    paper: 'Lab report', of: (who: string) => `${who}: lab report`, call: 'The lab marked this. Please call the lab or your doctor today.', marked: 'marked by the lab',
    range: (r: string) => `the lab’s range: ${r}`, rangeIs: (r: string) => `The lab’s own range that day: ${r}.`, bandIs: (r: string) => `the lab’s range, ${r}`, printedRange: 'Beside each stands the lab’s own range.', dayOfReport: ', the day of the report', values: (n: number) => `${n} ${n === 1 ? 'value' : 'values'}`, open: 'Open the paper',
  },
  // a line and a goal
  past: {
    known: 'Your phone already knows your last thirty days.', bring: 'Bring in the last 30 days?', bringText: 'Sleep, steps, weight, cycle and exercise, from Android’s own Health Connect. Read on this phone. You can take it all out again under You, in “What Vidura reads”.', yes: 'Bring them in', no: 'Not now',
    connect: 'Connect your phone?', needsPhone: 'Sleep, steps and weight come from your phone’s Health Connect. Only the Vidura app there can read them.', onPhone: 'Sleep, steps and weight come from your phone’s Health Connect. Open Vidura there, go to Track, then Body, and say yes.', addPhone: 'Add your phone',
    health: (from: string, to: string) => from === to ? `From Health Connect, ${from}` : `From Health Connect, ${from} to ${to}`,
  },
  // what a source brought, in its row under "What Vidura reads"
  brought: {
    off: 'Not read now. What it brought is still here', out: { health: 'Take out what Health Connect brought', mail: 'Take out what my bank’s mail brought', statement: 'Take out what my statements brought' },
    where: { health: 'What Health Connect brought goes out with one tap under “What Vidura reads”, in its row.', mail: 'What your bank’s mail brought goes out with one tap under “What Vidura reads”, in the row of mail.', statement: 'What your statements brought goes out with one tap under “What Vidura reads”, in the row of statements.' },
  },
  noneYet: 'Nothing here yet.', yet: 'nothing yet', bodyFirst: 'Tell me what you would like to follow, and I draw it here.', itsLine: 'Its line', yetThere: 'Nothing yet', firstPoint: 'Nothing on it yet. The first figure you tell me is its first point.', noLineOf: 'No line yet. Say what you want to see move, and it is drawn here.', noTodo: 'What is left to do for it stands here.', noGiven: 'The money and the time that went into it stand here.', weight: 'Weight', sleep: 'Sleep', steps: 'Steps', nothingOnIt: 'nothing noted yet', notSaid: 'Not said yet', howMuchThere: 'How much is there now?', unknown: 'not known', noReading: 'no reading', dayOne: 'day one', lately: (v: string) => `${v} on average, over the last four weeks.`,
  marked: (v: string) => `Marked: ${v}.`, noneMarked: 'Nothing is marked yet.', taken: 'taken',
  reached: (now: string, aim: string) => `${now}. The ${aim} is reached.`,
  shortBy: (by: string, day: string) => `The plan is ${by} short for ${day}.`,
  courseFor: (day: string) => `On course for ${day}.`,
  behindBy: (by: string) => `It is ${by} behind its path.`,
  putIn: (n: string) => `put in ${n}`, paidOff: (n: string) => `paid ${n}`, toPay: (n: string) => `${n} to pay`, tookOut: (n: string) => `took out ${n}`, madeSmaller: 'made smaller',
  yourCall: 'your call', noteKind: 'note', goalKind: 'Goal', projectKind: 'Project', stepKept: (kept: number, of: number) => `Kept on ${kept} of ${of} days`, noDayYet: (n: string) => `${n}, no day yet`, byDay: (n: string, day: string) => `${n} by ${day}`, ofAll: (n: string) => `of ${n}`,
  weekOf: (day: string) => `week of ${day}`, brokeIn: 'What broke into it this week',
  step: {
    keep: (kept: number, of: number, a: string) => `${upper(inWords(kept))} days in ${inWords(of)}${a}. I would change nothing.`,
    watch: 'Too soon to say. Give it a few more days.',
    ask: 'It was missed more often than kept. What got in the way?',
    smaller: 'Missed two stretches running. The step was too big, so the next one should be smaller.',
    other: 'It is kept, and the line has not moved. Another step may do more.',
    rest: 'It did not take, even at its smallest. I would leave it for four weeks.',
  },
  yesterday: 'yesterday',
  stopStep: 'Stop this step',
  leftToArrange: (n: number) => `${upper(inWords(n))} ${n === 1 ? 'thing' : 'things'} left to arrange.`, allArranged: 'Everything on the list is done.', timeGiven: 'Time given',
  // the health record
  shelfPlaces: 'Places', placesNote: 'Where these are is used on your phone, for reminders when you come or go. No AI is told.', forgetPlace: (name: string) => `Forget where ${name} is? Its reminders ring by their hour.`,
  photo: 'photo', file: 'file', noHealth: 'Nothing is written down here. Tell me what a doctor should know, or hand over a report.', whatIKnow: 'What Vidura knows',
  // what is known, and what leaves
  you: 'You', callsYou: (as: string) => `Vidura calls you ${as}.`,
  thisPhone: 'This phone',
  aboutYouHead: 'About you', connected: 'Connected', yourWho: (who: string) => `your ${who}`,
  /** Where Google is the one way in (issue 171). */
  googleSealed: 'No AI sees these.', googleLost: ['Once it is shut out, it gets nothing new. What is already on it may still be there.', 'Sign it out of your Google account as well, or it can come in again.'],
  none: 'Nothing yet', aboutYou: 'What Vidura knows about you', sealed: 'Sealed', sealedNote: 'Facts no AI ever sees', whatIRead: 'What Vidura reads', someOn: (n: number, of: number) => n ? `${n} of ${of} on` : 'None on', keyKept: 'Kept', keyNone: 'Not made yet',
  always: 'Always with Vidura', goWithAll: (n: number) => n ? `${upper(inWords(n))} ${n === 1 ? 'line that goes' : 'lines that go'} with every answer` : 'No line goes with every answer yet',
  allOf: (n: number) => `All ${n}`, mostDays: (name: string, day: string, at: string) => `${name}, most ${day}s at ${at}.`,
  memoriesKept: (n: string) => `${upper(n)} I remember`, moreOf: (n: number) => `${n} more`, quietOnes: (n: number) => `${n} you asked me not to bring up`, endedOnes: (n: number) => `${n} ended`, endedLine: 'These are history. I no longer use them.', quietLine: 'I do not bring this up, and it goes along with no answer.',
  countedToday: (n: number, of: number) => `Counted today: ${n} of the last ${of} weeks`, carryTag: (n: number) => (n ? `${upper(inWords(n))} ${n === 1 ? 'note carries' : 'notes carry'} this tag.` : 'Nothing carries this tag yet.'),
  saidOn: (day: string) => `You said${day ? `, ${day}` : ''}:`, fromANote: (day: string) => `From your note${day ? `, ${day}` : ''}:`, concludedOn: (day: string, n: number, sure: boolean) => !n ? `Worked out from your days${sure ? ', and you said it is right' : ''}.` : `I concluded this${day ? (/^(today|yesterday)$/.test(day) ? ` ${day}` : ` on ${day}`) : ''} from ${n === 1 ? 'one thing' : `${n} things`} you said${sure ? ', and you said it is right' : ''}:`,
  endedOn: (day: string) => `Ended${day ? `, ${day}` : ''}. I no longer use it.`, until: (day: string) => `Until ${day}`, rewrite: 'You can rewrite it. Then it is yours, and I no longer change it.', yours: 'These are your words. I do not change them.',
  knowNothing: 'Nothing yet. What you tell me to remember is kept here, where you can read it and take it back.',
  cardFoot: (most: number, n: number) => `The card holds ${most === 20 ? 'twenty' : inWords(most)} lines at most, so a new line has to earn its place.${n ? ' Tap a line to change it or take it off.' : ''}`,
  cardLine: (n: number, called: boolean) => n ? `${upper(inWords(n))} ${n === 1 ? 'line goes' : 'lines go'} with every answer.${called ? ' How I address you stays on this device.' : ''} Everything else comes only when its subject does.` : 'No line goes with every answer yet.', neverUsed: 'Kept as history, never used.',
  keptOn: (day: string) => `Kept ${day}.`, youSaidWith: (words: string) => `You said: “${words}”`, openFile: 'Open the file', forgetFile: 'Forget this file for good? Nothing brings it back.', forgetFact: 'Forget this for good? Nothing brings it back.',
  fromYourDay: 'From your day and your lines', fromKnown: 'From what I know', fromWords: 'From your words', leftOut: 'Left out', wrongFact: 'This is wrong', rightNotThis: 'Right, but not for this',
  didNotGo: 'It did not go with this answer', yourNotes: 'your notes', cardWent: (n: number) => `${upper(inWords(n))} ${n === 1 ? 'line that goes' : 'lines that go'} with every answer`,
  usedFor: (said: string) => `For: ${said}`, nothingSent: 'Nothing left this device for this answer.', notForThis: 'You said: not for this',
  /** In place of words that went with a question and have been forgotten. */
  wordsGone: (is: string) => `(${({ note: 'a note', said: 'something you said', known: 'something I knew', task: 'a task', goal: 'a goal', project: 'a project', rhythm: 'a repeating plan', line: 'a line', person: 'who somebody is' } as Record<string, string>)[is] ?? 'an entry'} that has since been forgotten)`,
  wentToModel: (n: number, card: number) => `Tap a line to say it is wrong, or not for this. ${upper(inWords(n + card))} ${n + card === 1 ? 'line' : 'lines'} went to the AI with your words${card && n ? `: ${n === 1 ? 'this one' : `these ${inWords(n)}`}, and your card of ${inWords(card)}` : ''}. Names I recognise are swapped for stand-ins. Nothing from Sealed goes.`,
  sealUse: { born: 'Part of some statement passwords', name: 'Part of some banks’ passwords', pan: 'Opens your tax papers', card: 'Opens that card’s statement', customer: 'Opens one bank’s statement', mobile: 'Part of some banks’ passwords', account: 'Opens that account’s statement', code: 'Opens the statements it was sent with', lock: 'A door, a locker or a bike' } as Record<string, string>,
  whatLeavesTitle: (kind: 'phone' | 'web') => `What leaves this ${kind === 'phone' ? 'phone' : 'device'}`,
  /** Settled in docs/design/voice.md, "The wording of What leaves this phone". */
  /** What goes now, in one sentence, before anything else on that page. */
  goesNow: (kind: 'phone' | 'web', joined: boolean, model: boolean, counts: boolean) => { const all = [...(joined ? ['a locked copy of your records goes to our server'] : []), ...(model ? [along.on ? 'what you say goes to the AI, with what I remember about it' : 'what you say goes to the AI'] : []), ...(counts ? ['one small answer in seven days goes to the people who make Vidura'] : [])];
    return all.length ? `Right now ${all.length > 1 ? `${all.slice(0, -1).join(', ')}, and ${all.at(-1)}` : all[0]}.` : `Right now nothing you say or keep goes from this ${kind === 'phone' ? 'phone' : 'device'}.`; },
  /** Each begins with how it stands now (`when`), and then says all of it, one thing in a line. */
  promises: (kind: 'phone' | 'web', joined: boolean, model: 'ask' | 'yes' | 'no' | undefined, counts?: 'ask' | 'yes' | 'elsewhere' | 'no', google = false) => { const it = kind === 'phone' ? 'this phone' : 'this device'; return [
    joined ? { id: 'vault' as const, title: 'To our server', facts: [`Everything Vidura keeps, locked with a key that only your devices ${google ? 'and your own Google account ' : ''}hold.`, 'The server stores it and cannot read it.'], when: 'As you use Vidura' }
      : { id: 'vault' as const, title: 'To our server', facts: [`Everything is on ${it} and nowhere else.`, 'Once you sign in, a locked copy goes to our server, which cannot read it.'], when: 'Nothing yet' },
    { id: 'model' as const, title: 'To the AI', facts: ['With each sentence it gets the names of your medicines and their hours, the titles of what is open, your goals and what you count, when you work, and what you said in the last half hour.', 'Ask about your past, and the lines I find go too.', ...(along.on ? [`What I remember about the people, goals and tags you name goes along, and the lines under “Always with Vidura”: ${MOST.rows} lines at most. They are the notes with the tag Memory. One that you asked me not to bring up stays here, and so does what came from mail, a calendar or somebody else.`] : []), `The people and places you have on record, addresses and long numbers go as signs like P1, swapped on ${it} first.`, 'A name I do not know yet goes as you typed it.', 'A sentence in which I find a password or a card number stays here.', 'The provider is not told whose request it is, and deletes it within 30 days, unless its safety systems flag it.'], when: model === 'yes' ? 'Each time you say or ask something' : model === 'ask' ? 'Nothing goes before you say yes' : model === 'no' ? 'Nothing goes. You said no.' : 'Nothing goes now. There is no AI to ask from here.',
      ...(model ? { change: model === 'yes' ? { on: false, label: 'Stop sending my words' } : { on: true, label: 'Yes, my words may go' } } : {}) },
    ...(counts ? [{ id: 'counts' as const, title: 'About how Vidura is used', facts: ['One small answer in seven days at most, to the people who make Vidura: a yes or no from the list below, or that you are still here.', 'With it goes whether this is the Android app, an iPhone or a browser.', `${upper(it)} works it out by itself. No words, amounts or names go, and nothing says which two answers are yours.`, 'About your life, such as money or the body, it gives the wrong answer one time in four, by chance, so that one answer proves little.', 'Our server sees an internet address, as with every request, and does not keep it.'],
      when: counts === 'yes' ? 'Once a week at most' : counts === 'elsewhere' ? 'Another device of yours answers. This one sends nothing.' : counts === 'no' ? 'Nothing goes. You said no.' : 'Nothing goes before you say yes', change: counts === 'yes' ? { on: false, label: 'Stop answering' } : { on: true, label: counts === 'elsewhere' ? 'Let this device answer instead' : 'Yes, it may answer' } },
    { id: 'makers' as const, title: 'To the people who make Vidura', facts: ['What you write in the box below, when you send it and not before.', 'It goes with the month, whether it is a wish, and whether this is the Android app, an iPhone or a browser.', 'It is deleted within about three months.'], when: 'Only when you tap Send' }] : []),
    { id: 'never' as const, title: 'Never', facts: ['What is kept under Sealed, to the AI.', along.on ? 'What you write in Notes, before you ask about it, unless it has the tag Memory.' : 'What you write in Notes, before you ask about it.', `Your statements and mail: they are read on ${it}.`] }]; },
  leavesFoot: (kind: 'phone' | 'web') => `While it works, the AI does read the masked text. Vidura does not claim that nothing leaves this ${kind === 'phone' ? 'phone' : 'device'}.`,
  keyIsKept: 'You have a key on paper. It opens your records if every device is lost. Vidura keeps no copy of it.',
  keyAbout: (kind: 'phone' | 'web', more: boolean) => more ? 'A way back in that needs no device.' : `The one way back in if this ${kind === 'phone' ? 'phone' : 'device'} is lost.`,
  keyLast: (a: string) => `If your devices are ever all gone${a}, and their lock with them, only this key lets you back in. Nobody else can.`,
  keyWarning: (kind: 'phone' | 'web', a: string) => `Lose this ${kind === 'phone' ? 'phone' : 'device'} without one${a}, and I cannot let you back in. Nor can anyone else.`,
  noLines: 'A line is one thing you want to see move. Name one, or only count something.',
  noneNoted: (during: string) => `none noted ${during}`,
};
