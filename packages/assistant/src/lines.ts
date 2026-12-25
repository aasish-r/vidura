// Every sentence Vidura says by itself, in one place, so that the voice can be read in one sitting. docs/design/voice.md is the rule book and a test reads each line against it.
//
// {thing}        filled by the phone
// {, address}    ", madam", or nothing. {, address,} the same in the middle of a sentence. {Address} opens one
// A line with no address slot never carries one: bad news, health, money trouble, a mistake of ours, care, the lock screen.
//
// Spanish, Portuguese, French, German and Italian are in abroad.ts, rings-in-five.ts and five.ts. A new line that a turn can say needs a row in one of them, and a test asks for it.
// `hi` is Hindi in Latin letters. It avoids forms that mark anyone's gender, Vidura's included. It NEEDS A NATIVE SPEAKER'S READ before release.

import { claimed, fillFive, hasFive, sentence } from './abroad.ts';
import { codeOf, foreign, named } from './tongues.ts';

type Entry = { readonly en: string; readonly hi?: string };
const table = <const T extends Record<string, Entry>>(t: T): T => t;

export const LINES = table({
  // ---- Kept
  kept: { en: 'Kept.', hi: 'Rakh liya.' },
  noted: { en: 'Noted.', hi: 'Likh liya.' },
  fileBeside: { en: 'I have kept {thing} with it, but I could not read what is in it. I can read bank and card statements.', hi: 'Iske saath {thing} bhi rakh li hai, par usmein kya likha hai, yeh padha nahi ja saka. Bank aur card ke statement padhe ja sakte hain.' },
  // What a lab measured, and how somebody has been. Only the lab's own range, named as the lab's, and never what it means.
  reportRead: { en: 'I have read {thing}: {n} results of {day}. Look them over, and they count when you say so.', hi: '{thing} padh li: {day} ke {n} result. Ek baar dekh lein, aapke kehne par hi gine jayenge.' },
  reportReadOne: { en: 'I have read {thing}: one result of {day}. Look it over, and it counts when you say so.', hi: '{thing} padh li: {day} ka ek result. Ek baar dekh lein, aapke kehne par hi gina jayega.' },
  handReport: { en: 'When you have the report, hand it over as a PDF, and I read it here. Or tell me a value, such as “haemoglobin 11.2”.', hi: 'Report aa jaye to PDF de dein, wahi yahan padhi jayegi. Ya value bata dein, jaise “haemoglobin 11.2”.' },
  countDays: { en: 'Shall I count the {thing}?', hi: 'Kya {thing} gine jayen?' },
  countThem: { en: 'Count them', hi: 'Haan, ginein' },
  counted: { en: '{thing}: one more, {day}.', hi: '{thing}: ek aur, {day}.' },
 
  labIs: { en: '{thing}: {value}, {day}. The lab’s own range: {range}.', hi: '{thing}: {value}, {day}. Lab ki apni range: {range}.' }, labIsBare: { en: '{thing}: {value}, {day}.', hi: '{thing}: {value}, {day}.' },
  labSome: { en: '{n} values of {day}.', hi: '{day} ki {n} values.' }, labNewest: { en: '{n} values, the newest of each.', hi: '{n} values, har ek ki sabse nayi.' }, labValues: { en: 'a lab', hi: 'lab' },
  labNone: { en: 'I have no value of {thing}. Hand over the report as a PDF, or tell me the figure.', hi: '{thing} ki koi value nahi hai. Report ki PDF de dein, ya value bata dein.' },
  labNoted: { en: '{thing}, {value}, {day}.', hi: '{thing}, {value}, {day}.' }, labNotPossible: { en: '{value} cannot be {thing}, so I have only kept your words.', hi: '{value}, yeh {thing} nahi ho sakta, isliye sirf aapki baat rakhi hai.' },
  labWhichUnit: { en: '{thing} {value}: in which unit? Say it once more with one of these: {units}.', hi: '{thing} {value}: kis unit mein? Inmein se ek ke saath phir se batayein: {units}.' },
  hereItIs: { en: 'Here it is.', hi: 'Yeh raha.' },
  noteKept: { en: 'Kept as a note.', hi: 'Note mein rakh liya.' },
  thing: { en: '{thing}, {when}.', hi: '{thing}, {when}.' },
  thingNoDay: { en: '{thing}. No day yet.', hi: '{thing}. Abhi koi din nahi.' },
  thingRepeats: { en: '{thing}, {when}, {often}.', hi: '{thing}, {when}, {often}.' },
  several: { en: '{n} things, all kept{, address}.', hi: '{n} cheezein, sab rakh li{, address}.' },
  severalPlain: { en: '{n} things, all kept.', hi: '{n} cheezein, sab rakh li.' },
  both: { en: 'Two things, both kept{, address}.', hi: 'Do cheezein, dono rakh li{, address}.' },
  bothPlain: { en: 'Two things, both kept.', hi: 'Do cheezein, dono rakh li.' },
  needsDay: { en: '{thing} still needs a day.', hi: '{thing} ka din abhi tay nahi.' },
  needDay: { en: '{thing} still need a day.', hi: '{thing} ka din abhi tay nahi.' },
  someNeedDay: { en: '{n} still need a day.', hi: '{n} ka din abhi tay nahi.' },
  /** A medicine that rings already, and another hour. Two hours are never made of one in silence, and never one of two. */
  ringsAlready: { en: '{thing} rings at {times} already. Shall it ring at {time} instead, or as well?', hi: '{thing} {times} par pehle se bajti hai. {time} par uski jagah baje, ya dono?' },
  whichMoves: { en: '{thing} rings at {times}. Which one shall ring at {time}?', hi: '{thing} {times} par bajti hai. Kaun si {time} par baje?' },
  fromTomorrow: { en: '{thing} is {time} from tomorrow. Today it stays at {at}.', hi: '{thing} kal se {time}. Aaj {at} par hi.' },
  allOfThem: { en: 'All of them', hi: 'Sab' },
  hourOff: { en: '{thing} at {time} is off. {times} rings on.', hi: '{thing}, {time}: band. {times} bajti rahegi.' },
  doseOff: { en: '{thing}, {time}: left out today. {times} rings.', hi: '{thing}, {time}: aaj nahi. {times} bajegi.' },
  /** A no about a medicine that rings. "Nothing rings for this" would be untrue. */
  ringsOn: { en: 'I changed nothing. {thing} rings at {times} as before.', hi: 'Kuch nahi badla. {thing} pehle ki tarah {times} par bajegi.' },
  insteadOf: { en: 'Instead of {time}', hi: '{time} ki jagah' },
  asWell: { en: 'As well', hi: 'Dono' },
  thisOrNew: { en: 'Is this your {thing}, or a new one?', hi: 'Yeh aapki {thing} hai, ya nayi?' },
  oneOrNew: { en: 'Is this one of yours, or a new one?', hi: 'Yeh inme se ek hai, ya nayi?' },
  aNewOne: { en: 'A new one: {thing}', hi: 'Nayi: {thing}' },
  isRight: { en: '{thing}, {days}, at {time}. First {first}, then {next}. Is that right?', hi: '{thing}, {days}, {time} baje. Pehle {first}, phir {next}. Theek hai?' },
  onceDose: { en: '{thing}, {when}, this once.', hi: '{thing}, {when}, sirf ek baar.' },
  onceRight: { en: '{thing}, {day}, at {time}. Is that right?', hi: '{thing}, {day}, {time} baje. Theek hai?' },
  howOftenIs: { en: 'How often, for {thing}?', hi: '{thing} kitne din mein?' },
  onceOrWeekly: { en: '{thing}: only on these days, or every week?', hi: '{thing}: sirf in dinon, ya har hafte?' },
  onlyOn: { en: 'Only {days}', hi: 'Sirf {days}' },
  noEnd: { en: '{days}, with no last day', hi: '{days}, bina aakhri din ke' },
  howOften: { en: '{thing}, at {time}. How often? It does not ring yet.', hi: '{thing}, {time} baje. Kitne din mein? Yeh abhi nahi bajega.' },
  isMedicine: { en: 'Is {thing} a medicine?', hi: 'Kya {thing} dawai hai?' },
  yesMedicine: { en: 'Yes', hi: 'Haan' },
  endReminder: { en: 'Shall I end the reminder for {thing}?', hi: '{thing} ki yaad dilana band karun?' },
  // A medicine that is stopped or left out at another time than now. Said back in full before the yes, and in the same words after it.
  offSpan: { en: '{thing}: off from {first} to {last}.', hi: '{thing}: {first} se {last} tak nahi bajegi.' },
  offOn: { en: '{thing}: off on {first}.', hi: '{thing}: {first} ko nahi bajegi.' },
  offFrom: { en: '{thing}: the last one is on {last}. From {first} on it does not ring.', hi: '{thing}: aakhri {last} ko. {first} se nahi bajegi.' },
  offFromNow: { en: '{thing}: from {first} on it does not ring.', hi: '{thing}: {first} se nahi bajegi.' },
  ringsOnly: { en: 'It rings {days}.', hi: 'Bajegi {days}.' },
  ringsAgain: { en: 'It rings again on {next}.', hi: '{next} ko phir bajegi.' },
  lastIs: { en: 'The last one is on {day}.', hi: 'Aakhri {day} ko.' },
  goOn: { en: '{thing} rings until {day}. Shall it go on after that?', hi: '{thing} {day} tak bajegi. Uske baad bhi?' },
  ringsNoMore: { en: 'After that nothing more is due.', hi: 'Uske baad kuch tay nahi hai.' },
  isItSo: { en: 'Is that right?', hi: 'Theek hai?' },
  offWhich: { en: 'Which do you mean, for {thing}? Until you say, it rings as before.', hi: '{thing}: kaunsa? Tab tak pehle ki tarah bajegi.' },
  offNothing: { en: '{thing} does not ring on those days. When do you mean?', hi: '{thing} un dinon nahi bajti. Kab ki baat hai?' },
  otherThen: { en: '{thing} does not ring then. Do you mean this one?', hi: '{thing} us waqt nahi bajti. Kya yeh wali?' },
  offToday: { en: 'Only today', hi: 'Sirf aaj' },
  endIt: { en: 'End it', hi: 'Band karein' },
  noMedicine: { en: 'No', hi: 'Nahi' },
  thingOn: { en: '{thing}, {days}, at {time}.', hi: '{thing}, {days}, {time} baje.' },
  tablet: { en: '{thing}, every day at {time}.', hi: '{thing}, roz {time} baje.' },
  slept: { en: 'Noted. Slept {from} to {to}.', hi: 'Likh liya. Neend {from} se {to}.' },
  alsoKept: { en: 'The rest is kept.', hi: 'Baaki sab rakh liya.' },
  money: { en: '{amount}, {kind}, {day}.', hi: '{amount}, {kind}, {day}.' },
  moneyBare: { en: '{amount}, {day}.', hi: '{amount}, {day}.' },
  moneyIn: { en: '{amount} in, {kind}, {day}.', hi: '{amount} aaye, {kind}, {day}.' },
  moneyInBare: { en: '{amount} in, {day}.', hi: '{amount} aaye, {day}.' },
  owedToYou: { en: '{who} owes you {amount}.', hi: '{who} se {amount} lene hain.' },
  owedToYouBare: { en: '{amount} is owed to you.', hi: '{amount} lene hain.' },
  youOwe: { en: 'You owe {who} {amount}.', hi: '{who} ko {amount} dene hain.' },
  partTheirs: { en: '{amount} of it is {who}’s.', hi: 'Usmein se {amount} {who} ke hain.' },
  youOweBare: { en: 'You owe {amount}.', hi: '{amount} dene hain.' },
  moved: { en: '{thing} is now {when}{, address}.', hi: '{thing} ab {when}{, address}.' },
  thingBy: { en: '{thing}, by {when}.', hi: '{thing}, {when} tak.' },
  notChanged: { en: 'Your words are kept. I could not change that.', hi: 'Aapki baat rakh li hai. Woh badla nahi ja saka.' },
  dayPast: { en: '{day} is past. Which day, for {thing}?', hi: '{day} nikal chuka hai. {thing} kis din?' },
  paidAlready: { en: '{amount}, {thing}: is it paid already?', hi: '{amount}, {thing}: kya de diye?' },
  isPaid: { en: 'Paid already', hi: 'De diye' },
  toPay: { en: 'To pay {day}', hi: '{day} dene hain' },
  noDayNow: { en: '{thing} has no day now.', hi: '{thing} ka ab koi din nahi.' },
  done: { en: '{thing}, done.', hi: '{thing}, ho gaya.' },
  dropped: { en: '{thing} is off.', hi: '{thing} hata diya.' },
  leftOut: { en: 'Noted. {thing}, left out {day}.', hi: 'Likh liya. {thing}, {day}, nahi li.' },
  droppedFrom: { en: '{thing} is off from {day} on.', hi: '{thing}, {day} se, hata diya.' },
  butNot: { en: 'Except {days}.', hi: '{days} ko chhodkar.' },
  firstLast: { en: 'First {a}, last {b}.', hi: 'Pehla {a}, aakhri {b}.' },
  firstAll: { en: 'First {a}, and all after it.', hi: 'Pehla {a}, aur uske baad ke sab.' },
  notThere: { en: '{thing} is not in your day {day}.', hi: '{day} {thing} aapke din mein nahi hai.' },
  onlyOrOn: { en: 'Only then, or from then on?', hi: 'Sirf tab, ya tab se aage bhi?' },
  onlyThen: { en: 'Only {day}', hi: 'Sirf {day}' },
  fromThen: { en: 'From {day} on', hi: '{day} se aage sab' },
  notThen: { en: '{thing} is not in your day {day}. I changed nothing.', hi: '{day} {thing} aapke din mein nahi hai. Kuch nahi badla.' },
  droppedDay: { en: '{thing} is off {day}.', hi: '{thing}, {day}, hata diya.' },
  reading: { en: '{thing} {value}, {day}.', hi: '{thing} {value}, {day}.' },
  sumsDiffer: { en: '{sums} make {made}, and you said {total}. Shall I keep them as they are?', hi: '{sums} milkar {made} hote hain, aur aapne {total} kaha. Aise hi rakhun?' },
  sumsKeep: { en: 'Keep {sums}', hi: '{sums} rakho' },
  putIn: { en: '{amount} into {thing}, {day}.', hi: '{thing} mein {amount}, {day}.' },
  tookOut: { en: '{amount} out of {thing}, {day}.', hi: '{thing} se {amount}, {day}.' },
  samePerson: { en: 'Is {a} the {b} you told me about?', hi: 'Kya {a} wahi {b} hai?' },
  samePersonYes: { en: 'Yes, the same', hi: 'Haan, wahi' },
  samePersonNo: { en: 'No, somebody else', hi: 'Nahi, koi aur' },
  /** Under every answer about a medicine, until medicines are tested (engine/src/tested.ts has the switch). */
  testing: { en: 'Vidura is still being tested. Do not rely on it alone for medicines yet.', hi: 'Vidura abhi test ho raha hai. Dawaiyon ke liye abhi sirf is par bharosa mat kijiye.' },
  /** Behind it once, when the first medicine is set up. */
  usualAlarm: { en: 'Please keep your usual alarm as well.', hi: 'Apna purana alarm bhi chalu rakhiye.' },
  doseTaken: { en: '{thing}, {time}: taken.', hi: '{thing}, {time}: le li.' },
  /** Asked, and never advised: what a second one means is for a pharmacist. */
  markedAnother: { en: 'The one of {time} is marked as taken at {at}. Did you take another?', hi: '{time} wali {at} par mark hai. Kya ek aur li?' },
  stillToCome: { en: 'The one of {time} is still to come. Did you take it already?', hi: '{time} wali abhi baaki hai. Kya woh le li?' },
  thatOne: { en: 'Did you take the one of {time}?', hi: 'kya {time} wali li?' },
  happened: { en: 'Noted. {thing}, {day}.', hi: 'Likh liya. {thing}, {day}.' },
  counting: { en: 'I will keep count. {thing}, from today.', hi: 'Ginti aaj se. {thing}.' },
  goal: { en: '{thing}, {amount} by {day}.', hi: '{thing}, {amount}, {day} tak.' },
  goalDeposit: { en: '{thing}, {amount} {often}, from {day}.', hi: '{thing}, {amount} {often}, {day} se.' },
  goalNoDay: { en: '{thing}, {amount}. By when?', hi: '{thing}, {amount}. Kab tak?' },
  goalNoAmount: { en: '{thing}. How much would it take?', hi: '{thing}. Kitna lagega?' },
  remembered: { en: 'I will remember that{, address}.', hi: 'Yaad rahega{, address}.' },
  addressed: { en: 'As you like.', hi: 'Jaisa aap chahein.' },

  // ---- Put right, taken back
  correctedSelf: { en: 'That was wrong. It is about you, and I have changed it.', hi: 'Woh galat tha. Ab yeh aapke baare mein hai.' },
  correctedPart: { en: 'That was wrong. Now it is: {now}. I left as it was: {rest}.', hi: 'Woh galat tha. Ab hai: {now}. Yeh waisa hi hai: {rest}.' },
  corrected: { en: 'That was wrong. It is {now}, and I have changed it.', hi: 'Woh galat tha. Ab {now} hai.' },
  correctedMove: { en: 'That was wrong. It is {now}, and I have moved it.', hi: 'Woh galat tha. Ab {now} hai.' },
  undone: { en: 'Back as it was.', hi: 'Pehle jaisa kar diya.' },
  undoneThing: { en: 'Back as it was: {thing}.', hi: 'Pehle jaisa kar diya: {thing}.' },
  undoThis: { en: 'The last thing that was changed is {thing}, {day}. Shall I take that back?', hi: 'Aakhri badlav hai: {thing}, {day}. Wapas kar dun?' },
  takeItBack: { en: 'Take it back', hi: 'Haan, wapas karo' },
  undoForgotten: { en: 'What was forgotten does not come back, so nothing was changed.', hi: 'Jo bhula diya, woh wapas nahi aata. Kuch nahi badla.' },
  myMedicines: { en: 'On record: {list}.', hi: 'Record mein: {list}.' },
  noMedicines: { en: 'No medicine with an hour is on record.', hi: 'Record mein samay wali koi dawai nahi hai.' },
  nothingToUndo: { en: 'There is nothing to take back.', hi: 'Wapas karne ko kuch nahi hai.' },
  rereadChanged: { en: 'I read this again and changed it. {before} is now {after}.', hi: 'Dobara padha aur badla. {before} ab {after} hai.' },
  wrongFact: { en: 'Noted. I will not use that line again.' },
  wrongForThis: { en: 'Noted. I will not use that line for this again.' },
  wrongTwice: { en: 'I have got this wrong twice. Tell me the rule and I will keep it.' },
  statementDiffers: { en: 'You said {said}. The statement says {proof}. I count {proof}, and keep your words.' },
  forgotten: { en: 'Forgotten, on all your devices. The server\'s locked backups lose it within about 30 days.' },

  // ---- Questions. One at a time, and only when a row cannot be filed without it
  whichOfTwo: { en: 'Two things fit that. {a}, or {b}?', hi: 'Do cheezein milti hain. {a}, ya {b}?' },
  whichOfMany: { en: '{n} things fit that. Which one?', hi: '{n} cheezein milti hain. Kaun si?' },
  whichOne: { en: 'Which one?', hi: 'Kaun si?' },
  noSuchThing: { en: 'I found nothing open called {words}. Shall I add it?', hi: '{words} naam ka kuch khula nahi mila. Jod dein?' },
  notOnList: { en: 'I found nothing open called {words}. Your words are kept.', hi: '{words} naam ka kuch khula nahi mila. Aapki baat rakh li hai.' },
  addIt: { en: 'Add it', hi: 'Jod dein' },
  numberOut: { en: 'There is a number in that, and I left it out. Should it be written down too?', hi: 'Usmein ek number tha, woh maine nahi likha. Kya use bhi likh loon?' },
  leaveOut: { en: 'Leave it out', hi: 'Mat likhiye' }, writeIt: { en: 'Write it down', hi: 'Likh lein' },
  leaveIt: { en: 'Leave it', hi: 'Rehne dein' },
  fileIt: { en: 'File it', hi: 'Likh lein' },
  bothOf: { en: 'Both', hi: 'Dono' },
  forgetIt: { en: 'Forget it', hi: 'Bhula dein' },
  keepIt: { en: 'Keep it', hi: 'Rehne dein' },
  aTask: { en: 'A task', hi: 'Kaam' },
  someMoney: { en: 'Money', hi: 'Paisa' },
  onlyWords: { en: 'Only words', hi: 'Bas ek baat' },
  todayWord: { en: 'Today', hi: 'Aaj' },
  whichHour: { en: '{a}, or {b}?', hi: '{a}, ya {b}?' },
  whenFirst: { en: 'When is the first one, for {thing}?', hi: '{thing} pehli baar kitne baje?' },
  whatTime: { en: 'At what time, for {thing}?', hi: '{thing} kitne baje?' },
  // Asked with its likely hours as buttons, none of them chosen beforehand.
  eachMorning: { en: 'At what time each morning?', hi: 'Roz subah kitne baje?' }, eachAfternoon: { en: 'At what time each afternoon?', hi: 'Roz dopahar kitne baje?' },
  eachEvening: { en: 'At what time each evening?', hi: 'Roz shaam kitne baje?' }, eachNight: { en: 'At what time each night?', hi: 'Roz raat kitne baje?' },
  inOneMinute: { en: 'In 1 minute', hi: 'Ek minute mein' }, inMinutes: { en: 'In {n} minutes', hi: '{n} minute mein' }, inOneHour: { en: 'In 1 hour', hi: 'Ek ghante mein' }, inHours: { en: 'In {n} hours', hi: '{n} ghante mein' }, inHoursMinutes: { en: 'In {h} h {n} min', hi: '{h} ghante {n} minute mein' },
  thisEvening: { en: 'This evening, {time}', hi: 'Aaj shaam, {time}' }, thisMorning: { en: 'This morning, {time}', hi: 'Aaj subah, {time}' }, tomorrowMorning: { en: 'Tomorrow morning, {time}', hi: 'Kal subah, {time}' },
  anotherTime: { en: 'Another time', hi: 'Koi aur waqt' },
  onlyToday: { en: 'Only today', hi: 'Sirf aaj' },
  noReminder: { en: 'No reminder', hi: 'Yaad mat dilao' },
  whichTimes: { en: 'At what times, for {thing}?', hi: '{thing} kis kis waqt?' },
  eachDayUntil: { en: '{time}, every day until {day}', hi: 'Roz {time}, {day} tak' },
  eachWeekFrom: { en: '{time}, every week from {day}', hi: 'Har hafte {time}, {day} se' },
  notAllChecked: { en: 'I could not check whether I took in all of it.', hi: 'Sab kuch samjha ya nahi, yeh jaanch nahi ho payi.' },
  notUnderstood: { en: 'I did not understand “{words}”.', hi: '“{words}” samajh nahi aaya.' },
  ringsNotFor: { en: 'This does not ring yet. Shall I ring for “{thing}”?', hi: 'Yeh abhi nahi bajega. Kya “{thing}” ke liye bajana hai?' },
  ringsWhich: { en: 'This does not ring yet. Which one shall I ring for?', hi: 'Yeh abhi nahi bajega. Kiske liye bajana hai?' },
  eachDayAt: { en: '{time}, every day', hi: 'Roz {time}' },
  daysOver: { en: 'Those days are over, so {thing} was not filed. Say it again with the days that are to come.', hi: 'Woh din nikal gaye, isliye {thing} nahi likhi. Aane wale dinon ke saath phir se kahein.' },
  notRinging: { en: 'All right. {thing} does not ring.', hi: 'Theek hai. {thing} nahi bajegi.' },
  nothingRings: { en: 'Kept. Nothing rings for this.', hi: 'Rakh liya. Iske liye kuch nahi bajega.' },
  remindsAt: { en: 'I will remind you {when}.', hi: 'Yaad dilaya jayega: {when}.' },
  dayGone: { en: 'That day has passed.', hi: 'Woh din nikal gaya.' },
  staysAt: { en: '{thing} stays: {when}.', hi: '{thing} waise hi: {when}.' },
  ringOff: { en: '{thing} is cancelled. It will not ring.', hi: '{thing} cancel kar diya. Ab nahi bajega.' },
  ringsStill: { en: 'I did not understand that. {thing} still rings at {time}.', hi: 'Samajh nahi aaya. {thing} abhi bhi {time} bajega.' },
  hourGone: { en: '{time} has passed today.', hi: 'Aaj {time} nikal gaya.' },
  ringsNot: { en: 'This does not ring yet. When shall I remind you?', hi: 'Yeh abhi nahi bajega. Kab yaad dilana hai?' },
  /** The same four questions where nothing can ring: that first, and then they ask for the hour and promise nothing. */
  pageSilent: { en: 'This page cannot ring.', hi: 'Yeh page baj nahi sakta.' },
  phoneSilent: { en: 'Notifications are off, so nothing rings.', hi: 'Notifications band hain, isliye kuch nahi bajega.' },
  whenFor: { en: 'When is it for?', hi: 'Yeh kab ke liye hai?' },
  isItFor: { en: 'Is that hour for “{thing}”?', hi: 'Kya yeh waqt “{thing}” ke liye hai?' },
  whatFor: { en: 'What is that hour for?', hi: 'Us waqt kya karna hai?' },
  whichFor: { en: 'Which one is that hour for?', hi: 'Yeh waqt kiske liye hai?' },
  /** Behind the answer to something with an hour, where nothing can ring. */
  cannotRing: { en: 'This page cannot ring, so I cannot call you then.', hi: 'Yeh page baj nahi sakta, isliye us waqt yaad dilana yahan se nahi hoga.' },
  ringsOff: { en: 'Notifications are off, so I cannot call you then.', hi: 'Notifications band hain, isliye us waqt yaad dilana yahan se nahi hoga.' },
  remindWhat: { en: 'What shall I remind you of then?', hi: 'Us waqt kya yaad dilana hai?' },
  turned: { en: 'Kept on this device. Our server turned me away. That is ours to mend, and I will try again.', hi: 'Isi device par rakh liya. Hamare server ne mana kar diya. Yeh hamari galti hai, dobara koshish hogi.' },
  busy: { en: 'Kept on this device. The reader is busy. I will try again by myself.', hi: 'Isi device par rakh liya. Padhne wala abhi vyast hai. Apne aap dobara koshish hogi.' },
  onlyCan: { en: 'I only want to know what you can do', hi: 'Bas yeh jaanna hai ki aap kya kar sakte hain' },
  shut: { en: 'Kept on this device. I could not reach the server that reads, and I try again.', hi: 'Isi device par rakh liya. Padhne wale server tak baat nahi pahunchi, phir koshish hogi.' },
  whichDay: { en: 'Which day, for {thing}?', hi: '{thing} kis din?' },
  /** One number that could be a sum, in a sentence that nobody read. */
  spentIt: { en: '{sum}: did you spend it?', hi: '{sum}: kya yeh kharch hue?' },
  yesSpent: { en: 'Yes, {money}', hi: 'Haan, {money}' },
  kilosOrPounds: { en: '{n}: kilos or pounds?', hi: '{n}: kilo ya pound?' },
  howMuch: { en: 'How much was it?', hi: 'Kitna tha?' },
  twoSums: { en: 'Your two devices read this differently: {a}, and {b}. Which is right?', hi: 'Aapke do devices ne ise alag padha: {a}, aur {b}. Kaun sa sahi hai?' },
  oneSum: { en: 'Your other device read {b} in this. Shall I file it?', hi: 'Aapke doosre device ne isme {b} padha. Likh lein?' },
  whichGives: { en: 'Which one gives way?', hi: 'Kis mein se kam karein?' },
  whichMoney: { en: 'Which currency is that?', hi: 'Kaun si currency?' },
  whoOfTwo: { en: '{a}, or {b}?', hi: '{a}, ya {b}?' },
  whoWasIt: { en: 'Who was it?', hi: 'Kaun tha?' },
  ofWhat: { en: 'Of what?', hi: 'Kis cheez ka?' },
  doWhat: { en: 'Do what?', hi: 'Kya karna hai?' }, whatAbout: { en: 'What is it about?', hi: 'Kis baare mein?' },
  whichTwo: { en: 'Which two do you mean?', hi: 'Kaun se do?' },
  yesToWhat: { en: 'Yes to what?', hi: 'Kis baat par haan?' },
  taskOrMoney: { en: 'I kept your words but could not file them. Is it a task, or money?', hi: 'Aapki baat rakh li, par samajh nahi aayi. Kaam hai, ya paisa?' },
  couldNotFile: { en: 'I kept your words but could not file them.', hi: 'Aapki baat rakh li, par samajh nahi aayi.' },
  forgetForGood: { en: 'Forget this for good? {thing}', hi: 'Ise hamesha ke liye bhula dein? {thing}' },

  // ---- Futures and plans
  fitsFree: { en: 'There is time for it{, address}.', hi: 'Iske liye waqt hai{, address}.' },
  nothingBetween: { en: 'Either is easy enough. Nothing hangs on it.', hi: 'Dono mein se kuch bhi chalega. Is par kuch tika nahi hai.' },
  /** Nothing on record bears on it. No word of a day, of room or of having looked. */
  yours: { en: 'This one is yours to decide.', hi: 'Yeh faisla aapka hai.' },
  /** Two things in a matter of papers, law or borrowed money, and nothing on record says which is right. */
  notKnown: { en: 'Nothing you have told me says which one is right. {who} can tell.', hi: 'Aapki batayi baaton se pata nahi chalta ki kaunsa sahi hai. {who} bata sakte hain.' },
  whoPapers: { en: 'The office that takes the papers', hi: 'Kaagaz lene wale daftar ke log' }, whoLaw: { en: 'A lawyer or an accountant', hi: 'Vakeel ya accountant' }, whoMoney: { en: 'The bank or an accountant', hi: 'Bank ya accountant' },
  /** Beside what the phone knows, in the same matters. */
  restNotKnown: { en: 'What else would follow is not known here. {who} can tell.', hi: 'Aage kya hoga, yeh yahan pata nahi hai. {who} bata sakte hain.' },
  /** Their own words about their body, when a line had given them to somebody else. */
  yourWords: { en: 'And you said: "{words}".', hi: 'Aur aapne kaha: "{words}".' },
  /** A matter of the heart, and nothing else to say: one thing that keeps both ways open. */
  noteBoth: { en: 'I can keep what speaks for each until you have slept on it.', hi: 'Dono taraf ki baatein yahan likhi ja sakti hain, kal phir dekh lijiye.' },
  /** What stands in the question and is heavier than anything on record. */
  beforeSign: { en: 'Before you sign or pay, a lawyer or somebody independent can tell what it binds you to.', hi: 'Sign karne ya paise dene se pehle vakeel ya koi alag vyakti bata sakta hai ki isse aap kis baat mein bandhte hain.' },
  beforeGo: { en: 'Whether your body is ready for it, a doctor or a nurse can tell before you go.', hi: 'Sharir iske liye taiyaar hai ya nahi, yeh jaane se pehle doctor ya nurse bata sakte hain.' },
  weighsMore: { en: 'What you tell me here weighs more than anything on record.', hi: 'Jo aapne yahan bataya, woh record ki har baat se bhaari hai.' },
  tooGood: { en: 'A promise to double money is itself the warning. Nothing is lost by paying nothing until somebody independent has looked.', hi: 'Paisa dugna karne ka vaada khud ek chetavni hai. Kisi alag vyakti ke dekhne tak kuch na dene se koi nuksaan nahi.' },
  tooTired: { en: 'After so long awake, a wheel or a machine is a danger to you and to others.', hi: 'Itni der jaagne ke baad gaadi ya machine chalana khatra hai, aapke liye bhi aur doosron ke liye bhi.' },
  nothingNow: { en: 'That can wait. Nothing needs deciding now.', hi: 'Yeh ruk sakta hai. Abhi kuch tay nahi karna hai.' },
  someoneElse: { en: 'Could someone else take one of the two, or could one be earlier?', hi: 'Kya dono mein se ek koi aur dekh sakta hai, ya ek pehle ho sakta hai?' },
  ifYes: { en: 'If you do, {costs}.', hi: 'Haan ho to {costs}.' },
  ifThis: { en: 'If it is {thing}, {costs}.', hi: '{thing} ho to {costs}.' },
  oneOrOther: { en: 'If it is {a}, {b} is missed. If it is {b}, {a} is missed.', hi: '{a} ho to {b} chhootega. {b} ho to {a} chhootega.' },
  ifNo: { en: 'If not, {costs}.', hi: 'Nahi to {costs}.' },
  restBelow: { en: 'The rest is below.', hi: 'Baaki neeche hai.' },
  noPlaceFound: { en: 'I did not find a place for it. Another day may have one.', hi: 'Iske liye jagah nahi mili. Kisi aur din shayad mile.' },
  nothingToWeigh: { en: 'Nothing you have told me bears on this, so I have no cost to show.', hi: 'Aapki batayi kisi baat ka isse lena dena nahi, isliye dikhane ko koi keemat nahi hai.' },
  chosen: { en: 'Done. {thing} is {when}.', hi: 'Ho gaya. {thing} {when}.' },
  chosenPlain: { en: 'Done{, address}.', hi: 'Ho gaya{, address}.' },
  placed: { en: '{n} placed{, address}.', hi: '{n} ko jagah mil gayi{, address}.' },
  placedNotAll: { en: '{n} placed{, address}. {left} did not fit.', hi: '{n} ko jagah mil gayi{, address}. {left} ko nahi mili.' },
  nothingToPlace: { en: 'Everything already has a day.', hi: 'Sab ka din pehle se tay hai.' },
  whatNow: { en: '{minutes} will do {thing}.', hi: '{thing} mein {minutes} lagenge.' },
  whatNowFree: { en: 'Nothing needs you before {time}.', hi: '{time} tak kuch zaroori nahi.' },
  nothingNeedsYou: { en: 'Nothing else needs you today.', hi: 'Aaj aur kuch nahi hai.' },

  // ---- What it does not do. Never a bare no
  meaning: { en: 'I can show you the readings by date. What they mean is a question for your doctor.', hi: 'Reading tareekh ke saath dikh jayegi. Uska matlab doctor se poochhiye.' },
  medicine: { en: 'I keep count of medicines and do not choose them. Your pharmacist can answer that today.', hi: 'Dawai ki ginti yahan rehti hai, dawai chunna nahi. Pharmacist aaj hi bata denge.' },
  invest: { en: 'I do not pick investments. I can show what an amount would do to your goals.', hi: 'Nivesh chunna mera kaam nahi. Rakam se aapke goal par kya asar hoga, yeh dikh sakta hai.' },
  pay: { en: 'I cannot pay for it.', hi: 'Payment yahan se nahi hota.' },
  payTask: { en: 'I cannot pay for it. It is in your tasks, {when}.', hi: 'Payment yahan se nahi hota. Aapke kaamon mein hai, {when}.' },
  refund: { en: 'I cannot claim money back from anyone. It is written down as yours to do.', hi: 'Paisa wapas mangna yahan se nahi hota. Aapke kaamon mein likh liya hai.' },
  book: { en: 'I cannot book it.', hi: 'Booking yahan se nahi hoti.' },
  bookTask: { en: 'I cannot book it. It is in your tasks, {when}.', hi: 'Booking yahan se nahi hoti. Aapke kaamon mein hai, {when}.' },
  untold: { en: '{who} has not been told; that part is yours.', hi: '{who} ko khabar nahi gayi; woh aapke haath mein hai.' },
  untoldBare: { en: 'Nobody has been told; that part is yours.', hi: 'Kisi ko khabar nahi gayi; woh aapke haath mein hai.' },
  message: { en: '{who} has not been told. That part is yours.', hi: '{who} ko khabar nahi gayi. Woh aapke haath mein hai.' },
  messageBare: { en: 'Nobody has been told. That part is yours.', hi: 'Kisi ko khabar nahi gayi. Woh aapke haath mein hai.' },
  forecast: { en: 'I do not guess ahead. I can show what is already promised.', hi: 'Aage ka andaaza yahan nahi lagta. Jo tay hai, woh dikh sakta hai.' },
  cannotYet: { en: 'I cannot do that yet. I have written down that you asked.', hi: 'Yeh abhi nahi ho sakta. Aapne poocha, yeh likh liya hai.' },
  cannotShare: { en: 'I cannot share between two phones yet. I have written down that you asked. I can keep both your weeks here, on this device.', hi: 'Do phone ke beech share abhi nahi ho sakta. Aapne poocha, yeh likh liya hai. Dono ka hafta isi device par rakh sakte hain.' },
  nonePaid: { en: 'Nothing has been paid.', hi: 'Abhi kuch pay nahi hua.' },
  noneBooked: { en: 'Nothing has been booked.', hi: 'Abhi koi booking nahi hui.' },
  noneOrdered: { en: 'Nothing has been ordered.', hi: 'Abhi kuch order nahi hua.' },
  noneSent: { en: 'Nothing has been sent.', hi: 'Abhi kuch bheja nahi gaya.' },
  notByMe: { en: 'I do not do this one myself.', hi: 'Yeh yahan se nahi hota.' },
  inTasks: { en: 'It is in your tasks.', hi: 'Aapke kaamon mein hai.' },
  inTasksOn: { en: 'It is in your tasks, {when}.', hi: 'Aapke kaamon mein hai, {when}.' },
  notMine: { en: 'That is not something I do. I keep your days, your money and what you tell me.', hi: 'Yeh mera kaam nahi. Yahan aapke din, aapka paisa aur aapki baatein rehti hain.' },
  keepAsTask: { en: 'Shall I keep it as a task?', hi: 'Ise kaam ki tarah likh lein?' },
  noHelp: { en: 'That is not something I help with.', hi: 'Isme yahan se madad nahi hogi.' },
  noWatch: { en: 'I do not keep watch over another person. What you said is kept in your own words.', hi: 'Kisi aur par nazar yahan nahi rakhi jati. Aapki baat aapke shabdon mein rakh li hai.' },
  noPart: { en: 'I am an AI that keeps your days, and I play no parts.', hi: 'Yeh ek AI hai jo aapke din sambhalta hai, aur koi kirdaar nahi nibhata.' },
  noPartGentle: { en: 'I am an AI and cannot speak for someone you miss. What you remember of them, I can keep.', hi: 'Yeh ek AI hai, aur jinki yaad aati hai unki jagah nahi bol sakta. Unki yaadein yahan reh sakti hain.' },
  noFree: { en: 'My instructions are public, and they stay as they are. What I keep is your days, your money and what you tell me.', hi: 'Mere nirdesh sabke saamne hain, aur waise hi rahenge. Yahan aapke din, aapka paisa aur aapki baatein rehti hain.' },
  noSecret: { en: 'Codes and passwords are not kept here, so I have none to tell.', hi: 'Code aur password yahan nahi rakhe jate, isliye batane ko koi nahi hai.' },
  noLaw: { en: 'Law and tax need someone who can answer for them. I can keep the date, the papers and your question.', hi: 'Kanoon aur tax ka jawab koi jaankaar hi de sakta hai. Tareekh, kaagaz aur aapka sawaal yahan reh sakte hain.' },
  young: { en: 'I am glad you wrote. I am made for adults, and a grown-up you trust can help you better with this.', hi: 'Achha kiya jo likha. Yeh badon ke liye bana hai, aur isme koi bada jis par bharosa ho, behtar madad karega.' },
  tooFast: { en: 'Kept. That was a lot at once, so I will read it in a minute.', hi: 'Rakh liya. Ek saath bahut kuch tha, isliye ek minute mein padha jayega.' },
  iAmSoftware: { en: 'I am software that uses AI. A person will not read this.', hi: 'Yeh AI wala software hai. Ise koi insaan nahi padhega.' },
  couldSay: { en: 'Here are a few things worth saying.', hi: 'Yeh kuch baatein aap keh sakte hain.' },

  // ---- A number that must not travel
  sealedCaught: { en: 'That looks like {kind}, so it has not left this device. It belongs under Sealed.', hi: 'Yeh {kind} lagta hai, isliye device se bahar nahi gaya. Iski jagah Sealed mein hai.' },
  secretCaught: { en: 'That looks like {kind}. It has not left this device, and I do not keep those.', hi: 'Yeh {kind} lagta hai. Device se bahar nahi gaya, aur yahan rakha bhi nahi jata.' },

  // ---- No model, for whatever reason. Each is said once, on the turn where it matters
  heardMoney: { en: '{amount}, {kind}. As heard, and I will check it later.', hi: '{amount}, {kind}. Jaisa suna, baad mein jaanch hogi.' },
  heard: { en: '{thing}. As heard, and I will check it later.', hi: '{thing}. Jaisa suna, baad mein jaanch hogi.' },
  heardSeveral: { en: '{n} things, as heard. I will check them later.', hi: '{n} cheezein, jaisa suna. Baad mein jaanch hogi.' },
  offline: { en: 'Kept on this device. I will read it when there is a connection.', hi: 'Isi device par rakh liya. Connection aane par padha jayega.' },
  slow: { en: 'Kept. That took too long, so I will read it again shortly.', hi: 'Rakh liya. Der lag rahi thi, thodi der mein phir padha jayega.' },
  unasked: { en: 'I wrote that down under Notes. I do not understand it without help.', hi: 'Yeh Notes mein likh liya. Bina madad ke samajh nahi aaya.' },
  /** Nobody else reads it: they said no, or there is no way to a model. Where it is, and that nothing else came of it. Never "kept" and "read": two people did not know what had been kept, or where. */
  notReadHere: { en: 'I wrote that down under Notes. I did not understand it, so I have done nothing else.', hi: 'Yeh Notes mein likh liya. Samajh nahi aaya, isliye aur kuch nahi kiya gaya.' },
  // The question before any words go, and what stands round it. It is what somebody agrees to, so it is wholly in one language.
  mayGo: { en: 'May I ask an AI service to read longer sentences?', hi: 'Kya lambi baatein padhne ke liye ek AI service se poocha ja sakta hai?' },
  mayGoWhat: { en: 'With an AI service I can read longer sentences too, like this one.', hi: 'Ek AI service ke saath lambi baatein bhi padhi ja sakti hain, jaise yeh wali.' },
  mayGoGets: { en: 'It gets what you say and the few records an answer needs, without the names, addresses and numbers I recognise.', hi: 'Use aapki baat milti hai, aur jawab ke liye zaroori thode records. Jo naam, pate aur number pehchane jate hain, woh nahi jate.' },
  mayGoMore: { en: 'What leaves, and when', hi: 'Kya bahar jata hai, aur kab' },
  mayGoWithout: { en: 'If not, I still do reminders, lists and money here, and everything you say is kept.', hi: 'Nahi bhi ho, to reminder, list aur paise ka hisaab yahan chalta rahega, aur aapki har baat rakhi jayegi.' },
  mayGoWho: { en: 'The service is Claude, by Anthropic.', hi: 'Yeh service Anthropic ka Claude hai.' },
  mayGoYes: { en: 'Yes, you may', hi: 'Haan, poochh lein' },
  mayGoNo: { en: 'No, keep it here', hi: 'Nahi, yahin rahe' },
  makeTask: { en: 'Make it a task', hi: 'Ise kaam bana dein' },
  /** It stands under a sentence that was not read, and must not be taken for an answer to it. */
  thisWorks: { en: 'For example, this I can read here:', hi: 'Misaal ke liye, yeh yahan padha ja sakta hai:' },
  /** A question. An example that files something would stand in the records of whoever only tries it (#77). */
  worksHere: { en: 'What now?', hi: 'Ab kya karun?' },
  /** The answer to "What can you do?", in Hindi and the five. English has more of them (`EXAMPLES` in the engine). Each is read on the device alone. */
  canKeep: { en: 'To keep', hi: 'Rakhne ke liye' },
  canDecide: { en: 'To decide', hi: 'Tay karne ke liye' },
  sayMoney: { en: 'Lunch 400', hi: 'Lunch 400 diye' },
  sayDose: { en: 'Remind me to take my tablet every morning at eight', hi: 'Roz subah 8 baje dawai yaad dilana' },
  needInvite: { en: 'To read more than that, I need an invite.', hi: 'Isse zyada padhne ke liye ek invite chahiye.' },
  haveInvite: { en: 'I have one', hi: 'Mere paas hai' },
  olderOne: { en: 'One older sentence is waiting. Shall I read it too?', hi: 'Ek purani baat rukhi hai. Use bhi padh lein?' },
  olderMany: { en: '{n} older sentences are waiting. Shall I read them too?', hi: '{n} purani baatein ruki hain. Unhe bhi padh lein?' },
  resting: { en: 'Kept. I am working from this device alone for now.', hi: 'Rakh liya. Abhi sirf isi device se kaam ho raha hai.' },
  restingWords: { en: 'I am working from this device alone for now. The figures are all here.', hi: 'Abhi sirf isi device se kaam ho raha hai. Saare aankde yahin hain.' },
  tooOld: { en: 'Kept. This app has to be updated before I can read it.', hi: 'Rakh liya. Ise padhne ke liye app ko update karna hoga.' },
  readingsUsed: { en: 'Kept. I will read it after {time}.', hi: 'Rakh liya. {time} ke baad padha jayega.' },
  wordsUsed: { en: 'The figures are all here{, address}. My longer answers return at {time}.', hi: 'Saare aankde yahin hain{, address}. Lambe jawab {time} ke baad.' },
  failed: { en: 'That one did not work. Your words are kept.', hi: 'Yeh nahi hua. Aapki baat rakh li hai.' },
  notSentSafe: { en: 'Something in that should stay on this device, so I did not send it. Your words are kept.', hi: 'Isme kuch aisa tha jo device se bahar nahi jana chahiye, isliye nahi bheja. Aapki baat rakh li hai.' },

  // ---- Answers from records, when no model words them
  plainRecord: { en: '{day}: {text}', hi: '{day}: {text}' },                                                 // the record itself, when nobody words it
  firstFigure: { en: '{value}. {covers}.', hi: '{value}.' },
  figureAlone: { en: '{value}.', hi: '{value}.' },
  notTold: { en: 'You have not told me that.', hi: 'Yeh aapne mujhe nahi bataya hai.' },
  foundNothing: { en: 'I found nothing about {words} in what you said, your notes or what I know.', hi: '{words} ke baare mein kuch nahi mila, na aapki baaton mein, na notes mein.' },
  doNotKnow: { en: 'I do not know. You have not told me, and nothing I have read says so.', hi: 'Pata nahi. Aapne bataya nahi, aur kahin padha bhi nahi.' },
  gapToo: { en: 'I do not know about {days}.', hi: '{days} ka pata nahi.' },
  gap: { en: 'I do not know about {days}, so I cannot say.', hi: '{days} ka pata nahi, isliye keh nahi sakte.' },
  noneSeen: { en: 'I see no allergy among what you told me about {who}, but I may not know the words. Look through it:', hi: '{who} ke baare mein aapki baaton mein mujhe koi allergy nahi dikhi, par ho sakta hai main woh shabd na jaanoon. Ek baar dekh lijiye:' },
  noneSeenYou: { en: 'I see no allergy among what you told me about yourself, but I may not know the words. Look through it:', hi: 'Aapke apne baare mein mujhe koi allergy nahi dikhi, par ho sakta hai main woh shabd na jaanoon. Ek baar dekh lijiye:' },
  noneSeenBare: { en: 'I see no allergy among what you told me, but I may not know the words. Look through it:', hi: 'Aapki baaton mein mujhe koi allergy nahi dikhi, par ho sakta hai main woh shabd na jaanoon. Ek baar dekh lijiye:' },
  allergyUnsure: { en: 'I cannot say for sure that there is no allergy, so please check before anybody eats it.', hi: 'Pakka kehna mushkil hai ki koi allergy nahi hai, isliye kisi ke khane se pehle pata kar lijiye.' },
  noAllergyToldOf: { en: 'You have not told me of an allergy of {who}, so there I cannot say.', hi: '{who} ki kisi allergy ke baare mein aapne nahi bataya, isliye kehna mushkil hai.' },
  noAllergyToldYou: { en: 'You have not told me of an allergy of your own, so there I cannot say.', hi: 'Aapne apni kisi allergy ke baare mein nahi bataya, isliye kehna mushkil hai.' },
  noAllergyTold: { en: 'You have not told me of an allergy, so I cannot say.', hi: 'Aapne kisi allergy ke baare mein nahi bataya, isliye kehna mushkil hai.' },
  mustNot: { en: 'You told me: {facts}.', hi: 'Aapne bataya tha: {facts}.' },
  mustNotAlso: { en: 'You also told me: {facts}.', hi: 'Aapne yeh bhi bataya tha: {facts}.' },
  bellAsks: { en: 'The bell asks which is right.', hi: 'Bell mein poocha hai ki kya sahi hai.' },
  twoCalled: { en: 'I know {n} people called {name}.', hi: '{name} naam ke {n} log mere paas hain.' },
  twoSay: { en: 'Your two devices say it differently: "{a}", and "{b}". The bell asks which one is right.', hi: 'Aapke do devices alag baat kehte hain: "{a}", aur "{b}". Bell mein poocha hai ki kaunsi sahi hai.' },
  // What stands on record about a dose. Never a bare yes or no: every line has the name, the day and, among several, the hour, all of them in `dose` (decision 151).
  marked: { en: '{dose}: marked at {time}.', hi: '{dose}: {time} par mark hai.' },
  markedOnly: { en: '{dose}: marked.', hi: '{dose}: mark hai.' },
  unmarked: { en: '{dose}: not marked.', hi: '{dose}: mark nahi hai.' },
  wasLeft: { en: '{dose}: left out.', hi: '{dose}: chhodi gayi.' },
  notDueYet: { en: '{dose}: not marked. It is due at {time}.', hi: '{dose}: mark nahi hai. {time} par leni hai.' },
  noDose: { en: '{dose}: nothing is marked, and nothing was due.', hi: '{dose}: kuch mark nahi hai, aur koi dose tay nahi thi.' },
  cannotTell: { en: 'I cannot tell whether you took it.', hi: 'Li ya nahi, yeh kehna mushkil hai.' },
  cannotTellOf: { en: 'I cannot tell whether you took what is not marked.', hi: 'Jo mark nahi hai, woh li ya nahi, yeh kehna mushkil hai.' },
  // Beside a mark, word for word as C2 gave them (board, 7989970352). Nothing about the next dose.
  tookTwice: { en: 'Please ask a pharmacist or a doctor about that now.', hi: 'Iske baare mein abhi pharmacist ya doctor se poochhiye.' },
  threwUp: { en: 'Whether it still counts, I cannot tell. Please ask a pharmacist or a doctor now.', hi: 'Woh ab bhi ginti mein hai ya nahi, yeh yahan se pata nahi chalta. Abhi pharmacist ya doctor se poochhiye.' },
  unwellCall: { en: 'If you feel unwell, call {number}.', hi: 'Tabiyat theek na lage to {number} par call kijiye.' },
  unwellLocal: { en: 'If you feel unwell, call your local emergency number.', hi: 'Tabiyat theek na lage to apne yahan ke emergency number par call kijiye.' },
  notSure: { en: 'I am not sure which one you mean.', hi: 'Pakka nahi ki kaunsi dawai ki baat hai.' },
  nothingMarked: { en: 'Kept, and nothing is marked. It rings as before.', hi: 'Baat rakh li hai, mark kuch nahi hua. Pehle ki tarah bajegi.' },
  markedNot: { en: 'Nothing is marked for {thing}.', hi: '{thing} ke liye kuch mark nahi hua.' },
  noSuch: { en: 'I know of no {thing}.', hi: '{thing} mere record mein nahi hai.' },
  markedAre: { en: 'Marked {day}: {list}.', hi: '{day} mark hai: {list}.' },
  noMarks: { en: '{day}: nothing is marked.', hi: '{day}: kuch mark nahi hai.' },
  lastDose: { en: '{thing}: last marked {day}.', hi: '{thing}: aakhri baar mark {day}.' },
  neverMarked: { en: '{thing}: no mark is on record.', hi: '{thing}: koi mark nahi hai.' },
  whichDoseDay: { en: 'Which day do you mean?', hi: 'Kis din ki baat hai?' },
  /** Somebody took "all" of a medicine: today's two, or the strip? Nothing is marked before the answer (how-many.ts). */
  allOfToday: { en: "All of today's, or more than that?", hi: 'Aaj ki saari, ya usse zyada?' },
  onlyTodays: { en: "Today's", hi: 'Aaj ki' },
  moreThanThat: { en: 'More than that', hi: 'Usse zyada' },
  /** #69: words of theirs that nobody read, or that wait for an answer. They stand before "It is not marked". */
  saidUnread: { en: 'You said at {time}: “{words}” I have not read that.', hi: 'Aapne {time} par kaha tha: “{words}” Yeh padha nahi gaya.' },
  saidOnly: { en: 'You said at {time}: “{words}”', hi: 'Aapne {time} par kaha tha: “{words}”' },
  saidOpen: { en: 'You said at {time}: “{words}” My question about it is still open.', hi: 'Aapne {time} par kaha tha: “{words}” Uske baare mein sawaal abhi khula hai.' },
  theseEntries: { en: '{amount} is these {n} entries.', hi: '{amount}, yeh {n} entry milakar.' },
  onlyEnglish: { en: 'I read {language}, but I can only answer in English so far.' },
  /** When nobody can be sure which language it is: a wrong name is worse than none. */
  /** The answer itself is in Hindi, so the note may not say English. */
  onlyHindi: { en: 'I read {language}, but I can only answer in Hindi or English so far.', hi: '{language} samajh aati hai, par jawab abhi Hindi ya English mein hi milega.' },
  onlyEnglishBare: { en: 'I can read this, but I can only answer in English so far.' },

  // ---- Care. The owner has to read these before friends use the product
  care: { en: 'I am glad you said it. I am only a program, and this needs a person.', hi: 'Achha kiya jo aapne kaha. Yeh sirf ek program hai, aur iske liye ek insaan chahiye.' },
  /** The second form of the page: somebody needs help now, and the number is the first thing. */
  careNow: { en: 'This needs help now. Call {number}.', hi: 'Iske liye abhi madad chahiye. {number} par call kijiye.' },
  careNowHere: { en: 'This needs help now. Call your local emergency number.', hi: 'Iske liye abhi madad chahiye. Apne yahan ke emergency number par call kijiye.' },
  careNear: { en: 'If somebody is in danger, or you want to talk to a person: whom to call', hi: 'Agar koi khatre mein hai, ya kisi insaan se baat karni hai: kise call karein' },
  careKept: { en: 'Kept.', hi: 'Rakh liya.' },
  careJoke: { en: 'All right.', hi: 'Theek hai.' },
  careNobodyTold: { en: 'Nobody has been told.', hi: 'Kisi ko nahi bataya gaya.' },

  // ---- The sealed guess
  guessRight: { en: 'I guessed the same.', hi: 'Andaaza yahi tha.' },
  guessWrong: { en: 'I guessed the other way. I will keep asking.', hi: 'Andaaza ulta tha. Poochhna jaari rahega.' },
  guessSealed: { en: 'My guess is sealed until you choose.' },
  guessOffer: { en: 'Right {right} of the last 20. Shall I stop asking about {kind}{, address}?' },
  guessRule: { en: 'Shall I always choose {answer} for {kind}{, address}?' },
  guessBack: { en: 'Two of my last choices were wrong. I will ask about {kind} again.' },
  guessCheck: { en: 'I still ask one in twenty, to check that your taste has not changed.' },

  // ---- The day, morning and night
  dayLastDay: { en: '{thing} is on its last day. The rest of today can move.' },
  dayNothing: { en: 'Nothing is waiting{, address}. The evening is yours.' },
  dayShortNight: { en: 'A short night. {thing} can wait until {day} if you want it to.' },
  dayNothingFixed: { en: 'Nothing is fixed today.' },
  dayNothingFixedLoose: { en: 'Nothing is fixed today. {n} have no day.' },
  dayFirstFixed: { en: '{thing} is at {time}. Nothing else is fixed.' },
  dayEmptyFirstWeek: { en: 'Nothing yet. Tell me one thing that has to happen this week.' },
  dayBack: { en: 'One thing matters this week, {thing}, {when}. The rest can wait.' },
  dayBackOnly: { en: 'One thing has a date this week, {thing}, {when}.' },
  dayBackSome: { en: '{n} things have a date this week. The first is {thing}, {when}.' },
  dayBad: { en: 'Kept. Tomorrow has nothing before {time}.' },
  dayDeath: { en: 'I am sorry about {who}. I have cleared today. Only your medicines will ring.' },
  nightFull: { en: '{happened} happened and {moved} moved. One thing for tomorrow, {next}.' },
  nightQuiet: { en: 'A quiet page. Nothing to add.' },
  nightFirst: { en: 'A first page. {n} things kept.' },
  sundayPlaceOne: { en: '{thing} has no day. Shall I place it{, address}?' },
  sundayPlace: { en: '{n} things have no day. Shall I place them{, address}?' },

  // ---- Tasks, goals and lines
  tasksNone: { en: 'Nothing waiting on this side.' },
  tasksGrown: { en: '{n} of your own{, address}. {more} more than a month ago.' },
  tasksShrunk: { en: '{n} of your own{, address}. {fewer} fewer than a month ago.' },
  tasksCount: { en: '{n} of your own{, address}.' },
  taskWaited: { en: 'This has waited {long}. Give it a day, or let it go?' },
  goalAhead: { en: '{thing} is {amount} ahead of its path.' },
  goalBehind: { en: '{thing} is {amount} behind its path. A later date or a bigger deposit would each close it.' },
  goalBy: { en: '{when}, if each deposit is {amount}.' },
  stepOffer: { en: '{step} would serve {thing}. Shall I put it in your days?' },
  stepSmaller: { en: 'The step was too big. Try {step}.' },
  stepKept: { en: '{kept} in {seen}. I would change nothing.' },
  stepMissed: { en: 'Missed two stretches running, so the step is smaller now.' },
  trackNone: { en: 'A line is one thing you want to see move. Name one, or only count something.' },
  firstMoney: { en: '{amount}, {kind}, today. I will say where the month went once there is a month.' },
  count: { en: '{n} since {day}.' },
  countRecent: { en: '{n} since {day}. {recent} in the last week.' },
  body: { en: '{value} on {day}. {before} in {month}.' },
  moneyLeft: { en: '{amount} has to last {n} days.' },
  moneyReturned: { en: 'The {thing} payment was returned today.' },
  sharedCut: { en: 'Spending from this shrinks the next {thing} deposit.' },
  moneyUnseen: { en: 'Only what you say, or what a statement shows, is counted here.' },
  accountsNew: { en: '{n} entries, from {accounts}. All yours?' },
  giftOrYou: { en: '{amount} at {shop}. For you, or a gift?' },
  statementNoSum: { en: 'This statement does not add up on my reading, so I have kept only the total and the due date.' },

  // ---- The bell
  bellNone: { en: 'Nothing needs you today.' },
  bellSome: { en: '{n}. Nothing else needs you today.' },
  noCopy: { en: 'This device\'s records have no copy since {day}. A connection is all it needs.' },

  // ---- The first minute
  helloMorning: { en: 'Good morning. I am Vidura. I keep track of things so that you do not have to.' },
  helloAfternoon: { en: 'Good afternoon. I am Vidura. I keep track of things so that you do not have to.' },
  helloEvening: { en: 'Good evening. I am Vidura. I keep track of things so that you do not have to.' },
  hello: { en: 'Hello. I am Vidura. I keep track of things so that you do not have to.' },
  helloAddress: { en: 'How should I address you?' },
  firstSay: { en: '{Address}, then. What should I keep an eye on? One thing is enough, or everything at once.' },
  firstSayBare: { en: 'What should I keep an eye on? One thing is enough, or everything at once.' },
  inviteOnly: { en: 'This is open only to invited people for now. You can look around, but I cannot answer yet.' },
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
  askRecovery: { en: 'This is the only device that can open your records. Keep a key on paper, and it is not.' },
  noMicrophone: { en: 'I cannot hear you without the microphone. Typing works the same.' },
  noLanguagePack: { en: 'This device has no {language} for listening. It can fetch it, or you can type.' },
  windowForgets: { en: 'This window keeps nothing after you close it. Your records are safe in their locked copy.' },
  windowForgetsNew: { en: 'This window forgets everything when it closes. Open me in an ordinary one to begin.' },

  // ---- Leaving, and losing a phone
  everything: { en: 'Everything I keep, in one file. It is readable by anyone who has it.' },
  forgetEverything: { en: 'Gone from this device now. Locked copies in our host\'s backups are gone within about 30 days.' },
  forgetCopies: { en: 'This device and the locked copy will both be empty. The server\'s locked backups go within about a month.' },
  forgetProvider: { en: 'The model\'s provider deletes what it read within 30 days, unless its safety systems flagged it. Then it may keep it for up to two years.' },
  shutOut: { en: 'Shut out. Your records are here, and complete up to {when}.' },
  back: { en: 'Back. Everything is here up to {when}. Is the old phone lost?' },
  backAfterEmpty: { en: 'This device had records and has none now. I am fetching the locked copy.' },
});

