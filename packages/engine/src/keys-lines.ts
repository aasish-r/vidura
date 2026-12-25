// What only the keys and the ways in say (keys.ts), fetched with them. Whatever is said of them elsewhere too stands in lines.ts.

export const K = {
  resting: 'The server is resting. Try again in a while. Nothing was changed.',
  code: 'Most likely used already. If that was you, open your records here.', inviteWaits: 'Your invite is kept. I will use it when there is a connection.',
  lone: 'First make a key on paper, or lock this with {lock}. Then a second device can come in.', tooMany: 'That is enough new ways in for one day. Tomorrow there can be more.',
  notOurs: 'That key does not open these records.', mistyped: 'A letter or two are not right in that key. Look at it once more.', noSecret: '{Lock} cannot open your records here. A key on paper can.',
  already: 'This device has its records already.', saidNo: 'Your other device said no. Nothing was opened.', notFound: 'The two devices did not find each other. Start again with a new code.', nothingOpened: 'Nothing was opened.',
  locked: 'Locked with {lock}. It opens on your other devices too, wherever you keep your passwords.', lockedSomewhere: 'Locked with {lock}.', lockedHere: 'Locked with {lock}, on this device only. If this device is lost, that way in goes with it. A key on paper stays with you.', joined: 'You are in. Your records are here.', inside: 'You are in.', letIn: 'It is in.',
  shutOut: 'Shut out. It can open nothing new.', sealedLeft: 'It is shut out of your records. For the sealed facts I need {lock} or your paper key.',
  back: (upTo: string) => (upTo ? `Back. Everything is here up to ${upTo}.` : 'Back. Everything is here.'),
  forgotten: 'Those records were forgotten, everywhere. Nothing is left to open.', removed: 'This device was shut out from another one.', update: 'A newer Vidura is needed for this. Load the page again.', updateApp: 'A newer Vidura is needed for this. Update the app on this phone.', again: 'It fits again, and copying goes on.', still: 'I looked again. It still does not fit, and nothing was changed.', wentOn: 'I went on without that piece. If another device of yours has it, it comes back by itself.',
  withoutSealed: 'It opens your records, and not what is sealed.', sealedLost: 'That was sealed with a lock that has gone, and nothing opens it now. Tell me it once more, and I will seal it again.',
  chosen: 'Kept. The other one is gone.', begunAfresh: 'A new lock is ready. What you sealed before stays where it is, and stays shut.', fault: 'The server’s answer does not fit what is here, so I did not go on. Nothing was changed.',
  waits: 'Asked for. Until then every device of yours says so, and any of them can stop it.', tooLate: 'That key waited more than a day for a yes, so it has ended. The one before it still works. A new one can be made.', madeAlready: 'That key was made before the stop arrived. It stands under Your devices, and can be closed there.', stoppedIt: 'Stopped. No new key is made.', renewed: 'This is a device of its own now, and copying goes on.',
};
