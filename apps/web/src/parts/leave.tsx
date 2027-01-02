// The one question before any sentence goes to a model. It stands under the first sentence that needs it, and a no is as near as a yes.
import { useSignal } from '@preact/signals';
import type { Turn } from '@vidura/engine';
import { COPY } from '../copy.ts';
import { run, status } from '../engine.ts';
import { shell } from '../can-prf.ts';
import { allowRinging, letItRing, silent, tried } from '../phone.ts';
import { To } from './link.tsx';
import { Button, Card, FootNote, Pair, useRefused } from './words.tsx';

/** First what it is good for, then what leaves, then that a no is fine, and then who it is. The question stands with its two answers at the lower edge, while what explains it scrolls above. So neither answer is ever out of sight, however large the text is, and nobody says yes to a question they cannot see. */
export function MayGo({ words: w, onYes }: { words: NonNullable<Turn['mayGo']>; onYes?: () => void }) {
  const busy = useSignal(false), refused = useRefused();
  const answer = async (on: boolean) => {
    if (busy.value) return;
    busy.value = true;
    const d = refused.told(await run({ do: 'connect', source: 'model', on }));
    busy.value = false;
    if (d.ok && on) onYes?.();
  };
  return (
    <>
      <Card label={w.ask}>
        <p>{w.what}</p>
        <p>{w.gets}</p>
        <p>{w.without}</p>
        <p>{w.who} <To place={{ to: 'leaves' }} class="in-line whole">{w.more}</To></p>
      </Card>
      <fieldset class="may-go" aria-label={w.ask}>
        <p>{w.ask}</p>
        <Pair><Button small onClick={() => void answer(true)}>{w.yes}</Button><Button small onClick={() => void answer(false)}>{w.no}</Button></Pair>
        {refused.line}
      </fieldset>
    </>
  );
}

/** For a sentence nobody will read: one tap that helps and needs no model. On the day it stands beside a row in English, and is in English too. */
/** `quiet`: behind the way to a person, and never the only thing that looks like a button. */
export const MakeTask = ({ turn, words = COPY.mayGo.task }: { turn: string; words?: string }) => <Button small onClick={() => void run({ do: 'choose', turn, key: 'task' })}>{words}</Button>;

/** What was said before the yes is not covered by it. It is offered, and read only when they say so. */
export function Older() {
  const line = status.value?.older;
  return line ? <div class="card offer"><p>{line}</p><Button small onClick={() => void run({ do: 'readOlder' })}>{COPY.mayGo.older}</Button></div> : null;
}

/** Under an answer that says that notifications are off: the way to switch them on. */
export const LetRing = () => !shell ? null : <div class="gutter"><Button small onClick={() => void letItRing()}>{COPY.cannotRing.open}</Button></div>;
/** Under the question about the hour of a medicine, where nothing can ring. Said at once, because silence would look like "nothing to take". */
export function NoRing() {
  const why = silent.value; if (!why) return tried.value === 'lost' ? <FootNote>{COPY.rings.lost}</FootNote> : null; if (why === 'ask') return !status.value?.sync || status.value.sync === 'none' ? <FootNote>{COPY.cannotRing.cannot}</FootNote> : <FootNote>{COPY.cannotRing.ask} <Button look="text" class="in-line" onClick={() => void allowRinging()}>{COPY.allow}</Button></FootNote>;
  return <FootNote>{COPY.cannotRing[why]} {why === 'no' && shell && <Button look="text" class="in-line" onClick={() => void letItRing()}>{COPY.cannotRing.open}</Button>}</FootNote>;
}
