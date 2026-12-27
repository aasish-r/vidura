// The way to one's calendar where the week stands (#140, the owner's drawing of 27 December 2026): one line with "Connect" and "Not now", and once it is read, when that was.
// What it says comes with the day or the week itself, so it is there from the first moment or not at all, and pushes nothing about.
import { signal, useSignal } from '@preact/signals';
import type { Out } from '@vidura/engine';
import { useEffect } from 'preact/hooks';
import { shell } from '../can-prf.ts';
import { COPY } from '../copy.ts';
import { engine, run } from '../engine.ts';
import type { Came } from '../google.ts';
import { client, passing, saidWaits } from '../google-on.ts';
import { demoAt } from '../keep.ts';
import { announce } from './announce.tsx';
import { CalendarIcon } from './icons.tsx';
import { Button, useRefused } from './words.tsx';

type Line = Out<'week'>['calendar'];
type Asks = typeof import('../screens/you/google-row.tsx')['GoogleAsks'];
const M = COPY.google;
/** Is there a way to a calendar here at all? In the app it is the phone's own, in a browser Google's. */
const LINE = shell ? M.weekPhone : M.week, way = demoAt === null && (shell || !!client);
/** Whoever pressed a button that is gone stands at the head of the page. */
const toHead = () => { requestAnimationFrame(() => { document.querySelector<HTMLElement>('main [data-lead]')?.focus({ preventScroll: true }); }); };

/** `offer` where the line stands, `read` beside the heading. A page draws both; one of them at most is there. */
export function CalendarOffer({ v }: { v: Line }) {
  const Asks = useSignal<Asks | undefined>(undefined), refused = useRefused(); useCame();
  if (!way || !v?.offer) return null;
  if (passing.value) return <section class="card offer calendar-offer" aria-label={LINE}><span class="plan"><CalendarIcon /></span><p role="status">{M.busy}</p></section>;
  const connect = async () => {
    if (shell) { refused.told(await run({ do: 'connect', source: 'calendar', on: true })); toHead(); return; }
    try { const m = await import('../screens/you/google-row.tsx'); came.value = undefined; Asks.value = m.GoogleAsks; } catch { refused.say(COPY.groups.notHere); }
  };
  // It is no change of the person's records that Ctrl+Z should bring back, as with every offer.
  const no = async () => { await (await engine).run({ do: 'offered', key: 'calendar', how: 'no' }); toHead(); };
  const A = Asks.value;
  return (
    <section class="card offer calendar-offer" aria-label={LINE}>
      <span class="plan"><CalendarIcon /></span><p role={came.value ? 'status' : undefined}>{came.value?.line ?? LINE}</p>
      {!A && <div class="pair"><Button small look="main" onClick={() => void connect()}>{COPY.connect}</Button><Button look="text" class="quiet" onClick={() => void no()}>{M.notNow}</Button></div>}
      {A && <A onYes={() => void read()} onNo={() => { Asks.value = undefined; }} />}{refused.line}
    </section>
  );
}
export function CalendarRead({ v }: { v: Line }) {
  useCame(); if (!way || !v?.read) return null;
  return <p class="calendar-read">{passing.value ? <span role="status">{M.busy}</span> : <><span role={came.value ? 'status' : undefined}>{v.read}{came.value && `. ${came.value.line}`}</span> <button type="button" class="used" onClick={() => void read()}>{M.again}</button></>}</p>;
}
/** What the last reading came to, said once by the page after it. The offer and the hour it was read stand on one page, and either may have to say it. */
const came = signal<Came | undefined>(undefined);
const useCame = () => { useEffect(() => { if (!shell && !passing.value && saidWaits()) void import('../google.ts').then((g) => { came.value ??= g.cameBack(); }, () => { /* the row under "What Vidura reads" says it */ }); }, []); };
async function read(): Promise<void> {
  try { (await import('../google.ts')).toGoogle('read'); } catch { came.value = { line: M.nowhere }; announce(M.nowhere); }
}
