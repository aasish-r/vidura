// The line and the story are the owner's, letter by letter (issue 145, 25 December 2026). Whoever changes one needs a new yes of the owner.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { COPY } from '../src/copy.ts';
import { STORY } from '../src/first-page.ts';

test('the line, the sentence under it and the story stand as the owner wrote them', () => {
  assert.equal(STORY.line.join(' '), 'You rule your day. Vidura counsels.'); assert.equal(STORY.knows, 'It knows what else is on your plate, and shows how your plan changes.');
  assert.equal(STORY.told, "In the Mahabharata, a king can't sleep because his head is full. He sends for Vidura in the middle of it all, and Vidura counsels him. The king still makes every decision himself.");
});
test('and so do the two sentences about privacy, which were held against the code', () => { assert.equal(`${COPY.story.locked} ${COPY.story.asks}`, 'Your records are locked, and we can’t open them. Nothing goes to an AI before you say yes.'); });
test('the text of a shared link comes with the page and not before it', () => {
  assert.doesNotMatch(readFileSync(new URL('../index.html', import.meta.url), 'utf8'), /You rule your day|og:title/); assert.match(readFileSync(new URL('../vite.config.ts', import.meta.url), 'utf8'), /if \(!ON \|\|/);
});
test('the page of an invite says what the owner said yes to', () => {
  const { have, adults, early, alone, copy, use, notNow } = COPY.invite; assert.deepEqual([have, adults, `${early} ${alone}`, copy, use, notNow], ['You have an invite.', 'Vidura is for adults, 18 and over.', 'This is an early version. Please do not rely on it alone.', 'With the invite, a locked copy of your records is kept on our server, so that your other devices can have them. We can’t open it.', 'I am 18 or over. Use my invite', 'Not now']);
});
