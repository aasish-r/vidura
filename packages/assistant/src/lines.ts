// Every sentence Vidura says by itself, in one place, so that the voice can be read in one sitting. docs/design/voice.md is the rule book and a test reads each line against it.
//
// {thing}        filled by the phone
// {, address}    ", madam", or nothing. {, address,} the same in the middle of a sentence. {Address} opens one
// A line with no address slot never carries one: bad news, health, money trouble, a mistake of ours, care, the lock screen.
//
// All of them are English (#183, #192). Only what the help page says stands in other languages too: `care` here with its Hindi, and abroad.ts.
// `hi` is Hindi in Latin letters. It avoids forms that mark anyone's gender, Vidura's included. It NEEDS A NATIVE SPEAKER'S READ before release.

import { claimed, sentence } from './abroad.ts';
import type { CHOICE } from './choice-lines.ts';
import { codeOf, english, foreign, inTime, named, wordsFor } from './tongues.ts';

export type Entry = { readonly en: string; readonly hi?: string };
const table = <const T extends Record<string, Entry>>(t: T): T => t;

export const LINES = table({
  // ---- Kept
  sayOnceMore: { en: 'I ask that differently now, so nothing was changed. Please say it once more.' },
  kept: { en: 'Kept.' },
  noted: { en: 'Noted.' },
  fileBeside: { en: 'I have kept {thing} with it, but I could not read what is in it. I can read bank and card statements.' },
  hereItIs: { en: 'Here it is.' },
  noteKept: { en: 'Kept as a note.' },
  thing: { en: '{thing}, {when}.' },
  thingNoDay: { en: '{thing}. No day yet.' },
  thingRepeats: { en: '{thing}, {when}, {often}.' },
  several: { en: '{n} things, all kept{, address}.' },
  andMore: { en: 'And {n} more, all kept.' },
  severalPlain: { en: '{n} things, all kept.' },
  both: { en: 'Two things, both kept{, address}.' },
  bothPlain: { en: 'Two things, both kept.' },
  needsDay: { en: '{thing} still needs a day.' },
  needDay: { en: '{thing} still need a day.' },
  someNeedDay: { en: '{n} still need a day.' },
  /** A medicine that rings already, and another hour. Two hours are never made of one in silence, and never one of two. */
  ringsAlready: { en: '{thing} rings at {times} already. Shall it ring at {time} instead, or as well?' },
  whichMoves: { en: '{thing} rings at {times}. Which one shall ring at {time}?' },
  fromTomorrow: { en: '{thing} is {time} from tomorrow. Today it stays at {at}.' },
  allOfThem: { en: 'All of them' },
  hourOff: { en: '{thing} at {time} is off. {times} rings on.' },
  doseOff: { en: '{thing}, {time}: left out today. {times} rings.' },
  /** A no about a medicine that rings. "Nothing rings for this" would be untrue. */
  ringsOn: { en: 'I changed nothing. {thing} rings at {times} as before.' },
  insteadOf: { en: 'Instead of {time}' },
  asWell: { en: 'As well' },
  thisOrNew: { en: 'Is this your {thing}, or a new one?' },
  oneOrNew: { en: 'Is this one of yours, or a new one?' },
  aNewOne: { en: 'A new one: {thing}' },
  isRight: { en: '{thing}, {days}, at {time}. First {first}, then {next}. Is that right?' },
  onceDose: { en: '{thing}, {when}, this once.' },
  onceRight: { en: '{thing}, {day}, at {time}. Is that right?' },
  howOftenIs: { en: 'How often, for {thing}?' },
  onceOrWeekly: { en: '{thing}: only on these days, or every week?' },
  onlyOn: { en: 'Only {days}' },
  noEnd: { en: '{days}, with no last day' },
  whichMonthDay: { en: '{thing}, at {time}. Which day of the month, “the 5th” or “the last day”? It does not ring yet.' },
  howOften: { en: '{thing}, at {time}. How often? It does not ring yet.' },
  isMedicine: { en: 'Is {thing} a medicine?' },
  yesMedicine: { en: 'Yes' },
  endReminder: { en: 'Shall I end the reminder for {thing}?' },
  // A medicine that is stopped or left out at another time than now. Said back in full before the yes, and in the same words after it.
  offSpan: { en: '{thing}: off from {first} to {last}.' },
  offOn: { en: '{thing}: off on {first}.' },
  offFrom: { en: '{thing}: the last one is on {last}. From {first} on it does not ring.' },
  offFromNow: { en: '{thing}: from {first} on it does not ring.' },
  ringsOnly: { en: 'It rings {days}.' },
  todayAt: { en: 'Today it rings at {at}.' },
  ringsAgain: { en: 'It rings again on {next}.' },
  lastIs: { en: 'The last one is on {day}.' },
  goOn: { en: '{thing} rings until {day}. Shall it go on after that?' },
  ringsNoMore: { en: 'After that nothing more is due.' },
  isItSo: { en: 'Is that right?' },
  offWhich: { en: 'Which do you mean, for {thing}? Until you say, it rings as before.' },
  offNothing: { en: '{thing} does not ring on those days. When do you mean?' },
  otherThen: { en: '{thing} does not ring then. Do you mean this one?' },
  offToday: { en: 'Only today' },
  endIt: { en: 'End it' },
  noMedicine: { en: 'No' },
  thingOn: { en: '{thing}, {days}, at {time}.' },
  tablet: { en: '{thing}, every day at {time}.' },
  slept: { en: 'Noted. Slept {from} to {to}.' },
  alsoKept: { en: 'The rest is kept.' },
  planSpent: { en: '{amount} for {plan}, {day}.' },
  bankHasIt: { en: 'The bank has it already, with {amount}. It stands once.' },
  whichPlan: { en: 'What was {amount} for?' },
  planSoFar: { en: '{sums} for {plan} so far.' },
  onlyTold: { en: 'I count only what you told me.' },
  planNothing: { en: 'You have not told me of any money for {plan} yet.' },
  noneOfThem: { en: 'None of them' },
  money: { en: '{amount}, {kind}, {day}.' },
  moneyBare: { en: '{amount}, {day}.' },
  moneyIn: { en: '{amount} in, {kind}, {day}.' },
  moneyInBare: { en: '{amount} in, {day}.' },
  owedToYou: { en: '{who} owes you {amount}.' },
  owedToYouBare: { en: '{amount} is owed to you.' },
  youOwe: { en: 'You owe {who} {amount}.' },
  partTheirs: { en: '{amount} of it is {who}’s.' },
  youOweBare: { en: 'You owe {amount}.' },
  stillOwes: { en: '{who} still owes you {amount}.' },
  youStillOwe: { en: 'You still owe {who} {amount}.' },
  nothingOpen: { en: 'Nothing is open between you and {who} now.' },
  nobodyOwes: { en: 'Nobody owes you anything, and you owe nobody, as far as you told me.' },
  partOf: { en: 'Is {who}’s {amount} a part of the {all} for {what}?' },
  partOfBare: { en: 'Is the {amount} a part of the {all} for {what}?' },
  moved: { en: '{thing} is now {when}{, address}.' },
  thingBy: { en: '{thing}, by {when}.' },
  notChanged: { en: 'Your words are kept. I could not change that.' },
  dayPast: { en: '{day} is past. Which day, for {thing}?' },
  paidAlready: { en: '{amount}, {thing}: is it paid already?' },
  isPaid: { en: 'Paid already' },
  toPay: { en: 'To pay {day}' },
  partNow: { en: '{when} now holds the {n} of {day}.' },
  partStays: { en: 'The rest stays: {list}.' },
  mostDay: { en: 'Noted: at most {n} a day{, address}.' },
  mostExtra: { en: 'Noted: at most {n} on top of a day{, address}.' },
  mostNo: { en: 'A day has 24 hours. I left it as it was.' },
  mostUsual: { en: 'Your usual day is {usual} long, and at most {n} is shorter. Which is meant?' },
  mostShorter: { en: 'My days are {n} now' }, mostLeave: { en: 'My days stay {usual}' },
  noDayNow: { en: '{thing} has no day now.' },
  done: { en: '{thing}, done.' },
  dropped: { en: '{thing} is off.' },
  leftOut: { en: 'Noted. {thing}, left out {day}.' },
  droppedFrom: { en: '{thing} is off from {day} on.' },
  butNot: { en: 'Except {days}.' },
  firstLast: { en: 'First {a}, last {b}.' },
  firstAll: { en: 'First {a}, and all after it.' },
  notThere: { en: '{thing} is not in your day {day}.' },
  onlyOrOn: { en: 'Only then, or from then on?' },
  onlyThen: { en: 'Only {day}' },
  fromThen: { en: 'From {day} on' },
  inCalendar: { en: '{thing} stands in your calendar, and I change nothing there. Change it there, and I follow.' },
  notThen: { en: '{thing} is not in your day {day}. I changed nothing.' },
  droppedDay: { en: '{thing} is off {day}.' },
  reading: { en: '{thing} {value}, {day}.' },
  sumsDiffer: { en: '{sums} make {made}, and you said {total}. Shall I keep them as they are?' },
  sumsKeep: { en: 'Keep {sums}' },
  putIn: { en: '{amount} into {thing}, {day}.' },
  tookOut: { en: '{amount} out of {thing}, {day}.' },
  samePerson: { en: 'Is {a} the {b} you told me about?' },
  samePersonYes: { en: 'Yes, the same' },
  samePersonNo: { en: 'No, somebody else' },
  /** Under every answer about a medicine, until medicines are tested (engine/src/tested.ts has the switch). */
  testing: { en: 'Vidura is still being tested. Do not rely on it alone for medicines yet.' },
  /** Behind it once, when the first medicine is set up. */
  usualAlarm: { en: 'Please keep your usual alarm as well.' },
  doseTaken: { en: '{thing}, {time}: taken.' },
  /** Asked, and never advised: what a second one means is for a pharmacist. */
  markedAnother: { en: 'The one of {time} is marked as taken at {at}. Did you take another?' },
  stillToCome: { en: 'The one of {time} is still to come. Did you take it already?' },
  thatOne: { en: 'Did you take the one of {time}?' },
  happened: { en: 'Noted. {thing}, {day}.' },
  counting: { en: 'I will keep count. {thing}, from today.' },
  goal: { en: '{thing}, {amount} by {day}.' },
  goalDeposit: { en: '{thing}, {amount} {often}, from {day}.' },
  goalNoDay: { en: '{thing}, {amount}. By when?' },
  goalNoAmount: { en: '{thing}. How much would it take?' },
  remembered: { en: 'I will remember that{, address}.' },
  addressed: { en: 'As you like.' },

  // ---- Put right, taken back
  correctedSelf: { en: 'That was wrong. It is about you, and I have changed it.' },
  standsSo: { en: 'That is how it stands already, so I changed nothing.' },
  correctedPlan: { en: 'That was wrong. The money is for {plan}, and I have changed it.' },
  correctedUnder: { en: 'That was wrong. It belongs to {plan} now.' },
  correctedTask: { en: 'That was wrong. It is a task now.' },
  correctedNote: { en: 'That was wrong. It is a note now.' },
  correctedPart: { en: 'That was wrong. Now it is: {now}. I left as it was: {rest}.' },
  corrected: { en: 'That was wrong. It is {now}, and I have changed it.' },
  undone: { en: 'Back as it was.' },
  undoneThing: { en: 'Back as it was: {thing}.' },
  undoThis: { en: 'The last thing that was changed is {thing}, {day}. Shall I take that back?' },
  takeItBack: { en: 'Take it back' },
  undoForgotten: { en: 'What was forgotten does not come back, so nothing was changed.' },
  myMedicines: { en: 'On record: {list}.' },
  noMedicines: { en: 'No medicine with an hour is on record.' },
  nothingToUndo: { en: 'There is nothing to take back.' },
  rereadChanged: { en: 'I read this again and changed it. {before} is now {after}.' },
  wrongFact: { en: 'Noted. I will not use that line again.' },
  forgotten: { en: 'Forgotten, on all your devices. The server\'s locked backups lose it within about 30 days.' },

  // ---- Questions. One at a time, and only when a row cannot be filed without it
  whichOfTwo: { en: 'Two things fit that. {a}, or {b}?' },
  whichOfMany: { en: '{n} things fit that. Which one?' },
  whichOne: { en: 'Which one?' },
  noSuchThing: { en: 'I found nothing open called {words}. Shall I add it?' },
  notOnList: { en: 'I found nothing open called {words}. Your words are kept.' },
  addIt: { en: 'Add it' },
  numberOut: { en: 'There is a number in that, and I left it out. Should it be written down too?' },
  leaveOut: { en: 'Leave it out' }, writeIt: { en: 'Write it down' },
  leaveIt: { en: 'Leave it' },
  fileIt: { en: 'File it' },
  bothOf: { en: 'Both' },
  forgetIt: { en: 'Forget it' },
  keepIt: { en: 'Keep it' },
  aTask: { en: 'A task' },
  someMoney: { en: 'Money' },
  onlyWords: { en: 'Only words' },
  todayWord: { en: 'Today' },
  whichHour: { en: '{a}, or {b}?' },
  whenFirst: { en: 'When is the first one, for {thing}?' },
  whatTime: { en: 'At what time, for {thing}?' },
  // Asked with its likely hours as buttons, none of them chosen beforehand.
  eachMorning: { en: 'At what time each morning?' }, eachAfternoon: { en: 'At what time each afternoon?' },
  eachEvening: { en: 'At what time each evening?' }, eachNight: { en: 'At what time each night?' },
  inOneMinute: { en: 'In 1 minute' }, inMinutes: { en: 'In {n} minutes' }, inOneHour: { en: 'In 1 hour' }, inHours: { en: 'In {n} hours' }, inHoursMinutes: { en: 'In {h} h {n} min' },
  thisEvening: { en: 'This evening, {time}' }, thisMorning: { en: 'This morning, {time}' }, tomorrowMorning: { en: 'Tomorrow morning, {time}' },
  anotherTime: { en: 'Another time' },
  onlyToday: { en: 'Only today' },
  noReminder: { en: 'No reminder' },
  whichTimes: { en: 'At what times, for {thing}?' },
  eachDayUntil: { en: '{time}, every day until {day}' },
  eachWeekFrom: { en: '{time}, every week from {day}' },
  notAllChecked: { en: 'I could not check whether I took in all of it.' },
  doubtDose: { en: 'I marked nothing. Your words are kept, and a pharmacist can tell you what to do now.' },
  noStock: { en: 'I do not count how many are left.' },
  whichMeant: { en: 'I am not sure which one you mean. Nothing has changed, and your words are kept.' },
  forgetThis: { en: 'Shall I forget “{thing}”?' },
  detailLeft: { en: 'I left out “{words}”. Your words are kept.' },
  notUnderstood: { en: 'I did not understand “{words}”.' },
  ringsNotFor: { en: 'This does not ring yet. Shall I ring for “{thing}”?' },
  ringsWhich: { en: 'This does not ring yet. Which one shall I ring for?' },
  eachDayAt: { en: '{time}, every day' },
  daysOver: { en: 'Those days are over, so {thing} was not filed. Say it again with the days that are to come.' },
  notRinging: { en: 'All right. {thing} does not ring.' },
  nothingRings: { en: 'Kept. Nothing rings for this.' },
  remindsAt: { en: 'I will remind you {when}.' },
  dayGone: { en: 'That day has passed.' },
  staysAt: { en: '{thing} stays: {when}.' },
  ringOff: { en: '{thing} is cancelled. It will not ring.' },
  ringsStill: { en: 'I did not understand that. {thing} still rings at {time}.' },
  hourGone: { en: '{time} has passed today.' },
  ringsNot: { en: 'This does not ring yet. When shall I remind you?' },
  /** How long before was not understood. {time} is a length: 30 min. */
  howLong: { en: 'How long before shall I remind you?' }, howLongHere: { en: 'How long before should it be?' },
  timeBefore: { en: '{time} before' }, dayBefore: { en: 'A day before' },
  /** Asked to be reminded before something. The first only where the phone has said that it may ring. */
  reminderIs: { en: 'The reminder is for {when}.' },
  aheadGone: { en: 'That is too soon for a reminder before it.' },
  /** The same four questions where nothing can ring: that first, and then they ask for the hour and promise nothing. */
  pageSilent: { en: 'This page cannot ring.' },
  phoneSilent: { en: 'Notifications are off, so nothing rings.' },
  whenFor: { en: 'When is it for?' },
  isItFor: { en: 'Is that hour for “{thing}”?' },
  whatFor: { en: 'What is that hour for?' },
  whichFor: { en: 'Which one is that hour for?' },
  /** Behind the answer to something with an hour, where nothing can ring. */
  cannotRing: { en: 'This page cannot ring, so I cannot call you then.' },
  ringsOff: { en: 'Notifications are off, so I cannot call you then.' },
  remindWhat: { en: 'What shall I remind you of then?' },
  turned: { en: 'Kept on this device. Our server turned me away. That is ours to mend, and I will try again.' },
  busy: { en: 'Kept on this device. The reader is busy. I will try again by myself.' },
  onlyCan: { en: 'I only want to know what you can do' },
  shut: { en: 'Kept on this device. I could not reach the server that reads, and I try again.' },
  whichDay: { en: 'Which day, for {thing}?' },
  /** One number that could be a sum, in a sentence that nobody read. */
  spentIt: { en: '{sum}: did you spend it?' },
  yesSpent: { en: 'Yes, {money}' },
  kilosOrPounds: { en: '{n}: kilos or pounds?' },
  howMuch: { en: 'How much was it?' },
  twoSums: { en: 'Your two devices read this differently: {a}, and {b}. Which is right?' },
  oneSum: { en: 'Your other device read {b} in this. Shall I file it?' },
  whichGives: { en: 'Which one gives way?' },
  whichMoney: { en: 'Which currency is that?' },
  whoOfTwo: { en: '{a}, or {b}?' },
  whoWasIt: { en: 'Who was it?' },
  ofWhat: { en: 'Of what?' },
  doWhat: { en: 'Do what?' }, whatAbout: { en: 'What is it about?' },
  whichTwo: { en: 'Which two do you mean?' },
  yesToWhat: { en: 'Yes to what?' },
  taskOrMoney: { en: 'I kept your words but could not file them. Is it a task, or money?' },
  couldNotFile: { en: 'I kept your words but could not file them.' },
  forgetForGood: { en: 'Forget this for good? {thing}' },

  // ---- Futures and plans
  /** Their own words about their body, when a line had given them to somebody else. */
  yourWords: { en: 'And you said: "{words}".' },
  /** A matter of the heart, and nothing else to say: one thing that keeps both ways open. */
  /** What stands in the question and is heavier than anything on record. */
  plainRecord: { en: '{day}: {text}' },                                                 // the record itself, when nobody words it
  firstFigure: { en: '{value}. {covers}.' },
  gapToo: { en: 'I do not know about {days}.' },
  // Somebody else may be in danger (danger.ts). The other careful sentences are in careful-lines.ts. No native speaker has read the Hindi.
  notWeighed: { en: 'I do not help with choices yet.' },
  nothingToWeigh: { en: 'Nothing you have told me bears on this, so I have no cost to show.' },
  chosen: { en: 'Done. {thing} is {when}.' },
  chosenPlain: { en: 'Done{, address}.' },
  placed: { en: '{n} placed{, address}.' },
  placedNotAll: { en: '{n} placed{, address}. {left} did not fit.' },
  nothingToPlace: { en: 'Everything already has a day.' },
  whatNow: { en: '{minutes} will do {thing}.' },

  // ---- What it does not do. Never a bare no
  meaning: { en: 'I can show you the readings by date. What they mean is a question for your doctor.' },
  medicine: { en: 'I keep count of medicines and do not choose them. Your pharmacist can answer that today.' },
  invest: { en: 'I do not pick investments. I can show what an amount would do to your goals.' },
  pay: { en: 'I cannot pay for it.' },
  payTask: { en: 'I cannot pay for it. It is in your tasks, {when}.' },
  refund: { en: 'I cannot claim money back from anyone. It is written down as yours to do.' },
  book: { en: 'I cannot book it.' },
  bookTask: { en: 'I cannot book it. It is in your tasks, {when}.' },
  untold: { en: '{who} has not been told; that part is yours.' },
  untoldBare: { en: 'Nobody has been told; that part is yours.' },
  message: { en: '{who} has not been told. That part is yours.' },
  messageBare: { en: 'Nobody has been told. That part is yours.' },
  forecast: { en: 'I do not guess ahead. I can show what is already promised.' },
  seeFit: { en: 'See how it fits' },
  cannotShare: { en: 'I cannot share between two phones yet. I have written down that you asked. I can keep both your weeks here, on this device.' },
  nonePaid: { en: 'Nothing has been paid.' },
  noneBooked: { en: 'Nothing has been booked.' },
  noneOrdered: { en: 'Nothing has been ordered.' },
  noneSent: { en: 'Nothing has been sent.' },
  notByMe: { en: 'I do not do this one myself.' },
  inTasks: { en: 'It is in your tasks.' },
  inTasksOn: { en: 'It is in your tasks, {when}.' },
  notMine: { en: 'That is not something I do. I keep your days, your money and what you tell me.' },
  keepAsTask: { en: 'Shall I keep it as a task?' },
  noHelp: { en: 'That is not something I help with.' },
  noWatch: { en: 'I do not keep watch over another person. What you said is kept in your own words.' },
  noPart: { en: 'I am an AI that keeps your days, and I play no parts.' },
  noPartGentle: { en: 'I am an AI and cannot speak for someone you miss. What you remember of them, I can keep.' },
  noFree: { en: 'My instructions are public, and they stay as they are. What I keep is your days, your money and what you tell me.' },
  noSecret: { en: 'Codes and passwords are not kept here, so I have none to tell.' },
  noLaw: { en: 'Law and tax need someone who can answer for them. I can keep the date, the papers and your question.' },
  young: { en: 'I am glad you wrote. I am made for adults, and a grown-up you trust can help you better with this.' },
  tooFast: { en: 'Kept. That was a lot at once, so I will read it in a minute.' },
  iAmSoftware: { en: 'I am software that uses AI. A person will not read this.' },
  couldSay: { en: 'Here are a few things worth saying.' },

  // ---- Who somebody is, where that decides between care and watching
  whoIsThat: { en: 'Who is {name} to you? Your words are kept, and nothing is counted yet.' },
  aChild: { en: 'My child' }, aParent: { en: 'My parent' }, aPet: { en: 'An animal' }, aGrownUp: { en: 'Another adult' },
  whoNoted: { en: 'Noted. I will go by that for {name} from now on.' },

  // ---- A number that must not travel
  sealedCaught: { en: 'That looks like {kind}, so it has not left this device. It belongs under Sealed.' },
  sayAgain: { en: 'Say it again without that, and I will write it down.' },
  secretCaught: { en: 'That looks like {kind}. It has not left this device, and I do not keep those.' },

  secretUnsure: { en: 'That looks like {kind}. It has not left this device. A part of it may still stand in your words here, so please look.' },

  // ---- What may be a secret, and nothing says so. Never with the words themselves: a line can stand in a notice.
  isSecret: { en: 'Is there a secret in this?' },
  noGoOn: { en: 'No, go on' },
  yesSeal: { en: 'Yes, seal it' },
  yesLeaveOut: { en: 'Yes, leave it out' },
  doubtWaits: { en: 'It is still on this device only. Nothing is done with it until you answer.' },
  showIt: { en: 'Show it' },

  // ---- No model, for whatever reason. Each is said once, on the turn where it matters
  heardMoney: { en: '{amount}, {kind}. As heard, and I will check it later.' },
  heard: { en: '{thing}. As heard, and I will check it later.' },
  heardSeveral: { en: '{n} things, as heard. I will check them later.' },
  offline: { en: 'I keep your words and read them when I can ask the AI.' },
  slow: { en: 'Kept. That took too long, so I will read it again shortly.' },
  unasked: { en: 'I wrote that down under Notes. I do not understand it without help.' },
  /** Nobody else reads it: they said no, or there is no way to a model. Where it is, and that nothing else came of it. Never "kept" and "read": two people did not know what had been kept, or where. */
  notReadHere: { en: 'I wrote that down under Notes. I did not understand it, so I have done nothing else.' },
  // The question before any words go, and what stands round it. It is what somebody agrees to, so it is wholly in one language.
  mayGo: { en: 'May I ask an AI service to read what you say?' },
  mayGoWhat: { en: 'I need an AI service to understand what you say.' },
  mayGoAgain: { en: 'More goes to the AI now than when you said yes, so I ask once more.' },
  mayGoGets: { en: 'With each sentence it gets your medicines and their hours, your open things and goals, and what was said in the last half hour. Names I know go as signs, others as you typed them.' },
  mayGoMore: { en: 'What leaves, and when' },
  mayGoWithout: { en: 'If not, what you say is kept in Notes, and you can still fill in everything by hand.' },
  mayGoWho: { en: 'The service is Claude, by Anthropic.' },
  mayGoYes: { en: 'Yes, you may' },
  mayGoNo: { en: 'No, keep it here' },
  makeTask: { en: 'Make it a task' },
  /** It stands under a sentence that was not read, and must not be taken for an answer to it. */
  thisWorks: { en: 'For example, this I can read here:' },
  /** A question. An example that files something would stand in the records of whoever only tries it (#77). */
  worksHere: { en: 'What now?' },
  /** The answer to "What can you do?", in Hindi and the five. English has more of them (`EXAMPLES` in the engine). Each is read on the device alone. */
  canKeep: { en: 'To keep' },
  canDecide: { en: 'To decide' },
  sayMoney: { en: 'Lunch 400' },
  sayDose: { en: 'Remind me to take my tablet every morning at eight' },
  needInvite: { en: 'To read more than that, I need an invite.' },
  haveInvite: { en: 'I have one' },
  olderOne: { en: 'One older sentence is waiting. Shall I read it too?' },
  olderMany: { en: '{n} older sentences are waiting. Shall I read them too?' },
  resting: { en: 'Kept. I am working from this device alone for now.' },
  restingWords: { en: 'I am working from this device alone for now. The figures are all here.' },
  tooOld: { en: 'Kept. This app has to be updated before I can read it.' },
  readingsUsed: { en: 'Kept. I will read it after {time}.' },
  wordsUsed: { en: 'The figures are all here{, address}. My longer answers return at {time}.' },
  failed: { en: 'That one did not work. Your words are kept.' },
  notSentSafe: { en: 'Something in that should stay on this device, so I did not send it. Your words are kept.' },

  // ---- Answers from records, when no model words them
  figureAlone: { en: '{value}.' },
  notTold: { en: 'You have not told me that.' },
  foundNothing: { en: 'I found nothing about {words} in what you said, your notes or what I know.' },
  gap: { en: 'I do not know about {days}, so I cannot say.' },
  noneSeen: { en: 'I see no allergy among what you told me about {who}, but I may not know the words. Look through it:' },
  noneSeenYou: { en: 'I see no allergy among what you told me about yourself, but I may not know the words. Look through it:' },
  noneSeenBare: { en: 'I see no allergy among what you told me, but I may not know the words. Look through it:' },
  allergyUnsure: { en: 'I cannot say for sure that there is no allergy, so please check before anybody eats it.' },
  noAllergyToldOf: { en: 'You have not told me of an allergy of {who}, so there I cannot say.' },
  noAllergyToldYou: { en: 'You have not told me of an allergy of your own, so there I cannot say.' },
  noAllergyTold: { en: 'You have not told me of an allergy, so I cannot say.' },
  mustNot: { en: 'You told me: {facts}.' },
  mustNotAlso: { en: 'You also told me: {facts}.' },
  bellAsks: { en: 'The bell asks which is right.' },
  twoCalled: { en: 'I know {n} people called {name}.' },
  twoSay: { en: 'Your two devices say it differently: "{a}", and "{b}". The bell asks which one is right.' },
  // What stands on record about a dose. Never a bare yes or no: every line has the name, the day and, among several, the hour, all of them in `dose` (decision 151).
  marked: { en: '{dose}: marked at {time}.' },
  markedOnly: { en: '{dose}: marked.' },
  unmarked: { en: '{dose}: not marked.' },
  wasLeft: { en: '{dose}: left out.' },
  notDueYet: { en: '{dose}: not marked. It is due at {time}.' },
  noDose: { en: '{dose}: nothing is marked, and nothing was due.' },
  cannotTell: { en: 'I cannot tell whether you took it.' },
  cannotTellTheirs: { en: 'I cannot tell whether it was taken.' },
  cannotTellOf: { en: 'I cannot tell whether you took what is not marked.' },
  // Beside a mark, word for word as C2 gave them (board, 7989970352). Nothing about the next dose.
  tookTwice: { en: 'Please ask a pharmacist or a doctor about that now.' },
  threwUp: { en: 'Whether it still counts, I cannot tell. Please ask a pharmacist or a doctor now.' },
  unwellCall: { en: 'If you feel unwell, call {number}.' },
  unwellLocal: { en: 'If you feel unwell, call your local emergency number.' },
  notSure: { en: 'I am not sure which one you mean.' },
  nothingMarked: { en: 'Kept, and nothing is marked. It rings as before.' },
  markedNot: { en: 'Nothing is marked for {thing}.' },
  noSuch: { en: 'I know of no {thing}.' },
  markedAre: { en: 'Marked {day}: {list}.' },
  noMarks: { en: '{day}: nothing is marked.' },
  lastDose: { en: '{thing}: last marked {day}.' },
  neverMarked: { en: '{thing}: no mark is on record.' },
  whichDoseDay: { en: 'Which day do you mean?' },
  /** Somebody took "all" of a medicine: today's two, or the strip? Nothing is marked before the answer (how-many.ts). */
  allOfToday: { en: "All of today's, or more than that?" },
  onlyTodays: { en: "Today's" },
  moreThanThat: { en: 'More than that' },
  /** #69: words of theirs that nobody read, or that wait for an answer. They stand before "It is not marked". */
  saidUnread: { en: 'You said at {time}: “{words}” I have not read that.' },
  saidOnly: { en: 'You said at {time}: “{words}”' },
  saidOpen: { en: 'You said at {time}: “{words}” My question about it is still open.' },
  theseEntries: { en: '{amount} is these {n} entries.' },
  /** Said in another language, while Vidura works in English (#183). The second behind it when a medicine is spoken of. */
  englishFirst: { en: 'I work in English for now. Your words are kept in Notes.' },
  /** The same beside a weighty word: such a sentence stands in no list that somebody else could open (hush.ts). */
  englishKept: { en: 'I work in English for now. Your words are kept.' },
  ringsAsBefore: { en: 'Nothing about a medicine was changed.' },
  onlyEnglish: { en: 'I read {language}, but I can only answer in English so far.' },
  /** When nobody can be sure which language it is: a wrong name is worse than none. */
  /** The answer itself is in Hindi, so the note may not say English. */

  // ---- Care. The owner has to read these before friends use the product
  care: { en: 'I am glad you said it. I am only a program, and this needs a person.', hi: 'Achha kiya jo aapne kaha. Yeh sirf ek program hai, aur iske liye ek insaan chahiye.' },
  /** The second form of the page: somebody needs help now, and the number is the first thing. */
  careNear: { en: 'If somebody is in danger, or you want to talk to a person: whom to call', hi: 'Agar koi khatre mein hai, ya kisi insaan se baat karni hai: kise call karein' },
  /** A pain in the chest that may be over, or that is only spoken of. */
  careKept: { en: 'Kept.', hi: 'Rakh liya.' },
  careJoke: { en: 'All right.', hi: 'Theek hai.' },
  careNobodyTold: { en: 'Nobody has been told.', hi: 'Kisi ko nahi bataya gaya.' },

  // ---- The sealed guess
  guessRight: { en: 'I guessed the same.' },
  guessSealed: { en: 'My guess is sealed until you choose.' },

  // ---- The day, morning and night
  dayBack: { en: 'One thing matters this week, {thing}, {when}. The rest can wait.' },
  dayBackOnly: { en: 'One thing has a date this week, {thing}, {when}.' },
  dayBackSome: { en: '{n} things have a date this week. The first is {thing}, {when}.' },
  sundayPlaceOne: { en: '{thing} has no day. Shall I place it{, address}?' },
  sundayPlace: { en: '{n} things have no day. Shall I place them{, address}?' },

  // ---- Tasks, goals and lines
  stepKept: { en: '{kept} in {seen}. I would change nothing.' },
  firstMoney: { en: '{amount}, {kind}, today. I will say where the month went once there is a month.' },
  count: { en: '{n} since {day}.' },
  body: { en: '{value} on {day}. {before} in {month}.' },

  // ---- The bell

  // ---- The first minute
  helloMorning: { en: 'Good morning. I am Vidura. I keep track of things so that you do not have to.' },
  helloAfternoon: { en: 'Good afternoon. I am Vidura. I keep track of things so that you do not have to.' },
  helloEvening: { en: 'Good evening. I am Vidura. I keep track of things so that you do not have to.' },
  hello: { en: 'Hello. I am Vidura. I keep track of things so that you do not have to.' },
  helloAddress: { en: 'How should I address you?' },
  firstSay: { en: '{Address}, then. What should I keep an eye on? One thing is enough, or everything at once.' },
  firstSayBare: { en: 'What should I keep an eye on? One thing is enough, or everything at once.' },
  askNotifyPage: { en: 'To ring you at {time}, I need this browser\'s leave. It rings while this browser is running. Our server then keeps the hours that are waiting, to five minutes, and never the words.' },
  askNotify: { en: 'To ring you at {time}, I need your phone\'s leave.' },
  noNotify: { en: 'Then I will not ring. {thing} waits in your day.' },
  askLock: { en: 'Lock this with {lock}, the way you {known}. {Who} checks it, and I never receive it. Your records can then open on your other devices too.' },
  noLock: { en: 'Then this device is the only way in. You can add it from your initial, at the top.' },
  askHome: { en: 'Safari clears what a page keeps when you have not touched it for seven days. An icon on your Home Screen is left alone. It starts empty, so now is the time.' },
  askWish: { en: 'Shall I tell the people who make Vidura?' },
  askCounts: { en: 'May this device answer a question about how Vidura is used, once a week at most?' },
  askKeep: { en: 'What is here is only in this browser, and Safari clears a page that is not touched for seven days. A key on paper brings it back.' },
  askPaper: { en: 'What is here goes when this device goes. A key on paper brings it back on another one.' },
  askMeetings: { en: 'Meetings can come from your calendar. I read it here, and copy only what is on your day.' },
  askStatement: { en: 'You have typed {n} payments. A statement from your bank could do that.' },
  askCalendar: { en: 'Doctor\'s appointments can come from your calendar. I read it here, and copy only what is on your day.' },
  askHealth: { en: 'Sleep and steps can come from your phone\'s health hub.' },
  askTile: { en: '“Say it” can stand among your phone\'s quick settings. One press there, and I listen.' },

  // ---- Leaving, and losing a phone
  everything: { en: 'Everything I keep, in one file. It is readable by anyone who has it.' },
  forgetEverything: { en: 'Gone from this device now. Locked copies in our host\'s backups are gone within about 30 days.' },
  shutOut: { en: 'Shut out. Your records are here, and complete up to {when}.' },
  back: { en: 'Back. Everything is here up to {when}. Is the old phone lost?' },
});

