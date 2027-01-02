// The fixed words on the screens: names of places, labels, and what the page itself says when the engine cannot.
// Anything Vidura says about a person's life comes from the engine, so its voice can be read in one place
// (packages/assistant/src/lines.ts). Nothing here holds a number, a date or a name.
import type { PlaceName, Word } from './routes.ts';

export const WORDS: Record<Word, string> = { day: 'Day', tasks: 'Tasks', track: 'Track', notes: 'Notes' };
export const SHARED = 'Shared';

export const PAGES = { goals: 'Goals', money: 'Money', body: 'Body', time: 'Time' } as const;

/** What each place is called beside the back arrow and in the window's title. */
export const NAMES: Record<PlaceName, string> = {
  today: 'Day', day: 'Day', week: 'Timetable', night: 'Day', words: 'What you said', said: 'What you said', turn: 'Answer', care: 'Day',
  tasks: 'Tasks', task: 'Task', track: 'Track', goal: 'Goal', line: 'Line', entries: 'Entries', haveOwe: 'What you have and what you owe', health: 'Health', medicines: 'Medicines',
  notes: 'Notes', note: 'Note', bell: 'Waiting on you', you: 'You', person: 'Person', card: 'Always with Vidura',
  used: 'What I used', sealed: 'Sealed', reads: 'What Vidura reads', leaves: 'What leaves', devices: 'Your devices', device: 'Device', older: 'The older ways in',
  groups: 'Your groups', group: 'Group', groupInvite: 'Invite', groupOut: 'Group', join: 'A group',
};

