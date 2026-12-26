// What is said about a key on paper that nobody has confirmed, and about a device that came in with one. Rarely needed, so a file of its own: keys.ts fetches it before it does what the line is about.

export const G = {
  waits: 'Asked for. Until then every device of yours says so, and any of them can stop it.', madeAlready: 'That key was made before the stop arrived. It stands under Your devices, and can be closed there.', stoppedIt: 'Stopped. No new key is made.',
  tooLate: 'That key waited more than a day for a yes, so it has ended. The one before it still works. A new one can be made.',
  /** About a device that came in with a key nobody has confirmed. */
  near: (number: string) => `Another device of yours was in use in the last thirty days, so a key is not made here by waiting. Open Vidura there, choose this device under Your devices, and say that it is yours. Its number is ${number}. {Lock} or a key on paper that you confirmed does it here at once.`, notThat: 'That is not the number of this device. Read it on the screen of the one you mean.', alike: 'Two devices here show the same number, and that is no chance. Shut out both, and come in again with yours.', vouched: 'Good. It is one of your own devices now.',
  eightWrong: 'Those are not its last eight letters. They stand at the end of the key.', eightGood: 'Good. Your key on paper counts from now on.', eightNo: 'Then make a new one when it suits you, and write it down. This device is the only way in until then.', shutOutBoth: 'Shut out, and that key on paper opens nothing any more. Make a new one.',
};
