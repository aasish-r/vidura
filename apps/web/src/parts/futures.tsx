// A choice as two futures, side by side. Each says what happens and what it costs. Never approve or deny.
import type { FutureCard, Row } from '@vidura/engine';
import { COPY } from '../copy.ts';
import { LineSpark } from './drawing.tsx';
import { Strip } from './rows.tsx';
import { Button } from './words.tsx';

/** "Film with Asha, 19:30 to 22:20" */
const inWords = (r: Row) => [r.name, r.time && (r.time.to ? `${r.time.from} to ${r.time.to}` : r.time.from), r.right].filter(Boolean).join(', ');

function Future({ f, size, led }: { f: FutureCard; size: 'large' | 'usual' | 'small'; led: boolean }) {
  return (
    <section class={`future ${size}${led ? ' led' : ''}`}>
      <h3>{f.label}</h3>
      {f.day.length > 0 && <div class="stretch">{f.when && <p class="label">{f.when}</p>}{f.day.map((r) => <p key={r.id}>{inWords(r)}</p>)}{f.strip && <Strip strip={f.strip} />}</div>}
      {(f.costs.length > 0 || f.lines.length > 0) && (
        <div class="costs">
          {f.costs.length > 0 && <h4>{COPY.itCosts}</h4>}
          {f.costs.map((c) => <p key={c.text}>{c.text}</p>)}
          {f.lines.filter((l) => l.drawing).map((l) => <LineSpark key={l.id} drawing={l.drawing!} name={`${l.name}: ${l.before}, then ${l.after}`} />)}
        </div>
      )}
      {f.next && <p class="next">{f.next}</p>}
    </section>
  );
}

/** `lead`: the first is a way to fit the thing in, so it is marked and its button is the main one. In the bell neither is. */
export function Futures({ futures, onChoose, size = 'usual', lead = false, stacked = false, between }: {
  futures: FutureCard[]; onChoose: (key: string) => void; size?: 'large' | 'usual' | 'small'; lead?: boolean; stacked?: boolean; between?: preact.ComponentChildren;
}) {
  return (
    <>
      <div class="futures">{futures.map((f, i) => <Future key={f.key} f={f} size={size} led={size === 'large' && lead && i === 0} />)}</div>
      {between}
      <div class={stacked ? 'stack' : 'pair'}>
        {futures.map((f, i) => <Button key={f.key} look={lead ? (i === 0 ? 'main' : 'plain') : 'firm'} small={!stacked} onClick={() => onChoose(f.key)}>{f.button}</Button>)}
      </div>
    </>
  );
}
