// What was taken off the bell, and where that is remembered. Only the line goes: what it is about stays as it is.
import type { Thing } from '@vidura/core';
import type { Ctx } from './views/types.ts';

/**
 * Two places. What is about the records is a record itself, so it is off on every device. What is about this very device, and above all who can open the records, is remembered on this
 * device alone: another device, also one that should not be there, can then never clear away here that it came in. Such a key begins with this word.
 */
export const HERE = 'here:';
export const isHere = (key: string): boolean => key.startsWith(HERE);
/** On this device: the key, and the press that took it off, so that one Undo brings back what went together. */
export type OffHere = [key: string, press: string][];
/** More than anybody has. The oldest leave first, and their lines are long over by then. */
const MOST = 1000;
export const withOff = (had: OffHere, keys: string[], press: string): OffHere => [...had.filter(([k]) => !keys.includes(k)), ...keys.map((k): [string, string] => [k, press])].slice(-MOST);

const offAt = (key: string): string => `off:${key}`;
export const isOff = (c: Pick<Ctx, 's' | 'offHere'>, key: string): boolean => (isHere(key) ? !!c.offHere?.(key) : c.s.find(offAt(key))?.state === 'done');
export const offBell = (c: Ctx, key: string): Thing => ({ id: offAt(key), role: 'service', name: 'bell', by: c.w.me, via: 'said', made: c.now, state: 'done' });

/** Some words as a short sign, so that a key changes when they do and says nothing of them. */
export const sign = (...words: string[]): string => { let a = 0x811c9dc5, b = 5381; for (const x of JSON.stringify(words)) { const n = x.codePointAt(0)!; a = Math.imul(a ^ n, 0x01000193); b = Math.imul(b ^ n, 0x85ebca6b); } return `${(a >>> 0).toString(36)}${(b >>> 0).toString(36)}`; };
const NOTICE = `${HERE}notice:`;
export const noticeKey = (text: string): string => `${NOTICE}${sign(text)}`;
export const ENDS = `${HERE}ends:`;
/** What this was about is over: another notice stands there or none, and medicines ring again. If the same thing happens once more, it is said once more. `known`: that no notice stands there is sure. */
export const overNotices = (had: OffHere, now: string | undefined, known: boolean, ends: boolean): OffHere => had.filter(([k]) => (k.startsWith(NOTICE) ? (now === undefined ? !known : k === noticeKey(now)) : ends || !k.startsWith(ENDS)));
