// What the AI hands over, where a test says it itself (#192): the acts for a sentence, in the form of acting.ts. Nothing here looks at the sentence.
import type { Done } from '../../assistant/src/acting.ts';
import type { Turn } from '../src/api.ts';
import type { Host } from '../src/host.ts';
import type { Relay } from '../src/relay.ts';

/** An act, with the name of what it is about, `of`, where the model would give its sign. More of the line that went out tells two of one name apart: "BP tablet, for P1". */
export type Says = Partial<Done> & { of?: string };
export interface Reads { sure?: boolean; hard?: boolean; /** The sentence is the answer to what Vidura asked last. */ answers?: boolean; ask?: string; options?: string[] }
/** The engine catches what a relay throws, so it is said here as well. */
const noted = (x: string): Error => { console.error(x); return new Error(x); };
/** The acts as they come back: each name stands under the sign that went out with the sentence. A name that did not go out stays without one, as the model would not know it either. */
export function signed(acts: Says[], input: object): Says[] {
  const i = input as Record<string, string | undefined>, rows = [i.medicines, i.open, i.goals].flatMap((x) => (x ?? '').split('\n'));
  return acts.map(({ of, ...a }) => { const id = of && rows.find((r) => `${r.slice(r.indexOf(' ') + 1)},`.startsWith(`${of},`))?.split(' ')[0]; if (of && !id) throw noted(`"${of}" did not go along: ${rows.join(' / ')}`); return { ...a, ...(id ? { id } : {}) } as Says; });
}
/** An AI that says what the test told it to say. `relay` goes to the engine; `rest` answers the other jobs. */
export function mind(rest?: Relay) {
  let now: { acts: Says[] } & Reads | undefined, why: 'offline' | 'late' | 'no' | undefined; const by = new Map<string, { acts: Says[] } & Reads>(), asked: { job: string; input: Record<string, string> }[] = [];
  const m = {
    asked, /** It cannot be reached, for this reason, or it can again. */ out(w?: typeof why) { why = w; },
    relay: (async (job, input, ...more) => {
      asked.push({ job, input: input as Record<string, string> }); if (why) return { ok: false, why }; if (job !== 'act') return rest ? rest(job, input, ...more) : { ok: false, why: 'offline' };
      const r = by.get((input as { said: string }).said) ?? now; return r ? { ok: true, out: { sure: true, ...r, acts: signed(r.acts, input) } } : { ok: false, why: 'offline' };
    }) as Relay,
    /** For whatever is said from now on. */ next(acts: Says[] | undefined, more: Reads = {}) { now = acts && { acts, ...more }; },
    /** For this sentence alone, as it leaves the device, whenever it is read. */ on(said: string, acts: Says[], more: Reads = {}) { by.set(said, { acts, ...more }); },
    async say(e: Host, said: string, acts: Says[], more: Reads = {}): Promise<Turn> { m.next(acts, more); const t = await e.say(said); await e.idle(); return e.once('turn', { id: t.id }); },
  };
  return m;
}
