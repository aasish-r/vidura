// What a paper cannot say by itself, one question at a time. The bell shows it, and so does the say bar for a file that was just handed over.
import type { Asks } from '@vidura/engine';
import { Button } from './words.tsx';

export const Paper = ({ title, asks, onAnswer }: { title: string; asks: Asks; onAnswer: (option: string) => void }) => (
  <section class="card question">
    <header><h2>{title}</h2><p>{asks.text}</p></header>
    <div class="stack">{asks.options.map((o) => <Button key={o.key} look="firm" onClick={() => onAnswer(o.key)}>{o.label}</Button>)}</div>
  </section>
);
