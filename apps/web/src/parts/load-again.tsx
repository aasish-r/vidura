// The way out of a version that is too old. An app on the Home Screen has no other: there is nothing to load a page again with.
import { useSignal } from '@preact/signals';
import { COPY } from '../copy.ts';
import { inShell, loadNewest } from '../offline.ts';
import { Button } from './words.tsx';

export function LoadAgain() {
  const said = useSignal(''), busy = useSignal(false);
  if (inShell) return null;                                        // there the app itself is updated
  const load = async () => {
    if (busy.value) return;
    busy.value = true; said.value = COPY.newer.getting;
    try { if (!await loadNewest()) said.value = COPY.newer.away; } finally { busy.value = false; }
  };
  return <div class="stack"><Button onClick={() => void load()}>{COPY.newer.load}</Button><p class="second" role="status">{said.value}</p></div>;
}