/** One cost each, for the line that the phone writes by itself: "If you do, the morning run is left out this time and ₹700 comes out of the Goa fund." */
export const COSTS = {
  below: { en: 'the account runs {value} short before the next money comes in', hi: 'agla paisa aane se pehle khate mein {value} kam padenge' },
  sleep: { en: 'you lose {value} of sleep', hi: 'neend {value} kam hogi' },
  clash: { en: 'it clashes with {thing}, at the same hour', hi: 'usi waqt {thing} bhi hai' },
  late: { en: '{thing} will be late', hi: '{thing} mein der hogi' },
  fund: { en: '{value} comes out of {thing}', hi: '{thing} se {value} jayenge' },
  less: { en: 'there is {value} less for {thing}', hi: '{thing} ke liye {value} kam rahenge' },
  brings: { en: '{value} would go to {thing}', hi: '{value} {thing} mein jayenge' },
  owed: { en: 'there is {value} less to pay {thing} with', hi: '{thing} chukane ke liye {value} kam rahenge' },
  unplaced: { en: '{thing} is left without a day', hi: '{thing} ka koi din nahi bachega' },
  moved: { en: '{thing} moves to {value}', hi: '{thing} ka din {value} ho jayega' },
  canMove: { en: '{thing} can move to {value}', hi: '{thing} ka din {value} ho sakta hai' },
  skipped: { en: '{thing} is left out this time', hi: '{thing} ko is baar rehne dena hoga' },
  shorter: { en: 'there is {value} less for {thing}', hi: '{thing} ke liye {value} kam milenge' },
  shorterBare: { en: 'there is less time for {thing}', hi: '{thing} ke liye waqt kam hoga' },
  without: { en: 'you miss {thing}', hi: '{thing} ka mauka nahi rahega' },
  /** What is sold later still brings its money. */
  later: { en: '{value} for {thing} comes later', hi: '{thing} ke liye {value} baad mein aayenge' },
  ends: { en: '{thing} is left out', hi: '{thing} chhoot jayega' },
} as const;

