// The two decisions the server makes about boxes, as functions without storage. The Worker calls these inside its transaction,
// and so does the vault in memory that the tests use, so what is tested is what runs.
import { epochOf } from '@vidura/crypto/server';
import { LIMITS, type No } from './protocol.ts';

/** What the server remembers of one device: its last number, and the first 16 bytes of the SHA-256 of that box. */
export interface Seat { lastN: number; lastSum: Uint8Array | null }
const same = (a: Uint8Array, b: Uint8Array) => a.length === b.length && a.every((x, i) => x === b[i]);
export const boxSum = async (box: Uint8Array): Promise<Uint8Array> => new Uint8Array(await crypto.subtle.digest('SHA-256', new Uint8Array(box))).slice(0, 16);

/** Which of these boxes to store: all from index `from` on. None if `from` is the length: it was all here already. */
export function takePush(seat: Seat | undefined, epoch: number, items: { n: number; box: Uint8Array; sum: Uint8Array }[]): No | { from: number } {
  const last = seat?.lastN ?? 0;
  if (items.some((x, i) => x.n < 1 || (i > 0 && x.n !== items[i - 1].n + 1))) return { no: 'bad' };
  // An honest device sends everything that was not acknowledged, so its list reaches at least the last box we have.
  // If it does not, or that box has other bytes, two devices are writing under one number.
  if (items[items.length - 1].n < last) return { no: 'copy', lastN: last };
  const mine = items.find((x) => x.n === last);
  if (mine && seat?.lastSum && !same(mine.sum, seat.lastSum)) return { no: 'copy', lastN: last };
  const from = items.findIndex((x) => x.n > last);
  if (from < 0) return { from: items.length };
  if (items[from].n !== last + 1) return { no: 'gap', lastN: last };
  for (const x of items.slice(from)) {
    let e = 0;
    try { e = epochOf(x.box); } catch { return { no: 'bad' }; }
    if (e !== epoch) return { no: e < epoch ? 'old-key' : 'bad', lastN: last, epoch };
  }
  return { from };
}

/** May this device start a snapshot? It must cover more than the last one, and nothing that is not here. `next` is the box that would come
 *  right after it, `epoch` the key's number now. That box may not be under an older key: whoever reads the snapshot first, and then a box
 *  under the key before it, must take that for a box slipped in by someone who was taken out. The device reads on, and folds again. */
export const takeFold = (head: number, covered: number, upto: number, parts: number, epoch: number, next?: Uint8Array): No | null =>
  upto > head || parts < 1 || parts > LIMITS.parts ? { no: 'bad' } : upto <= covered ? { no: 'behind' } : next && epochOf(next) < epoch ? { no: 'old-key', epoch } : null;
