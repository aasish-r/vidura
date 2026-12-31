// What is said about reading bank mail. In a file of its own: it is fetched only where mail is offered, and no other opening pays for it.
export const M = {
  next: 'Google asks you next.',
  warns: 'It will say that it has not checked this app. That is true: it is allowed for fewer than a hundred people, and you are one of them.',
  wide: 'It will also say that I may see all your mail. Google has no smaller leave. I look for mails from banks, cards and payment apps only, first those of the last 90 days, and older ones only if you ask for the past year. Of these I see who sent them and the subject, and I open the ones that the bank itself has signed.',
  keeps: 'I read them on this device. I keep the payment, the mail’s number at Google and the one sentence it stands in, locked, and not the mail. Mails that are codes or about a password are left closed. No mail goes to our server or to a model.',
  without: 'Only Gmail can be read. If your bank writes to another address, or not at all, hand over a statement or tell me: both work without this.', more: 'What else helps',
  on: 'Go on to Google', no: 'Not now', again: 'Read new mail', year: 'Go back a year', stop: 'Stop reading mail', busy: (far?: { read: number; of?: number }) => `Reading${far?.of ? `, ${far.read} of ${far.of} read` : far?.read ? `, ${far.read} read` : ''}. You can use the other pages meanwhile. Keep this window open.`,
  /** In the phone's app, where the phone reads. */
  busyPhone: 'Reading. You can close the app: your phone goes on by itself.', busyYear: 'Reading the past year. Keep the app open for this.', yearBroke: 'I have not read the whole year yet. What I read is kept, and the rest comes when you ask for it again.',
  unknown: 'Google does not know this app for mail yet, so I read none. Everything else goes on as before, and you stay signed in. In a browser I can read it.',
  elsewhere: 'Another window is reading your mail already. Go back to that one, and it goes on.',
  notAsked: 'Google sent an answer that this window did not ask for, so I have done nothing with it.', refused: 'Then I read no mail. Statements go on working.', failed: 'Google did not let me in just now. Nothing was changed.', notGiven: 'The box for reading mail was not ticked at Google, so I have read nothing.',
  late: 'That took too long, so I have stopped. What I read is kept, and the next reading goes on from there.', gaveBack: 'Google has taken the leave back. I can no longer read your mail.', notBack: 'I no longer read your mail here. Google did not confirm that the leave is gone, so please take it back there yourself.', atGoogle: 'Your connections at Google',
};