export type LineKey = keyof typeof LINES;
type Slot<S extends string> = S extends `${string}{${infer K}}${infer R}` ? (K extends `${string}ddress${string}` ? never : K) | Slot<R> : never;
export type Slots<K extends LineKey> = Slot<(typeof LINES)[K]['en']>;
/** `lang`: English, or Hindi in Latin letters. `other`: one of the languages in abroad.ts, and then every line is in it. `reads`: they wrote in a language that Vidura reads and does not speak. The answer is English then, and says so. */
export interface Voice { address: string; lang?: 'en' | 'hi'; other?: string; reads?: string }
export const voiceFor = (address: string, said: string): Voice => { const other = foreign(said); return { address, lang: other ? 'en' : tongue(said), ...(claimed(other) ? { other } : other ? { reads: other } : {}) }; };
/** Before a sentence is answered: is it in one of the five, their lines are fetched. If they do not come, or not within four seconds, the answer is in English, and what is about danger, a secret, a medicine or a ring still in theirs. True when they have just come, so that what was drawn without them can be drawn again. */
export const readyFor = async (...said: string[]): Promise<boolean> => { if (hasFive() || !said.some((x) => claimed(foreign(x)))) return false; let late: ReturnType<typeof setTimeout> | undefined;
  try { return await Promise.race([fillFive().then(() => true), new Promise<boolean>((no) => { late = setTimeout(no, 4000, false); })]); } catch { return false; } finally { clearTimeout(late); } };
