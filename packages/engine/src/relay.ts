// The way to the model: a job, its input and one ticket. Nothing here says who asks, and the relay cannot know (workers/relay).
import { type Input, type JobName, jobs, type Reply, WAITS, type Why } from '@vidura/assistant';

/** One question to a model. Resolves to its answer or to a reason; never throws. */
export type Relay = (job: JobName, input: Input) => Promise<Reply>;
type Kind = 'read' | 'words' | 'paper';
export interface Way {
  /** POST this as JSON and give back the parsed answer. Throws when there is no connection. */
  post(body: unknown, signal: AbortSignal): Promise<unknown>;
  /** Some of today's tickets, fetched with the vault's session and used without it. `full`: the day's are gone. */
  tickets(kind: Kind): Promise<string[] | 'full'>;
}
const WHY: Record<string, Why> = { job: 'old', version: 'old', input: 'broken', resting: 'resting', busy: 'late', late: 'late', refused: 'refused', garbled: 'broken' };

/** Calls in one minute. Nobody talks this fast: a sentence takes two seconds to read, so somebody who reaches it is a loop, or has shown us a wrong limit. */
export const A_MINUTE: Record<Kind, number> = { read: 30, words: 8, paper: 20 };
export function relayOver(way: Way, clock: () => number = Date.now): Relay {
  const held: Record<Kind, string[]> = { read: [], words: [], paper: [] }, lately: Record<Kind, number[]> = { read: [], words: [], paper: [] }, last: Partial<Record<Kind, Promise<unknown>>> = {};
  // The day's limit is kept by the vault, which gives out the tickets. This one is kept here, so the server learns nothing more about anybody.
  const mayAsk = (kind: Kind) => { const now = clock(); lately[kind] = lately[kind].filter((t) => now - t < 60_000 && t <= now); if (lately[kind].length >= A_MINUTE[kind]) return false; lately[kind].push(now); return true; };
  return (job, input) => {
    const { kind } = jobs[job]; if (!mayAsk(kind)) return Promise.resolve({ ok: false, why: 'fast' });
    if (kind === 'read') return ask(job, input);
    // The heavy ones go one after the other. The next begins when this one is over, however it ended.
    const next = (last[kind] ?? Promise.resolve()).then(() => ask(job, input)); last[kind] = next; return next;
  };
  async function ask(job: JobName, input: Input): Promise<Reply> {
    const { kind, version } = jobs[job], signal = AbortSignal.timeout(WAITS[kind]);
    // A ticket can be stale (it was yesterday's) or spent, and an answer can come back broken once. Three tries cover one of each and no loop.
    for (let tries = 0, garbled = false; tries < 3; tries++) {
      try {
        if (!held[kind].length) { const more = await way.tickets(kind); if (more === 'full' || !more.length) return { ok: false, why: 'limit' }; held[kind].push(...more); }
        const got = await way.post({ job, version, input, ticket: held[kind].shift() }, signal) as { out?: unknown; no?: string } | null;
        if (got && 'out' in got) return { ok: true, out: got.out };
        const no = got?.no ?? 'garbled';
        if (no === 'stale' || no === 'spent' || no === 'ticket') { held[kind].length = 0; continue; }
        if (no === 'garbled' && !garbled) { garbled = true; continue; }
        return { ok: false, why: WHY[no] ?? 'broken' };
      } catch { return { ok: false, why: signal.aborted ? 'late' : 'offline' }; }
    }
    return { ok: false, why: 'limit' };
  }
}
