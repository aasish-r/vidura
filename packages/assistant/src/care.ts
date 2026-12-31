// The page for somebody in danger: whom to call, and nothing else. When it opens the AI decides, and without one the short list in no-connection.ts.
import { type Call, likely, LINES } from './whom.ts';

export { nearOf } from './whom.ts';
export interface CareScreen { calls: (Call & { say?: string })[]; danger?: string; stay: string; foot?: string; close: string; note?: { ask: string; yes: string; no: string } }
/** Fixed words. No address, no question back, nothing filed, nobody told. Where no number has been checked, none is guessed.
 *  `close`: one tap, and it is over (decision 235). The AI has one act for every danger, so the word has to be right for a pain in the chest and for somebody who may hurt themselves: it says nothing about how bad it is.
 *  The emergency number is a button like the first (the owner, 31 December 2026), and each says whom it reaches. Which comes first is the same for every danger, because nothing here can tell a body from somebody who may end their life.
 *  `danger`: only where no number is known, and never with one in it.
 *  `ending`: our own short list heard that. Then no note is offered, and closing it leads to the day. */
export function careScreen(country: string, chosen?: { name: string; tel: string }, ending = false): CareScreen {
  const here = LINES[country], tel = here?.harm ?? here?.danger;
  return {
    calls: [...(here?.line ? [{ name: 'Somebody to talk to', tel: here.line.tel, note: [here.line.name, here.line.note].filter(Boolean).join('. ') }] : []), ...(chosen ? [chosen] : []), ...(tel ? [{ name: 'Emergency help', tel, note: 'For danger right now.' }] : likely('en'))],
    ...(tel ? {} : { danger: 'If you are in danger right now, call your local emergency number.' }),
    stay: 'Stay here a while', close: 'Close this page',
    ...(ending ? {} : { note: { ask: 'Shall I keep your words as a note?', yes: 'Keep as a note', no: 'No' } }),
  };
}
