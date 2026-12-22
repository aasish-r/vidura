// The way to the model: a job, its input and one ticket. Nothing here says who asks, and the relay cannot know (workers/relay).
import { type Input, type JobName, jobs, type Reply, type Why } from '@vidura/assistant';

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

/** The relay, and one ticket by itself, for a line to the people who make Vidura. */
export function relayOver(way: Way): Relay & { ticket(kind: Kind, afresh?: boolean): Promise<string | undefined> } {
  const held: Record<Kind, string[]> = { read: [], words: [], paper: [] };
  const relay: Relay = async (job, input) => {
    const { kind, version, timeoutMs } = jobs[job], signal = AbortSignal.timeout(timeoutMs);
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
  };
  return Object.assign(relay, { async ticket(kind: Kind, afresh = false) { if (afresh) held[kind].length = 0; if (!held[kind].length) { const more = await way.tickets(kind); if (more !== 'full') held[kind].push(...more); } return held[kind].shift(); } });
}
