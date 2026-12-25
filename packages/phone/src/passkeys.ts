// The rules for a passkey, once for the browser and the phone. The two differ only in who shows the system's sheet.
import type { Bytes, Passkeys, PrfInput } from './index.ts';

/** What the system's sheet is asked for, and what it gave back. Raw bytes on both sides. */
export interface Question { host: string; challenge: Bytes; prf: { first: Bytes; second: Bytes }; user?: Bytes; only?: Bytes }
/** `flags`: the one byte in which a keeper says, among other things, whether it has a second copy of this passkey somewhere else. */
export interface Reply { id: Bytes; flags?: number; user?: Bytes; prf?: { first: Bytes; second: Bytes } }
export interface Sheet { create(q: Question & { user: Bytes }): Promise<Reply>; get(q: Question): Promise<Reply | null> }

/** `host` is the app's full host name, and new passkeys belong to it. `also`: other addresses of the same app, whose passkeys open the same records (docs/moving.md).
 *  A system's sheet asks for one address at a time and does not say whether somebody has none there or closed it. So the one that answered is kept in mind, and
 *  the others are asked only when nobody knows and it matters: at coming in, or at the second try. Who has a passkey here and closes the sheet sees no other one. */
export function passkeysOver(sheet: Sheet, host: string, also: readonly string[] = []): Passkeys {
  const all = [host, ...also]; let known: string | undefined, tried = false, first = 0;
  const question = (input: PrfInput, host: string): Question => ({ host, challenge: crypto.getRandomValues(new Uint8Array(32)), prf: { first: input.vault, second: input.sealed } });
  /** Kept on this one device and nowhere else, as Windows Hello or a key on a stick does. It is said by the keeper itself (WebAuthn's `backup state`). A keeper that says nothing is not guessed at. */
  const where = (r: Reply): { stays?: boolean } => (r.flags === undefined ? {} : { stays: !(r.flags & 16) });
  const values = (r: Reply | null) => (r?.prf ? { prf: { vault: r.prf.first, sealed: r.prf.second } } : {});
  return {
    async create(vault, input) {
      const made = await sheet.create({ ...question(input, host), user: vault }); known = host;
      // Some password managers give the values only when signing in. Ask that one passkey, once, and believe only what comes back.
      const seen = made.prf ? made : await sheet.get({ ...question(input, host), only: made.id }).catch(() => null);
      return { credential: made.id, host, vault, ...where(made), ...values(seen) };
    },
    async get(input, coming) {
      const ask = known ? [known] : coming ? [...all.slice(first), ...all.slice(0, first)] : tried ? all : [host];
      for (const at of ask) {
        // A browser that knows nothing of related addresses refuses the others. That is no answer, and no fault.
        const r = await sheet.get(question(input, at)).catch((e: unknown) => { if (at === host) throw e; return null; });
        if (r?.user) { known = at; return { credential: r.id, host: at, vault: r.user, ...where(r), ...values(r) }; }
      }
      // A browser may open one sheet for one tap and no more. So the next tap begins with the next address.
      if (coming && !known) first = (first + 1) % all.length;
      known = undefined; tried = true; return null;
    },
  };
}

/** The options both sides share. userVerification 'required' because the values must never come without a finger, a face or a code. */
export const RULES = {
  name: 'Vidura', algorithms: [-7, -257], timeout: 120_000,
  selection: { residentKey: 'required', requireResidentKey: true, userVerification: 'required' },
} as const;
