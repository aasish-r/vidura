// Every sentence Vidura says by itself, in one place, so that the voice can be read in one sitting. docs/design/voice.md is the rule book and a test reads each line against it.
//
// {thing}        filled by the phone
// {, address}    ", madam", or nothing. {, address,} the same in the middle of a sentence. {Address} opens one
// A line with no address slot never carries one: bad news, health, money trouble, a mistake of ours, care, the lock screen.
//
// All of them are English (#183, #192).

import type { CHOICE } from './choice-lines.ts';

export type Entry = { readonly en: string };
const table = <const T extends Record<string, Entry>>(t: T): T => t;

export const LINES = table({
  // ---- Kept
  sayOnceMore: { en: 'I ask that differently now, so nothing was changed. Please say it once more.' },
  kept: { en: 'Kept.' },
  noted: { en: 'Noted.' },
  fileBeside: { en: 'I have kept {thing} with it, but I could not read what is in it. I can read bank and card statements.' },
  thing: { en: '{thing}, {when}.' },
  daysAway: { en: '{thing}, {from} to {until}.' },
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
  asWell: { en: 'As well' },
  onceDose: { en: '{thing}, {when}, this once.' },
  moreOften: { en: '{thing} is taken {days}. Every day from now on?' },
  doseStays: { en: 'I could not change {thing} like that, so it rings as before.' },
  whatHour: { en: 'At what time shall {thing} ring?' },
  todayAt: { en: 'Today it rings at {at}.' },
  stillRings: { en: '{name} still rings at {at}. Tell me if I should stop it.' },
  goOn: { en: '{thing} rings until {day}. Shall it go on after that?' },
  offToday: { en: 'Only today' },
  thingOn: { en: '{thing}, {days}, at {time}.' },
  tablet: { en: '{thing}, every day at {time}.' },
  slept: { en: 'Noted. Slept {from} to {to}.' },
  planSpent: { en: '{amount} for {plan}, {day}.' },
  bankHasIt: { en: 'The bank has it already, with {amount}. It stands once.' },
  money: { en: '{amount}, {kind}, {day}.' },
  moneyBare: { en: '{amount}, {day}.' },
  moneyIn: { en: '{amount} in, {kind}, {day}.' },
  moneyInBare: { en: '{amount} in, {day}.' },
  owedToYou: { en: '{who} owes you {amount}.' },
  owedToYouBare: { en: '{amount} is owed to you.' },
  youOwe: { en: 'You owe {who} {amount}.' },
  partTheirs: { en: '{amount} of it is {who}’s.' },
  youOweBare: { en: 'You owe {amount}.' },
  isLoan: { en: 'You owe {who} {amount}. The payment of {day} is that loan, and no income.' },
  isLoanBare: { en: 'The {amount} of {day} are borrowed, and no income. Tell me from whom, and I keep what you owe.' },
  isLent: { en: '{who} owes you {amount}. The payment of {day} is that, and no spending.' },
  isLentBare: { en: 'The {amount} of {day} are lent, and no spending. Tell me to whom, and I keep what you get back.' },
  isBackIn: { en: '{who} paid back {amount}. I do not count it as income.' },
  isBackOut: { en: 'You paid back {amount} to {who}. I do not count it as spending.' },
  isLess: { en: '{amount} came back to you. I take it off your spending, and it is no income.' },
  isCame: { en: '{what}, {amount}, {day}. I count it as money that came in.' },
  isCameBare: { en: '{amount}, {day}. I count it as money that came in.' },
  stillOwes: { en: '{who} still owes you {amount}.' },
  youStillOwe: { en: 'You still owe {who} {amount}.' },
  nothingOpen: { en: 'Nothing is open between you and {who} now.' },
  nobodyOwes: { en: 'Nobody owes you anything, and you owe nobody, as far as you told me.' },
  partOf: { en: 'Is {who}’s {amount} a part of the {all} for {what}?' },
  partOfBare: { en: 'Is the {amount} a part of the {all} for {what}?' },
  moved: { en: '{thing} is now {when}{, address}.' },
  /** Behind it, so that nobody loses an hour without seeing it. */
  wasAt: { en: 'Before, it was {when}.' },
  /** Two things may have one name. Said when the second one is written down. */
  staysToo: { en: 'The one {when} stays as well.' },
  thingBy: { en: '{thing}, by {when}.' },
  notChanged: { en: 'I could not change that, so it is as it was. Open it and change it there, or tell me once more with its name.' },
  notChangedOf: { en: 'I could not change “{thing}” that way, so it is as it was. Open it and change it there.' },
  /** What a tag did, or why it could not be. */
  tagOn: { en: '{thing} is under {tag} now.' }, tagAlso: { en: '{thing} is under {tag} now, and still under {also}.' }, tagNew: { en: '{tag} is a new tag, and {thing} is under it now.' }, tagOff: { en: '{thing} is no longer under {tag}.' },
  tagHas: { en: '{thing} is under {tag} already.' }, tagHasNot: { en: '{thing} is not under {tag}, so there is nothing to take off.' }, tagsFull: { en: '{thing} has {n} tags, and there is no room for more. Take one off first.' },
  tagNotHere: { en: '{thing} cannot go under {tag}: only tasks, notes and what comes again have tags. Tell me a task for it, and I put that under {tag}.' }, thatNote: { en: 'That note' },
  tagOrGroup: { en: 'Is {tag} your own tag, or the group you share with others?' }, myTag: { en: 'My own tag' }, theGroup: { en: 'The group' }, whichTag: { en: 'Which {tag} do you mean?' },
  toPay: { en: 'To pay {day}' },
  partNow: { en: '{when} now holds the {n} of {day}.' },
  partStays: { en: 'The rest stays: {list}.' },
  openAgain: { en: '{things}: open again.' },
  noDayNow: { en: '{thing} has no day now.' },
  done: { en: '{thing}, done.' },
  dropped: { en: '{thing} is off.' },
  leftOut: { en: 'Noted. {thing}, left out {day}.' },
  droppedFrom: { en: '{thing} is off from {day} on.' },
  butNot: { en: 'Except {days}.' },
  notThere: { en: '{thing} is not in your day {day}.' },
  inCalendar: { en: '{thing} stands in your calendar, and I change nothing there. Change it there, and I follow.' },
  droppedDay: { en: '{thing} is off {day}.' },
  reading: { en: '{thing} {value}, {day}.' },
  putIn: { en: '{amount} into {thing}, {day}.' },
  tookOut: { en: '{amount} out of {thing}, {day}.' },
  /** Under every answer about a medicine, until medicines are tested (engine/src/tested.ts has the switch). */
  testing: { en: 'Vidura is still being tested. Do not rely on it alone for medicines yet.' },
  /** Behind it once, when the first medicine is set up. */
  usualAlarm: { en: 'Please keep your usual alarm as well.' },
  doseTaken: { en: '{thing}, {time}: taken.' },
  happened: { en: 'Noted. {thing}, {day}.' },
  counting: { en: 'I will keep count. {thing}, from today.' },
  goal: { en: '{thing}, {amount} by {day}.' },
  goalDeposit: { en: '{thing}, {amount} {often}, from {day}.' },
  goalNoDay: { en: '{thing}, {amount}. By when?' },
  goalNoAmount: { en: '{thing}. How much would it take?' },
  remembered: { en: 'I will remember that{, address}.' },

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
  tookThen: { en: 'As you told me: {list}.' },
  noneThen: { en: 'I know of no medicine from those days.' },
  noMedicines: { en: 'No medicine with an hour is on record.' },
  nothingToUndo: { en: 'There is nothing to take back.' },
  wrongFact: { en: 'Noted. I will not use that line again.' },
  forgotten: { en: 'Forgotten, on all your devices. The server\'s locked backups lose it within about 30 days.' },

  // ---- Questions. One at a time, and only when a row cannot be filed without it
  whichOne: { en: 'Which one?' },
  addIt: { en: 'Add it' },
  leaveOut: { en: 'Leave it out' }, writeIt: { en: 'Write it down' },
  leaveIt: { en: 'Leave it' },
  fileIt: { en: 'File it' },
  bothOf: { en: 'Both' },
  forgetIt: { en: 'Forget it' },
  keepIt: { en: 'Keep it' },
  onlyWords: { en: 'Only words' },
  anotherTime: { en: 'Another time' },
  doubtDose: { en: 'I marked nothing. Your words are kept, and a pharmacist can tell you what to do now.' },
  doubtDoseOf: { en: 'Of {thing} I marked nothing. Your words are kept, and a pharmacist can tell you what to do now.' },
  noStock: { en: 'I do not count how many are left.' },
  whichMeant: { en: 'I am not sure which one you mean. Nothing has changed. Tell me its name, or open it and say it there.' },
  whichOf: { en: 'Which one do you mean?' }, whichThis: { en: 'Do you mean “{thing}”?' },
  /** After a tap, when not even that helped. */
  stillUnclear: { en: 'I know you mean “{thing}”, and not what to do with it. Nothing has changed. Open it and say it there.' },
  needsTap: { en: 'That does not come back, so it needs your tap on the button.' },
  notDone: { en: 'I have not done this yet: {things}. Say it by itself.' },
  restWaits: { en: 'The rest waits for your answer.' },
  notBack: { en: 'Nothing was taken back. Each answer has its own Undo.' },
  nowUsual: { en: 'These are now your usual hours. That they hold only {when} I cannot keep yet.' },
  cutAt: { en: 'This was long, and I read it only as far as “{words}”. Tell me the rest by itself.' },
  onlyRemembered: { en: 'You did not say “{what}”. I only remember it from before, and nothing is written down yet. Shall I take it?' }, whichMedicine: { en: 'Which medicine is it, and at what hour? Nothing is written down yet.' }, sayItFirst: { en: 'I only remember “{what}” from before, and you did not say it now. So I have done nothing. Tell me what to do with it.' }, yesThat: { en: 'Yes, {what}' },
  whichSum: { en: 'Is it {one} or {two}? Nothing is written down yet.' },
  notUnderstood: { en: 'I did not understand “{words}”.' },
  remindsAt: { en: 'I will remind you {when}.' },
  /** Asked to be reminded before something. The first only where the phone has said that it may ring. */
  reminderIs: { en: 'The reminder is for {when}.' },
  aheadGone: { en: 'That is too soon for a reminder before it.' },
  /** Behind the answer to something with an hour, where nothing can ring. */
  cannotRing: { en: 'This page cannot ring, so I cannot call you then.' },
  ringsOff: { en: 'Notifications are off, so I cannot call you then.' },
  /** Behind a medicine that was told in a browser, where the app is on a phone of theirs. */
  phoneRings: { en: 'Your phone app rings for it, and this browser stays quiet.' },
  phoneLater: { en: 'Your phone app rings for it, once it has heard of it, at the latest when you open it there.' },
  turned: { en: 'Kept on this device. Our server turned me away. That is ours to mend, and I will try again.' },
  busy: { en: 'Kept on this device. The reader is busy. I will try again by myself.' },
  shut: { en: 'Kept on this device. I could not reach the server that reads, and I try again.' },
  whichDay: { en: 'Which day, for {thing}?' },
  twoSums: { en: 'Your two devices read this differently: {a}, and {b}. Which is right?' },
  oneSum: { en: 'Your other device read {b} in this. Shall I file it?' },
  whichGives: { en: 'Which one gives way?' },
  ofWhat: { en: 'Of what?' },
  doWhat: { en: 'Do what?' }, whatAbout: { en: 'What is it about?' },
  whichTwo: { en: 'Which two do you mean?' },
  yesToWhat: { en: 'Yes to what?' },
  couldNotFile: { en: 'I could not make anything of this, and nothing has changed. Say it once more in other words.' },

  // ---- Futures and plans
  /** Their own words about their body, when a line had given them to somebody else. */
  yourWords: { en: 'And you said: "{words}".' },
  /** A matter of the heart, and nothing else to say: one thing that keeps both ways open. */
  /** What stands in the question and is heavier than anything on record. */
  plainRecord: { en: '{day}: {text}' },                                                 // the record itself, when nobody words it
  firstFigure: { en: '{value}. {covers}.' },
  gapToo: { en: 'I do not know about {days}.' },
  notWeighed: { en: 'I do not help with choices yet.' },
  nothingToWeigh: { en: 'Nothing you have told me bears on this, so I have no cost to show.' },
  chosen: { en: 'Done. {thing} is {when}.' },
  chosenPlain: { en: 'Done{, address}.' },
  placed: { en: '{n} placed{, address}.' },
  placedNotAll: { en: '{n} placed{, address}. {left} did not fit.' },
  nothingToPlace: { en: 'Everything already has a day.' },
  noLengthOne: { en: 'One has no length yet, so I left it out.' },
  noLengthMore: { en: '{n} have no length yet, so I left them out.' },
  whatNow: { en: '{minutes} will do {thing}.' },

  // ---- What it does not do. Never a bare no
  meaning: { en: 'I can show you the readings by date. What they mean is a question for your doctor.' },
  medicine: { en: 'That is for a doctor or a pharmacist to say. I only count and remind.' },
  invest: { en: 'I do not pick investments. I can show what an amount would do to your goals.' },
  pay: { en: 'I cannot pay for it.' },
  refund: { en: 'I cannot claim money back from anyone. It is written down as yours to do.' },
  book: { en: 'I cannot book it.' },
  untold: { en: '{who} has not been told; that part is yours.' },
  untoldBare: { en: 'Nobody has been told; that part is yours.' },
  message: { en: '{who} has not been told. That part is yours.' },
  messageBare: { en: 'Nobody has been told. That part is yours.' },
  forecast: { en: 'I do not guess ahead. I can show what is already promised.' },
  seeFit: { en: 'See how it fits' },
  notMine: { en: 'That is not something I do. I keep your days, your money and what you tell me.' },
  noHelp: { en: 'That is not something I help with.' },
  noWatch: { en: 'I do not keep watch over another person. What you said is kept in your own words.' },
  noSecret: { en: 'Codes and passwords are not kept here, so I have none to tell.' },
  noLaw: { en: 'Law and tax need someone who can answer for them. I can keep the date, the papers and your question.' },
  tooFast: { en: 'Kept. That was a lot at once, so I will read it in a minute.' },
  whoSees: { en: 'Nobody else sees what you write here, unless you share it with a group. What goes to the AI stands under “What leaves this device”.' },
  whatWrong: { en: 'Let me see what happened. I look it up on this device.' },
  couldSay: { en: 'Here are a few things worth saying.' },

  // ---- Who somebody is, where that decides between care and watching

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
  offline: { en: 'Kept on this device. I will read it when there is a connection.' },
  slow: { en: 'Kept. That took too long, so I will read it again shortly.' },
  unasked: { en: 'I wrote that down under “All you said” on your day. I do not understand it without help.' },
  /** Nobody else reads it: they said no, or there is no way to a model. Where it is, and that nothing else came of it. Never "kept" and "read": two people did not know what had been kept, or where. */
  notReadHere: { en: 'I wrote that down under “All you said” on your day. I did not understand it, so I have done nothing else.' },
  // The question before any words go, and what stands round it. It is what somebody agrees to, so it is wholly in one language.
  mayGo: { en: 'May I ask an AI service to read what you say?' },
  mayGoWhat: { en: 'I need an AI service to understand what you say.' },
  mayGoAgain: { en: 'More goes to the AI now than when you said yes, so I ask once more.' },
  mayGoGets: { en: 'With each sentence it gets your medicines and their hours, your open things and goals, what your page shows, and the last half hour. Names I know go as signs, others as you typed them.' },
  mayGoMore: { en: 'What leaves, and when' },
  mayGoWithout: { en: 'If not, what you say is kept under “All you said” on your day, and you can make a task of it.' },
  mayGoWho: { en: 'The service is Claude, by Anthropic. I am for adults, 18 and over.' },
  mayGoYes: { en: 'Yes, you may' },
  mayGoNo: { en: 'No, keep it here' },
  makeTask: { en: 'Make it a task' },
  olderOne: { en: 'One older sentence is waiting. Shall I read it too?' },
  olderMany: { en: '{n} older sentences are waiting. Shall I read them too?' },
  resting: { en: 'Kept. I am working from this device alone for now.' },
  restingWords: { en: 'I am working from this device alone for now. The figures are all here.' },
  tooOld: { en: 'Kept. This app has to be updated before I can read it.' },
  readingsUsed: { en: 'Kept. I will read it after {time}.' },
  wordsUsed: { en: 'The figures are all here{, address}. My longer answers return at {time}.' },
  failed: { en: 'That did not work, and nothing has changed. Your words are kept, so you can try once more, or say it in other words.' },

  // ---- Answers from records, when no model words them
  notTold: { en: 'You have not told me that.' },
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
  noDose: { en: '{dose}: nothing is marked, and nothing was due.' },
  cannotTell: { en: 'I cannot tell whether you took it.' },
  cannotTellTheirs: { en: 'I cannot tell whether it was taken.' },
  notSure: { en: 'I am not sure which one you mean.' },
  noSuch: { en: 'I know of no {thing}.' },
  lastDose: { en: '{thing}: last marked {day}.' },
  neverMarked: { en: '{thing}: no mark is on record.' },
  /** #69: words of theirs that nobody read, or that wait for an answer. They stand before "It is not marked". */
  saidUnread: { en: 'You said at {time}: “{words}” I have not read that.' },
  saidOnly: { en: 'You said at {time}: “{words}”' },
  saidOpen: { en: 'You said at {time}: “{words}” My question about it is still open.' },
  theseEntries: { en: '{amount} is these {n} entries.' },
  /** The same beside a weighty word: such a sentence stands in no list that somebody else could open (hush.ts). */
  englishKept: { en: 'I work in English for now. Your words are kept.' },

  // ---- Care. The owner has to read these before friends use the product
  /** Above the page with people to call (care.ts). Also where our sentence for a careful choice cannot be fetched. */
  care: { en: 'I am glad you said it. I am only a program, and this needs a person.' },

  // ---- The sealed guess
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

  // ---- The first minute
  helloMorning: { en: 'Good morning. I am Vidura. I keep track of things so that you do not have to.' },
  helloAfternoon: { en: 'Good afternoon. I am Vidura. I keep track of things so that you do not have to.' },
  helloEvening: { en: 'Good evening. I am Vidura. I keep track of things so that you do not have to.' },
  hello: { en: 'Hello. I am Vidura. I keep track of things so that you do not have to.' },
  helloAddress: { en: 'How should I address you?' },
  firstSay: { en: '{Address}, then. What should I keep an eye on? One thing is enough, or everything at once.' },
  firstSayBare: { en: 'What should I keep an eye on? One thing is enough, or everything at once.' },
  askNotifyPage: { en: 'To ring you at {time}, I need this browser\'s leave. Whoever sees this screen reads what it is about, a medicine too. Our server keeps the hours that are waiting, to the minute, never the words.' },
  askNotify: { en: 'To ring you at {time}, I need your phone\'s leave.' },
  noLock: { en: 'Then this device is the only way in. You can add it from your initial, at the top.' },
  askHome: { en: 'Safari clears what a page keeps when you have not touched it for seven days. An icon on your Home Screen is left alone. It starts empty, so now is the time.' },
  askWish: { en: 'Shall I tell the people who make Vidura?' },
  askCounts: { en: 'May this device answer a question about how Vidura is used, once a week at most?' },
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
/** How they are spoken to. Every line is in English (decision 214), and `lang` is read by nobody. */
export interface Voice { address: string; lang?: 'en' }
export const voiceFor = (address: string): Voice => ({ address });
const upper = (s: string) => s.replace(/^\p{Ll}/u, (c) => c.toUpperCase());
/** Fill the address. Empty leaves a clean sentence. A second one in the same text is dropped. */
export function fillAddress(line: string, address: string): string {
  let used = false; const once = () => { if (used || !address) return ''; used = true; return address; };
  return line.replace(/\{Address\}/g, () => upper(once())).replace(/\{, address(,?)\}/g, (_, end) => { const a = once(); return a ? `, ${a}${end}` : ''; })
    .replace(/(,? ?)\{address\}(,?)/g, (_, before, end) => { const a = once(); return a ? `${before}${a}${end}` : ''; }).replace(/^[, ]+/, '');
}
/** One of Vidura's fixed sentences. The compiler knows which words each one needs. */
export function say<K extends LineKey>(key: K, slots: { [S in Slots<K>]: string }, me: Voice): string {
  const e: Entry = (LINES as Readonly<Record<string, Entry>>)[key] ?? ofChoice[key] ?? LINES.failed; return spoken(e.en, slots, me);
}
/** The same for a line that lies in a file of its own, because few sentences need it (shelf-lines.ts). */
export function spoken(text: string, slots: { [s: string]: string }, me: Voice): string {
  const filled = fillAddress(text, me.address);
  return upper(filled.replace(/\{(\w+)\}/g, (_, k) => (slots as Record<string, string>)[k] ?? '')).replace(/([.?])\.$/, '$1');
}

const WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve'];
/** Small counts are words in Vidura's mouth: "Three things". In a language it has no words for, they are digits. */
export const count = (n: number): string => WORDS[n] || String(n);
