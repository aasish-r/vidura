// The page for somebody who may want to end their life or hurt themselves (docs/decisions/285): whom to call, and nothing else. It opens when the AI that reads the sentence says `care`, and for nothing else.
import { type Call, likely, LINES } from './whom.ts';

export { nearOf } from './whom.ts';
export interface CareScreen { calls: (Call & { say?: string })[]; danger?: string; stay: string; foot?: string; close: string }
/** Fixed words. No address, no question back, nothing filed, nobody told. Where no number has been checked, none is guessed.
 *  `close`: one tap, and it is over (decision 235). It says nothing about how bad it is, and no note of the words is offered.
 *  The emergency number is a button like the first (the owner, 31 December 2026), and each says whom it reaches.
 *  `danger`: only where no number is known, and never with one in it. */
export function careScreen(country: string, chosen?: { name: string; tel: string }): CareScreen {
  const here = LINES[country], tel = here?.harm ?? here?.danger;
  return {
    calls: [...(here?.line ? [{ name: 'Somebody to talk to', tel: here.line.tel, note: [here.line.name, here.line.note].filter(Boolean).join('. ') }] : []), ...(chosen ? [chosen] : []), ...(tel ? [{ name: 'Emergency help', tel, note: 'For danger right now.' }] : likely('en'))],
    ...(tel ? {} : { danger: 'If you are in danger right now, call your local emergency number.' }),
    stay: 'Stay here a while', close: 'Close this page',
  };
}
