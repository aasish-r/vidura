// Everything a device may ever say about how Vidura is used, and only after a yes. This is the public list: the app shows it, the device
// draws from it, and the relay takes nothing else. docs/measuring/how.md says why it looks like this. This file imports nothing.

/** Where Vidura is used. Nothing finer: no version, no model of a phone, no language. */
export const PLACES = ['android', 'iphone', 'web'] as const;
export type Used = (typeof PLACES)[number];

/** Each once in a life, by the days since the first day. 0 says only that somebody said yes. The others also say whether the person relies on Vidura:
 *  something given to it on an earlier day was of use in at least three of the last four weeks. */
export const STAYS = [0, 28, 90, 180, 365] as const;
export type Stay = (typeof STAYS)[number];

/**
 * Each is a yes or a no about the last 28 days, asked from the 28th day on. There are two kinds (the lead's ruling, 22 December 2026):
 * `product`: about Vidura. The plain truth, once a quarter at most.
 * `life`: about the person. One answer in four is turned round by chance on the device, and it is given once a year at most.
 * A question may move from `product` to `life` and never back. Nothing here asks about a medicine, a sealed fact, the care page, a note or another person.
 */
export const QUESTIONS = {
  relied: { about: 'product', ask: 'Was something you gave Vidura earlier of use in three weeks of the four?' },
  unprompted: { about: 'product', ask: 'Was it of use in three weeks of the four, leaving out what has an hour?' },
  tasks: { about: 'product', ask: 'Was a task ticked that was given on an earlier day?' },
  hours: { about: 'product', ask: 'Was something that has an hour marked as done?' },
  ring: { about: 'product', ask: 'Was something given an hour, on a device that cannot ring?' },
  undone: { about: 'product', ask: 'Was more than one sentence in ten taken back within a day?' },
  choices: { about: 'product', ask: 'Was a choice made between two ways that Vidura had laid out?' },
  money: { about: 'life', ask: 'Was money written down on two days or more?' },
  statement: { about: 'life', ask: 'Was a statement handed over?' },
  goals: { about: 'life', ask: 'Did a goal get something: money, time or a task done?' },
  body: { about: 'life', ask: 'Was something of the body written down or measured? Medicines are left out.' },
} as const satisfies Record<string, { about: 'product' | 'life'; ask: string }>;
export type Question = keyof typeof QUESTIONS;
/** How many days pass before a device answers the same question again. */
export const AGAIN = { product: 91, life: 365 } as const;

/** The whole of what can be sent by itself. A `life` answer has gone past the coin already. */
export type Message = { stay: Stay; joined: string; relies?: boolean; on: Used } | { ask: Question; yes: boolean; on: Used };

/** Of the questions about a life, one answer in four is turned round. */
export const TURNED = 4;
/** What is said for a truth. `byte`: one byte of chance, thrown once and never again for the same answer. */
export const spoken = (q: Question, truth: boolean, byte: number): boolean => (QUESTIONS[q].about === 'life' && byte % TURNED === 0 ? !truth : truth);

const MONTH = /^20[2-9]\d-(?:0[1-9]|1[0-2])$/;
/** Exactly a message from the list, or null. The device asks this before it sends, and the relay before it adds. `month`: the month it is now, as 2026-12. */
export function message(v: unknown, month: string): Message | null {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) return null;
  const m = v as Record<string, unknown>, keys = Object.keys(m).sort().join();
  if (!(PLACES as readonly unknown[]).includes(m.on)) return null;
  if (keys === 'ask,on,yes') return typeof m.ask === 'string' && Object.hasOwn(QUESTIONS, m.ask) && typeof m.yes === 'boolean' ? v as Message : null;
  if (!(STAYS as readonly unknown[]).includes(m.stay) || typeof m.joined !== 'string' || !MONTH.test(m.joined) || m.joined > month) return null;
  return m.stay === 0 ? (keys === 'joined,on,stay' ? v as Message : null) : keys === 'joined,on,relies,stay' && typeof m.relies === 'boolean' ? v as Message : null;
}
/** One order and one spelling, so that the same answer is the same bytes whoever sends it. */
export const written = (m: Message): string => JSON.stringify('stay' in m ? { stay: m.stay, joined: m.joined, ...(m.relies === undefined ? {} : { relies: m.relies }), on: m.on } : { ask: m.ask, yes: m.yes, on: m.on });

// ---- What people tell us, by their own tap

export const TOLD = ['wish', 'word'] as const;            // a wish: something Vidura cannot do. A word: anything else about Vidura
export type Told = (typeof TOLD)[number];
export const WORDS_MAX = 400;
/** A device sends five a month at most. `first`: the first from this device this month, so that one loud person is not taken for twenty. */
export const WORDS_A_MONTH = 5;
/** `reach`: an address or a number that somebody left because they would like an answer. Only what they typed there themselves, never filled in for them, and for this one line. */
export interface Words { kind: Told; words: string; first: boolean; on: Used; reach?: string }
export const REACH_MAX = 100;
/** Characters that only a machine reads, except the two that join letters in Hindi and other scripts. They could hide something from the person who looks at the words before they go, or from whoever reads them later. */
const UNSEEN = /[\p{Cc}\p{Cf}\p{Co}\p{Cn}\u2028\u2029]+/gu;
export const plain = (s: string): string => s.normalize('NFC').replace(UNSEEN, (c) => (/^[\u200c\u200d]$/.test(c) ? c : ' ')).replace(/\s+/g, ' ').trim();
export function words(v: unknown): Words | null {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) return null;
  const m = v as Record<string, unknown>;
  const { reach, ...rest } = m; if (reach !== undefined && !(typeof reach === 'string' && reach.length > 0 && reach.length <= REACH_MAX && plain(reach) === reach)) return null;
  if ('reach' in m && reach === undefined) return null; if (Object.keys(rest).sort().join() !== 'first,kind,on,words' || !(TOLD as readonly unknown[]).includes(m.kind) || !(PLACES as readonly unknown[]).includes(m.on) || typeof m.first !== 'boolean') return null;
  return typeof m.words === 'string' && m.words.length > 0 && m.words.length <= WORDS_MAX && plain(m.words) === m.words ? v as Words : null;
}

/** Answers from a fixed list, each sent by itself and by the person's own tap. */
export const PICKS = {
  matter: ['lot', 'little', 'not much'],
  told: ['someone I know', 'someone who helps me', 'read about it', 'talk or group', 'not remembered'],
} as const;
export type Pick = keyof typeof PICKS;
export interface Picked { pick: Pick; is: string; on: Used }
export function picked(v: unknown): Picked | null {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) return null;
  const m = v as Record<string, unknown>;
  return Object.keys(m).sort().join() === 'is,on,pick' && (PLACES as readonly unknown[]).includes(m.on) && typeof m.pick === 'string' && Object.hasOwn(PICKS, m.pick) && (PICKS[m.pick as Pick] as readonly unknown[]).includes(m.is) ? v as Picked : null;
}
