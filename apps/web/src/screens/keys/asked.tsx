// A key on paper was asked for somewhere without a lock. Every device says so on whatever page is open, at each opening, until it is made or stopped.
import { effect, signal, useSignal } from '@preact/signals';
import { COPY, NAMES } from '../../copy.ts';
import { status } from '../../engine.ts';
import { cameBack, step } from '../../lock.ts';
import { announce } from '../../parts/announce.tsx';
import { To } from '../../parts/link.tsx';
import { Button, Card, Pair, Voice } from '../../parts/words.tsx';
import { place } from '../../router.ts';

/** Read, and left as it is. Until the app is opened the next time: nothing is written down, so nobody can say it for the other devices or for tomorrow. */
const seen = signal(false);
document.addEventListener('visibilitychange', () => { if (document.hidden) seen.value = false; });

/** What is said to somebody who has just come in, on the one page it belongs to. It goes with the first step away from there. */
effect(() => { const { to } = place.value; if (cameBack.peek() && cameBack.peek()!.to !== to) cameBack.value = undefined; });
export const CameBack = () => (cameBack.value ? <div class="gutter came-back"><Voice>{cameBack.value.line}</Voice></div> : null);

export function AskedCard() {
  const said = useSignal(''), line = status.value?.asked;
  // The page about the key says the same, with the same button.
  if ((!line && !said.value) || seen.value || place.value.to === 'recovery') return null;
  const stop = async () => { const d = await step({ step: 'stop' }); said.value = d.ok ? '' : d.line ?? COPY.keys.failed; if (d.line) announce(d.line); };
  return (
    <Card label={COPY.keys.told}>
      {line && <Voice>{line}</Voice>}
      {said.value && <p class="second">{said.value} {!line && <To place={{ to: 'devices' }} class="used">{NAMES.devices}</To>}</p>}
      {line && <Pair><Button look="main" small onClick={() => void stop()}>{COPY.keys.asked.stop}</Button><Button small onClick={() => { seen.value = true; }}>{COPY.keys.asked.leave}</Button></Pair>}
    </Card>
  );
}
