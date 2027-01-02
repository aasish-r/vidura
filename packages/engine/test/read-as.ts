// What the AI hands over, for tests that start with a sentence and hold what comes after it (#192): the acts are written beside the sentence, and nothing reads the sentence.
import type { Done } from '../../assistant/src/acting.ts';
import type { Host } from '../src/host.ts';
import type { Relay } from '../src/relay.ts';

/** An act. `of`: the name on record of what it is about, where the model would give its sign. */
export type Said = Partial<Done> & Pick<Done, 'do'> & { of?: string };
/** The acts with the sign of each thing that they name, out of the lists that went along. */
export function signed(acts: Said[], input: unknown): Done[] {
  const i = input as Record<string, string | undefined>, rows = [i.medicines, i.open, i.goals].flatMap((x) => (x ?? '').split('\n')), sign = (name: string) => { const r = rows.find((x) => `${x.slice(x.indexOf(' ') + 1)},`.startsWith(`${name},`)); if (!r) throw new Error(`"${name}" is on no list: ${rows.join(' | ')}`); return r.split(' ')[0]; };
  // `who: '@'` is whoever the sentence names, under the sign that went.
  const named = /\bP\d+\b/.exec(i.said ?? '')?.[0]; return acts.map(({ of, ...a }) => ({ ...(a.do === 'choice' ? { weight: 'everyday' } : {}), ...a, ...(a.who === '@' ? { who: named! } : {}), ...(of ? { id: sign(of) } : {}) }));
}
/** What the model gives back for these acts. */
export const out = (acts: Said[], input: unknown, more: object = {}) => ({ acts: signed(acts, input), sure: true, ...more });
/** A way to a model that reads every sentence like this, and has no words of its own. */
export const hears = (...acts: Said[]): Relay => async (job, input) => (job === 'act' ? { ok: true, out: out(acts, input) } as never : { ok: false, why: 'late' });
/** One after the other: `next` is what the following sentence says. `asked` holds what went to the model. */
export function hearing(): { relay: Relay; next(...acts: Said[]): void; more(x: object): void; away(why?: 'offline' | 'late' | 'no'): void; asked: { job: string; input: Record<string, string> }[]; say(e: Host, text: string, ...acts: Said[]): ReturnType<Host['say']> } {
  let acts: Said[] = [], beside: object = {}, why: string | undefined; const asked: { job: string; input: Record<string, string> }[] = [], next = (...x: Said[]) => { acts = x; beside = {}; };
  return { asked, next, more(x) { beside = x; }, away(w) { why = w; }, relay: (async (job: string, input: Record<string, string>) => { asked.push({ job, input }); return why ? { ok: false, why } : job === 'act' ? { ok: true, out: out(acts, input, beside) } : { ok: false, why: 'late' }; }) as never, say(e, text, ...x) { next(...x); return e.say(text); } };
}
