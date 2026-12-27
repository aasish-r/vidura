// THE SWITCH for the first page with the line and the story (issue 145), on since 27 December 2026 by the owner's word: the line promises what issue 143 does, and that is in `main`.
// With `ON` everything that belongs to it is there: the page, the text of a shared link (vite.config.ts), and what is said under the first answer to somebody without an invite.
// While it is off, `localStorage['first-page'] = 'try'` turns the page on in one browser.
export const ON: boolean = true;
export const firstPage = (): boolean => { try { return ON || localStorage.getItem('first-page') === 'try'; } catch { return ON; } };

/** The owner's words, letter by letter. A changed one needs a new yes of the owner; `test/story.test.ts` holds them. */
export const STORY = {
  line: ['You rule your day.', 'Vidura counsels.'],
  knows: 'It knows what else is on your plate, and shows how your plan changes.',
  told: 'In the Mahabharata, a king can\'t sleep because his head is full. He sends for Vidura in the middle of it all, and Vidura counsels him. The king still makes every decision himself.',
} as const;