export const COPY = {
  ask: 'Tell Vidura, or ask', speak: 'Speak', stop: 'Stop listening', send: 'Send', close: 'Close', youCouldSay: 'You could say', tapOne: 'Tap one to change it, or say your own.',
  now: 'now', today: 'today', anyTime: 'any time', inCalendar: 'in your calendar', done: 'done', taken: 'taken', undo: 'Undo', undoSorting: 'Undo this sorting', undoMail: 'Undo these entries', nextName: 'Ask me about another one', undone: 'Back as it was.', tookBack: (what?: string) => (what ? `Back as it was: ${what.replace(/[.?!]$/, '')}.` : 'Back as it was.'),
  restOfWeek: 'The rest of the week', timetable: 'Timetable', weekBefore: 'The week before', weekAfter: 'The week after',
  different: 'What was different', whatItIs: 'What', thatWeek: 'That week', usual: 'Usually', openWeek: 'Open that week',
  whatChanges: 'What changes', another: 'Show another way', used: 'What I used', allThatWent: 'All that went to the AI',
  nowThis: 'Now', thenThis: 'Then', notToday: 'Not today', offToday: 'It is off today.', wasLast: 'Today was its last day.', plannedFor: (when: string) => `Planned: ${when}.`,
  wordForWord: 'Word for word, with what each became.', quoted: 'Only your words are quoted back to you. What you write in an open note, Vidura reads only when you ask about it.',
  allYouSaid: 'All you said', toToday: 'Back to today', say: 'Say:', yourWords: 'Your words', sayAgain: 'Try again',
  snooze: 'Snooze', snoozeTill: 'Until when?', drag: 'Drag a block to move it, or say it.', move: 'Move', moveIt: 'Move it', anotherTime: 'Another time', setTime: 'Set it', day: 'Day', time: 'Time',
  onThisTask: 'On this task', keepSealed: 'Keep it sealed?', guessWas: 'Vidura’s sealed guess was', decided: 'Decided',
  caught: 'Numbers shaped like a PAN, a card or an Aadhaar are caught on this device before anything leaves it.',
  reading: 'Reading that.', kept: 'Your words are kept.', notReadYet: 'I could not read that yet. Your words are in the bar again.',
  noConnection: 'I need a connection once before I can read. Your words stay here, and I read them as soon as it is back.',
  noMicrophone: 'I cannot hear you without the microphone. Typing works the same.',
  noSpeech: 'I cannot hear on this device yet. Typing works the same.', getSpeech: 'Getting what I need to hear you. Typing works meanwhile.',
  keyboardMay: 'I cannot hear you here. Your keyboard may, if it has a microphone.', itsMaker: 'Its maker then decides where your voice goes, not Vidura.', eitherScript: 'I cannot hear you here. Typing works in either script.',
  couldHear: 'I can hear you on this device, once it has fetched the language. Your voice stays here.', fetchIt: 'Fetch it', canHear: 'I can hear you now.', notHeard: 'I could not listen just now. Try again, or type it.',
  otherEar: { cannot: (language: string) => `This phone cannot hear ${language}.`, listen: (languages: string) => `Listen for ${languages}`, keyboard: 'Use the keyboard' },
  speaks: {
    title: 'What you speak to me in', heard: 'Heard on this phone', could: 'Not on this phone yet', fetching: 'Being fetched', not: 'This phone cannot hear it. Your keyboard may, and typing works.', later: 'It is not here yet. The phone may fetch it later.',
    add: 'Add a language', out: 'Leave out', leaveOut: (language: string) => `Leave out ${language}`, foot: 'I listen for these and no others, three at most.',
    cannot: (languages: string) => `This phone cannot hear ${languages || 'a language that is not in the list'}. The microphone on your keyboard may.`, either: 'Typing works in either script.',
  },
  asksYou: 'Vidura asks',
  cannotRing: { no: 'Notifications are off, so nothing can ring. Please keep your usual alarm.', cannot: 'This page cannot ring. Please keep your usual alarm.', ask: 'To ring you here, I need this browser’s leave. It rings while this browser is running. Whoever sees this screen reads what it is about, a medicine too. Our server then keeps the hours that are waiting, to the minute, and never the words.', open: 'Open settings' },
  begin: {
    noGoal: 'No goal yet. Each one gets a column here: how far it is, and its way to the day.', goal: 'Add a goal',
  },
  there: { goOn: 'Go on', notNow: 'Not now', looking: 'Looking where you are', lost: 'Your phone could not tell where you are just now. The hour stands.' },
  toRing: (at: string) => `To ring you at ${at}, I need your phone’s leave.`, allow: 'Allow', noRing: 'Then I will not ring. It waits in your day.', willRing: 'Good. I will ring you.', rings: { sent: 'Good. I am ringing once now, so that you know how it looks.', came: 'Good. I have just rung once, and I ring while this browser is running. If you saw nothing, switch notifications on for this browser in your computer’s settings.', lost: 'The ring to try it has not come. While Vidura is open I ring all the same. With it closed, do not rely on me yet.' }, ringFailed: 'That did not work just now. It waits in your day, and I ask again another time.', planMyWeek: 'Plan my week',
  tileThere: 'It is there. Swipe down from the top of your phone to find it.', noTile: 'Then not. The microphone here stays where it is.', tileFailed: 'Your phone did not add it.',
  first: { title: 'Welcome', yourName: 'Your name' },
  mayGo: { older: 'Read them', task: 'Make it a task' },
  callThem: 'What you call them', callNote: 'With several, put a comma between them: Amma, mom. Only you see these names. Leave it empty to take them away.', inGroup: (who: string, group: string) => `${who} in ${group}`, youSay: (x: string) => `You say ${x}`, inGroups: 'In your groups',
  allNotes: 'Notes', tags: 'Tags', addTag: 'Add a tag', newTag: 'A tag, in your own words', putTag: 'Add', takeOff: 'Take off', isGoal: 'goal', isProject: 'project', isPerson: 'person', memories: 'What Vidura knows', searchKnown: 'Search what Vidura knows', whatIRemember: 'What I remember', yourNotes: 'Your notes', coming: 'Coming', places: 'Places', right: 'Right', wrong: 'Wrong', dontBringUp: 'Don’t bring up', bringUp: 'You may bring it up again', dismiss: 'Dismiss', dismissed: 'Off the list', changeIt: 'Change it', saveIt: 'Save', leaveIt: 'Leave it', del: 'Delete', forgetIt: 'Forget it', keepIt: 'Keep it', theNote: 'The note', theLine: 'The line',
  noWords: 'There are no words to save.', changedSince: 'This was changed after you began. Both are here, and Save puts this one in its place.',
  putOnCard: 'Put it on the card that goes with every answer', offCard: 'Take it off the card', beforeThat: 'Before that', whereUsed: 'Where it was used',
  
  wordForWordSent: 'What went, word for word', openIt: 'Open it', connect: 'Connect', turnOff: (name: string) => `${name} is on. Turn it off`,
  /** The calendar in a browser (decision 200). `asks` is said before Google's page opens. */
  google: {
    title: 'What Google will ask', week: 'See the meetings from your Google calendar here too.', weekPhone: 'See the meetings from your phone’s calendar here too.', note: 'Meetings and appointments, from Google', busy: 'Reading your calendar', goOn: 'Go on to Google', notNow: 'Not now', again: 'Read again', stop: 'Stop reading it',
    asks: [
      'Google asks whether Vidura may see the events on calendars you own. I read your main one for the last four weeks and the next 90 days: names, days and hours. Of invitations I also read your own answer, and take only what you accepted.',
      'I change nothing there. I do not read who else is invited, where it is or what is written in it. Calendars that belong to somebody else, such as your work’s, are not read here.',
      'It is read on this device, when you tap. Our server gets none of it, except locked in your copy. Google learns that you use Vidura, and when you tap.',
      'Google has not checked Vidura yet, so its page will warn you. “Advanced”, and then the line that begins with “Go to”, lead on. Or go back from there, and nothing is read.',
    ],
    read: (n: number, cut: boolean) => `${n === 0 ? 'Nothing stands in your calendar for these weeks.' : n === 1 ? 'One event from your calendar.' : `${n} events from your calendar.`}${cut ? ' There were more than I take in, so the later ones are missing.' : ''}`,
    refused: 'Then I read no calendar.', mayTry: 'You can try your Google calendar in this browser now.', failed: (no?: number) => `Google did not hand the calendar over${no ? `, with the number ${no}` : ''}, so nothing was changed.`, late: 'That took too long, so I read nothing. Tap again when you like.', notAsked: 'Somebody sent you here with an answer I did not ask for. I read nothing.',
    otherLeave: 'Google gave me something else than I had asked for, so I read nothing.', nowhere: 'This window keeps nothing, so I could not tell Google’s answer from another. I asked for nothing.',
    gaveBack: 'Everything from your calendar is gone here, and Google has taken the leave back.', notBack: 'Everything from your calendar is gone here. I could not see Google take the leave back. What I had ends within the hour, and you can end it at Google yourself.', atGoogle: 'Your connections at Google',
  },
  source: {
    empty: 'Allowed. Nothing has come from it yet.', refused: 'Your phone allows it, and does not hand it over yet.', failed: 'I could not read it just now.', cannot: 'This phone has none.', stopped: 'Your phone stopped this.',
    again: 'Look again', on: 'On', notYet: 'Not yet', turnOff: (name: string) => `Nothing has come from ${name} yet. Turn it off`, soFar: (what: string) => `${what} so far`,
    names: { calendar: 'calendar', sleep: 'sleep', steps: 'steps', weight: 'weight', cycle: 'cycle', exercise: 'exercise', screen: 'screen time', mail: 'mail' },
  }, mailElsewhere: 'Bank mail can be read at ', whyMail: 'Why do you think this?', mailSays: (words: string) => `The mail says: “${words}”`, openMail: 'Open the mail', one: {
    asks: 'I am fetching the mail from Google.', close: 'Close the mail', rest: 'Show the rest of the mail', cut: 'The mail goes on. I show its first part.', words: 'Only the words of the mail. It is not kept.', again: 'Try again', ask: 'Ask Google',
    leave: 'Google wants your yes again before I can open the mail. Then it opens by itself.', no: 'Google gave no yes, so the mail stays closed.', line: 'I could not reach Google just now.', empty: 'This mail holds no words that I can show.',
    gone: 'This mail is no longer in your mailbox. The payment stays, with the sentence I kept.', other: 'I do not find this mail in the mailbox that is connected here. It was deleted, or another device read it in another mailbox.',
  }, theMail: 'What the mail says', whatWent: 'What went, and when',
  /** An early version says so itself (issue 138). `page`: behind the initial. */
  early: { page: 'An early version: what it cannot do yet, and the terms', wrong: 'Tell us what went wrong' },
  /** Beside the owner's own words, which stand in first-page.ts. `locked` and `asks` were held against the code and approved with the page. `is`: behind the initial. `short` and `terms`: the two small links at the foot. */
  story: { why: 'Why this name?', locked: 'Your records are locked, and we can’t open them.', asks: 'Nothing goes to an AI before you say yes.', short: 'Privacy', terms: 'Terms', is: 'Vidura is software that uses AI. It is for adults, 18 and over.' },
  /** One link for everybody (decision 244). `words` goes beside it and has to be true for whoever reads it, so it promises nothing about coming in. */
  share: { row: 'Share Vidura', note: 'The link is the same for everybody. Nobody learns that it came from you.', words: 'Vidura keeps your days, and shows what a yes costs you.', copied: 'The link is copied.', not: 'I could not copy it. The address is' },
  /** The page of an invite, approved by the owner on 25 December 2026. `kept`: behind the initial, after "Not now". */
  invite: { have: 'You have an invite.', copy: 'With the invite, a locked copy of your records is kept on our server, so that your other devices can have them. We can’t open it.', use: 'I am 18 or over. Use my invite', notNow: 'Not now', kept: 'Not used yet' },
  makers: { next: 'What goes next', went: 'What went to the people who make Vidura', all: 'Read the questions', wish: 'It is a wish: something Vidura cannot do', look: 'Show me what goes', thisGoes: 'This is all that goes, with the month, whether it is a wish, and where you use Vidura. Read it: I do not recognise every name. Change it as you like.', send: 'Send it', leave: 'Leave it' },
  always: 'Always with Vidura', records: 'Your records', privacy: 'Privacy, in plain words', longVersion: 'The long version:',
  /** `where`: where a file lies, under its name (engine, files.ts). */
  file: { save: 'Save', fetching: 'Fetching it.', where: { only: 'On this device only, until you have an account', going: 'On its way to your other devices', waiting: 'Waiting for a connection', full: 'On this device only. There is no room left for it in the cloud', lone: 'On this device only. There is room for more once a second way in opens your records', kept: 'Kept encrypted, on all your devices', elsewhere: 'Still only on the device where you gave it to me' } },
  saved: 'Saved with your downloads.', savedThere: 'Saved where you chose.', noRoom: 'There is no room for it there. Nothing was saved.', notSaved: 'That did not finish, and nothing was saved. Try again.', 
  savedHalf: 'It did not get there, and part of a file may be left in that place. Take it away before you try again.',
  forgetAll: 'Forget everything', forgetYes: 'Yes, forget it all', keepAll: 'Keep it all',
  cannotShow: { safe: 'I cannot show this page properly. The mistake is mine, and your records are safe.', ours: 'I cannot show this page properly. The mistake is mine.' },
  version: (made: string) => `This is version ${made}.`,
  beginAgain: 'Begin again',
  forgetLocked: 'Forget everything? The records that will not open leave this browser for good. Without a locked copy, nobody can bring them back.',
  notFinished: 'That did not finish. Try again.',
  /** After "Forget everything", when one part would not go. */
  left: {
    typed: 'Some words you were typing may still be in this browser. Clear this site’s data in its settings to remove them.',
    phone: 'This phone did not let go of all that the app keeps. Remove the app, and it is gone too.',
  },
  newer: { app: 'A newer Vidura wrote these records. Update the app on this phone to open them.', load: 'Load the page again', getting: 'Getting the newer one.', away: 'I could not get it just now. Your records are safe where they are. Try again when there is a connection.' },
  lines: 'Lines', toDo: 'To do', given: 'Given to it so far', stepInPlay: 'The one step in play', before: 'Before', since: 'Since', figures: 'The figures', itsHours: 'Repeats', thisDay: 'Today',
  every: 'Every entry', have: 'Have', owe: 'Owe', healthRecord: 'Health record', nowTaken: 'Now', earlierTaken: 'Earlier', mustNotHave: 'Must not have', otherPeople: 'Other people', ongoing: 'Ongoing', nothingYet: 'Nothing yet', nothingThere: 'Health Connect has nothing for these days.', asleep: 'Asleep', noData: 'no data', whichApps: 'Which apps count', comingUp: 'Coming up', bodyAhead: 'Appointments and checks', noBodyAhead: 'Nothing yet. A check-up or a test that you tell me of stands here.', papers: 'Papers', medicinesToday: 'Medicines today', lastWeeks: 'The last twelve weeks', oneWeek: 'One square is a week. Filled: at least one.', nothingHere: 'There is nothing here any more.',
  rowsWait: (n: number) => `${n === 1 ? 'One result waits' : `${n} results wait`} for your look.`, lookOver: 'Look them over',
  putRight: 'put right by you', thisIsRight: 'This is right', leaveOut: 'Leave it out', takeIn: 'Take it in again', whatIRead: 'What I read', labs: 'What labs measured', openNow: 'Opening it.',
  handed: 'Handed over', handOver: 'Hand over a statement, a lab report or a picture', letGo: 'Let go, and I will read it.', readingFile: (name: string) => `Reading ${name}.`,
  onlyPapers: 'I can take a PDF or a picture.', tooBig: 'A file can be 25 MB at most, and not empty.', notHanded: 'I could not take that file. Nothing was changed.',
  again: 'Try again', call: (number: string) => `Call ${number}`,
  trouble: {
    broken: 'I could not open your records just now. They are safe where they are.',
    lost: 'Your records were in this browser, and they are not here now. Browsers sometimes clear what they keep. Nothing was started over them.',
    unreadable: 'Your records are here, and I cannot open them. I have changed nothing.',
    newer: 'A newer Vidura wrote these records. Load the page again to get it here too.',
    elsewhere: 'Moving here from your other window.',
    silent: 'Your browser does not answer when I ask for your records. I keep asking.',
    forgetting: 'Everything is being forgotten.',
    held: 'Another window of this browser still holds your records. Close it, and the rest goes too.',
  },
  /** The rest comes with their pages: screens/groups/words.ts. */
  groups: { title: 'Your groups', none: 'None', notHere: 'This page did not come. A connection may be all it needs.', first: 'Then the group you were invited to opens.' },
  keys: {
    moved: 'The records moved to another window. Try again there.', nothing: 'Nothing was opened.', notNow: 'Not now', back: 'Back', failed: 'That did not work. Nothing was changed.',
    sealed: { typed: 'Typed here, it goes straight to the lock. It never passes through the field below.', over: 'Put it in its place', keep: 'Leave it as it is', what: 'What is it?', value: 'Type it here', seal: 'Seal it', show: 'Show', hide: 'Hide', forgetAsk: (name: string) => `Forget ${name}? It goes from all your devices, and nothing brings it back.`, dots: '••••••', hidden: 'Sealed', apart: 'Sealed on two devices that had not heard of each other. Both are kept until you say which one is right.', both: 'Show both', right: 'This one is right', dead: 'Nothing opens this one any more', afresh: 'Begin afresh',
      works: 'From these I work out each bank’s password, so you type each fact once.',
      stops: 'In what you say, I stop numbers I can tell by their shape: a PAN, a card, an Aadhaar. Anything else you say goes with the sentence, a birth date too.',
      never: 'Vidura keeps no full card number, CVV, PIN, one-time code or net-banking password. Those are for paying, and Vidura does not pay.' },
    gate: { finger: 'This needs your lock.', passkey: 'Use {mine}', paper: 'Use my key on paper', paperOnly: 'Your key on paper', open: 'Open' },
    why: 'Why?', done: 'Done', notCopied: 'I could not copy it. Use the code above.',
    devices: { list: 'Devices', ways: 'Other ways in', olderPlace: 'These records are at an older address of Vidura. They stay in this browser and open here as before, and they cannot move to the new address yet. So please do not clear this browser.', goOn: 'Go on without it', again: 'Try again', renew: 'Go on here', mayClear: 'This browser may clear what it keeps when space runs short. It has not promised otherwise.', askIt: 'Ask it to keep my records' },
    device: { lost: 'Is it lost?', out: 'Shut it out', outBoth: 'Shut out both', outOnly: 'Only the device', not: 'Not lost', close: 'Close this way in', closeNote: 'It will open nothing any more. Your devices stay as they are.', thisOne: 'This is the device you are holding.', leave: 'Close Vidura here', leaveWithout: 'Close it without the files', leaveStill: 'Yes, close this one', leaveNote: 'For a device that is not yours, or not yours any more. It lets go of everything it holds. Your other devices and the locked copy stay as they are.' },
    google: { go: 'Continue with Google', /** To a browser whose records have a lock from before Google. */ oldLock: 'These records have a lock of their own, from before Google, and it cannot be opened on this way. They stay here and open as before. If they are in the Vidura app on a phone too, tap Continue with Google there. This device then needs nothing more.', /** At an older address of ours. */ livesAt: 'Vidura is at ', /** For whoever is in: a place for the key and no other (issue 174). */ key: 'Your records are locked on your device, and the key lies in your own Google account.', opening: 'You are in. One moment.', still: 'Then your records open on your other devices too.', busy: 'One moment. I am speaking to Google.', no: 'You said no at Google. Nothing was changed.', notAsked: 'That answer from Google does not fit what was asked here. Please try again.', noAnswer: 'Google did not answer. Nothing was changed. Please try again.', noFolder: 'Google did not give me the place where your key lies. Please try again, and leave its box ticked.', late: 'That took too long. Please try again.',
      none: 'Your key is not in this Google account. Was it another one?', another: 'Use another account', notNow: 'Not now', invite: 'I have an invite', inviteField: 'The link of your invite, or its code', inviteUse: 'Continue with it', inviteNot: 'That is no invite. Its link ends in ten letters and numbers.',
      noRecordsApp: 'There are no records for this Google account yet, and nobody new can come in without an invite just now. Was it another account?', noRecords: 'There are no records for this Google account yet, and nobody new can come in without an invite just now. Was it another account? If you have an invite, open its link first.', over: 'What this Google account opened was forgotten.', /** Nobody could tell that they were in: the page before and the page after began with the same words (the owner, 27 December 2026). */ first: 'You are in. Tell me the first thing.', /** Whoever took another account than last time stands before an empty day, and should know why (decision 244). */ before: 'Have you used Vidura before? Then your records are with another Google account. Say “Forget everything” here, and sign in with that one.', back: 'You are in. Your records are here.', used: 'This invite was used already, and nobody new can come in without one just now. If it was you, tap Continue with Google with the same account.', enough: 'Enough new devices came in with this Google account today. Tomorrow this one can come in too.', others: 'This Google account opens other records already, so nothing was changed.', beside: 'Another device of yours is beginning with this account just now. Please try again in a few minutes.', gate: 'This needs your Google account.', goOn: 'Go on',
      /** To somebody who is not signed in, or not any more (decision 240). */
      here: 'There are records on this device that are not in your account yet. They stay here, and go into it when you sign in.', backIn: 'Is this device still yours? Sign in with the same Google account. It is in again then, and what is here goes with it.', keyGone: 'The key to your account has gone from this device. Your records are still here. Sign in with the same Google account, and this device gets a new one.', anew: 'To begin anew on this device, forget what is here too.', forgetHere: 'Forget everything on this device? These are the only records left, and nobody can bring them back.' },
    told: 'Who can open your records',
    asked: { stop: 'Stop it', leave: 'It was me' },
    /** For whoever comes by a way in from before Google (decision 270). */
    older: { line: 'Vidura opens with your Google account now. The lock of a device (a finger, a face or its code), a key on paper and the code of another device let no new one in any more. Nothing of yours was deleted.',
      todo: ['Does a device of yours still open your records? Go on there: they stay, and open as before. In the phone app, open You, then Your devices, and tap Continue with Google. Your records then open on your other devices too.', 'Does no device open them any more? They still lie locked on our server, and we cannot open them. Keep your key on paper and your passkey, and tell whoever gave you Vidura.'] },
  },
  forgets: 'This window keeps nothing after you close it.',
} as const;
