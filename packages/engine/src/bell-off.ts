// What was taken off the bell, and where that is remembered. Only the line goes: what it is about stays as it is.
import { canon, digest } from '@vidura/core';
import type { Ctx } from './views/types.ts';

/**
 * Two places. What is about the records is a record itself, so it is off on every device. What is about this very device, and above all who can open the records, is remembered on this
 * device alone: another device, also one that should not be there, can then never clear away here that it came in. Such a key begins with this word.
 */
export const HERE = 'here:';
export const isHere = (key: string): boolean => key.startsWith(HERE);
/** On this device: the key, and the press that took it off, so that one Undo brings back what went together. */
export type OffHere = [key: string, press: string][];
export const offAt = (key: string): string => `off:${key}`;
export const isOff = (c: Pick<Ctx, 's' | 'offHere'>, key: string): boolean => (isHere(key) ? !!c.offHere?.(key) : c.s.find(offAt(key))?.state === 'done');

/** Some words as a short sign, so that a key changes when they do and says nothing of them. */
export const sign = (...words: string[]): string => digest(canon(words));
export const NOTICE = `${HERE}notice:`;
export const noticeKey = (text: string): string => `${NOTICE}${sign(text)}`;
export const ENDS = `${HERE}ends:`;
