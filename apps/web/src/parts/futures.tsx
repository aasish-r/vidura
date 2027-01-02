// A choice as two futures, side by side. Each says what happens and what it costs. Never approve or deny.
import type { FutureCard, Row } from '@vidura/engine';
import { COPY } from '../copy.ts';
import { LineSpark } from './drawing.tsx';
import { Strip } from './rows.tsx';
import { Button } from './words.tsx';

/** "Film with Asha, 19:30 to 22:20" */
const inWords = (r: Row) => [r.name, r.time && (r.time.to ? `${r.time.from} to ${r.time.to}` : r.time.from), r.right].filter(Boolean).join(', ');

function Future({ f, size, led, level }: { f: FutureCard; size: 'large' | 'usual' | 'small'; led: boolean; level: 2 | 3 }) {
  const Name = `h${level}` as const, Under = `h${level + 1}` as 'h3' | 'h4';
  return (
    <section class={`future ${size}${led ? ' led' : ''}`}>
      <Name>{f.label}</Name>
      {size !== 'small' && f.day.length > 0 && <div class="stretch">{f.when && <p class="label">{f.when}</p>}{f.day.map((r) => <p key={r.id}>{inWords(r)}</p>)}{f.strip && <Strip strip={f.strip} />}</div>}
      {(f.costs.length > 0 || f.lines.length > 0) && (
        <div class="costs">
          {f.costs.length > 0 && <Under class="what-changes">{COPY.whatChanges}</Under>}
          {f.costs.map((c) => <p key={c.text}>{c.text}</p>)}
          {f.lines.filter((l) => l.drawing).map((l) => <LineSpark key={l.id} drawing={l.drawing!} name={`${l.name}: ${l.before}, then ${l.after}`} />)}
        </div>
      )}
      {f.next && <p class="next">{f.next}</p>}
    </section>
  );
}

/** `lead`: the first is a way to fit the thing in, so it is marked and its button is the main one. In the bell neither is.
 *  `level`: 2 where the cards stand right under the page's line, 3 inside a card that has a heading of its own. */
export function Futures({ futures, onChoose, size = 'usual', lead = false, stacked = false, level = 3, between, decided = false }: {
  futures: FutureCard[]; onChoose: (key: string) => void; size?: 'large' | 'usual' | 'small'; lead?: boolean; stacked?: boolean; level?: 2 | 3; between?: preact.ComponentChildren; /** They have decided: the second is only the day as it is now, left out where nothing stands on it, and the way back to it is the quiet one. */ decided?: boolean;
}) {
  return (
    <>
      <div class="futures">{futures.filter((f, i) => !decided || !i || f.day.length > 0).map((f, i) => <Future key={f.key} f={f} size={size} level={level} led={size === 'large' && lead && i === 0} />)}</div>
      {between}
      <div class={stacked ? 'stack' : 'pair'}>
        {futures.map((f, i) => <Button key={f.key} look={lead ? (i === 0 ? 'main' : decided ? 'text' : 'plain') : 'firm'} small={!stacked} onClick={() => onChoose(f.key)}>{f.button}</Button>)}
      </div>
    </>
  );
}
