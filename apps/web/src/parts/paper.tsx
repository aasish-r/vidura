// What the records cannot say by themselves, one question at a time: two devices that differ, or a record of a newer version. The bell shows it.
import type { Asks, Done } from '@vidura/engine';
import { Button } from './words.tsx';

export const Paper = ({ title, asks, onAnswer }: { title: string; asks: Asks; onAnswer: (option: string) => Promise<Done> }) => (
  <section class="card question">
    <header><h2>{title}</h2><p>{asks.text}</p></header>
    {asks.options.length > 0 && <div class="stack">{asks.options.map((o) => <Button key={o.key} look="firm" onClick={() => void onAnswer(o.key)}>{o.label}</Button>)}</div>}
  </section>
);
