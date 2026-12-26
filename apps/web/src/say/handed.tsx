// What came of a file that was handed over: one line with its Undo.
import { COPY } from '../copy.ts';
import { Button, Undo } from '../parts/words.tsx';
import { type Handed, handed, held, putAway } from './hand.ts';

function One({ h }: { h: Handed }) {
  const d = h.done;
  if (!d) return <li class="handed-one"><p>{COPY.keepingFile(h.name)}</p></li>;
  return <li class="handed-one"><p><span class="second">{h.name}</span>{d.line}</p>{d.change && <Undo change={d.change} />}<Button look="text" small onClick={() => putAway(h.id)}>{COPY.close}</Button></li>;
}
export const HandedList = () => (
  <>
    {held.value && <p class="handed-here">{COPY.letGo}</p>}
    {handed.value.length > 0 && <ul role="list" class="handed" aria-label={COPY.handed}>{handed.value.map((h) => <One key={h.id} h={h} />)}</ul>}
  </>
);
