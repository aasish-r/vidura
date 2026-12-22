// Everything a device may ever say about how Vidura is used, and only after a yes. This is the public list: the app shows it, the device
// draws from it, and the relay takes nothing else. docs/measuring/how.md says why it looks like this. This file imports nothing.

/** Where Vidura is used. Nothing finer: no version, no model of a phone, no language. */
export const PLACES = ['android', 'iphone', 'web'] as const;
export type Used = (typeof PLACES)[number];

/** Each once in a life, by the days since the first day. 0 says only that somebody said yes. */
export const STAYS = [0, 28, 90, 180, 365] as const;
export type Stay = (typeof STAYS)[number];

/** Each is a yes or a no about the last 30 days, and is answered once a year at most. Nothing here asks about a medicine, a sealed fact or the care page. */
export const QUESTIONS = {
  often: 'Was Vidura opened on ten days or more?',
  tasks: 'Was a task written down or ticked?',
  goals: 'Was a goal set, or something put towards one?',
  money: 'Was money written down?',
  papers: 'Was a statement or another paper handed over?',
  body: 'Was sleep, weight or something else about the body written down? Medicines are left out.',
  notes: 'Was a note written?',
  choices: 'Was a choice weighed, with what each way costs?',
  past: 'Was something from the past asked for?',
  connected: 'Is the phone’s calendar or health hub connected?',
  devices: 'Is Vidura open on more than one device?',
  undone: 'Was one in ten things or more taken back?',
  unread: 'Was one sentence in ten or more not understood?',
} as const;
export type Question = keyof typeof QUESTIONS;

/** The whole of what can be sent. A question's answer has gone past the coin already. */
export type Message = { stay: Stay; joined: string; on: Used } | { ask: Question; yes: boolean; on: Used };

/** One answer in four is turned round. */
export const TURNED = 4;
/** The truth, or its opposite. `byte`: one byte of chance, thrown once and never again for the same answer. */
export const coin = (truth: boolean, byte: number): boolean => (byte % TURNED === 0 ? !truth : truth);

const MONTH = /^20[2-9]\d-(?:0[1-9]|1[0-2])$/;
/** Exactly a message from the list, or null. The device asks this before it sends, and the relay before it adds. `month`: the month it is now, as 2026-12. */
export function message(v: unknown, month: string): Message | null {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) return null;
  const m = v as Record<string, unknown>, keys = Object.keys(m).sort().join();
  if (!(PLACES as readonly unknown[]).includes(m.on)) return null;
  if (keys === 'joined,on,stay') return (STAYS as readonly unknown[]).includes(m.stay) && typeof m.joined === 'string' && MONTH.test(m.joined) && m.joined <= month ? v as Message : null;
  return keys === 'ask,on,yes' && typeof m.ask === 'string' && Object.hasOwn(QUESTIONS, m.ask) && typeof m.yes === 'boolean' ? v as Message : null;
}
/** One order and one spelling, so that the same answer is the same bytes whoever sends it. */
export const written = (m: Message): string => JSON.stringify('stay' in m ? { stay: m.stay, joined: m.joined, on: m.on } : { ask: m.ask, yes: m.yes, on: m.on });

// ---- What people tell us, by their own tap

export const TOLD = ['wish', 'word'] as const;            // a wish: something Vidura cannot do. A word: anything else about Vidura
export type Told = (typeof TOLD)[number];
export const WORDS_MAX = 400;
export interface Words { kind: Told; words: string; on: Used }
/** Characters that only a machine reads, except the two that join letters in Hindi and other scripts. They could hide something from the person who looks at the words before they go, or from whoever reads them later. */
const UNSEEN = /[\p{Cc}\p{Cf}\p{Co}\p{Cn}\u2028\u2029]+/gu;
export const plain = (s: string): string => s.normalize('NFC').replace(UNSEEN, (c) => (/^[\u200c\u200d]$/.test(c) ? c : ' ')).replace(/\s+/g, ' ').trim();
export function words(v: unknown): Words | null {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) return null;
  const m = v as Record<string, unknown>;
  if (Object.keys(m).sort().join() !== 'kind,on,words' || !(TOLD as readonly unknown[]).includes(m.kind) || !(PLACES as readonly unknown[]).includes(m.on)) return null;
  return typeof m.words === 'string' && m.words.length > 0 && m.words.length <= WORDS_MAX && plain(m.words) === m.words ? v as Words : null;
}
