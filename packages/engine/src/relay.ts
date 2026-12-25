// The way to the model: a job, its input and one ticket. Nothing here says who asks, and the relay cannot know (workers/relay).
import type { Reply, Why } from '@vidura/assistant';
import { type Input, type JobName, jobs, WAITS } from '@vidura/assistant/jobs';

/** One question to a model. Resolves to its answer or to a reason; never throws. `leaves` is called once, right before the words go: what goes is written down there, and if that throws, nothing goes. */
export type Relay = (job: JobName, input: Input, leaves?: () => void) => Promise<Reply>;
/** Nothing of the request left this device. Whoever cannot be sure throws anything else, and then it counts as gone. */
export class NotSent extends Error { override name = 'NotSent'; }
type Kind = 'read' | 'words' | 'paper';
export interface Way {
  /** POST this as JSON and give back the parsed answer. Throws when there is no connection: `NotSent` when the words never left. */
  post(body: unknown, signal: AbortSignal): Promise<unknown>;
  /** Some of today's tickets, fetched with the vault's session and used without it. `full`: the day's are gone. */
  tickets(kind: Kind): Promise<string[] | 'full'>;
  /** False: the device knows that it has no connection, so nothing is tried and nothing has to be written down. */
  reaches?(): boolean;
}
const WHY: Record<string, Why> = { early: 'resting', version: 'old', input: 'broken', resting: 'resting', busy: 'busy', late: 'late', refused: 'refused', garbled: 'broken' };

/** Calls in one minute. Nobody talks this fast: a sentence takes two seconds to read, so somebody who reaches it is a loop, or has shown us a wrong limit. */
export const A_MINUTE: Record<Kind, number> = { read: 30, words: 8, paper: 20 };
/** The relay, and one ticket by itself, for a line to the people who make Vidura. */
export function relayOver(way: Way, clock: () => number = Date.now): Relay & { ticket(kind: Kind, afresh?: boolean): Promise<string | undefined> } {
  const held: Record<Kind, string[]> = { read: [], words: [], paper: [] }, lately: Record<Kind, number[]> = { read: [], words: [], paper: [] }, last: Partial<Record<Kind, Promise<unknown>>> = {};
  // The day's limit is kept by the vault, which gives out the tickets. This one is kept here, so the server learns nothing more about anybody.
  const mayAsk = (kind: Kind) => { const now = clock(); lately[kind] = lately[kind].filter((t) => now - t < 60_000 && t <= now); if (lately[kind].length >= A_MINUTE[kind]) return false; lately[kind].push(now); return true; };
  const relay: Relay = (job, input, leaves) => {
    const { kind } = jobs[job]; if (!mayAsk(kind)) return Promise.resolve({ ok: false, why: 'fast' });
    if (kind === 'read') return ask(job, input, leaves);
    // The heavy ones go one after the other. The next begins when this one is over, however it ended.
    const next = (last[kind] ?? Promise.resolve()).then(() => ask(job, input, leaves)); last[kind] = next; return next;
  };
  return Object.assign(relay, { async ticket(kind: Kind, afresh = false) { if (afresh) held[kind].length = 0; if (!held[kind].length) { const more = await way.tickets(kind); if (more !== 'full') held[kind].push(...more); } return held[kind].shift(); } });
  async function ask(job: JobName, input: Input, leaves?: () => void): Promise<Reply> {
    const { kind, version } = jobs[job], signal = AbortSignal.timeout(WAITS[kind]); let noted = false, went = false, by: string | undefined;
    const no = (why: Why): Reply => ({ ok: false, why, ...(went ? { went: true as const } : {}), ...(by ? { by } : {}) });
    // A ticket can be stale (it was yesterday's) or spent, and an answer can come back broken once. Three tries cover one of each and no loop.
    for (let tries = 0, garbled = false; tries < 3; tries++) {
      try {
        if (!held[kind].length) { const more = await way.tickets(kind); if (more === 'full' || !more.length) return no('limit'); held[kind].push(...more); }
        if (signal.aborted) return no('late');                                       // the tickets took all the time there was
        if (way.reaches?.() === false) return no('offline');
        if (!noted) { leaves?.(); noted = true; }
        const got = await way.post({ job, version, input, ticket: held[kind].shift() }, signal).catch((e: unknown) => { if (!(e instanceof NotSent)) went = true; throw e; }) as { out?: unknown; no?: string; by?: unknown } | null;
        went = true; by = typeof got?.by === 'string' && /^[\w.:/ -]{1,80}$/.test(got.by) ? got.by : undefined;
        if (got && 'out' in got) return { ok: true, out: got.out, ...(by ? { by } : {}) };
        const not = got?.no ?? 'garbled';
        if (not === 'stale' || not === 'spent' || not === 'ticket') { held[kind].length = 0; continue; }
        if (not === 'garbled' && !garbled) { garbled = true; continue; }
        return no(WHY[not] ?? 'broken');
      } catch (e) { return no(signal.aborted ? 'late' : e instanceof Error && /^(?:status 4\d\d$|sign in again)/.test(e.message) ? 'turned' : (globalThis.navigator as { onLine?: boolean } | undefined)?.onLine ? 'shut' : 'offline'); }
    }
    return no('limit');
  }
}
