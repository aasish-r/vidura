// The one question before any sentence goes to a model. It stands under the first sentence that needs it, and a no is as near as a yes.
import { useSignal } from '@preact/signals';
import { COPY } from '../copy.ts';
import { run, status } from '../engine.ts';
import { announce } from './announce.tsx';
import { To } from './link.tsx';
import { Button, Card, Pair } from './words.tsx';

export function MayGo({ onYes }: { onYes: () => void }) {
  const busy = useSignal(false);
  const answer = async (on: boolean) => {
    if (busy.value) return;
    busy.value = true;
    const d = await run({ do: 'connect', source: 'model', on });
    busy.value = false;
    if (d.line) announce(d.line);
    if (d.ok && on) onYes();
  };
  return (
    <Card label={COPY.mayGo.name}>
      <p>{COPY.mayGo.what} <To place={{ to: 'leaves' }} class="in-line">{COPY.mayGo.more}</To></p>
      <p class="second">{COPY.mayGo.without}</p>
      <Pair><Button small onClick={() => void answer(true)}>{COPY.mayGo.yes}</Button><Button small onClick={() => void answer(false)}>{COPY.mayGo.no}</Button></Pair>
    </Card>
  );
}

/** For a sentence nobody will read: one tap that helps and needs no model. */
export const MakeTask = ({ turn }: { turn: string }) => <Button small onClick={() => void run({ do: 'choose', turn, key: 'task' })}>{COPY.mayGo.task}</Button>;

/** What was said before the yes is not covered by it. It is offered, and read only when they say so. */
export function Older() {
  const line = status.value?.older;
  return line ? <div class="card offer"><p>{line}</p><Button small onClick={() => void run({ do: 'readOlder' })}>{COPY.mayGo.older}</Button></div> : null;
}
