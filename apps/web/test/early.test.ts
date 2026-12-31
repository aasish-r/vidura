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
/** The owner said yes to these on 25 December 2026, letter by letter, and to the ends of the fifth and the ninth as they are now on 27 December. An eleventh said that an invite is not to be passed on; it went on 31 December, when the owner
 *  let everybody share the link (239). Whoever changes one needs a new yes, and then changes it here as well. */
const TERMS = [
  'Vidura is made by one person, and there is no company behind it.', 'It is for adults, 18 and over.', 'Vidura is not for emergencies. Call your local emergency number.',
  'What you put in is yours. We cannot read the locked copy, and we ask for no rights in it.',
  'It comes as it is. It can stop for a while, change, or make mistakes. We cannot promise that nothing is ever lost.',
  'It gives no advice on health, law or money. For that, ask somebody whose work it is.', 'Do not use it to harm or to watch somebody, to break the law, or to get at the records of others.',
  'You can stop at any time. Say “Forget everything”, and your records go, as the page about privacy says.', 'This early version can end. We will say so in the app first, so that you can write down what you need.',
  'The law where you live may give you rights that no terms can take away. These do not try to.',
];
test('the terms are the ten that the owner said yes to, and no draft any more', () => {
  const list = page.split('<ol>')[1].split('</ol>')[0]; assert.deepEqual([...list.matchAll(/<li>(.*?)<\/li>/gs)].map((m) => m[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()), TERMS); assert.match(words, /These terms stand since 31 December 2026\./, 'the day of the newest yes');
  assert.doesNotMatch(words, /draft|not approved/i); assert.match(words, /Do not rely on it alone\./); assert.match(words, /For a medicine, keep a second reminder\./); assert.doesNotMatch(words, /invite|not ready for medicines/i); assert.doesNotMatch(words, /[$€£₹]|price|free of charge|subscription|anonymous|never leaves/i); assert.doesNotMatch(page, /<script|style=/i);
});