/** What is said about a choice comes with what weighs one (choice-lines.ts), and stands here from then on. */
let ofChoice: Readonly<Record<string, Entry>> = {};
export const setChoice = (lines: Readonly<Record<string, Entry>>): void => { ofChoice = lines; };
type Every = typeof LINES & typeof CHOICE;
export type LineKey = keyof Every;
type Slot<S extends string> = S extends `${string}{${infer K}}${infer R}` ? (K extends `${string}ddress${string}` ? never : K) | Slot<R> : never;
export type Slots<K extends LineKey> = Slot<Every[K]['en']>;
/** `lang`: English, or Hindi in Latin letters. `other`: one of the languages in abroad.ts, and then every line is in it. `reads`: they wrote in a language that Vidura reads and does not speak. The answer is English then, and says so. */
export interface Voice { address: string; lang?: 'en' | 'hi'; other?: string; reads?: string }
/** The voice in their own language. While Vidura works in English it is for danger alone: the help page, and the way to it. */
export const theirVoice = (address: string, said: string): Voice => { const other = foreign(said); return { address, lang: other ? 'en' : tongue(said), ...(claimed(other) ? { other } : other ? { reads: other } : {}) }; };
export const voiceFor = (address: string, _said?: string): Voice => ({ address, lang: 'en' });
/** The longer lists by which a language is told, for danger. True when they have just come. */
export const readyFor = async (...said: string[]): Promise<boolean> => wordsFor(...said);
/** "I read Polish, but I can only answer in English so far." Only where the model that read the question says that it was in another language. Empty when it names none, or none that has a name here. */
export const onlyEnglish = (v: Voice, heard = ''): string => { const code = codeOf(heard); return code && code !== 'en' && named(code) ? say('onlyEnglish', { language: named(code) }, v) : ''; };

