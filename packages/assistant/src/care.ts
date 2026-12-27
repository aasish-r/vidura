// The page for somebody in danger: whom to call, and nothing else. When it opens the AI decides, and without one the short list in no-connection.ts.
import { type Call, likely, LINES } from './whom.ts';

export { type Call, LINES, nearOf } from './whom.ts';
export interface CareScreen { calls: (Call & { say?: string })[]; danger: string; stay: string; foot?: string }
/** Fixed words. No address, no question back, nothing filed, nobody told. Where no number has been checked, none is guessed. */
export function careScreen(country: string, chosen?: { name: string; tel: string }): CareScreen {
  const here = LINES[country], tel = here?.harm ?? here?.danger;
  return {
    calls: [...(here?.line ? [here.line] : tel ? [{ name: 'Emergency', tel }] : []), ...(chosen ? [chosen] : []), ...(tel ? [] : likely('en'))],
    danger: tel ? `If you are in danger right now, call ${tel}.` : 'If you are in danger right now, call your local emergency number.',
    stay: 'Stay here a while',
  };
}
