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
test('the paragraph on privacy is the one the owner said yes to, and claims nothing that is not so', () => {
  const words = STORY.trust.join(' ');
  assert.equal(words, 'Your life stays yours. Your records and files are locked on your device before they are copied, and we don’t have the key. When you talk to Vidura, the AI gets your sentence and what it needs to understand it, but not your account. No ads, and nothing is sold. Our code is public, so anyone can check.');
  assert.doesNotMatch(words, /never leaves|anonymous|name/i); assert.deepEqual([STORY.like, ...STORY.say], ['You say things like', 'Dentist on Tuesday at four', 'Paid 600 for dinner', 'Slept 7 hours']);
});
test('what the first page no longer says stands in the terms, on the page about privacy and at the question before the first sentence goes to the AI', () => {
  const read = (at: string) => readFileSync(new URL(at, import.meta.url), 'utf8').replace(/<[^>]+>/g, '').replace(/\s+/g, ' '), early = read('../early.html'), terms = early.slice(early.indexOf('The terms')), privacy = read('../privacy.html'), ask = read('../../../packages/assistant/src/lines.ts');
  for (const page of [terms, privacy]) { assert.match(page, /Vidura is software that uses AI/); assert.match(page, /for adults, 18 and over/); }
  assert.match(ask, /mayGo: \{ en: 'May I ask an AI service to read what you say\?' \}/); assert.match(ask, /mayGoWho: \{ en: 'The service is Claude, by Anthropic\. I am for adults, 18 and over\.' \}/);
  assert.match(privacy, /no ads/); assert.match(privacy, /nothing about you is sold to anybody/); assert.match(privacy, /lie on our server, which runs at Cloudflare/); assert.doesNotMatch(COPY.share.words, /early version/);
});
test('the page of an invite says what the owner said yes to', () => {
  const { have, copy, use, notNow } = COPY.invite; assert.deepEqual([have, copy, use, notNow], ['You have an invite.', 'With the invite, a locked copy of your records is kept on our server, so that your other devices can have them. We can’t open it.', 'I am 18 or over. Use my invite', 'Not now']);
});
