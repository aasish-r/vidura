// The page about privacy names every part of what a device may send about its use. A new part of a message does not compile here until somebody has said how the page tells it.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import type { Message, Words } from '@vidura/assistant/counting';
import { DAYS_KEPT } from '@vidura/engine/diary';
import { CLOSED_PHONE } from '@vidura/engine/closed-phone';
import { ON as GROUPS } from '@vidura/engine/shelves';
import { along, MOST, SCREEN } from '@vidura/assistant/jobs';
import { LINES } from '@vidura/assistant/lines';
import { TO_THE_MINUTE } from '@vidura/sync/to-the-minute';
import { COPY } from '../src/copy.ts';
import { FILES_GO } from '../src/files-go.ts';

type Parts<T> = T extends unknown ? keyof T : never;
const page = readFileSync(`${import.meta.dirname}/../privacy.html`, 'utf8'), part = page.split('How we learn how Vidura is used')[1].split('<h2>')[0].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ');
const [answer, line] = [part.slice(0, part.indexOf('You can write a line')), part.slice(part.indexOf('You can write a line'))];

test('the page tells each part of the weekly answer', () => {
  const TOLD: Record<Parts<Message>, RegExp> = { stay: /still here/, joined: /in which month you began/, relies: /was of use/, ask: /one question from a list/, yes: /yes or no/, on: /the Android app, an iPhone or a browser/ };
  for (const [what, words] of Object.entries(TOLD)) assert.match(answer, words, what);
});
test('and each part of a line to the people who make Vidura', () => {
  const TOLD: Record<keyof Words, RegExp> = { words: /You see the words first/, kind: /whether it is a wish/, on: /the Android app, an iPhone or a browser/ };
  for (const [what, words] of Object.entries(TOLD)) assert.match(line, words, what);
});
test('and what our server and a browser’s maker learn of a ring: the hour to its minute, or to five minutes when that is turned off. The page, the question and the answer say the same', () => {
  for (const words of [/only that browser opens them/, /It sees when something rings, and not what/, /can hint at a habit/]) assert.match(page.replace(/\s+/g, ' '), words);
  // What the screen shows is said before the leave is given, and on the page (the owner, 1 January 2027).
  for (const words of [page.replace(/\s+/g, ' ').split('A ring in a browser')[1].slice(0, 300), COPY.cannotRing.ask, String(LINES.askNotifyPage.en)]) { assert.match(words, /what it is about/); assert.match(words, /medicine/); assert.match(words, /Whoever sees (?:your|this) screen/); }
  for (const words of [page.replace(/\s+/g, ' ').split('if you let a browser ring:')[1].slice(0, 120), COPY.cannotRing.ask, String(LINES.askNotifyPage.en)]) { assert.match(words, /the hours that are waiting/); assert.equal(words.includes('to five minutes'), !TO_THE_MINUTE, words); }
});
test('what our server learns of a phone that looks while its app is closed stands on the page: every part of it, that it asks at each ring, and nothing of Google, which wakes nobody yet (248, 262)', () => {
  const all = page.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ');
  for (const words of [/one locked list of what is to ring on the phone and roughly how long it is/, /the same as an earlier one/, /by which of your devices/, /whether the change is about the next eight hours/, /when your phone asked for it, from which network address/, /about every quarter of an hour, also at night/, /it asks each time something begins to ring/, /see at which minute something rang, and not what/, /Without a connection it rings by what it last knew/]) if (CLOSED_PHONE) assert.match(all, words); else assert.doesNotMatch(all, words);
  assert.doesNotMatch(all, /Google to wake|wakes? (?:the|your) phone/, 'switched off. Whoever switches it on writes here what Google learns');
});
test('the page says where a file lies, and it is so: with the switch on, also what our server learns of it, and neither its name nor its contents (decisions 087, 191)', () => {
  const all = page.replace(/<[^>]+>/g, '').replace(/\s+/g, ' '), here = /A file you hand over, such as a bank statement, stays on the device you gave it to/, there = [/how many files you keep there, how large they are, roughly, and when they came\. It cannot see their names or what is in them/, /it is then locked there and kept on our server/, /Without signing in it stays on that one device/];
  if (FILES_GO) { for (const words of there) assert.match(all, words); assert.doesNotMatch(all, here); } else { assert.match(all, here); for (const words of there) assert.doesNotMatch(all, words); }
});
test('groups are not switched on before the page says that a group\'s key of today opens on a locked phone, and that the phone asks our server at night too (decision 218)', () => {
  const all = page.replace(/<[^>]+>/g, '').replace(/\s+/g, ' '), told = [/key[^.]*group[^.]*locked phone|group[^.]*key[^.]*locked phone/i, /asks our server[^.]*at night/i]; for (const words of told) if (GROUPS) assert.match(all, words); else assert.doesNotMatch(all, words, 'it is not so yet');
});
test('the page says that a diary of what Vidura did is kept on the device, and for how long: the same days as the code keeps it (decision 242)', () => {
  const all = page.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ');
  assert.match(all, new RegExp(`keeps a diary of what Vidura itself did there[^.]*none of your words, stays on that device, and each entry goes ${DAYS_KEPT} days after`));
});
test('the page speaks of memories that go along exactly when they do: whoever switches them on writes it there first (docs/decisions/263)', () => {
  // The short page in the app says only that they go (e2e/remembers.spec.ts). How many at most, which ones and which stay is said here, in the words that lie ready beside the switch.
  const all = page.replace(/<[^>]+>/g, '').replace(/\s+/g, ' '), ready = readFileSync(`${import.meta.dirname}/../../../docs/decisions/263-memories-go-along.md`, 'utf8').split('## When it is switched on')[1];
  for (const words of [/tag Memory/, new RegExp(`\\b${MOST.rows} lines at most`), /Always with Vidura/, /Don.t bring up[^.]*stays on your devices/]) { assert.match(ready, words, 'the words that lie ready'); assert.equal(words.test(all), along.on, String(words)); }
});
test('the page says that what somebody is looking at goes along, how much of it at most, and what of it never does', () => {
  const all = page.replace(/<[^>]+>/g, '').replace(/\s+/g, ' '); assert.match(all, new RegExp(`its lines from the top, up to ${SCREEN.toLocaleString('en')} characters`));
  for (const words of [/Looking at a page sends nothing/, /What is under Sealed, what your calendar says, the words of your mails, the apps on your phone, your devices and what others share with you do not go this way/, /What you type or say into the bar on Notes goes to the AI once, as on every page/, /What you write in an open note itself does not go when you write it/]) assert.match(all, words);
});
