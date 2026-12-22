// The fixed words on the screens: names of places, labels, and what the page itself says when the engine cannot.
// Anything Vidura says about a person's life comes from the engine, so its voice can be read in one place
// (packages/assistant/src/lines.ts). Nothing here holds a number, a date or a name.
import type { PlaceName, Word } from './routes.ts';

export const WORDS: Record<Word, string> = { day: 'Day', tasks: 'Tasks', track: 'Track', notes: 'Notes' };
export const SIDES = { work: 'Work', personal: 'Personal' } as const;

/** What each place is called beside the back arrow and in the window's title. */
export const NAMES: Record<PlaceName, string> = {
  today: 'Day', day: 'Day', week: 'Timetable', night: 'Day', words: 'What you said', said: 'What you said', turn: 'Answer', care: 'Day',
  tasks: 'Tasks', task: 'Task', track: 'Track', goal: 'Goal', line: 'Line', entries: 'Entries', haveOwe: 'Have and owe', health: 'Health',
  notes: 'Notes', note: 'Note', bell: 'Waiting on you', you: 'You', known: 'What Vidura knows', card: 'Always with Vidura', fact: 'Known',
  used: 'What I used', sealed: 'Sealed', reads: 'What Vidura reads', leaves: 'What leaves', recovery: 'Recovery key',
};

export const COPY = {
  ask: 'Tell Vidura, or ask', speak: 'Speak', stop: 'Stop listening', send: 'Send', close: 'Close', youCouldSay: 'You could say',
  now: 'now', today: 'today', done: 'done', undo: 'Undo',
  restOfWeek: 'The rest of the week', timetable: 'Timetable',
  itCosts: 'It costs', another: 'Show another way', used: 'What I used',
  nowThis: 'Now', thenThis: 'Then', notToday: 'Not today',
  wordForWord: 'Word for word, with what each became.', quoted: 'Only your words are quoted back to you. What you write in Notes, Vidura reads only when you ask about it.',
  allYouSaid: 'All you said', yourWords: 'Your words',
  drag: 'Drag a block to move it, or say it.', move: 'Move', moveIt: 'Move it', day: 'Day', time: 'Time',
  onThisTask: 'On this task', keepSealed: 'Keep it sealed?', guessWas: 'Vidura’s sealed guess was', decided: 'Decided',
  caught: 'Numbers shaped like a PAN, a card or an Aadhaar are caught on this device before anything leaves it.',
  reading: 'Reading that.', kept: 'Your words are kept.',
  noMicrophone: 'I cannot hear you without the microphone. Typing works the same.',
  noSpeech: 'I cannot hear on this device yet. Typing works the same.', getSpeech: 'Getting what I need to hear you. Typing works meanwhile.',
  couldHear: 'I can hear you on this device, once it has fetched the language. Your voice stays here.', fetchIt: 'Fetch it', canHear: 'I can hear you now.',
  toRing: (at: string) => `To ring you at ${at}, I need your phone’s leave.`, allow: 'Allow', noRing: 'Then I will not ring. It waits in your day.', willRing: 'Good. I will ring you.', planMyWeek: 'Plan my week',
  first: { title: 'Welcome', yourName: 'Your name', before: 'I have used Vidura before', alone: 'To read more than that, I need an invite.', invite: 'I have one' },
  mayGo: {
    name: 'May your words go to an AI model?',
    what: 'May your words go to an AI model? It is Claude, by Anthropic. It gets what you say and the few records an answer needs. Names, addresses and numbers that I recognise are swapped out first.', more: 'What leaves, and when',
    without: 'Without it I read only simple sentences, on this device. Everything you say is kept either way.', yes: 'Yes, they may', no: 'No, keep them here', older: 'Read them',
  },
  allNotes: 'Notes', tags: 'Tags', addTag: 'Hang it on something else', changeIt: 'Change it', saveIt: 'Save', leaveIt: 'Leave it', forgetIt: 'Forget it', keepIt: 'Keep it', theNote: 'The note', theLine: 'The line',
  correctIt: 'Correct it', putOnCard: 'Put it on the card that goes with every answer', offCard: 'Take it off the card', about: 'About', cameFrom: 'Came from', since: 'Since', beforeThat: 'Before that', whereUsed: 'Where it was used',
  searchKnown: 'Search what Vidura knows', restComes: 'The rest comes only with its subject', toldMe: 'You told me', workedAfresh: 'Worked out afresh from your days',
  wordForWordSent: 'What went, word for word', openIt: 'Open it', connect: 'Connect', turnOff: (name: string) => `${name} is on. Turn it off`, whatWent: 'What went, and when',
  always: 'Always with Vidura', records: 'Your records', privacy: 'Privacy, in plain words',
  savePage: 'Save the page to read', saveData: 'Save the file for programs', saved: 'Saved with your downloads.', cannotSave: 'The phone app cannot save a file yet. The same page in a browser can.', forgetAll: 'Forget everything', keepAll: 'Keep it all',
  beginAgain: 'Begin again',
  again: 'Try again', call: (number: string) => `Call ${number}`,
  trouble: {
    broken: 'I could not open your records just now. They are safe where they are.',
    lost: 'Your records were in this browser, and they are not here now. Browsers sometimes clear what they keep. Nothing was started over them.',
    unreadable: 'Your records are here, and I cannot open them. I have changed nothing.',
    newer: 'A newer Vidura wrote these records. Load the page again to get it here too.',
    elsewhere: 'Moving here from your other window.',
  },
  forgets: 'This window keeps nothing after you close it.',
} as const;
