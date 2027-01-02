// What is said about reading bank mail. In a file of its own: it is fetched only where mail is offered, and no other opening pays for it.
export const M = {
  next: 'Google asks you next.',
  warns: 'It will say that it has not checked this app. That is true: it is allowed for fewer than a hundred people, and you are one of them.',
  wide: 'It will also say that I may see all your mail. Google has no smaller leave. I look for mails from banks, cards and payment apps only, first those of the last 90 days, and older ones only if you ask for the past year. Of these I see who sent them and the subject, and I open the ones that the bank itself has signed.',
  keeps: 'I read them on this device. I keep the payment, the mail’s number at Google and the one sentence it stands in, locked, and not the mail. The address of your mailbox stays on this device, so that “Open the mail” asks the right account. A mail you open is shown and not kept. Mails that are codes or about a password are left closed. No mail goes to our server or to a model.',
  without: 'Only Gmail can be read. If your bank writes to another address, or not at all, hand over a statement or tell me: both work without this.', more: 'What else helps',
  on: 'Go on to Google', no: 'Not now', again: 'Read new mail', year: 'Go back a year', stop: 'Stop reading mail', busy: (far?: { read: number; of?: number }) => `Reading${far?.of ? `, ${far.read} of ${far.of} read` : far?.read ? `, ${far.read} read` : ''}. You can use the other pages meanwhile. Keep this window open.`,
  /** In the phone's app, where the phone reads. */
  busyPhone: (far?: { read: number; of?: number }) => `Reading${far?.of ? `, ${far.read} of ${far.of} read` : far?.read ? `, ${far.read} read` : ''}. You can close the app: your phone goes on by itself.`, busyYear: 'Reading the past year. Keep the app open for this.', yearBroke: 'I have not read the whole year yet. What I read is kept, and the rest comes when you ask for it again.',
  unknown: 'Google does not know this app for mail yet, so I read none. A phone without Google gives the same answer. In a browser I can read it, and you stay signed in here.',
  /** In the phone's app, when Google's page is gone again without a yes. */
  asked: { closed: 'Google’s page was closed without a yes, so I read no mail on this phone. You can connect it whenever you like. Statements work without it.', unticked: 'The box for reading mail was not ticked at Google, so I have read nothing. Connect it once more, and tick it there.', failed: 'Google did not answer just now, so nothing has changed. Look whether this phone is online, and connect it once more.' },
  elsewhere: 'Another window is reading your mail already. Go back to that one, and it goes on.',
  notAsked: 'Google sent an answer that this window did not ask for, so I have done nothing with it.', refused: 'Then I read no mail. Statements go on working.', failed: 'Google did not let me in just now. Nothing was changed.', notGiven: 'The box for reading mail was not ticked at Google, so I have read nothing.',
  late: 'That took too long, so I have stopped. What I read is kept, and the next reading goes on from there.', gaveBack: 'I no longer read your mail.', notBack: 'I no longer read your mail here. Google did not confirm that the leave is gone, so please take it back there yourself.', atGoogle: 'Your connections at Google',
  /** One mail that somebody opens. */
  openMail: 'Open the mail', one: {
    asks: 'I am fetching the mail from Google.', close: 'Close the mail', rest: 'Show the rest of the mail', cut: 'The mail goes on. I show its first part.', words: 'Only the words of the mail. It is not kept.', again: 'Try again', ask: 'Ask Google',
    leave: 'Google wants your yes again before I can open the mail. Then it opens by itself.', no: 'Google gave no yes, so the mail stays closed.', line: 'I could not reach Google just now.', cannot: 'This app cannot read mail, so I cannot open it here.', empty: 'This mail holds no words that I can show.',
    gone: 'This mail is no longer in your mailbox. The payment stays, with the sentence I kept.', other: 'I do not find this mail in the mailbox that is connected here. It was deleted, or another device read it in another mailbox.',
  },
  /** On the page of money. */
  money: {
    title: 'Bring in your payments from bank mail?', brings: 'Most banks write a mail for each payment. I can read those in your Gmail, on this device, and put the payments here. A statement brings them too, as a PDF or a table.',
    read: 'Read my bank’s mail', paper: 'Choose a statement', off: 'Bank mail is not connected.', name: 'Bank mail', goOn: 'Read on', cannot: 'This app cannot read bank mail', open: (host: string) => `Open ${host}`, bell: 'Open the bell',
    failed: 'Your phone could not read your mail just now. What was read before is kept.', far: 'How far the reading is',
  },
};
