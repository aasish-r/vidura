// What came of a file that was handed over: one line with its Undo, or the one question it left open.
import { signal } from '@preact/signals';
import { COPY } from '../copy.ts';
import { Paper } from '../parts/paper.tsx';
import { Button, Undo } from '../parts/words.tsx';
import { place } from '../router.ts';
import { type Handed, handed, held, putAway, settle } from './hand.ts';

/** Which report was opened again beside which answer. */
const looked = signal('');
function One({ h }: { h: Handed }) {
  const d = h.done;
  if (!d) return <li class="handed-one"><p>{COPY.readingFile(h.name)}</p></li>;
  // Beside an answer the rows of a report would cover it. They fold to one line there, and a tap brings them back.
  if (d.asks?.rows && place.value.to === 'turn' && looked.value !== `${h.id} ${place.value.id}`) { const at = `${h.id} ${place.value.id}`; return <li class="handed-one"><p><span class="second">{h.name}</span>{COPY.rowsWait(d.asks.rows.length)}</p><Button small onClick={() => { looked.value = at; }}>{COPY.lookOver}</Button></li>; }
  if (d.asks) return <li><Paper title={h.name} asks={d.asks} onAnswer={(option, key) => settle(h, d.asks!, option, key)} /></li>;
  return <li class="handed-one"><p><span class="second">{h.name}</span>{d.line}</p>{d.change && <Undo change={d.change} />}<Button look="text" small onClick={() => putAway(h.id)}>{COPY.close}</Button></li>;
}
export const HandedList = () => (
  <>
    {held.value && <p class="handed-here">{COPY.letGo}</p>}
    {handed.value.length > 0 && <ul role="list" class="handed" aria-label={COPY.handed}>{handed.value.map((h) => <One key={h.id} h={h} />)}</ul>}
  </>
);
