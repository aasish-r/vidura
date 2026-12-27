// A file somebody handed over, wherever it is named: one tap opens it, another saves it, and under its name stands where it lies (#127).
import { useSignal } from '@preact/signals';
import { useEffect, useRef } from 'preact/hooks';
import { COPY } from '../copy.ts';
import { openPaper, savePaper, type Shown } from '../save.ts';
import { announce } from './announce.tsx';
import { FileIcon } from './icons.tsx';
import { Button } from './words.tsx';

/** `plain`: it stands in a row that has a frame of its own. */
export function FileChip({ of, plain }: { of: { id: string; name: string; called?: string; type?: string; opens?: string; where?: keyof typeof COPY.file.where; note?: string; right?: string }; plain?: boolean }) {
  const said = useSignal(''), busy = useSignal(false), shown = useSignal<Shown | undefined>(undefined), left = useRef(false), detail = of.note ?? of.right;
  useEffect(() => () => { left.current = true; shown.peek()?.done?.(); }, [shown]);
  const tell = (line = '') => { said.value = line; if (line) announce(line); };
  const work = async (what: () => Promise<void>) => { if (busy.value) return; busy.value = true; said.value = ''; try { await what(); } finally { busy.value = false; } };
  const open = () => { if (shown.value?.picture) { shown.value.done?.(); shown.value = undefined; return; } void work(async () => { const got = await openPaper(of.id, of.type ?? of.opens); if (left.current) { got.done?.(); return; } shown.value = got; tell(got.line); }); };
  return (
    <div class={plain ? 'file-open plain' : 'file-open'}>
      <div class="file-chip">
        <button type="button" class="file-name" aria-expanded={shown.value?.picture ? true : undefined} disabled={busy.value} onClick={open}><FileIcon /><span dir="auto">{of.name}{detail && <span class="note">{detail}</span>}</span></button>
        <Button look="text" aria-label={`${COPY.file.save}: ${of.called ?? of.name}`} disabled={busy.value} onClick={() => void work(async () => { tell(await savePaper(of.id)); })}>{COPY.file.save}</Button>
      </div>
      {(busy.value || of.where) && <p class="second">{busy.value ? COPY.file.fetching : COPY.file.where[of.where!]}</p>}
      {said.value && <p class="second">{said.value}</p>}
      {shown.value?.picture && <img src={shown.value.picture} alt={of.called ?? of.name} />}
    </div>
  );
}
