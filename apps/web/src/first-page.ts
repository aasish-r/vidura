// THE SWITCH for the first page with the line and the story (issue 145), off: the line promises what issue 143 does, so the two go online together (the lead, 25 December 2026).
// Put `ON` to true and everything that belongs to it is there: the page, the text of a shared link (vite.config.ts), and what is said under the first answer to somebody without an invite.
// `localStorage['first-page'] = 'try'` turns the page on in one browser, for the tests and for whoever wants to see it.
export const ON: boolean = false;
export const firstPage = (): boolean => { try { return ON || localStorage.getItem('first-page') === 'try'; } catch { return ON; } };

/** The owner's words, letter by letter. A changed one needs a new yes of the owner; `test/story.test.ts` holds them. */
export const STORY = {
  line: ['You rule your day.', 'Vidura counsels.'],
  knows: 'It knows what else is on your plate, and shows how your plan changes.',
  told: 'In the Mahabharata, a king can\'t sleep because his head is full. He sends for Vidura in the middle of it all, and Vidura counsels him. The king still makes every decision himself.',
} as const;
