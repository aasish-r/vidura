// What a paper cannot say by itself, one question at a time. The bell shows it, and so does the say bar for a file that was just handed over.
import type { Asks, Done } from '@vidura/engine';
import { useLock } from '../screens/keys/gate.tsx';
import type { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import { COPY } from '../copy.ts';
import { AskedAbout } from './asked-about.tsx';
import { Button, Field } from './words.tsx';

type RowOf = NonNullable<Asks['rows']>[number];
/** One value that was read. A tap opens it, to put its figure right or to leave it out. Until the answer under the rows nothing counts. */
function Value({ row, onFix }: { row: RowOf; onFix: (key: string, option: string) => Promise<Done> }) {
  const [open, setOpen] = useState(false), [wrong, setWrong] = useState(''), send = async (option: string) => { const d = await onFix(row.key, option); setWrong(d.line ?? ''); if (!d.line) setOpen(false); };
  return (
    <li class={row.left ? 'row list-row read-value left-out' : 'row list-row read-value'}>
      <button type="button" class="row-in" aria-expanded={open} onClick={() => { setWrong(''); setOpen(!open); }}>
        <span class="name">{row.name}<span class="note">{[row.mark, row.note].filter(Boolean).join(', ')}</span></span>
        <span class="right">{row.value}{row.own && <span class="note">{COPY.putRight}</span>}</span>
      </button>
      {open && (
        <form class="fix" onSubmit={(e) => { e.preventDefault(); void send(String(new FormData(e.currentTarget).get('figure') ?? '')); }}>
          {row.edit !== undefined && !row.left && <Field label={[row.name, row.unit].filter(Boolean).join(', ')} name="figure" defaultValue={row.edit} inputMode="decimal" autoComplete="off" wrong={wrong} />}
          <div class="pair">
            {row.edit !== undefined && !row.left && <Button small look="firm" type="submit">{COPY.thisIsRight}</Button>}
            <Button small onClick={() => void send(row.left ? '' : 'out')}>{row.left ? COPY.takeIn : COPY.leaveOut}</Button>
          </div>
        </form>
      )}
    </li>
  );
}

export function Paper({ title, asks, onAnswer, end }: { title: string; asks: Asks; /** A button of the page it stands on, below the answers. */ end?: ComponentChildren; onAnswer: (option: string, key?: string) => Promise<Done> }) {
  const lock = useLock();
  // Only the first answer to a locked paper needs the lock. It opens for that one reading.
  const pick = (option: string) => (asks.finger && option === 'open' ? lock.open(() => onAnswer(option)) : onAnswer(option));
  return (
    <>
      <section class={asks.rows ? 'card question with-rows' : 'card question'}>
        <header><h2>{title}</h2><p>{asks.text}</p></header>
        <AskedAbout asks={asks} />
        {asks.rows && <ul role="list" class="rows ruled read-values" aria-label={COPY.whatIRead}>{asks.rows.map((r) => <Value key={r.key} row={r} onFix={(key, option) => onAnswer(option, key)} />)}</ul>}
        {asks.options.length > 0 && <div class="stack">{asks.options.map((o) => <Button key={o.key} look="firm" onClick={() => void pick(o.key)}>{o.label}</Button>)}</div>}
        {asks.note && <p class="second">{asks.note}</p>}
        {end}
      </section>
      {lock.gate}
    </>
  );
}
