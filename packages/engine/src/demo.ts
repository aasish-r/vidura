// The example life, ready to draw: Meera's Thursday at 16:40. For screens, pictures and tests. Nothing here is a real person.
import { IST, meera, NOW } from '@vidura/core/demo';
import { createEngine, type Host, type Options } from './host.ts';

/** `at`: another moment of the same life. The clock stands still unless one is given. */
export function demoEngine(o: Partial<Options> & { at?: number } = {}): Host {
  const at = o.at ?? NOW * 60_000; let n = 0;
  return createEngine({ records: meera(), clock: () => at, random: (k) => Uint8Array.from({ length: k }, () => (n = (n * 73 + 41) % 251)), zone: IST, locale: 'en-IN', me: 'meera', ...o });
}
