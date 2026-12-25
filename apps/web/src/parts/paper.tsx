// What a paper cannot say by itself, one question at a time. The bell shows it, and so does the say bar for a file that was just handed over.
import type { Asks, Done } from '@vidura/engine';
import { useLock } from '../screens/keys/gate.tsx';
import { Button } from './words.tsx';

export function Paper({ title, asks, onAnswer }: { title: string; asks: Asks; onAnswer: (option: string) => Promise<Done> }) {
  const lock = useLock();
  // Only the first answer to a locked paper needs the lock. It opens for that one reading.
  const pick = (option: string) => (asks.finger && option === 'open' ? lock.open(() => onAnswer(option)) : onAnswer(option));
  return (
    <>
      <section class="card question">
        <header><h2>{title}</h2><p>{asks.text}</p></header>
        {asks.options.length > 0 && <div class="stack">{asks.options.map((o) => <Button key={o.key} look="firm" onClick={() => void pick(o.key)}>{o.label}</Button>)}</div>}
      </section>
      {lock.gate}
    </>
  );
}