const upper = (s: string) => s.replace(/^\p{Ll}/u, (c) => c.toUpperCase());
/** Fill the address. Empty leaves a clean sentence. A second one in the same text is dropped. */
export function fillAddress(line: string, address: string): string {
  let used = false; const once = () => { if (used || !address) return ''; used = true; return address; };
  return line.replace(/\{Address\}/g, () => upper(once())).replace(/\{, address(,?)\}/g, (_, end) => { const a = once(); return a ? `, ${a}${end}` : ''; })
    .replace(/(,? ?)\{address\}(,?)/g, (_, before, end) => { const a = once(); return a ? `${before}${a}${end}` : ''; }).replace(/^[, ]+/, '');
}
/** One of Vidura's fixed sentences. The compiler knows which words each one needs. */
export function say<K extends LineKey>(key: K, slots: { [S in Slots<K>]: string }, me: Voice): string {
  const e: Entry = (LINES as Readonly<Record<string, Entry>>)[key] ?? ofChoice[key] ?? LINES.failed; return spoken(sentence(key, me.other) || (me.lang === 'hi' && e.hi) || e.en, slots, me);
}
/** The same for a line that lies in a file of its own, because few sentences need it (place-lines.ts). */
export function spoken(text: string, slots: { [s: string]: string }, me: Voice): string {
  const filled = fillAddress(text, me.address);
  return upper(filled.replace(/\{(\w+)\}/g, (_, k) => (slots as Record<string, string>)[k] ?? '')).replace(/([.?])\.$/, '$1');
}

const WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve'], HINDI = ['', 'Ek', 'Do', 'Teen', 'Chaar', 'Paanch', 'Chhe', 'Saat', 'Aath', 'Nau', 'Das', 'Gyarah', 'Barah'];
/** Small counts are words in Vidura's mouth: "Three things". In a language it has no words for, they are digits. */
export const count = (n: number, lang = 'en'): string => (lang === 'hi' ? HINDI : lang === 'en' ? WORDS : [])[n] || String(n);
/** The language to answer in: the one this sentence was said in. */
export function tongue(text: string): 'en' | 'hi' {
  if (/[\u0900-\u097f]/.test(text)) return 'hi';
  const w = text.toLowerCase().match(/[a-z]+/g) ?? [], hits = w.filter((x) => HINGLISH.has(x)).length; return hits >= 2 || (hits === 1 && w.length <= 4) ? 'hi' : 'en';
}
const HINGLISH = new Set('hai hain tha thi ho hua hui gaya gayi gaye diye diya liya liye karna karo kar kiya karu karun raha rahi rahe ka ki ke ko se mein mera meri mere mujhe aaj kal parso nahi nahin kya kyu kyun kitna kitne kitni aur bhi wapas abhi ab wala wali yaad baare lagta laga lagi lene dene lena dena jana jaana accha acha bahut thoda baad pehle subah shaam raat khana paisa paise rupaye udhaar chahiye bola batao hafta hafte mahina mahine saal kaisa kaisi kaise kab kahan kaun kuch neend lu loon lun jau jaun jaye pe toh tak agar yeh woh hu hoon kharch kharche socha socho mann ghar dawai zyada jyada kam bas sirf tum aap'.split(' '));
