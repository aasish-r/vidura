// The rules for a passkey, once for the browser and the phone. The two differ only in who shows the system's sheet.
import type { Bytes, Passkeys, PrfInput } from './index.ts';

/** What the system's sheet is asked for, and what it gave back. Raw bytes on both sides. */
export interface Question { host: string; challenge: Bytes; prf: { first: Bytes; second: Bytes }; user?: Bytes; only?: Bytes }
/** `flags`: the one byte in which a keeper says, among other things, whether it has a second copy of this passkey somewhere else. */
export interface Reply { id: Bytes; flags?: number; user?: Bytes; prf?: { first: Bytes; second: Bytes } }
export interface Sheet { create(q: Question & { user: Bytes }): Promise<Reply>; get(q: Question): Promise<Reply | null> }

/** `host` is the app's full host name. A passkey opens nothing anywhere else. */
export function passkeysOver(sheet: Sheet, host: string): Passkeys {
  const question = (input: PrfInput): Question => ({ host, challenge: crypto.getRandomValues(new Uint8Array(32)), prf: { first: input.vault, second: input.sealed } });
  /** Kept on this one device and nowhere else, as Windows Hello or a key on a stick does. It is said by the keeper itself (WebAuthn's `backup state`). A keeper that says nothing is not guessed at. */
  const where = (r: Reply): { stays?: boolean } => (r.flags === undefined ? {} : { stays: !(r.flags & 16) });
  const values = (r: Reply | null) => (r?.prf ? { prf: { vault: r.prf.first, sealed: r.prf.second } } : {});
  return {
    async create(vault, input) {
      const made = await sheet.create({ ...question(input), user: vault });
      // Some password managers give the values only when signing in. Ask that one passkey, once, and believe only what comes back.
      const seen = made.prf ? made : await sheet.get({ ...question(input), only: made.id }).catch(() => null);
      return { credential: made.id, host, vault, ...where(made), ...values(seen) };
    },
    async get(input) {
      const r = await sheet.get(question(input));
      return r?.user ? { credential: r.id, host, vault: r.user, ...where(r), ...values(r) } : null;
    },
  };
}

/** The options both sides share. userVerification 'required' because the values must never come without a finger, a face or a code. */
export const RULES = {
  name: 'Vidura', algorithms: [-7, -257], timeout: 120_000,
  selection: { residentKey: 'required', requireResidentKey: true, userVerification: 'required' },
} as const;
