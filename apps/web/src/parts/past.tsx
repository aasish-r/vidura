// The past of one page (#186): asked for once where the page is empty. Once it is here the page says nothing of it: the way out stands under "What Vidura reads" (take-out.tsx).
import type { Out } from '@vidura/engine';
import { COPY } from '../copy.ts';
import { engine, run } from '../engine.ts';
import { go } from '../router.ts';
import { rowState } from '../phone.ts';
import { Button, Pair, useRefused } from './words.tsx';

type PastOf = NonNullable<Out<'track'>['past']>;
/** `hand`: opens the window in which a file is chosen, for the page of money. */
export function Past({ p, hand, body }: { p?: PastOf; hand?: () => void; body?: true }) {
  const refused = useRefused();
  const yes = async () => { if (p!.ask?.go) { go(p!.ask.go); return; } if (p!.of === 'statement') { hand?.(); return; } refused.told(await run({ do: 'connect', source: p!.of as 'health', on: true })); };
  // It is no change of the person's records that Ctrl+Z should bring back, as with every offer.
  const no = async () => { await (await engine).run({ do: 'offered', key: p!.of === 'statement' ? 'statement' : 'health', how: 'no' }); document.querySelector<HTMLElement>('main [data-lead]')?.focus({ preventScroll: true }); };
  if (p?.ask) return <section class="card gap-card"><h2>{p.ask.title}</h2><p class="second">{p.ask.text}</p><Pair>{p.ask.yes && <Button small look="main" onClick={() => void yes()}>{p.ask.yes}</Button>}<Button small look="text" onClick={() => void no()}>{p.ask.no}</Button></Pair>{refused.line}</section>;
  // Read, and nothing was there: it says so plainly and offers nothing more.
  return body && !p && rowState('health')?.is === 'empty' ? <section class="card gap-card"><p>{COPY.nothingThere}</p></section> : null;
}
