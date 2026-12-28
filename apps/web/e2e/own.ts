// Somebody's own records in this very process, with the stand-in for the AI (said.ts): for a page that is shown what the engine would say, and for a life that begins before the test.
import { createEngine, type Host } from '@vidura/engine/host';
import type { Relay } from '@vidura/engine/relay';
import { said } from './said.ts';

type Options = Parameters<typeof createEngine>[0];
const relay: Relay = async (job, input) => (job === 'act' ? said(input, true) : undefined) ?? { ok: false, why: 'resting' };
export const ownEngine = (o: Options): Host => createEngine({ relay, medicines: true, ...o });
/** Said, with the yes to the AI given, and "Right" tapped where the card of a medicine comes. */
export async function told(e: Host, words: string): Promise<void> {
  await e.run({ do: 'connect', source: 'model', on: true }); const t = await e.say(words);
  if (t.medicines) await e.run({ do: 'medicines', turn: t.id, rows: t.medicines.rows.map((r) => ({ key: r.key })) });
}
