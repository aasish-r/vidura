// The key that Google keeps for somebody, as the page hands it over: the same two values for the same two questions, and another two for everybody else.
import { hash, rand } from '@vidura/crypto';
import type { KeyBack } from '../src/api.ts';
import type { Host } from '../src/host.ts';
import type { Touched } from '../src/keys.ts';

export class Finger {
  secret = rand(32); vault = new Uint8Array(32);
  touch(ask: NonNullable<KeyBack['ask']>): Touched { if (ask.user) this.vault = new Uint8Array(ask.user); const of = (x: Uint8Array) => new Uint8Array(hash(new Uint8Array([...this.secret, ...x]))); return { credential: new Uint8Array(16), host: 'app.example', vault: this.vault, prf: { vault: of(ask.input.vault), sealed: of(ask.input.sealed) } } as Touched; }
}
/** The same key for a whole engine: put beside the records, opening them on another device, and standing behind one step. */
export const keyAt = (f: Finger) => {
  const ask = async (e: Pick<Host, 'keys'>) => f.touch((await e.keys({ step: 'ask' })).ask!);
  return { lay: async (e: Pick<Host, 'keys'>) => e.keys({ step: 'passkey', made: await ask(e) }), enter: async (e: Pick<Host, 'keys'>) => e.keys({ step: 'enter', with: await ask(e) }), open: async (e: Pick<Host, 'keys'>) => e.keys({ step: 'finger', with: await ask(e) }) };
};
