// What somebody is on now, on top of today, and the offer at the hour of a task (#191).
import { useSignal } from '@preact/signals';
import type { Out } from '@vidura/engine';
import type { FunctionComponent } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { shell } from '../../can-prf.ts';
import { COPY } from '../../copy.ts';
import { run } from '../../engine.ts';
import { Button, Field, Pair, useRefused, Voice } from '../../parts/words.tsx';

type Day = Out<'day'>;
/** What they are on now. The end is theirs, so nothing here counts down in red, and a stretch that was broken off is only shorter. */
const FocusCard = ({ f }: { f: NonNullable<Day['focus']> }) => { const refused = useRefused(), when = useSignal(false), press = (how: 'done' | 'more' | 'still' | 'stopped', at?: string) => void run({ do: 'focus', id: f.id, how, ...(at ? { at } : {}) }).then(refused.told); return (
  <section class="card focus-card" aria-labelledby="on-now">
    <p class="kind">{f.label}</p><h2 id="on-now" dir="auto">{f.name}</h2><p class="second">{f.text}</p>
    {f.try && <p class="second">{f.try}</p>}
    {f.share !== undefined && <div class="bar" aria-hidden="true"><b style={{ width: `${Math.round(f.share * 100)}%` }} /></div>}
    {f.asks ? <><Voice>{f.asks.text}</Voice><Pair><Button small onClick={() => press('still')}>{f.asks.still}</Button><Button small onClick={() => press('stopped')}>{f.asks.stopped}</Button></Pair><Button small look="text" aria-expanded={when.value} onClick={() => { when.value = !when.value; }}>{f.asks.other}</Button>
        {when.value && <form class="pick-time" aria-label={f.asks.other} onSubmit={(e) => { e.preventDefault(); press('stopped', String(new FormData(e.currentTarget as HTMLFormElement).get('time'))); }}><Field label={COPY.time} name="time" type="time" required /><Button type="submit" small>{COPY.setTime}</Button></form>}</>
      : <Pair><Button small onClick={() => press('done')}>{f.done}</Button>{f.more && <Button small look="text" onClick={() => press('more')}>{f.more}</Button>}</Pair>}
    {refused.line}
  </section>
); };

/** At the hour of a task. It goes away by itself, and nothing starts without a tap. */
const FocusOffer = ({ o }: { o: NonNullable<Day['begin']> }) => { const refused = useRefused(), press = (how: 'start' | 'leave') => void run({ do: 'focus', id: o.id, how }).then(refused.told); return (
  <section class="card focus-card" aria-label={o.text}><Voice>{o.text}</Voice><Pair><Button small onClick={() => press('start')}>{o.yes}</Button><Button small look="text" onClick={() => press('leave')}>{o.no}</Button></Pair>{refused.line}</section>
); };

/** In the phone's app: may Vidura ask what pulled them? */
const MayAsk = () => { const [Here, came] = useState<FunctionComponent>(); useEffect(() => { let here = true; void import('./focus-leave.tsx').then((m) => { if (here) came(() => m.FocusLeave); }, () => { /* the focus runs all the same */ }); return () => { here = false; }; }, []); return Here ? <Here /> : null; };

export const FocusParts = ({ focus, begin }: Pick<Day, 'focus' | 'begin'>) => (focus ? <><FocusCard f={focus} />{shell && !focus.asks && <MayAsk />}</> : begin ? <FocusOffer o={begin} /> : null);
