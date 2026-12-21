// The shapes of every message a client may send. The answers are written where they are made.
import { type Shape, bytes, int, list, maybe, nil, obj, one, or, str, yes } from './shape.ts';

const MB = 1024 * 1024;
export const MAX = { small: 128 * 1024, push: 8 * MB, part: 2 * MB };
const BIG = Number.MAX_SAFE_INTEGER;
const seq = int(0, BIG), epoch = int(1, 1e9);
const vault = bytes(32), key = bytes(65), sig = bytes(8, 1024), change = obj({ body: bytes(2, 100_000), sig: bytes(64) });

export const newVault = obj({ invite: str(16), genesis: change, key });
export const ask = obj({ vault });
export const signIn = obj({ vault, challenge: bytes(36), by: or(
  obj({ dev: int(1, 1e6), sig }), or(
  obj({ passkey: obj({ id: bytes(1, 1023), auth: bytes(37, 1024), client: bytes(20, 4096), sig }) }),
  obj({ member: str(64), sig: bytes(64) }))) });
export type SignIn = Shape<typeof signIn>;
export const find = obj({ name: bytes(16) });
export const invites = obj({ count: int(1, 50), days: int(1, 60) });

export const ringChange = obj({ body: bytes(2, 100_000), sig: bytes(64), signIn: maybe(or(
  obj({ device: key }), or(
  obj({ passkey: obj({ id: bytes(1, 1023), key: bytes(32, 1024), alg: int(-65535, -1), host: str(253) }) }),
  obj({ recovery: bytes(16) })))) });
export type RingChange = Shape<typeof ringChange>;

export const push = obj({ t: one('push'), epoch, items: list(obj({ n: int(1, BIG), box: bytes(1, MB) }), 500) });
export type Push = Shape<typeof push>;
export const pull = obj({ t: one('pull'), after: seq, max: maybe(int(1, 4 * MB)) });
export type Pull = Shape<typeof pull>;
export const snap = obj({ upto: int(1, BIG), parts: int(1, 200), epoch });
/** A device picks a file's number itself, so that a record can name the file while offline. */
export const file = obj({ id: int(1, 2 ** 43 - 1), parts: int(1, 100), epoch, bytes: int(1, BIG) });

/** Every five minutes, so the server learns roughly when and not exactly. */
export const STEP = 300;
export const remind = obj({ set: list(obj({ id: int(0, 999_999), at: int(1, 1e11), body: bytes(1, 4096) }), 200), drop: list(int(0, 999_999), 200) });
export const endpoint = obj({ url: or(nil, str(1024)) });
export const tickets = obj({ kind: one('read', 'words', 'paper') });
export const forget = obj({ sure: yes });

const slot = int(1, 7), box = bytes(1, 8192);
export const mailbox = or(obj({ do: one('open'), name: bytes(16), body: box }), or(
  obj({ do: one('put'), name: bytes(16), slot, body: box }), or(
  obj({ do: one('take'), name: bytes(16), slot: int(0, 7) }),
  obj({ do: one('close'), name: bytes(16) }))));
