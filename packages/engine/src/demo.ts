// The example life, ready to draw: Meera's Thursday at 16:40. For screens, pictures and tests. Nothing here is a real person.
import { Store } from '@vidura/core';
import { IST, meera, NOW } from '@vidura/core/demo';
import { createEngine, type Host, type Options } from './host.ts';

/** She said yes long ago: her words may go to a model. A test of the question itself leaves this out. */
export const agreed = (records: Store, by = 'meera'): Store => { const s = new Store('yes', () => 0); s.commit(by, [{ id: 'reads:model', role: 'service', by, via: 'said', name: 'model', state: 'open', text: '2' }]); records.join(s.snapshot()); return records; };
/** `at`: another moment of the same life. The clock stands still unless one is given. */
export function demoEngine(o: Partial<Options> & { at?: number } = {}): Host {
  const at = o.at ?? NOW * 60_000; let n = 0;
  return createEngine({ rules: true, records: agreed(meera()), clock: () => at, random: (k) => Uint8Array.from({ length: k }, () => (n = (n * 73 + 41) % 251)), zone: IST, locale: 'en-IN', me: 'meera', ...o });
}
