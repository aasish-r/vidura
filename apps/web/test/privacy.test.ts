// The page about privacy names every part of what a device may send about its use. A new part of a message does not compile here until somebody has said how the page tells it.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import type { Message, Words } from '@vidura/assistant/counting';

type Parts<T> = T extends unknown ? keyof T : never;
const page = readFileSync(`${import.meta.dirname}/../privacy.html`, 'utf8'), part = page.split('How we learn how Vidura is used')[1].split('<h2>')[0].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ');
const [answer, line] = [part.slice(0, part.indexOf('You can write a line')), part.slice(part.indexOf('You can write a line'))];

test('the page tells each part of the weekly answer', () => {
  const TOLD: Record<Parts<Message>, RegExp> = { stay: /still here/, joined: /in which month you began/, relies: /was of use/, ask: /one question from a list/, yes: /yes or no/, on: /the Android app, an iPhone or a browser/ };
  for (const [what, words] of Object.entries(TOLD)) assert.match(answer, words, what);
});
test('and each part of a line to the people who make Vidura', () => {
  const TOLD: Record<keyof Words, RegExp> = { words: /You see the words first/, kind: /whether it is a wish/, first: /the first line from this device this month/, on: /the Android app, an iPhone or a browser/ };
  for (const [what, words] of Object.entries(TOLD)) assert.match(line, words, what);
});
test('and what an iPhone keeps of a ring, by its own rules', () => { assert.match(page, /In the iPhone app, the name of what is to ring next also stands in the iPhone’s own list of notices until it rings, and only a short line without the name if your iPhone shows notices while it is locked/); });
test('and what our server and a browser’s maker learn of a ring', () => { for (const words of [/the hours that are waiting, to five minutes, and that browser’s address at its maker/, /only that browser opens them/, /It sees when something rings, and not what/, /can hint at a habit/]) assert.match(page.replace(/\s+/g, ' '), words); });
