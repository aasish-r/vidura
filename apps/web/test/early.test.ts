// The page "This is an early version" says what the app can do today. When that changes, this is red until the page says so too (#138).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { WHERE_IT_RINGS } from '../../../packages/phone/src/web.ts';

const page = readFileSync(`${import.meta.dirname}/../early.html`, 'utf8'), words = page.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ');
test('where it rings: the page says of each place what is so', () => {
  const { android, iphone, browser } = WHERE_IT_RINGS;
  assert.equal(/It cannot ring on an iPhone\./.test(words), !iphone, 'the iPhone'); assert.equal(/It cannot ring in a browser/.test(words), !browser, 'a browser'); assert.equal(/Only the Android app rings\./.test(words), android && !iphone && !browser, 'Android');
});
test('the terms are a draft that says so, and speak of no price and no company but that there is none', () => {
  assert.match(words, /A draft\. The person who makes Vidura has not approved these terms yet\./); assert.match(words, /adults, 18 and over/); assert.match(words, /there is no company behind it/); assert.match(words, /Do not rely on it alone\./); assert.match(words, /not ready for medicines/);
  assert.doesNotMatch(words, /[$€£₹]|price|free of charge|subscription|anonymous|never leaves/i); assert.doesNotMatch(page, /<script|style=/i);
});
