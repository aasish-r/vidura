// What only the keys and the ways in say (keys.ts), fetched with them. Whatever is said of them elsewhere too stands in lines.ts.

export const K = {
  tomorrow: 'Many new people came today, and that is enough for one day. Please come back tomorrow.',
  resting: 'The server is resting. Try again in a while. Nothing was changed.',
  code: 'Most likely used already. If that was you, open your records here.', inviteWaits: 'Your invite is kept. I will use it when there is a connection.',
  tooMany: 'That is enough new ways in for one day. Tomorrow there can be more.',
  notOurs: 'That key does not open these records.', mistyped: 'A letter or two are not right in that key. Look at it once more.', noSecret: '{Lock} cannot open your records here.',
  already: 'This device has its records already.',
  inside: 'You are in.', /** A link opened help with choices for records that are here already (issue 182). */ choices: 'You can ask me about choices now, such as “Can I say yes to forty costumes?”',
  /** About a key on paper, which only a version from before Google asks for. */ madeAlready: 'That key was made before the stop arrived. It stands under Your devices, and can be closed there.', stoppedIt: 'Stopped. No new key is made.', cameWith: (name: string) => `${name} came in with this key before it was confirmed, so the key counts for nothing. If that device is not yours, shut it out under Your devices.`, shutOutBoth: 'Shut out, and that key on paper opens nothing any more.',
  google: 'Your records open with your Google account now, on every device of yours.',
  shutOut: 'Shut out. It can open nothing new.', sealedLeft: 'It is shut out of your records. For the sealed facts I need {lock}.',
  back: (upTo: string) => (upTo ? `Back. Everything is here up to ${upTo}.` : 'Back. Everything is here.'),
  forgotten: 'Those records were forgotten, everywhere. Nothing is left to open.', removed: 'This device was shut out from another one.', update: 'A newer Vidura is needed for this. Load the page again.', updateApp: 'A newer Vidura is needed for this. Update the app on this phone.', again: 'It fits again, and copying goes on.', still: 'I looked again. It still does not fit, and nothing was changed.', wentOn: 'I went on without that piece. If another device of yours has it, it comes back by itself.',
  withoutSealed: 'It opens your records, and not what is sealed.', sealedLost: 'That was sealed with a lock that has gone, and nothing opens it now. Tell me it once more, and I will seal it again.',
  chosen: 'Kept. The other one is gone.', begunAfresh: 'A new lock is ready. What you sealed before stays where it is, and stays shut.', fault: 'The server’s answer does not fit what is here, so I did not go on. Nothing was changed.',
  renewed: 'This is a device of its own now, and copying goes on.',
};