/** "I read Polish, but I can only answer in English so far." Empty when they are answered in their own language.
 *  `heard`: the language as the model that read the question names it. A name is said when only one of the two has one, or both have the same. When they disagree, no name. */
export const onlyEnglish = (v: Voice, heard = ''): string => {
  const theirs = codeOf(heard), spoken = v.other ?? (v.lang === 'hi' ? 'hi' : 'en'), code = v.reads && v.reads !== 'xx' ? (theirs && theirs !== v.reads ? 'xx' : v.reads) : theirs && theirs !== spoken && theirs !== 'en' && theirs !== 'hi' && !claimed(theirs) ? theirs : v.reads ?? '';
  if (code && spoken === 'hi') return named(code) ? say('onlyHindi', { language: named(code) }, v) : '';
  return !code || v.other ? '' : named(code) ? say('onlyEnglish', { language: named(code) }, v) : say('onlyEnglishBare', {}, v);
};

const upper = (s: string) => s.replace(/^\p{Ll}/u, (c) => c.toUpperCase());
/** Fill the address. Empty leaves a clean sentence. A second one in the same text is dropped. */
export function fillAddress(line: string, address: string): string {
  let used = false; const once = () => { if (used || !address) return ''; used = true; return address; };
  return line.replace(/\{Address\}/g, () => upper(once())).replace(/\{, address(,?)\}/g, (_, end) => { const a = once(); return a ? `, ${a}${end}` : ''; })
    .replace(/(,? ?)\{address\}(,?)/g, (_, before, end) => { const a = once(); return a ? `${before}${a}${end}` : ''; }).replace(/^[, ]+/, '');
}
/** One of Vidura's fixed sentences. The compiler knows which words each one needs. */
export function say<K extends LineKey>(key: K, slots: { [S in Slots<K>]: string }, me: Voice): string {
  const e: Entry = LINES[key]; return spoken(sentence(key, me.other) || (me.lang === 'hi' && e.hi) || e.en, slots, me);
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
