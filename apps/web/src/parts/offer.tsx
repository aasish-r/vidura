// One thing worth doing, said once under an answer or on the day. The engine picks it and remembers it; one a day at most.
import { signal, useSignal } from '@preact/signals';
import type { Command, Offer, Out } from '@vidura/engine';
import { useEffect } from 'preact/hooks';
import { COPY } from '../copy.ts';
import { engine, useView } from '../engine.ts';
import { shell } from '../can-prf.ts';
import { addTile, allowRinging, type Can, can, tried } from '../phone.ts';
import { go } from '../router.ts';
import { send } from '../say/say.ts';
import { LockOffer } from '../screens/keys/devices.tsx';
import { opens } from '../screens/left.ts';
import { TellForm } from '../screens/you/makers.tsx';
import { announce } from './announce.tsx';
import { To } from './link.tsx';
import { Button, Pair, Voice } from './words.tsx';

/** What is offered on the open page. The say bar does not ask the same thing under it. */
export const offering = signal<Offer['key'] | undefined>(undefined);
/** Questions of Vidura's that are open on this page. While there is one, nothing else is offered beside it, in the bar either. */
export const asks = signal(0);
export function useAsks() { useEffect(() => { asks.value++; return () => { asks.value--; }; }, []); }
/** Not through `run`: it is no change of the person's, so Ctrl+Z must not take it back. */
const note = async (c: Command) => (await engine).run(c);

export function OfferCard({ turn }: { turn?: string }) {
  const device = useSignal<Can | undefined>(undefined);
  useEffect(() => { void can().then((d) => { device.value = d; }); }, []);
  return device.value ? <Offered turn={turn} device={device.value} /> : null;
}

function Offered({ turn, device }: { turn?: string; device: Can }) {
  const v: Out<'offer'> | undefined = useView('offer', { ...(turn ? { turn } : {}), device });
  // Once it is answered the engine has nothing more to offer. What was answered stays here until the page is left.
  const answered = useSignal<string | undefined>(undefined);
  const telling = useSignal(false);
  /** Once the lock is offered here its card stays, or what came of it would go with the offer before anybody has read it. */
  const locking = useSignal(false);
  const o = v?.offer && (!v.offer.go || opens(v.offer.go)) ? v.offer : undefined, key = o?.key;
  useEffect(() => {
    if (!key) return;
    offering.value = key;
    void note({ do: 'offered', key, how: 'seen', ...(turn ? { turn } : {}) });
    return () => { offering.value = undefined; };
  }, [key]);
  if (key === 'lock' && !locking.value) locking.value = true;
  // The button that asks for the finger has to be the one that is tapped, so the card with it stands here and is not a page away.
  if (locking.value) return <div class="lock-offer"><LockOffer when onDone={(how) => { void note({ do: 'offered', key: 'lock', how, ...(turn ? { turn } : {}) }); }} /></div>;
  if (answered.value !== undefined) return answered.value ? <div class="card offer"><p>{answered.value === COPY.rings.sent ? COPY.rings[tried.value ?? 'sent'] : answered.value}</p></div> : null;
  if (!o) return null;
  const end = (words: string, how: 'taken' | 'no' = 'taken') => { answered.value = words; if (words) announce(words); void note({ do: 'offered', key: o.key, how, ...(turn ? { turn } : {}) }); };
  const take = async () => {
    if (o.key === 'ring') { const got = await allowRinging(); if (got === 'failed') { answered.value = COPY.ringFailed; announce(COPY.ringFailed); } else end(got === 'yes' ? shell ? COPY.willRing : COPY.rings.sent : COPY.noRing, got === 'yes' ? 'taken' : 'no'); }
    else if (o.key === 'tile') { const got = await addTile(); end(got === 'added' ? COPY.tileThere : got === 'no' ? COPY.noTile : COPY.tileFailed, got === 'no' ? 'no' : 'taken'); }
    else if (o.key === 'calendar' || o.key === 'health') { const d = await note({ do: 'connect', source: o.key, on: true }); if (d.ok) end(d.line ?? ''); }
    else if (o.key === 'counts') { const d = await note({ do: 'connect', source: 'counts', on: true }); end(d.line ?? ''); }
    else if (o.key === 'wish') telling.value = true;
    else if (o.more) end(o.more);
    else { end(''); if (o.go) go(o.go); else send(COPY.planMyWeek); }
  };
  // A wish: the words are shown in a box where they can be changed, and go from there or not at all.
  if (telling.value && o.words !== undefined) return <TellForm start={o.words} max={o.max ?? 0} done={(line) => { end(line, line ? 'taken' : 'no'); }} />;
  // A question where a no is an answer: both stand beside each other and look the same.
  if (o.no) {
    const no = async () => { if (o.key === 'wish') { end('', 'no'); return; } const d = await note({ do: 'connect', source: 'counts', on: false }); end(d.line ?? '', 'no'); };
    return (
      <section class="card may-count" aria-label={o.line}>
        <Voice>{o.line}</Voice>{o.about?.map((p) => <p key={p} class="second">{p}</p>)}{o.go && <p class="second"><To place={o.go} class="in-line">{COPY.makers.all}</To></p>}
        <Pair><Button small onClick={() => void take()}>{o.button}</Button><Button small onClick={() => void no()}>{o.no}</Button></Pair>
      </section>
    );
  }
  return <div class="card offer"><p>{o.line}</p><Button small onClick={() => void take()}>{o.button}</Button></div>;
}
