// The past of one page (#186): asked for once where the page is empty, and afterwards one line that says where it came from, with the way to take it out again.
import { useSignal } from '@preact/signals';
import type { Out } from '@vidura/engine';
import { COPY } from '../copy.ts';
import { engine, run } from '../engine.ts';
import { byPhone, mailClient } from '../google-on.ts';
import { go } from '../router.ts';
import { rowState } from '../phone.ts';
import { announce } from './announce.tsx';
import { Button, Pair, Undo, useRefused } from './words.tsx';

type PastOf = NonNullable<Out<'track'>['past']>;
/** `hand`: opens the window in which a file is chosen, for the page of money. */
export function Past({ p, hand, body }: { p?: PastOf; hand?: () => void; body?: true }) {
  const did = useSignal<{ line: string; change?: string } | undefined>(undefined), refused = useRefused();
  const yes = async () => { if (p!.ask?.go) { go(p!.ask.go); return; } if (p!.of === 'statement') { hand?.(); return; } if (p!.of === 'mail') { await (await import('../mail.ts')).toGoogle('year'); return; } refused.told(await run({ do: 'connect', source: p!.of as 'health', on: true })); };
  // It is no change of the person's records that Ctrl+Z should bring back, as with every offer.
  const no = async () => { await (await engine).run({ do: 'offered', key: p!.of === 'statement' || p!.of === 'mail' ? p!.of : 'health', how: 'no' }); document.querySelector<HTMLElement>('main [data-lead]')?.focus({ preventScroll: true }); };
  const out = async () => { const d = refused.told(await run({ do: 'takeOut', of: p!.of as 'health' })); if (d.ok && d.line) { did.value = { line: d.line, change: d.change }; announce(d.line); } };
  if (did.value) return <section class="card gap-card"><p>{did.value.line}</p>{did.value.change && <Undo change={did.value.change} onDone={() => { did.value = undefined; }} />}</section>;
  // The phone's app reads the last months by itself and does not go back further yet.
  if (p?.ask && (p.of !== 'mail' || mailClient)) return <section class="card gap-card"><h2>{p.ask.title}</h2><p class="second">{p.ask.text}</p><Pair>{p.ask.yes && <Button small look="main" onClick={() => void yes()}>{p.ask.yes}</Button>}{p.ask.mail && (mailClient || byPhone) && <Button small onClick={() => go({ to: 'reads' })}>{p.ask.mail}</Button>}<Button small look="text" onClick={() => void no()}>{p.ask.no}</Button></Pair>{refused.line}</section>;
  if (p?.line) return <section class="card came-card"><p class="second">{p.line}</p>{p.out && <button type="button" class="take-out" onClick={() => void out()}>{p.out}</button>}{refused.line}</section>;
  // Read, and nothing was there: it says so plainly and offers nothing more.
  return body && rowState('health')?.is === 'empty' ? <section class="card gap-card"><p>{COPY.nothingThere}</p></section> : null;
}
