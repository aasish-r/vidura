// The records, as sync sees them: something that takes in sealed parcels and gives them back. How two versions of a field become
// one is decided in packages/core (store.ts, merge.ts) and nowhere else, so two parts of the app can never decide differently.
import type { Bytes } from '@vidura/crypto';

/** `mergeOf(store)` in @vidura/core is one of these. */
export interface Merge {
  /** Take in changes: any order, any number of times. */
  receive(changes: Bytes[]): void;
  /** What a guest wrote, `tag`: it lies on the person's own records and never touches them. */
  guest(tag: string, changes: Bytes[]): void;
  /** What these changes of a guest's weigh in the room it has. */
  weigh(changes: Bytes[]): number;
  /** The whole state, in pieces. Part 0 is enough to draw today. */
  parts(): Bytes[];
  /** Take in one piece of another device's state. Any order, and again. What is here and not in it stays. */
  join(part: Bytes): void;
  /** The same text on every device that has taken in the same changes. */
  face(): string;
  /** Old values may leave the undo history: everything before this moment, in milliseconds. */
  trim(before: number): void;
  /** The next changes of these devices never arrive here: a box that does not open, `id`. */
  lack(id: string, tags: string[]): void;
  /** Only these are still lacking: the others came with a snapshot. */
  lacking(ids: string[]): void;
  /** This device goes on under another tag. Takes its changes that were never sent, and gives them back as they must be sent now. */
  renumber(tag: string, unsent: Bytes[]): Bytes[];
}

/** How a device's number is written at the end of a stamp: four base-36 characters. The core is given this and never makes one up. */
export const tagOf = (dev: number): string => dev.toString(36).padStart(4, '0');
export const devOf = (tag: string): number => parseInt(tag, 36);
