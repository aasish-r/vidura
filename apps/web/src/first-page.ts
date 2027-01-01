// THE SWITCH for the first page with the line and the story (issue 145), on since 27 December 2026 by the owner's word: the line promises what issue 143 does, and that is in `main`.
// With `ON` everything that belongs to it is there: the page, the text of a shared link (vite.config.ts), and what is said under the first answer to somebody without an invite.
export const ON: boolean = true;

/** The owner's words, letter by letter. A changed one needs a new yes of the owner; `test/story.test.ts` holds them. */
export const STORY = {
  line: ['You rule your day.', 'Vidura counsels.'],
  knows: 'It knows what else is on your plate, and shows how your plan changes.',
  /** Three things people say, under the owner's sentences (1 January 2027: "version C"). */
  like: 'You say things like', say: ['Dentist on Tuesday at four', 'Paid 600 for dinner', 'Slept 7 hours'],
  /** The owner's yes of 1 January 2027. Each sentence was held against the code: decision 198 says where. Whoever changes what leaves the device, or where it lies, looks here too. */
  trust: ['Your life stays yours.', 'Your records and files are locked on your device before they are copied, and we don’t have the key. When you talk to Vidura, the AI gets your sentence and what it needs to understand it, but not your account. No ads, and nothing is sold. Our code is public, so anyone can check.'],
  told: 'In the Mahabharata, a king can\'t sleep because his head is full. He sends for Vidura in the middle of it all, and Vidura counsels him. The king still makes every decision himself.',
} as const;
