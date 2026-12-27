// What Android's small engine runs for the measuring: opens boxes as they lie on a shelf, with our own code and invented keys. It has neither a page nor its helpers, so what is missing there is seen here.
import { boxKey, openWith, sealWith } from '../../../packages/crypto/src/envelope.ts';
// ASCII is all that these names hold.
(globalThis as { TextEncoder?: unknown }).TextEncoder ??= class { encode(s: string) { return Uint8Array.from([...s], (c) => c.charCodeAt(0)); } };
const key = boxKey(new Uint8Array(32).fill(7), new Uint8Array(32).fill(1), 1), space = new Uint8Array(32).fill(1), plain = new Uint8Array(420).map((_, i) => (i * 37) & 255);
const box = (n: number) => sealWith(key, 1, space, { at: 'box', dev: 3, n }, plain, new Uint8Array(24).fill(n & 255));
(globalThis as { look?: (n: number) => string }).look = (n) => { let sum = 0; for (let i = 1; i <= n; i++) sum += openWith(boxKey(new Uint8Array(32).fill(7), space, 1), space, { at: 'box', dev: 3, n: i }, box(i)).length; return `${n}/${sum}`; };
