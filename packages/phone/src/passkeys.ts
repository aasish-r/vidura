// The rules for a passkey, once for the browser and the phone. The two differ only in who shows the system's sheet.
// None is made any more (docs/decisions/257). One that an account from before Google has still opens what it opened, on a device that is in.
import type { Bytes, Passkeys, PrfInput } from './index.ts';

/** What the system's sheet is asked for, and what it gave back. Raw bytes on both sides. */
export interface Question { host: string; challenge: Bytes; prf: { first: Bytes; second: Bytes } }
export interface Reply { id: Bytes; user?: Bytes; prf?: { first: Bytes; second: Bytes } }
export interface Sheet { get(q: Question): Promise<Reply | null> }

/** `host` is the app's full host name. `also`: other addresses of the same app, whose passkeys open the same records (docs/moving.md).
 *  A system's sheet asks for one address at a time and does not say whether somebody has none there or closed it. So the one that answered is kept in mind, and
 *  the others are asked only at the second try. Who has a passkey here and closes the sheet sees no other one. */
export function passkeysOver(sheet: Sheet, host: string, also: readonly string[] = []): Passkeys {
  const all = [host, ...also]; let known: string | undefined, tried = false;
  const question = (input: PrfInput, host: string): Question => ({ host, challenge: crypto.getRandomValues(new Uint8Array(32)), prf: { first: input.vault, second: input.sealed } });
  return {
    async get(input) {
      for (const at of known ? [known] : tried ? all : [host]) {
        // A browser that knows nothing of related addresses refuses the others. That is no answer, and no fault.
        const r = await sheet.get(question(input, at)).catch((e: unknown) => { if (at === host) throw e; return null; });
        if (r?.user) { known = at; return { credential: r.id, host: at, vault: r.user, ...(r.prf ? { prf: { vault: r.prf.first, sealed: r.prf.second } } : {}) }; }
      }
      known = undefined; tried = true; return null;
    },
  };
}

/** How long the sheet waits. Both sides ask with userVerification 'required', because the values must never come without a finger, a face or a code. */
export const TIMEOUT = 120_000;
